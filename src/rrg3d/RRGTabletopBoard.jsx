import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadOptionalBlenderModels } from './modelLoader';
import {
  BOARD_GRID_MIN,
  BOARD_GRID_MAX,
  BOARD_HALF_SIZE,
  ISLAND_COAST,
  LAGOON_POLY,
} from './boardData';
import {
  createBoardFloorTexture,
  createSeaChartGridTexture,
  createOpenOceanSeabedTexture,
  createTropicalSkyTexture,
  createFloatingBadgeTexture,
} from './boardTexture';
import {
  toWorld,
  buildOpenOceanAndIsland,
  buildResinOceanAndLagoon,
  buildBukitKristal,
  buildRedBarnAndRanch,
  buildWaterfallAndStables,
  buildLagoonBridgeAndBoats,
  buildLighthouse,
  buildTownAndVillage,
  buildCoastalShipsAndRafts,
  buildTrees,
  buildInteractiveItems,
  buildFoamPolygonTile,
  buildRrgPlaqueAndSafeZones,
} from './miniatureBuilders';

// Smooth eased interpolation helper
const lerp = (a, b, t) => a + (b - a) * t;

function makeTextSprite(text, options = {}) {
  const tex = createFloatingBadgeTexture(text, options);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  const aspect = (options.width || 256) / (options.height || 72);
  const scaleY = options.scaleY || 0.72;
  sprite.scale.set(scaleY * aspect, scaleY, 1);
  sprite.renderOrder = 30;
  return { sprite, tex, mat };
}

const RRGTabletopBoard = forwardRef(function RRGTabletopBoard(
  {
    gameRef,
    miniMapRef,
    lang = 'ms',
    items = [],
    viewMode = '3d',
    dragMode = 'orbit',
    resetTrigger = 0,
    helpers,
    onSelectCoord,
    onKeyboardSubmit,
  },
  ref
) {
  const containerRef = useRef(null);
  const sceneApiRef = useRef(null);
  const langRef = useRef(lang);
  const viewModeRef = useRef(viewMode);
  const dragModeRef = useRef(dragMode);
  const helpersRef = useRef(helpers);
  const onSelectCoordRef = useRef(onSelectCoord);
  const onKeyboardSubmitRef = useRef(onKeyboardSubmit);

  useEffect(() => {
    langRef.current = lang;
    sceneApiRef.current?.updateBoardLanguage?.(lang);
  }, [lang]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    sceneApiRef.current?.applyViewMode?.(viewMode);
  }, [viewMode]);

  useEffect(() => {
    dragModeRef.current = dragMode;
    sceneApiRef.current?.applyDragMode?.(dragMode, viewModeRef.current);
  }, [dragMode]);

  useEffect(() => {
    helpersRef.current = helpers;
    onSelectCoordRef.current = onSelectCoord;
    onKeyboardSubmitRef.current = onKeyboardSubmit;
  }, [helpers, onSelectCoord, onKeyboardSubmit]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => sceneApiRef.current?.zoomBy(0.8),
    zoomOut: () => sceneApiRef.current?.zoomBy(1.25),
    focusPlayer: (player, instant = false) => sceneApiRef.current?.focusPoint(player?.x ?? 0, player?.y ?? 0, instant, 22),
    focusPoints: (points, instant = false) => sceneApiRef.current?.focusPoints(points, instant),
    fitBoard: (instant = false) => sceneApiRef.current?.fitBoard(instant),
    rotateBoard: (deltaRad = Math.PI / 4) => sceneApiRef.current?.rotateBoard(deltaRad),
    setViewMode: (mode) => sceneApiRef.current?.applyViewMode(mode),
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || window.innerWidth || 900;
    const height = container.clientHeight || 620;

    // 1. Scene, Sunlit Tropical Open-Ocean Horizon & Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#b4e3f6');
    scene.fog = new THREE.Fog('#b4e3f6', 78, 255);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.domElement.className = 'rrg-game-canvas';
    renderer.domElement.setAttribute('aria-label', 'Running Rangers Game 3D Open Ocean Island');

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle HDRI reflections (keeps glossy sunlit tropical ocean, lacquered pieces & gems gleaming cleanly!)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.34;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const maxAnisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());

    // 2. Camera & OrbitControls (far plane 420 encloses the 310-radius sunlit tropical sky dome!)
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.2, 420);

    // Post-Processing: Multisampled HDR EffectComposer + STRICT selective optical UnrealBloomPass + ACES OutputPass
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const bloomRenderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(width * pixelRatio)),
      Math.max(1, Math.floor(height * pixelRatio)),
      {
        type: THREE.HalfFloatType,
        samples: renderer.capabilities.isWebGL2 ? 4 : 0,
      }
    );
    const composer = new EffectComposer(renderer, bloomRenderTarget);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.26, // soft warm localized glow
      0.48, // tight fairy-light halo
      1.85  // STRICT threshold: ONLY true HDR emissive bulbs (>2.0) bloom — board/sand/grid stay 100% crisp!
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const getHeroDistance = (w, h, mode = '3d') => {
      const aspect = Math.max(0.55, w / Math.max(1, h));
      const base = mode === '2d' ? 56 : 51.5;
      return aspect < 1 ? base / Math.max(0.56, aspect * 0.92) : base * (aspect < 1.35 ? 1.1 : 1.0);
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.085;
    controls.minDistance = 12;
    controls.maxDistance = 96;
    controls.minPolarAngle = 0.01;
    controls.maxPolarAngle = 1.26; // lets players admire Pulau Idaman against the tropical ocean & cloud horizon!
    controls.screenSpacePanning = false;
    controls.panSpeed = 0.95;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.95;

    const applyDragMode = (dMode, vMode) => {
      if (vMode === '2d' || dMode === 'pan') {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        };
        controls.touches = {
          ONE: THREE.TOUCH.PAN,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
        controls.enableRotate = vMode !== '2d';
      } else {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
        controls.enableRotate = true;
      }
    };

    // Smooth camera animation state
    let camAnim = null;
    const animateCameraTo = (targetPos, camPos, duration = 680) => {
      camAnim = {
        startedAt: performance.now(),
        duration,
        startTarget: controls.target.clone(),
        endTarget: targetPos.clone(),
        startCam: camera.position.clone(),
        endCam: camPos.clone(),
      };
    };

    const getHeroPose = (mode = viewModeRef.current) => {
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      const dist = getHeroDistance(w, h, mode);
      // With our sleek auto-compact left glass HUD, only a tiny nudge keeps the wooden tabletop board gracefully centered!
      const desktopOffsetX = w >= 1024 ? -1.15 : 0;
      if (mode === '2d') {
        return {
          target: new THREE.Vector3(desktopOffsetX * 0.85, 0, 0),
          pos: new THREE.Vector3(desktopOffsetX * 0.85, dist, 0.35),
        };
      }
      // Iconic angled tabletop diorama perspective matching the uploaded reference photo:
      // gentle ~8 deg clockwise tabletop angle, elevated ~50 deg above the desk!
      const polar = 0.66; // radians from +Y
      const azimuth = -0.15;
      const tx = desktopOffsetX + 0.2;
      const ty = -0.2;
      const tz = 0.15;
      return {
        target: new THREE.Vector3(tx, ty, tz),
        pos: new THREE.Vector3(
          tx + dist * Math.sin(polar) * Math.sin(azimuth),
          ty + dist * Math.cos(polar),
          tz + dist * Math.sin(polar) * Math.cos(azimuth)
        ),
      };
    };

    // Set initial hero camera pose immediately
    const initialPose = getHeroPose(viewModeRef.current);
    controls.target.copy(initialPose.target);
    camera.position.copy(initialPose.pos);
    controls.update();
    applyDragMode(dragModeRef.current, viewModeRef.current);

    // 3. Balanced Tropical Coastal Daylight Lighting (crisp warm sunlight, sunlit turquoise sky-ocean bounce!)
    const hemiLight = new THREE.HemisphereLight('#eaf6ff', '#3a8694', 0.54);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5de', 1.28);
    keyLight.position.set(-20, 34, 16);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 92;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    // Crisp cool-azure sea rim fill from back-right so open waves, boats & lighthouse gleam cleanly!
    const rimLight = new THREE.DirectionalLight('#9be8ff', 0.34);
    rimLight.position.set(24, 16, -20);
    scene.add(rimLight);

    // 4. Build the Boundless Open Tropical Ocean, Sky Horizon, Island Sandbank & All Living Miniatures!
    let boardTex = createBoardFloorTexture(langRef.current, maxAnisotropy);
    let seaChartTex = createSeaChartGridTexture(langRef.current, maxAnisotropy);
    const skyTex = createTropicalSkyTexture();
    const seabedTex = createOpenOceanSeabedTexture(maxAnisotropy);

    const {
      root: boardRoot,
      boardMat,
      seaChartMat,
      skyDome,
      animatedBuoys,
    } = buildOpenOceanAndIsland(boardTex, seaChartTex, skyTex, seabedTex);
    scene.add(boardRoot);

    const ocean = buildResinOceanAndLagoon();
    scene.add(ocean.group);

    const plaqueAndZones = buildRrgPlaqueAndSafeZones(langRef.current, maxAnisotropy);
    scene.add(plaqueAndZones.group);

    // Tight warm fairy-light accent pools across the four quadrants
    [
      [-7, 6],
      [7, 5],
      [6, -7],
      [-7, -5],
    ].forEach(([lx, ly]) => {
      const orbGlowLight = new THREE.PointLight('#ffcc4d', 0.35, 6.5, 2.0);
      orbGlowLight.position.copy(toWorld(lx, ly, 1.0));
      scene.add(orbGlowLight);
    });

    const hill = buildBukitKristal();
    scene.add(hill.group);

    const ranch = buildRedBarnAndRanch();
    scene.add(ranch.group);

    const waterfall = buildWaterfallAndStables();
    scene.add(waterfall.group);

    const lagoonSet = buildLagoonBridgeAndBoats();
    scene.add(lagoonSet.group);

    const lighthouse = buildLighthouse();
    scene.add(lighthouse.group);

    const town = buildTownAndVillage();
    scene.add(town.group);

    const ships = buildCoastalShipsAndRafts();
    scene.add(ships.group);

    const forest = buildTrees();
    scene.add(forest.group);

    const interactiveItems = buildInteractiveItems(items);
    scene.add(interactiveItems.group);

    // Plug-and-play custom Blender .glb model loader (swaps seamlessly when files are enabled in modelLoader.js)
    loadOptionalBlenderModels(scene, {
      'bukit-kristal': hill.peakGroup,
      waterfall: waterfall.waterfallGroup,
      barn: ranch.barn,
      lighthouse: lighthouse.group,
      police: town.slots.police,
      clinic: town.slots.clinic,
      'fire-station': town.slots['fire-station'],
      bridge: lagoonSet.bridge,
      yacht: ships.yacht,
      trawler: ships.trawler,
    });

    // 5. Dynamic Gameplay Layer (White Foam Object Tiles, Sky-Blue Foam Image Previews, Guides, Effects)
    const pawnsGroup = new THREE.Group();
    scene.add(pawnsGroup);
    const pawnMap = new Map(); // playerId -> { holder, tileWrap, tile, ring, ringMat, badge, badgeText, badgeW, shapeSig }

    // Helper: get relative Cartesian vertices [{label, dx, dy}] for a player's White Object Tile
    const getObjectRelVerts = (player, idx) => {
      const h = helpersRef.current;
      const poly = h?.getPlayerObjectPolygon?.(player, idx, langRef.current);
      if (!poly?.vertices?.length) {
        return [
          { label: 'A', dx: 0, dy: 0 },
          { label: 'B', dx: 0, dy: 2 },
          { label: 'C', dx: 1, dy: 3 },
          { label: 'D', dx: 2, dy: 2 },
          { label: 'E', dx: 2, dy: 0 },
        ];
      }
      const anchor = poly.vertices[0];
      return poly.vertices.map((v) => ({
        label: v.label,
        dx: v.x - anchor.x,
        dy: v.y - anchor.y,
      }));
    };

    // Helper: get relative transformed Cartesian vertices [{label: "A'", dx, dy}] for the Sky-Blue Image Preview Tile!
    // Keeps exact orientation (same for Translation, mirror-flipped for Reflection, rotated for Rotation) anchored at A'=(0,0)!
    const getPreviewImageRelVerts = (player, idx, card) => {
      const h = helpersRef.current;
      const base = getObjectRelVerts(player, idx);
      if (!card || !h?.getRrgRawTransformPoint) {
        return base.map((v) => ({ label: `${v.label}'`, dx: v.dx, dy: v.dy }));
      }
      const rawA = h.getRrgRawTransformPoint({ x: player.x, y: player.y }, card);
      return base.map((v) => {
        const rawV = h.getRrgRawTransformPoint({ x: player.x + v.dx, y: player.y + v.dy }, card);
        return {
          label: `${v.label}'`,
          dx: rawV.x - rawA.x,
          dy: rawV.y - rawA.y,
        };
      });
    };

    // Hover Preview Group (Live translucent Sky-Blue Foam Image Tile gliding under cursor!)
    const hoverGroup = new THREE.Group();
    hoverGroup.visible = false;
    const hoverTileSlot = new THREE.Group();
    hoverGroup.add(hoverTileSlot);
    let hoverTileObj = null;
    let lastHoverTileSig = '';

    const hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.25, 28),
      new THREE.MeshBasicMaterial({ color: '#1d4ed8', transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthTest: false })
    );
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.position.y = 0.026;
    hoverRing.renderOrder = 22;
    hoverGroup.add(hoverRing);

    const hoverCrossMat = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false });
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.032), hoverCrossMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.015, 0.42), hoverCrossMat);
    crossH.position.y = 0.03;
    crossV.position.y = 0.03;
    hoverGroup.add(crossH, crossV);

    let hoverBadge = makeTextSprite('(0, 0)', { bg: '#1e40af', border: '#ffffff', width: 170, height: 50, fontSize: 24, scaleY: 0.42 });
    hoverBadge.sprite.position.set(0, 0.62, 0);
    hoverGroup.add(hoverBadge.sprite);
    let lastHoverKey = '';
    scene.add(hoverGroup);

    // Selected Destination Group (Solid tactile 3D Sky-Blue Foam Image Tile placed at chosen coordinate!)
    const selectedGroup = new THREE.Group();
    selectedGroup.visible = false;
    const selTileSlot = new THREE.Group();
    selectedGroup.add(selTileSlot);
    let selTileObj = null;
    let lastSelTileSig = '';

    const selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 32),
      new THREE.MeshBasicMaterial({ color: '#2563eb', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false })
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.028;
    selRing.renderOrder = 23;
    selectedGroup.add(selRing);

    let selBadge = makeTextSprite('(0, 0)', { bg: '#1e3a8a', border: '#93c5fd', width: 260, height: 54, fontSize: 22, scaleY: 0.46 });
    selBadge.sprite.position.set(0, 0.68, 0);
    selectedGroup.add(selBadge.sprite);
    let lastSelectedKey = '';
    scene.add(selectedGroup);

    // Dynamic Math Overlay Groups (rebuilt only when signature changes to keep 60fps silky-smooth!)
    const guideGroup = new THREE.Group();
    scene.add(guideGroup);
    let lastGuideSig = '';

    const trailsGroup = new THREE.Group();
    scene.add(trailsGroup);

    const effectsGroup = new THREE.Group();
    scene.add(effectsGroup);
    const activeEffectMeshes = new Map();

    const clearGroup = (grp) => {
      while (grp.children.length) {
        const child = grp.children[0];
        grp.remove(child);
        child.traverse((n) => {
          if (n.geometry) n.geometry.dispose();
          if (n.material) {
            if (Array.isArray(n.material)) {
              n.material.forEach((m) => {
                m.map?.dispose?.();
                m.dispose();
              });
            } else {
              n.material.map?.dispose?.();
              n.material.dispose();
            }
          }
        });
      }
    };

    const add3DLine = (parent, points, color, width = 0.08, dashed = false) => {
      if (points.length < 2) return;
      if (dashed) {
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineDashedMaterial({
          color,
          dashSize: 0.48,
          gapSize: 0.3,
          transparent: true,
          opacity: 0.92,
          depthTest: false,
        });
        const line = new THREE.Line(geo, mat);
        line.computeLineDistances();
        line.renderOrder = 20;
        parent.add(line);
      } else {
        const curve = new THREE.CatmullRomCurve3(points);
        const geo = new THREE.TubeGeometry(curve, Math.max(8, points.length * 4), width, 6, false);
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, depthTest: false });
        const tube = new THREE.Mesh(geo, mat);
        tube.renderOrder = 20;
        parent.add(tube);
      }
    };

    const add3DArrow = (parent, fromPt, toPt, color, radius = 0.075) => {
      const start = toWorld(fromPt.x, fromPt.y, 0.14);
      const end = toWorld(toPt.x, toPt.y, 0.14);
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = dir.length();
      if (len < 0.15) return;
      const shaftEnd = start.clone().addScaledVector(dir.clone().normalize(), Math.max(0.05, len - 0.38));
      add3DLine(parent, [start, shaftEnd], color, radius, false);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 2.7, 0.44, 10),
        new THREE.MeshBasicMaterial({ color, depthTest: false })
      );
      cone.position.copy(start.clone().addScaledVector(dir.clone().normalize(), Math.max(0.1, len - 0.18)));
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      cone.renderOrder = 21;
      parent.add(cone);
    };

    // 6. Raycasting for Exact Integer Grid Coordinate Picking
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    const screenToGrid = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      if (!raycaster.ray.intersectPlane(boardPlane, hitPoint)) return null;
      const gx = Math.round(hitPoint.x);
      const gy = Math.round(-hitPoint.z);
      if (gx < BOARD_GRID_MIN || gx > BOARD_GRID_MAX || gy < BOARD_GRID_MIN || gy > BOARD_GRID_MAX) return null;
      return { x: gx, y: gy };
    };

    let pointerDownPos = null;
    const onPointerDown = (e) => {
      camAnim = null; // user takes manual camera control immediately
      pointerDownPos = { x: e.clientX, y: e.clientY, button: e.button };
    };
    const onPointerMove = (e) => {
      const game = gameRef.current;
      if (!game) return;
      const coord = screenToGrid(e.clientX, e.clientY);
      game.hoverCoord = coord;
    };
    const onPointerUp = (e) => {
      if (!pointerDownPos) return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      const button = pointerDownPos.button;
      pointerDownPos = null;
      if (moved < 8 && button === 0) {
        const coord = screenToGrid(e.clientX, e.clientY);
        if (coord) {
          onSelectCoordRef.current?.(coord);
        }
      }
    };
    const onPointerLeave = () => {
      const game = gameRef.current;
      if (game) game.hoverCoord = null;
    };
    const onKeyDown = (e) => {
      const game = gameRef.current;
      if (!game || !game.card || !game.selected || game.animating) return;
      const clamp = helpersRef.current?.clampBoard || ((v) => Math.max(-15, Math.min(15, Math.round(v))));
      let changed = false;
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        game.selected = { x: game.selected.x, y: clamp(game.selected.y + 1) };
        changed = true;
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        game.selected = { x: game.selected.x, y: clamp(game.selected.y - 1) };
        changed = true;
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        game.selected = { x: clamp(game.selected.x - 1), y: game.selected.y };
        changed = true;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        game.selected = { x: clamp(game.selected.x + 1), y: game.selected.y };
        changed = true;
      } else if (e.key === 'Enter') {
        onKeyboardSubmitRef.current?.();
      }
      if (changed) {
        onSelectCoordRef.current?.(game.selected);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onKeyDown);

    // 7. Imperative Camera & Language API
    sceneApiRef.current = {
      updateBoardLanguage(newLang) {
        const nextTex = createBoardFloorTexture(newLang, maxAnisotropy);
        boardMat.map = nextTex;
        boardMat.needsUpdate = true;
        boardTex.dispose();
        boardTex = nextTex;
        const nextSeaTex = createSeaChartGridTexture(newLang, maxAnisotropy);
        seaChartMat.map = nextSeaTex;
        seaChartMat.needsUpdate = true;
        seaChartTex.dispose();
        seaChartTex = nextSeaTex;
        plaqueAndZones.updateLanguage(newLang);
      },
      applyViewMode(mode) {
        applyDragMode(dragModeRef.current, mode);
        const pose = getHeroPose(mode);
        animateCameraTo(pose.target, pose.pos, 720);
      },
      applyDragMode,
      zoomBy(factor) {
        camAnim = null;
        const offset = camera.position.clone().sub(controls.target);
        const nextLen = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
        offset.setLength(nextLen);
        animateCameraTo(controls.target.clone(), controls.target.clone().add(offset), 280);
      },
      rotateBoard(deltaRad) {
        if (viewModeRef.current === '2d') return;
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaRad);
        animateCameraTo(controls.target.clone(), controls.target.clone().add(offset), 420);
      },
      fitBoard(instant = false) {
        const pose = getHeroPose(viewModeRef.current);
        if (instant) {
          camAnim = null;
          controls.target.copy(pose.target);
          camera.position.copy(pose.pos);
          controls.update();
        } else {
          animateCameraTo(pose.target, pose.pos, 680);
        }
      },
      focusPoint(gx, gy, instant = false, distance = 22) {
        const target = toWorld(gx, gy, 0);
        const currentDir = camera.position.clone().sub(controls.target);
        if (currentDir.lengthSq() < 0.01) currentDir.set(-4, 24, 20);
        currentDir.setLength(Math.min(distance, Math.max(18, currentDir.length())));
        const nextCam = target.clone().add(currentDir);
        if (instant) {
          camAnim = null;
          controls.target.copy(target);
          camera.position.copy(nextCam);
          controls.update();
        } else {
          animateCameraTo(target, nextCam, 620);
        }
      },
      focusPoints(points, instant = false) {
        const valid = (points || []).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
        if (!valid.length) return;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        valid.forEach((p) => {
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        });
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        const span = Math.max(8, Math.hypot(maxX - minX, maxY - minY));
        const dist = THREE.MathUtils.clamp(span * 2.15 + 14, 22, 50);
        this.focusPoint(cx, cy, instant, dist);
      },
    };

    // 8. Resize Observer
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    // 9. Minimap Renderer (warm parchment tabletop minimap matching 3D board!)
    const drawMinimap = (game) => {
      const miniMap = miniMapRef?.current;
      if (!miniMap || !game) return;
      const mmCtx = miniMap.getContext('2d');
      if (!mmCtx) return;
      const mW = miniMap.width;
      const mH = miniMap.height;
      const span = BOARD_HALF_SIZE * 2;
      const toMM = (gx, gy) => ({
        mx: ((gx + BOARD_HALF_SIZE) / span) * mW,
        my: ((BOARD_HALF_SIZE - gy) / span) * mH,
      });

      mmCtx.clearRect(0, 0, mW, mH);
      // Warm frame border + turquoise sea
      mmCtx.fillStyle = '#0d8892';
      mmCtx.fillRect(0, 0, mW, mH);

      // Island silhouette
      mmCtx.fillStyle = '#e8c788';
      mmCtx.beginPath();
      ISLAND_COAST.forEach(([gx, gy], idx) => {
        const { mx, my } = toMM(gx, gy);
        if (idx === 0) mmCtx.moveTo(mx, my);
        else mmCtx.lineTo(mx, my);
      });
      mmCtx.closePath();
      mmCtx.fill();

      // NE Lagoon
      mmCtx.fillStyle = '#2dd4bf';
      mmCtx.beginPath();
      LAGOON_POLY.forEach(([gx, gy], idx) => {
        const { mx, my } = toMM(gx, gy);
        if (idx === 0) mmCtx.moveTo(mx, my);
        else mmCtx.lineTo(mx, my);
      });
      mmCtx.closePath();
      mmCtx.fill();

      // Axes
      const o = toMM(0, 0);
      mmCtx.strokeStyle = 'rgba(31, 22, 13, 0.35)';
      mmCtx.lineWidth = 1;
      mmCtx.beginPath();
      mmCtx.moveTo(o.mx, 0);
      mmCtx.lineTo(o.mx, mH);
      mmCtx.moveTo(0, o.my);
      mmCtx.lineTo(mW, o.my);
      mmCtx.stroke();

      // Bukit Kristal red halo
      mmCtx.fillStyle = 'rgba(239, 68, 68, 0.72)';
      mmCtx.beginPath();
      mmCtx.arc(o.mx, o.my, (2.7 / span) * mW, 0, Math.PI * 2);
      mmCtx.fill();

      // Players
      (game.players || []).forEach((p, idx) => {
        const pos = toMM(p.drawX ?? p.x, p.drawY ?? p.y);
        mmCtx.fillStyle = p.finished ? '#22c55e' : p.color;
        mmCtx.beginPath();
        mmCtx.arc(pos.mx, pos.my, idx === game.currentPlayer ? 4.2 : 3.0, 0, Math.PI * 2);
        mmCtx.fill();
        mmCtx.strokeStyle = '#ffffff';
        mmCtx.lineWidth = 1.2;
        mmCtx.stroke();
      });

      // Camera target indicator
      const camPt = toMM(controls.target.x, -controls.target.z);
      mmCtx.strokeStyle = 'rgba(255, 250, 220, 0.85)';
      mmCtx.lineWidth = 1.2;
      const boxR = THREE.MathUtils.clamp((camera.position.distanceTo(controls.target) / 62) * mW * 0.42, 14, mW * 0.48);
      mmCtx.strokeRect(camPt.mx - boxR, camPt.my - boxR, boxR * 2, boxR * 2);
    };

    // 10. Main 60FPS Render Loop
    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    let volcanoStateInit = false;

    // Exact world-space axes for physical 3D reflection flips & planar rotations (zero per-frame allocations!)
    const WORLD_AXIS_X = new THREE.Vector3(1, 0, 0);
    const WORLD_AXIS_Y = new THREE.Vector3(0, 1, 0);
    const WORLD_AXIS_Z = new THREE.Vector3(0, 0, 1);
    const WORLD_AXIS_YX = new THREE.Vector3(1, 0, -1).normalize();
    const WORLD_AXIS_YNX = new THREE.Vector3(1, 0, 1).normalize();

    const spotOverlapsAnyTile = (sx, sy, radius, tileBoxes) => {
      for (const box of tileBoxes) {
        if (sx + radius > box.minX - 0.14 && sx - radius < box.maxX + 0.14 && sy + radius > box.minY - 0.14 && sy - radius < box.maxY + 0.14) {
          return true;
        }
      }
      return false;
    };

    const rebuildMathGuides = (game) => {
      const h = helpersRef.current;
      if (!game || !h) return;
      const active = game.players?.[game.currentPlayer];
      const movingPlayer = (game.players || []).find((p) => p.motion?.card);
      const card = movingPlayer?.motion?.card || game.card;

      if (!card || !active) {
        if (lastGuideSig !== 'NONE') {
          clearGroup(guideGroup);
          lastGuideSig = 'NONE';
        }
        return;
      }

      const mode = movingPlayer ? (movingPlayer.motion.previewOnly ? 'guess' : 'motion') : 'active';
      const fromPt = movingPlayer ? movingPlayer.motion.from : { x: active.x, y: active.y };
      const destPt = movingPlayer ? movingPlayer.motion.destination : null;
      const sig = `${mode}:${card.type}:${card.page}:${fromPt.x},${fromPt.y}:${destPt ? `${destPt.x},${destPt.y}` : ''}:${langRef.current}`;
      if (sig === lastGuideSig) return;
      lastGuideSig = sig;
      clearGroup(guideGroup);

      const isEn = langRef.current === 'en';

      if (card.type === 'pantulan') {
        const seg = h.getRrgReflectionGuideSegment?.(card);
        if (seg) {
          add3DLine(
            guideGroup,
            [toWorld(seg.from.x, seg.from.y, 0.14), toWorld(seg.to.x, seg.to.y, 0.14)],
            '#10b981',
            0.09,
            true
          );
          const midX = (seg.from.x + seg.to.x) / 2;
          const midY = (seg.from.y + seg.to.y) / 2;
          const labelText = h.getRrgReflectionLineLabel?.(card, langRef.current) || '';
          const badge = makeTextSprite(labelText, { bg: '#059669', border: '#a7f3d0', width: 260, height: 60, fontSize: 26, scaleY: 0.68 });
          badge.sprite.position.copy(toWorld(midX, midY, 0.95));
          guideGroup.add(badge.sprite);
        }
        if (destPt) {
          const foot = h.getRrgReflectionFoot?.(fromPt, card);
          if (foot) {
            add3DLine(guideGroup, [toWorld(fromPt.x, fromPt.y, 0.14), toWorld(foot.x, foot.y, 0.14)], '#0f766e', 0.05, true);
            add3DLine(guideGroup, [toWorld(foot.x, foot.y, 0.14), toWorld(destPt.x, destPt.y, 0.14)], '#0f766e', 0.05, true);
          }
          add3DArrow(guideGroup, fromPt, destPt, mode === 'guess' ? '#f97316' : '#16a34a', 0.075);
        }
      } else if (card.type === 'putaran') {
        const center = { x: card.cx, y: card.cy };
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16),
          new THREE.MeshStandardMaterial({ color: '#2563eb', emissive: '#1d4ed8', emissiveIntensity: 0.6 })
        );
        pin.position.copy(toWorld(center.x, center.y, 0.14));
        guideGroup.add(pin);

        const cBadge = makeTextSprite(
          `${isEn ? 'Center' : 'Pusat'} (${center.x}, ${center.y})`,
          { bg: '#1d4ed8', border: '#bfdbfe', width: 260, height: 60, fontSize: 25, scaleY: 0.68 }
        );
        cBadge.sprite.position.copy(toWorld(center.x, center.y, 1.05));
        guideGroup.add(cBadge.sprite);

        if (destPt) {
          const radius = Math.hypot(fromPt.x - center.x, fromPt.y - center.y);
          const signedAngle =
            mode === 'guess'
              ? h.getRrgGuessSignedRadians?.(fromPt, destPt, card)
              : h.getRrgRotationSignedRadians?.(card);
          if (radius > 0.1 && Math.abs(signedAngle || 0) > 0.01) {
            const startAng = Math.atan2(fromPt.y - center.y, fromPt.x - center.x);
            const steps = 28;
            const arcPts = [];
            for (let i = 0; i <= steps; i++) {
              const a = startAng + signedAngle * (i / steps);
              arcPts.push(toWorld(center.x + Math.cos(a) * radius, center.y + Math.sin(a) * radius, 0.16));
            }
            add3DLine(guideGroup, arcPts, mode === 'guess' ? '#f97316' : '#2563eb', 0.075, false);
          }
        }
      } else if (card.type === 'translasi') {
        if (destPt) {
          const xStep = { x: destPt.x, y: fromPt.y };
          if (destPt.x !== fromPt.x) add3DArrow(guideGroup, fromPt, xStep, '#dc2626', 0.07);
          if (destPt.y !== fromPt.y) add3DArrow(guideGroup, xStep, destPt, '#f97316', 0.07);
          add3DLine(guideGroup, [toWorld(fromPt.x, fromPt.y, 0.16), toWorld(destPt.x, destPt.y, 0.16)], '#ef4444', 0.05, true);
        } else {
          const vBadge = makeTextSprite(
            `${isEn ? 'vector' : 'vektor'} (${card.dx}, ${card.dy})`,
            { bg: '#991b1b', border: '#fecaca', width: 250, height: 58, fontSize: 25, scaleY: 0.66 }
          );
          vBadge.sprite.position.copy(toWorld(fromPt.x, fromPt.y, 2.35));
          guideGroup.add(vBadge.sprite);
        }
      }
    };

    const _shipPos = new THREE.Vector3();
    const _shipTan = new THREE.Vector3();
    const _shipTanNext = new THREE.Vector3();

    const tick = (now) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastNow) / 1000 || 1 / 60);
      lastNow = now;
      elapsed += dt;
      const t = elapsed;

      const game = gameRef.current;
      if (game) {
        game.time = t;
      }

      // Smooth camera preset transitions
      if (camAnim) {
        const p = Math.min(1, (now - camAnim.startedAt) / camAnim.duration);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, e);
        camera.position.lerpVectors(camAnim.startCam, camAnim.endCam, e);
        if (p >= 1) camAnim = null;
      }

      // Keep pan target within generous open-ocean island reach so players can admire cruising vessels freely!
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -24, 24);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -24, 24);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, -1.5, 2.5);
      controls.update();

      // --- Living Open-Ocean Island Ambient Animations ---
      // 1. Boundless tropical ocean ripples, shallow reef caustics, lapping surf, sky drift, buoys & distant sailboats!
      if (skyDome) {
        skyDome.rotation.y = t * 0.0022;
      }
      if (ocean.waterNormal) {
        ocean.waterNormal.offset.set(t * 0.016, -t * 0.012);
      }
      if (ocean.animated.reefCaustics) {
        ocean.animated.reefCaustics.offset.set(-t * 0.011, t * 0.008);
      }
      if (ocean.animated.lagoonCaustics) {
        ocean.animated.lagoonCaustics.offset.set(t * 0.014, t * 0.009);
      }
      ocean.animated.foamRings.forEach((ring) => {
        const wave = Math.sin(t * 1.45 + (ring.userData.phase || 0));
        ring.position.y = wave * 0.008;
        ring.material.opacity = (ring.userData.baseOpacity || 0.8) * (0.82 + wave * 0.18);
      });
      ocean.animated.waveCrests.forEach((crest) => {
        crest.position.y = (crest.userData.baseY ?? -0.012) + Math.sin(t * 1.4 + crest.userData.phase) * 0.024;
      });
      animatedBuoys?.forEach((b) => {
        b.group.position.y = b.baseY + Math.sin(t * 1.85 + b.phase) * 0.032;
        b.group.rotation.z = Math.sin(t * 1.35 + b.phase) * 0.095;
        b.group.rotation.x = Math.cos(t * 1.15 + b.phase) * 0.075;
        b.lampMat.emissiveIntensity = 1.4 + Math.pow(Math.max(0, Math.sin(t * 2.2 + b.phase)), 4) * 2.2;
        const rs = 0.92 + Math.sin(t * 1.85 + b.phase) * 0.12;
        b.ripple.scale.set(rs, rs, 1);
      });
      if (plaqueAndZones.pontoon) {
        plaqueAndZones.pontoon.position.y = 0.03 + Math.sin(t * 1.35) * 0.018;
        plaqueAndZones.pontoon.rotation.z = Math.sin(t * 1.05) * 0.016;
        plaqueAndZones.pontoon.rotation.x = Math.cos(t * 0.92) * 0.012;
      }
      ocean.animated.distantSailboats?.forEach((sb) => {
        const ang = t * sb.speed + sb.phase;
        const sx = sb.cx + Math.cos(ang) * sb.rx;
        const sy = sb.cy + Math.sin(ang) * sb.ry;
        const vx = -Math.sin(ang) * sb.rx * sb.speed;
        const vy = Math.cos(ang) * sb.ry * sb.speed;
        sb.mesh.position.set(sx, -0.03 + Math.sin(t * 1.6 + sb.phase) * 0.035, -sy);
        // Sculpted hull bow faces +X -> 'YZX' keeps yaw & wind heel cleanly in local hull frame at all 360°!
        sb.mesh.rotation.order = 'YZX';
        sb.mesh.rotation.y = Math.atan2(vy, vx);
        sb.mesh.rotation.x = 0.075 + Math.sin(t * 1.2 + sb.phase) * 0.04;
      });
      ocean.animated.distantPalms?.forEach(({ crown, phase }) => {
        crown.rotation.z = Math.sin(t * 1.3 + phase) * 0.055;
      });
      ocean.animated.sparkles.forEach((sp) => {
        const pulse = 0.15 + Math.pow(Math.max(0, Math.sin(t * 2.2 + sp.userData.phase)), 3) * 0.85;
        const s = (sp.userData.baseSize || 0.34) * (0.55 + pulse * 0.85);
        sp.scale.set(s, s, 1);
        sp.material.opacity = pulse * 0.88;
      });

      // 2. Bukit Kristal: ALWAYS visible! Pulsing red hazard ring, soft feathered crater smoke & glowing lava sparks!
      const hillPulse = 2.65 + Math.sin(t * 2.6) * 0.45;
      hill.ringMat.emissiveIntensity = hillPulse;
      hill.hillLight.intensity = 1.45 + Math.sin(t * 2.6) * 0.3;
      hill.medallion.rotation.y = Math.sin(t * 0.85) * 0.14;
      hill.smokePuffs?.forEach((puff) => {
        const p = (t * puff.userData.speed + puff.userData.phase) % 1;
        puff.position.set(
          Math.sin(t * 1.4 + puff.userData.phase * 8) * 0.18 + p * 0.65 * puff.userData.drift,
          2.18 + p * 2.0,
          -p * 0.55
        );
        const s = 0.42 + p * 1.1;
        puff.scale.set(s, s * 0.88, 1);
        puff.material.opacity = Math.sin(p * Math.PI) * 0.36;
      });
      hill.embers?.forEach((sp) => {
        const p = (t * sp.userData.speed + sp.userData.phase) % 1;
        const r = sp.userData.radius * p;
        sp.position.set(
          Math.cos(sp.userData.angle + t * 0.6) * r,
          2.08 + p * 1.45 - p * p * 0.42,
          Math.sin(sp.userData.angle + t * 0.6) * r
        );
        sp.scale.setScalar(Math.max(0.01, (1 - p) * 1.1));
      });

      // 3. Lighthouse: functional sweeping golden navigation beacon!
      lighthouse.beamGroup.rotation.y = t * 0.72;
      lighthouse.lanternLight.intensity = 1.85 + Math.sin(t * 3.4) * 0.3;

      // 4. Waterfall: silky dual-layer scrolling cascade, billowing plunge foam, feathered ripples, radial mist & horse!
      if (waterfall.animated.waterfallTex1) {
        waterfall.animated.waterfallTex1.offset.y = (t * 0.72) % 1;
      }
      if (waterfall.animated.waterfallTex2) {
        waterfall.animated.waterfallTex2.offset.y = (t * 1.08) % 1;
      }
      waterfall.animated.foamCushions?.forEach((sp) => {
        const pulse = 1 + Math.sin(t * 4.2 + sp.userData.phase) * 0.14;
        const bs = sp.userData.baseScale;
        sp.scale.set(bs * pulse, bs * 0.62 * (0.94 + Math.cos(t * 3.8 + sp.userData.phase) * 0.1), 1);
      });
      waterfall.animated.ripples.forEach((rip) => {
        const phase = (t * 0.52 + rip.userData.phase) % 1;
        const sc = 0.55 + phase * 1.75;
        rip.scale.set(sc, 1, sc);
        rip.material.opacity = Math.sin(phase * Math.PI) * 0.56;
      });
      waterfall.animated.mistPuffs?.forEach((mist) => {
        const p = (t * 0.34 + mist.userData.phase) % 1;
        mist.position.set(
          mist.userData.xOff + Math.sin(t * 1.4 + mist.userData.phase * 6) * 0.16,
          0.26 + p * 1.15,
          0.92 + p * 0.28
        );
        const s = 0.68 + p * 0.95;
        mist.scale.set(s * 1.15, s * 0.85, 1);
        mist.material.opacity = Math.sin(p * Math.PI) * 0.34;
      });
      if (waterfall.animated.horse) {
        const hObj = waterfall.animated.horse;
        // Horse trots gently in an open oval paddock outside the wooden stables (clear of waterfall bushes!), pausing to graze!
        const cycle = (t * 0.22) % (Math.PI * 2);
        const grazing = Math.sin(t * 0.35) > 0.68;
        if (!grazing) {
          const hx = -10.95 + Math.cos(cycle) * 0.72;
          const hy = -4.05 + Math.sin(cycle) * 0.56;
          const dx = -Math.sin(cycle) * 0.72;
          const dy = Math.cos(cycle) * 0.56;
          hObj.group.position.set(hx, 0, -hy);
          // Horse local +X faces travel direction (dx, -dy) -> rotY = atan2(dy, dx)
          hObj.group.rotation.y = Math.atan2(dy, dx);
          const stride = t * 6.5;
          hObj.legs[0].rotation.z = Math.sin(stride) * 0.36;
          hObj.legs[1].rotation.z = -Math.sin(stride) * 0.36;
          hObj.legs[2].rotation.z = -Math.sin(stride) * 0.36;
          hObj.legs[3].rotation.z = Math.sin(stride) * 0.36;
          hObj.neck.rotation.z = lerp(hObj.neck.rotation.z, Math.sin(stride * 2) * 0.05, 0.15);
          hObj.group.position.y = Math.abs(Math.sin(stride)) * 0.035;
        } else {
          hObj.legs.forEach((leg) => { leg.rotation.z = lerp(leg.rotation.z, 0, 0.15); });
          hObj.neck.rotation.z = lerp(hObj.neck.rotation.z, -0.52 + Math.sin(t * 3.5) * 0.07, 0.1);
          hObj.group.position.y = lerp(hObj.group.position.y, 0, 0.2);
        }
        hObj.tail.rotation.x = Math.sin(t * 3.2) * 0.24;
      }

      // 5. Ranch: Spinning Farm Windmill + 5 Living Cows wandering & grazing cleanly spaced inside the fenced pasture!
      if (ranch.windmillBlades) {
        ranch.windmillBlades.rotation.z = -t * 1.45;
      }
      ranch.cows.forEach((cow, cIdx) => {
        // Gentle herd separation keeps all 5 cows cleanly spaced apart (never overlapping into each other!)
        let sepX = 0;
        let sepY = 0;
        for (let j = 0; j < ranch.cows.length; j++) {
          if (j === cIdx) continue;
          const other = ranch.cows[j];
          const ox = cow.gx - other.gx;
          const oy = cow.gy - other.gy;
          const d = Math.hypot(ox, oy);
          if (d > 0.001 && d < 0.96) {
            const push = (0.96 - d) / 0.96;
            sepX += (ox / d) * push;
            sepY += (oy / d) * push;
          }
        }

        if (cow.grazeTimer > 0) {
          cow.grazeTimer -= dt;
          if (Math.hypot(sepX, sepY) > 0.15) {
            cow.gx = THREE.MathUtils.clamp(cow.gx + sepX * dt * 0.45, -9.2, -4.15);
            cow.gy = THREE.MathUtils.clamp(cow.gy + sepY * dt * 0.45, 8.95, 10.45);
            cow.group.position.set(cow.gx, 0, -cow.gy);
          }
          cow.head.rotation.z = lerp(cow.head.rotation.z, -0.42 + Math.sin(t * 3.2 + cow.phase) * 0.09, 0.12);
          cow.legs.forEach((leg) => { leg.rotation.z = lerp(leg.rotation.z, 0, 0.15); });
        } else {
          const dx = cow.targetX - cow.gx + sepX * 0.85;
          const dy = cow.targetY - cow.gy + sepY * 0.85;
          const distToTarget = Math.hypot(cow.targetX - cow.gx, cow.targetY - cow.gy);
          const dist = Math.hypot(dx, dy);
          if (distToTarget < 0.22 || dist < 0.08) {
            // Reached spot: pause to graze, then pick a fresh well-spaced waypoint inside the wooden fence!
            cow.grazeTimer = 2.6 + ((Math.sin(t * 7.3 + cow.phase) + 1) * 1.5);
            const seed = t * 1.7 + cow.phase * 3.1 + cIdx * 1.9;
            // Gentle zone preference per cow keeps the herd evenly distributed across the pasture
            const laneMin = -9.15 + cIdx * 0.85;
            const laneSpan = 1.65;
            cow.targetX = THREE.MathUtils.clamp(
              laneMin + (((Math.sin(seed * 12.98) * 43758.5) % 1 + 1) % 1) * laneSpan,
              -9.15,
              -4.15
            );
            cow.targetY = 8.95 + (((Math.cos(seed * 7.23) * 24634.6) % 1 + 1) % 1) * 1.5;
          } else {
            const step = Math.min(dist, cow.speed * dt);
            cow.gx = THREE.MathUtils.clamp(cow.gx + (dx / dist) * step, -9.2, -4.15);
            cow.gy = THREE.MathUtils.clamp(cow.gy + (dy / dist) * step, 8.95, 10.45);
            cow.group.position.set(cow.gx, 0, -cow.gy);
            const desiredRot = Math.atan2(dy, dx);
            let diff = desiredRot - cow.facing;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            cow.facing += diff * Math.min(1, dt * 3.8);
            cow.group.rotation.y = cow.facing;
            const gait = t * 5.6 + cow.phase;
            cow.legs[0].rotation.z = Math.sin(gait) * 0.34;
            cow.legs[1].rotation.z = -Math.sin(gait) * 0.34;
            cow.legs[2].rotation.z = -Math.sin(gait) * 0.34;
            cow.legs[3].rotation.z = Math.sin(gait) * 0.34;
            cow.head.rotation.z = lerp(cow.head.rotation.z, Math.sin(gait * 2) * 0.05, 0.15);
          }
        }
        cow.tail.rotation.x = Math.sin(t * 3.8 + cow.phase) * 0.28;
      });

      // 6. Lagoon: Living Kayakers actively paddling oval routes + swimming underwater Koi Fish!
      lagoonSet.animated.kayaks.forEach((k) => {
        const ang = t * k.speed + k.phase;
        const kx = k.cx + Math.cos(ang) * k.rx;
        const ky = k.cy + Math.sin(ang) * k.ry;
        const vx = -Math.sin(ang) * k.rx * k.speed;
        const vy = Math.cos(ang) * k.ry * k.speed;
        k.mesh.position.set(kx, 0.13 + Math.sin(t * 2.2 + k.phase) * 0.015, -ky);
        // Kayak bow faces +Z -> align +Z with (vx, -vy)
        k.mesh.rotation.y = Math.atan2(vx, -vy);
        k.mesh.rotation.z = Math.sin(t * 3.6 + k.phase) * 0.07;
        // Double-bladed paddle dipping rhythmically left-right!
        k.paddle.rotation.y = Math.sin(t * 3.8 + k.phase) * 0.45;
        k.paddle.rotation.z = Math.cos(t * 3.8 + k.phase) * 0.34;
        k.wake.scale.setScalar(0.85 + Math.sin(t * 5 + k.phase) * 0.18);
      });
      lagoonSet.animated.fish?.forEach((f) => {
        const ang = t * f.speed + f.phase;
        const fx = f.cx + Math.cos(ang) * f.rx;
        const fy = f.cy + Math.sin(ang) * f.ry;
        const vx = -Math.sin(ang) * f.rx * f.speed;
        const vy = Math.cos(ang) * f.ry * f.speed;
        f.mesh.position.set(fx, 0.068, -fy);
        f.mesh.rotation.y = Math.atan2(vx, -vy);
        f.tail.rotation.y = Math.sin(t * 11 + f.phase) * 0.42;
      });
      lagoonSet.animated.buoys?.forEach((b) => {
        b.position.y = b.userData.baseY + Math.sin(t * 2.0 + b.userData.phase) * 0.014;
        b.rotation.z = Math.sin(t * 1.7 + b.userData.phase) * 0.10;
        b.rotation.x = Math.cos(t * 1.4 + b.userData.phase) * 0.08;
      });
      lagoonSet.animated.lilies?.forEach((l) => {
        l.position.y = l.userData.baseY + Math.sin(t * 1.3 + l.userData.phase) * 0.005;
        l.rotation.y = Math.sin(t * 0.45 + l.userData.phase) * 0.06;
      });
      if (lagoonSet.animated.lagoonBoat) {
        lagoonSet.animated.lagoonBoat.position.y = 0.14 + Math.sin(t * 1.5) * 0.022;
        lagoonSet.animated.lagoonBoat.rotation.z = Math.sin(t * 1.2) * 0.035;
      }

      // 7. Town Functional Services: Police Red/Blue Sirens, Clinic Beacon, Fire Station Siren, Food Steam & Hearth Smoke!
      if (town.animated) {
        const flash = Math.sin(t * 9.5) > 0;
        town.animated.policeSirenRedMat.emissiveIntensity = flash ? 3.5 : 0.15;
        town.animated.policeSirenBlueMat.emissiveIntensity = flash ? 0.15 : 3.5;
        town.animated.clinicBeaconMat.emissiveIntensity = 1.6 + Math.sin(t * 3.0) * 1.2;
        town.animated.fireBeaconMat.emissiveIntensity = Math.sin(t * 7.2) > 0 ? 3.4 : 0.25;
        town.animated.foodSteam.forEach((puff) => {
          const p = (t * 0.55 + puff.userData.phase) % 1;
          puff.position.set(0.18 + Math.sin(t * 2 + puff.userData.phase * 6) * 0.1, 1.56 + p * 0.85, 0);
          const s = 0.28 + p * 0.48;
          puff.scale.set(s, s, 1);
          puff.material.opacity = Math.sin(p * Math.PI) * 0.48;
        });
        town.animated.chimneySmoke.forEach((puff) => {
          const p = (t * 0.34 + puff.userData.phase) % 1;
          puff.position.set(
            puff.userData.baseX + p * 0.32 + Math.sin(t * 1.4 + puff.userData.phase * 5) * 0.07,
            puff.userData.baseY + p * 1.05,
            puff.userData.baseZ - p * 0.2
          );
          const s = 0.24 + p * 0.46;
          puff.scale.set(s, s, 1);
          puff.material.opacity = Math.sin(p * Math.PI) * 0.42;
        });
      }

      // 8. Free-Roaming Open-Ocean Ships (360° Full-Sea Voyages!), Patrolling Rescue Zodiacs & Soaring Seagulls!
      ships.animatedBoats.forEach((b) => {
        if ((b.kind === 'yacht' || b.kind === 'trawler') && b.route) {
          const u = ((t * b.speed + b.phase) % 1 + 1) % 1;
          const uNext = (u + 0.014) % 1;
          b.route.getPointAt(u, _shipPos);
          b.route.getTangentAt(u, _shipTan);
          b.route.getTangentAt(uNext, _shipTanNext);

          const yaw = Math.atan2(-_shipTan.z, _shipTan.x);
          // Positive turn = steering starboard (clockwise); negative = steering port (CCW)
          const turn = _shipTan.x * _shipTanNext.z - _shipTan.z * _shipTanNext.x;
          const heelFactor = b.kind === 'yacht' ? 1.15 : 0.65;
          const heel = THREE.MathUtils.clamp(turn * heelFactor, -0.10, 0.10);

          b.mesh.position.set(
            _shipPos.x,
            b.baseY + Math.sin(t * (b.kind === 'yacht' ? 1.7 : 1.5) + b.phase * 6) * b.bobAmp,
            _shipPos.z
          );
          // 'YZX' order keeps yaw (Y), bow pitch (Z) & marine heel/roll (X) strictly in local vessel axes at all 360°!
          b.mesh.rotation.order = 'YZX';
          b.mesh.rotation.y = yaw;
          b.mesh.rotation.z = Math.sin(t * 1.45 + b.phase * 5) * 0.026;
          b.mesh.rotation.x = heel + Math.sin(t * 1.3 + b.phase * 4) * 0.032;

          if (b.wake) {
            b.wake.scale.x = 1.05 + Math.sin(t * 3.4 + b.phase * 6) * 0.14;
          }
          if (b.smoke) {
            b.smoke.forEach((puff) => {
              const p = (t * 0.48 + puff.userData.phase) % 1;
              puff.position.set(-0.64 - p * 1.35, 1.66 + p * 1.08, Math.sin(t * 2 + puff.userData.phase * 6) * 0.13);
              const s = 0.24 + p * 0.58;
              puff.scale.set(s, s * 0.88, 1);
              puff.material.opacity = Math.sin(p * Math.PI) * 0.44;
            });
          }
        } else if (b.patrol) {
          // Active coastal patrol Zodiac cruising smoothly along open bay channels!
          const p = b.patrol;
          const ang = t * p.speed + b.phase;
          const rx = p.cx + Math.cos(ang) * p.rx;
          const ry = p.cy + Math.sin(ang) * p.ry;
          const vx = -Math.sin(ang) * p.rx * p.speed;
          const vy = Math.cos(ang) * p.ry * p.speed;
          b.mesh.position.set(rx, b.baseY + Math.sin(t * 2.1 + b.phase) * b.bobAmp, -ry);
          b.mesh.rotation.order = 'YZX';
          b.mesh.rotation.y = Math.atan2(vy, vx);
          b.mesh.rotation.z = Math.sin(t * 2.3 + b.phase) * 0.045;
          b.mesh.rotation.x = Math.cos(t * 1.8 + b.phase) * 0.055;
        } else {
          // Moored cove rescue rafts bob & drift gently on anchor along the coastal waves
          b.mesh.position.y = b.baseY + Math.sin(t * 1.8 + b.phase) * b.bobAmp;
          b.mesh.position.x = b.baseX + Math.sin(t * 0.7 + b.phase) * 0.08;
          b.mesh.position.z = -(b.baseYGrid + Math.cos(t * 0.6 + b.phase) * 0.08);
          b.mesh.rotation.y = b.baseRot + Math.sin(t * 0.9 + b.phase) * 0.12;
          b.mesh.rotation.z = Math.sin(t * 1.4 + b.phase) * 0.055;
          b.mesh.rotation.x = Math.cos(t * 1.15 + b.phase) * 0.04;
        }
      });
      ships.seabirds?.forEach((bird) => {
        const ang = t * bird.speed + bird.phase;
        const bx = bird.cx + Math.cos(ang) * bird.rx;
        const by = bird.cy + Math.sin(ang) * bird.ry;
        const vx = -Math.sin(ang) * bird.rx * bird.speed;
        const vy = Math.cos(ang) * bird.ry * bird.speed;

        // Natural coastal seagull cycle: alternates gracefully between rhythmic 2-joint wingbeats & serene M-arch glides!
        const soarWave = Math.sin(t * 0.95 + bird.phase * 1.7);
        const flapWeight = THREE.MathUtils.smoothstep(soarWave, -0.25, 0.45);
        const wPhase = t * bird.flapSpeed + bird.phase * 2.3;

        // Inner wing sweeps smoothly; outer hand wing trails in phase for authentic whip-like S-wave bird flight!
        const glideInner = 0.26;
        const glideOuter = -0.34;
        const flapInner = 0.12 + Math.sin(wPhase) * 0.44;
        const flapOuter = -0.14 + Math.sin(wPhase - 0.88) * 0.56;
        const innerAngle = THREE.MathUtils.lerp(glideInner, flapInner, flapWeight);
        const outerAngle = THREE.MathUtils.lerp(glideOuter, flapOuter, flapWeight);

        const bob = Math.sin(t * 1.35 + bird.phase) * 0.42 - Math.cos(wPhase) * 0.048 * flapWeight;
        const climbSlope = Math.cos(t * 1.35 + bird.phase) * 0.12;
        bird.mesh.position.set(bx, bird.h + bob, -by);
        bird.mesh.rotation.y = Math.atan2(vx, -vy);
        bird.mesh.rotation.x = -climbSlope;
        bird.mesh.rotation.z = (bird.speed > 0 ? -0.24 : 0.24) + Math.sin(t * 0.8 + bird.phase) * 0.06;

        // Symmetric left/right wing articulation (+Z lifts right wing UP, -Z lifts left wing UP!)
        bird.wingR.rotation.z = innerAngle;
        bird.wingL.rotation.z = -innerAngle;
        if (bird.outerR && bird.outerL) {
          bird.outerR.rotation.z = outerAngle;
          bird.outerL.rotation.z = -outerAngle;
        }
        if (bird.tail) {
          bird.tail.rotation.x = -0.05 + climbSlope * 0.5 + Math.sin(wPhase) * 0.04 * flapWeight;
        }
      });

      // 9. Gentle tropical breeze swaying trees
      forest.animatedTrees.forEach(({ crown, phase }) => {
        crown.rotation.z = Math.sin(t * 1.2 + phase) * 0.038;
        crown.rotation.x = Math.cos(t * 0.9 + phase) * 0.024;
      });

      // 10. Glowing LED orbs, spinning purple diamonds, open gold chests with sparkles, sparking bombs
      interactiveItems.animatedItems.forEach((entry) => {
        if (entry.kind === 'reward') {
          const glow = 1 + Math.sin(t * 2.8 + entry.phase) * 0.16;
          entry.mesh.position.y = entry.baseY + Math.sin(t * 2.2 + entry.phase) * 0.035;
          entry.pool.scale.setScalar(glow);
          if (entry.haloSprite) {
            entry.haloSprite.scale.set(1.25 * glow, 1.25 * glow, 1);
          }
        } else if (entry.kind === 'diamond') {
          entry.mesh.rotation.y = t * 1.25 + entry.phase;
          entry.mesh.position.y = entry.baseY + Math.sin(t * 2.4 + entry.phase) * 0.06;
          if (entry.glint) {
            const gPulse = 0.35 + Math.pow(Math.max(0, Math.sin(t * 3.1 + entry.phase)), 3) * 0.65;
            const gs = 0.28 + gPulse * 0.24;
            entry.glint.position.y = entry.mesh.position.y + 0.18;
            entry.glint.scale.set(gs, gs, 1);
            entry.glint.material.opacity = gPulse * 0.9;
          }
        } else if (entry.kind === 'chest') {
          entry.mesh.rotation.x = -0.78 - Math.sin(t * 1.9 + entry.phase) * 0.16;
          entry.glints?.forEach((sp) => {
            const p = (t * 0.65 + sp.userData.phase) % 1;
            const env = Math.sin(p * Math.PI);
            const gs = 0.16 + env * 0.22;
            sp.position.set(sp.userData.xOff + Math.sin(t * 2.6 + sp.userData.phase * 6) * 0.06, 0.44 + p * 0.72, 0);
            sp.scale.set(gs, gs, 1);
            sp.material.opacity = env * 0.92;
          });
        } else if (entry.kind === 'penalty') {
          const sp = 0.65 + Math.abs(Math.sin(t * 14 + entry.phase)) * 0.95;
          entry.mesh.scale.setScalar(sp);
        } else if (entry.kind === 'money') {
          entry.mesh.position.y = Math.abs(Math.sin(t * 1.8 + entry.phase)) * 0.04;
        }
      });

      // --- Gameplay Synchronization (Players, Motions, Reticles, Guides, Effects) ---
      if (game && Array.isArray(game.players)) {
        const h = helpersRef.current || {};

        // Step player motion state machines (identical math/rules to original game!)
        game.players.forEach((player) => {
          const motion = player.motion;
          if (motion) {
            const finishMotion = () => {
              const onDone = motion.onDone;
              const finalPoint = motion.previewOnly && motion.returnTo ? motion.returnTo : motion.destination;
              player.x = finalPoint.x;
              player.y = finalPoint.y;
              player.drawX = finalPoint.x;
              player.drawY = finalPoint.y;
              // Permanently commit reflection / rotation orientation on confirmed moves so image NEVER reverts!
              if (!motion.previewOnly && motion.card && h.applyCardToRrgOrient) {
                player.orient = h.applyCardToRrgOrient(player.orient, motion.card);
              }
              player.motion = null;
              player.motionLift = 0;
              player.motionTilt = 0;
              player.motionStretch = 0;
              player.motionTransformRotation = 0;
              game.effects.push({
                id: `${Date.now()}-${Math.random()}`,
                type: 'dust',
                x: finalPoint.x,
                y: finalPoint.y,
                startedAt: performance.now(),
                color: player.color,
              });
              if (onDone) onDone();
            };

            if (motion.mode === 'direct' || motion.mode === 'rotation') {
              const raw = Math.min(1, (now - motion.startedAt) / motion.duration);
              const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
              const hop = Math.sin(raw * Math.PI);
              let nextPoint;
              if (motion.mode === 'rotation') {
                if (motion.center && motion.radius > 0.05) {
                  const angle = motion.startAngle + motion.signedAngle * eased;
                  nextPoint = {
                    x: motion.center.x + Math.cos(angle) * motion.radius,
                    y: motion.center.y + Math.sin(angle) * motion.radius,
                  };
                  const rawDest = motion.rawDestination || motion.destination;
                  if ((rawDest.x !== motion.destination.x || rawDest.y !== motion.destination.y) && raw > 0.9) {
                    const blend = (raw - 0.9) / 0.1;
                    nextPoint = {
                      x: nextPoint.x + (motion.destination.x - nextPoint.x) * blend,
                      y: nextPoint.y + (motion.destination.y - nextPoint.y) * blend,
                    };
                  }
                } else {
                  nextPoint = { x: motion.from.x, y: motion.from.y };
                }
                // Positive Y rotation in Three.js matches Cartesian CCW (+signedAngle) and CW (-signedAngle) seamlessly!
                player.motionTransformRotation = (motion.signedAngle || 0) * eased;
              } else {
                nextPoint = {
                  x: motion.from.x + (motion.to.x - motion.from.x) * eased,
                  y: motion.from.y + (motion.to.y - motion.from.y) * eased,
                };
                player.motionTransformRotation = 0;
              }
              player.drawX = nextPoint.x;
              player.drawY = nextPoint.y;
              player.motionLift = hop * (motion.card?.type === 'pantulan' ? 2.55 : 1.75);
              if (raw >= 1) {
                player.trail.push({ x: motion.destination.x, y: motion.destination.y, time: performance.now() });
                finishMotion();
              }
            } else {
              const raw = Math.min(1, (now - motion.segmentStartedAt) / motion.segmentDuration);
              const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
              const hop = Math.sin(raw * Math.PI);
              player.drawX = motion.from.x + (motion.to.x - motion.from.x) * eased;
              player.drawY = motion.from.y + (motion.to.y - motion.from.y) * eased;
              player.motionLift = hop * 1.15;
              if (raw >= 1) {
                player.trail.push({ x: motion.to.x, y: motion.to.y, time: performance.now() });
                if (motion.segmentIndex >= motion.path.length - 1) {
                  finishMotion();
                } else {
                  game.effects.push({
                    id: `${Date.now()}-${Math.random()}`,
                    type: 'dust',
                    x: motion.to.x,
                    y: motion.to.y,
                    startedAt: performance.now(),
                    color: player.color,
                  });
                  motion.segmentIndex += 1;
                  motion.from = motion.to;
                  motion.to = motion.path[motion.segmentIndex];
                  motion.segmentStartedAt = now;
                  motion.segmentDuration = motion.axisStep
                    ? h.getAxisSegmentDuration?.(motion.from, motion.to) || 760
                    : h.getSegmentDuration?.(motion.from, motion.to, motion.path.length) || 760;
                }
              }
            }
          } else {
            player.drawX = lerp(player.drawX ?? player.x, player.x, 0.22);
            player.drawY = lerp(player.drawY ?? player.y, player.y, 0.22);
            player.motionLift = (player.motionLift || 0) * 0.72;
          }
        });

        // Sync 3D White Foam Object Tiles with game.players
        const liveIds = new Set(game.players.map((p) => p.id));
        for (const [id, entry] of pawnMap.entries()) {
          if (!liveIds.has(id)) {
            pawnsGroup.remove(entry.holder);
            entry.tile?.dispose?.();
            entry.badge?.tex?.dispose?.();
            entry.badge?.mat?.dispose?.();
            pawnMap.delete(id);
          }
        }

        // Determine which stationary player sits visibly on top for each shared grid cell (preventing multi-tile overlap at (0,0)!)
        const activePl = game.players[game.currentPlayer];
        const cellOccupancy = new Map(); // "rx,ry" -> [{ player, idx }]
        game.players.forEach((p, idx) => {
          if (p.motion) return;
          const key = `${Math.round(p.x)},${Math.round(p.y)}`;
          if (!cellOccupancy.has(key)) cellOccupancy.set(key, []);
          cellOccupancy.get(key).push({ player: p, idx });
        });
        const topPlayerByCell = new Map();
        const extraCountByPlayerId = new Map();
        cellOccupancy.forEach((occupants, key) => {
          let top = occupants.find((o) => o.idx === game.currentPlayer && !game.gameOver);
          if (!top) top = occupants.find((o) => !o.player.finished) || occupants[0];
          topPlayerByCell.set(key, top.player.id);
          if (occupants.length > 1) {
            extraCountByPlayerId.set(top.player.id, occupants.length - 1);
          }
        });

        const centerTileBoxes = [];

        game.players.forEach((player, idx) => {
          let entry = pawnMap.get(player.id);
          const isCurrent = idx === game.currentPlayer && !game.gameOver;
          const cellKey = `${Math.round(player.x)},${Math.round(player.y)}`;
          const isTopOnCell = !!player.motion || topPlayerByCell.get(cellKey) === player.id;
          const extraCount = extraCountByPlayerId.get(player.id) || 0;
          const baseName = isCurrent
            ? (h.getPlayerDisplayName ? h.getPlayerDisplayName(player, langRef.current) : `P${player.id}`)
            : `P${player.id}`;
          const displayName = extraCount > 0 ? `${baseName} (+${extraCount})` : baseName;
          const badgeW = isCurrent ? (extraCount > 0 ? 228 : 176) : (extraCount > 0 ? 132 : 76);
          const orientKey = Array.isArray(player.orient) ? player.orient.join(',') : '1,0,0,1';
          const shapeSig = `${idx}:${player.color}:${player.finished ? 1 : 0}:${orientKey}`;

          if (!entry) {
            const holder = new THREE.Group();
            const tileWrap = new THREE.Group();
            const relVerts = getObjectRelVerts(player, idx);
            const tile = buildFoamPolygonTile(relVerts, {
              mode: 'object',
              playerColor: player.color,
              playerTag: `P${player.id}`,
              isFinished: !!player.finished,
            });
            tileWrap.add(tile.group);
            holder.add(tileWrap);

            // Sleek anchor ring highlighting vertex A directly on its exact Cartesian grid intersection
            const ringMat = new THREE.MeshBasicMaterial({
              color: player.color,
              transparent: true,
              opacity: 0.85,
              side: THREE.DoubleSide,
              depthTest: false,
            });
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.25, 28), ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.024;
            ring.renderOrder = 18;
            holder.add(ring);

            const badge = makeTextSprite(displayName, {
              bg: player.color,
              border: '#ffffff',
              width: badgeW,
              height: 46,
              fontSize: 22,
              scaleY: 0.34,
            });
            holder.add(badge.sprite);

            pawnsGroup.add(holder);
            entry = { holder, tileWrap, tile, ring, ringMat, badge, badgeText: displayName, badgeW, shapeSig };
            pawnMap.set(player.id, entry);
          } else {
            if (entry.shapeSig !== shapeSig) {
              entry.tileWrap.remove(entry.tile.group);
              entry.tile.dispose();
              const relVerts = getObjectRelVerts(player, idx);
              entry.tile = buildFoamPolygonTile(relVerts, {
                mode: 'object',
                playerColor: player.color,
                playerTag: `P${player.id}`,
                isFinished: !!player.finished,
              });
              entry.tileWrap.add(entry.tile.group);
              entry.shapeSig = shapeSig;
            }
            if (entry.badgeText !== displayName) {
              entry.holder.remove(entry.badge.sprite);
              entry.badge.tex.dispose();
              entry.badge.mat.dispose();
              entry.badge = makeTextSprite(displayName, {
                bg: player.color,
                border: '#ffffff',
                width: badgeW,
                height: 46,
                fontSize: 22,
                scaleY: 0.34,
              });
              entry.holder.add(entry.badge.sprite);
              entry.badgeText = displayName;
              entry.badgeW = badgeW;
            }
          }

          const gx = Number.isFinite(player.drawX) ? player.drawX : player.x;
          const gy = Number.isFinite(player.drawY) ? player.drawY : player.y;
          const bounds = entry.tile.bounds || { minX: 0, maxX: 2, minY: 0, maxY: 2 };

          // Hide stacked duplicates sitting directly underneath the active/top tile at the exact same (x,y)
          entry.holder.visible = isTopOnCell;
          if (!isTopOnCell) return;

          if (Math.hypot(gx, gy) < 5.0) {
            centerTileBoxes.push({
              minX: gx + bounds.minX,
              maxX: gx + bounds.maxX,
              minY: gy + bounds.minY,
              maxY: gy + bounds.maxY,
            });
          }

          // ALWAYS exact 1:1 Cartesian grid placement with EVERY corner locked onto exact integer grid intersections!
          const targetPos = toWorld(gx, gy, 0);
          entry.holder.position.set(targetPos.x, 0, targetPos.z);
          entry.tileWrap.scale.setScalar(1.0);
          entry.tileWrap.position.y = (player.motionLift || 0) + (isCurrent ? 0.008 : 0);

          // Expressive physically-accurate 3D mirror flip (0 -> 180 deg around exact mirror axis) or rotation spin!
          if (player.motion?.card?.type === 'pantulan') {
            const p = Math.min(1, (now - player.motion.startedAt) / Math.max(1, player.motion.duration));
            const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
            const flipAngle = player.motion.previewOnly
              ? Math.sin(p * Math.PI) * Math.PI * 0.65
              : eased * Math.PI;
            const axis = player.motion.card.axis;
            const mirrorVec =
              axis === 'x' || axis === 'yLine'
                ? WORLD_AXIS_X
                : axis === 'yx'
                  ? WORLD_AXIS_YX
                  : axis === 'ynx'
                    ? WORLD_AXIS_YNX
                    : WORLD_AXIS_Z;
            entry.tileWrap.quaternion.setFromAxisAngle(mirrorVec, flipAngle);
          } else if (player.motion?.mode === 'rotation') {
            entry.tileWrap.quaternion.setFromAxisAngle(WORLD_AXIS_Y, player.motionTransformRotation || 0);
          } else {
            entry.tileWrap.quaternion.identity();
          }

          entry.ring.visible = isCurrent;
          if (isCurrent) {
            const pulse = 1 + Math.sin(t * 4.5) * 0.14;
            entry.ring.scale.setScalar(pulse);
            entry.ringMat.opacity = 0.62 + Math.sin(t * 4.5) * 0.25;
          }

          // Place sleek compact player badge cleanly OUTSIDE the polygon's bottom edge so ZERO letters or corners are covered!
          const midX = (bounds.minX + bounds.maxX) * 0.5;
          entry.badge.sprite.position.set(
            midX,
            0.34 + (player.motionLift || 0),
            -(bounds.minY - 0.44)
          );
          const bH = isCurrent ? 0.34 : 0.25;
          entry.badge.sprite.scale.set(bH * (entry.badgeW / 46), bH, 1);
        });

        // Update Hover Live Sky-Blue Foam Image Preview Tile!
        if (game.hoverCoord && game.card && !game.animating && !game.gameOver && activePl) {
          hoverGroup.visible = true;
          hoverGroup.position.copy(toWorld(game.hoverCoord.x, game.hoverCoord.y, 0.025));
          const hp = 1 + Math.sin(t * 6) * 0.12;
          hoverRing.scale.setScalar(hp);

          const activeOrientKey = Array.isArray(activePl.orient) ? activePl.orient.join(',') : '1,0,0,1';
          const hoverTileSig = `${game.currentPlayer}:${game.card.type}:${game.card.page}:${activePl.x},${activePl.y}:${activeOrientKey}`;
          if (hoverTileSig !== lastHoverTileSig) {
            lastHoverTileSig = hoverTileSig;
            if (hoverTileObj) {
              hoverTileSlot.remove(hoverTileObj.group);
              hoverTileObj.dispose();
            }
            const imgRelVerts = getPreviewImageRelVerts(activePl, game.currentPlayer, game.card);
            hoverTileObj = buildFoamPolygonTile(imgRelVerts, {
              mode: 'image',
              playerColor: activePl.color,
              opacity: 0.64,
            });
            hoverTileSlot.add(hoverTileObj.group);
          }

          const hb = hoverTileObj?.bounds || { minX: 0, maxX: 2, minY: 0, maxY: 2 };
          if (Math.hypot(game.hoverCoord.x, game.hoverCoord.y) < 5.0) {
            centerTileBoxes.push({
              minX: game.hoverCoord.x + hb.minX,
              maxX: game.hoverCoord.x + hb.maxX,
              minY: game.hoverCoord.y + hb.minY,
              maxY: game.hoverCoord.y + hb.maxY,
            });
          }

          const hKey = `${game.hoverCoord.x},${game.hoverCoord.y}`;
          if (hKey !== lastHoverKey) {
            lastHoverKey = hKey;
            hoverGroup.remove(hoverBadge.sprite);
            hoverBadge.tex.dispose();
            hoverBadge.mat.dispose();
            hoverBadge = makeTextSprite(`A' (${game.hoverCoord.x}, ${game.hoverCoord.y})`, {
              bg: '#1e40af',
              border: '#ffffff',
              width: 190,
              height: 48,
              fontSize: 23,
              scaleY: 0.38,
            });
            hoverGroup.add(hoverBadge.sprite);
          }
          hoverBadge.sprite.position.set((hb.minX + hb.maxX) * 0.5, 0.46, -(hb.maxY + 0.44));
        } else {
          hoverGroup.visible = false;
        }

        // Update Selected Solid Sky-Blue Foam Image Tile!
        if (game.selected && activePl) {
          selectedGroup.visible = true;
          selectedGroup.position.copy(toWorld(game.selected.x, game.selected.y, 0.025));
          const sp = 1 + Math.sin(t * 4.5) * 0.14;
          selRing.scale.setScalar(sp);
          selTileSlot.position.y = 0.008;

          const activeOrientKey = Array.isArray(activePl.orient) ? activePl.orient.join(',') : '1,0,0,1';
          const selTileSig = `${game.currentPlayer}:${game.card?.type || 'none'}:${game.card?.page || 0}:${activePl.x},${activePl.y}:${activeOrientKey}`;
          if (selTileSig !== lastSelTileSig && !game.animating) {
            lastSelTileSig = selTileSig;
            if (selTileObj) {
              selTileSlot.remove(selTileObj.group);
              selTileObj.dispose();
            }
            const imgRelVerts = getPreviewImageRelVerts(activePl, game.currentPlayer, game.card);
            selTileObj = buildFoamPolygonTile(imgRelVerts, {
              mode: 'image',
              playerColor: activePl.color,
              opacity: 0.94,
            });
            selTileSlot.add(selTileObj.group);
          }

          const sb = selTileObj?.bounds || { minX: 0, maxX: 2, minY: 0, maxY: 2 };
          if (Math.hypot(game.selected.x, game.selected.y) < 5.0) {
            centerTileBoxes.push({
              minX: game.selected.x + sb.minX,
              maxX: game.selected.x + sb.maxX,
              minY: game.selected.y + sb.minY,
              maxY: game.selected.y + sb.maxY,
            });
          }

          const sKey = `${game.selected.x},${game.selected.y}:${langRef.current}`;
          if (sKey !== lastSelectedKey) {
            lastSelectedKey = sKey;
            selectedGroup.remove(selBadge.sprite);
            selBadge.tex.dispose();
            selBadge.mat.dispose();
            const prefix = langRef.current === 'en' ? "Image A'" : "Imej A'";
            selBadge = makeTextSprite(`${prefix}: (${game.selected.x}, ${game.selected.y})`, {
              bg: '#1e3a8a',
              border: '#93c5fd',
              width: 268,
              height: 52,
              fontSize: 22,
              scaleY: 0.42,
            });
            selectedGroup.add(selBadge.sprite);
          }
          selBadge.sprite.position.set((sb.minX + sb.maxX) * 0.5, 0.52, -(sb.maxY + 0.48));
        } else {
          selectedGroup.visible = false;
        }

        // Bukit Kristal ALWAYS stays 100% DEAD-CENTER at (0, 0) at full majestic scale!
        // When any white/blue polygon tile sits on the central grid, Bukit Kristal gently becomes smoky translucent X-ray
        // so you can STILL admire the full dead-center mountain AND read every corner (A, B, C...) & grid intersection clearly!
        const centerOccupied = spotOverlapsAnyTile(0, 0.16, 1.52, centerTileBoxes);
        const targetOpacity = centerOccupied
          ? (viewModeRef.current === '2d' ? 0.22 : (game.card ? 0.34 : 0.48))
          : 1.0;

        hill.peakGroup.visible = true;
        hill.peakGroup.position.set(0, 0, -0.16);
        hill.peakGroup.scale.setScalar(1.0);

        const nextOp = !volcanoStateInit
          ? targetOpacity
          : lerp(hill.massifMat.opacity, targetOpacity, 0.15);
        volcanoStateInit = true;

        const isGhost = nextOp < 0.96;
        if (hill.massifMat.transparent !== isGhost) {
          hill.massifMat.transparent = isGhost;
          hill.massifMat.depthWrite = !isGhost;
          hill.massifMat.needsUpdate = true;
          hill.massifMesh.castShadow = !isGhost;
        }
        hill.massifMat.opacity = nextOp;

        const medOp = isGhost ? Math.max(0.52, nextOp + 0.24) : 1.0;
        if (hill.radMat.transparent !== isGhost) {
          hill.radMat.transparent = isGhost;
          hill.radMat.depthWrite = !isGhost;
          hill.radMat.needsUpdate = true;
          hill.coinRimMat.transparent = isGhost;
          hill.coinRimMat.depthWrite = !isGhost;
          hill.coinRimMat.needsUpdate = true;
        }
        hill.radMat.opacity = medOp;
        hill.coinRimMat.opacity = medOp;

        // Rebuild transformation guide overlays only when state changes
        rebuildMathGuides(game);

        // Update Rich 3D Multi-Particle Effect Bursts (spinning gold coin fountain, fiery bomb blast, landing dust)
        game.effects = (game.effects || []).filter((ef) => performance.now() - ef.startedAt < 1050);
        const activeEffIds = new Set();
        game.effects.forEach((ef, idx) => {
          const eid = ef.id || `${ef.type}-${ef.startedAt}-${idx}`;
          ef.id = eid;
          activeEffIds.add(eid);
          const age = Math.min(1, (performance.now() - ef.startedAt) / 1050);
          let entry = activeEffectMeshes.get(eid);
          if (!entry) {
            const grp = new THREE.Group();
            grp.position.copy(toWorld(ef.x, ef.y, 0.16));

            const efColor = ef.type === 'boom' ? '#ef4444' : ef.type === 'coin' ? '#facc15' : ef.type === 'wrong' ? '#dc2626' : (ef.color || '#f5d08a');
            const ringMat = new THREE.MeshBasicMaterial({ color: efColor, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false });
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.56, 24), ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.renderOrder = 26;
            grp.add(ring);

            const particles = [];
            if (ef.type === 'coin') {
              const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 10);
              coinGeo.rotateX(Math.PI / 2);
              const coinMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 2.2, toneMapped: false, metalness: 0.8, roughness: 0.2 });
              for (let c = 0; c < 10; c++) {
                const a = (c / 10) * Math.PI * 2;
                const sp = 0.65 + (c % 3) * 0.35;
                const m = new THREE.Mesh(coinGeo, coinMat);
                m.userData = { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 2.6 + (c % 3) * 0.7 };
                grp.add(m);
                particles.push(m);
              }
            } else if (ef.type === 'boom') {
              const blastGeo = new THREE.DodecahedronGeometry(0.18, 0);
              for (let b = 0; b < 14; b++) {
                const a = (b / 14) * Math.PI * 2;
                const sp = 1.1 + (b % 3) * 0.65;
                const hot = b % 2 === 0;
                const bMat = new THREE.MeshBasicMaterial({
                  color: hot ? new THREE.Color(3.2, 1.1, 0.2) : '#27272a',
                  toneMapped: !hot,
                  transparent: true,
                  opacity: 0.95,
                });
                const m = new THREE.Mesh(blastGeo, bMat);
                m.userData = { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 2.2 + (b % 4) * 0.55 };
                grp.add(m);
                particles.push(m);
              }
            }

            effectsGroup.add(grp);
            entry = { grp, ring, ringMat, particles };
            activeEffectMeshes.set(eid, entry);
          }

          const grow = ef.type === 'boom' ? 1 + age * 4.8 : ef.type === 'coin' ? 1 + age * 2.5 : 1 + age * 1.9;
          entry.ring.scale.setScalar(grow);
          entry.ringMat.opacity = 1 - age;

          entry.particles.forEach((p) => {
            const gravity = 4.6;
            p.position.set(
              p.userData.vx * age,
              Math.max(0.05, p.userData.vy * age - 0.5 * gravity * age * age),
              p.userData.vz * age
            );
            p.rotation.y += 0.25;
            p.rotation.x += 0.14;
            p.scale.setScalar(Math.max(0.01, 1 - age * 0.85));
          });
        });
        for (const [eid, entry] of activeEffectMeshes.entries()) {
          if (!activeEffIds.has(eid)) {
            effectsGroup.remove(entry.grp);
            entry.grp.traverse((n) => {
              if (n.geometry) n.geometry.dispose();
              if (n.material) n.material.dispose();
            });
            activeEffectMeshes.delete(eid);
          }
        }

        drawMinimap(game);
      }

      composer.render();
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);
      controls.dispose();
      composer.dispose();
      bloomRenderTarget.dispose();
      envRT.dispose();
      boardTex.dispose();
      seaChartTex.dispose();
      skyTex.dispose();
      seabedTex.dispose();
      ocean.animated.reefCaustics?.dispose?.();
      hoverTileObj?.dispose?.();
      selTileObj?.dispose?.();
      pawnMap.forEach((entry) => entry.tile?.dispose?.());
      pawnMap.clear();
      clearGroup(guideGroup);
      clearGroup(trailsGroup);
      clearGroup(effectsGroup);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            m.map?.dispose?.();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, [resetTrigger, items, gameRef, miniMapRef]);

  return <div ref={containerRef} className="rrg-three-host" />;
});

export default RRGTabletopBoard;
