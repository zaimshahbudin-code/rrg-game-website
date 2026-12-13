import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  BOARD_HALF_SIZE,
  ISLAND_COAST,
  LAGOON_POLY,
  FARM_POND_POLY,
  VILLAGE_HOUSES,
  BOARD_TREES,
  RESCUE_RAFTS,
  STREET_LAMPS,
  sampleClosedCurve,
  pointInPolygon,
} from './boardData';
import {
  createRadiationMedallionTexture,
  createGlowPoolTexture,
  createBuildingSignTexture,
  createMoneyBagLabelTexture,
  createDieFaceTexture,
  createRrgPlaqueTexture,
  createSafeZoneDecalTexture,
  createWaterNormalMap,
  createOrganicBumpMap,
  createContactShadowTexture,
  createMiniatureMaterialTexture,
  createPalmFrondTexture,
  createPalmBarkTexture,
  createFoliageClusterTexture,
  createBoatWakeTexture,
  createHolsteinCoatTexture,
  createWaterfallStreamTexture,
  createSoftRippleTexture,
  createRoofShingleTexture,
  createStripedAwningTexture,
  createHardwoodBarkTexture,
  createLeafSprayTexture,
  createGrassTuftTexture,
  createNaturalCliffRockTexture,
  createNaturalCliffBumpMap,
  createSunGlintTexture,
  createWaterCausticsTexture,
  createKoiPatternTexture,
  createTilledSoilTexture,
} from './boardTexture';

// Shared lazily-created procedural PBR textures for tactile diorama realism
let sharedPbr = null;
export function getSharedPbrTextures() {
  if (!sharedPbr) {
    sharedPbr = {
      waterNormal: createWaterNormalMap(256),
      waterCaustics: createWaterCausticsTexture(),
      sunGlint: createSunGlintTexture('rgba(205, 250, 255, 0.58)'),
      goldGlint: createSunGlintTexture('rgba(255, 224, 110, 0.72)'),
      purpleGlint: createSunGlintTexture('rgba(220, 175, 255, 0.72)'),
      tilledSoil: createTilledSoilTexture(),
      rockBump: createOrganicBumpMap('rock', 256),
      mossBump: createOrganicBumpMap('moss', 256),
      cliffRock: createNaturalCliffRockTexture(),
      cliffBump: createNaturalCliffBumpMap(),
      contactShadow: createContactShadowTexture(),
      barnWood: createMiniatureMaterialTexture('barn'),
      brick: createMiniatureMaterialTexture('brick'),
      wood: createMiniatureMaterialTexture('wood'),
      pinkPlaster: createMiniatureMaterialTexture('pink'),
      palmFrond: createPalmFrondTexture(),
      palmBark: createPalmBarkTexture(),
      hardwoodBark: createHardwoodBarkTexture(),
      foliageCluster: createFoliageClusterTexture(),
      leafSpray: createLeafSprayTexture(),
      grassTuft: createGrassTuftTexture(),
      boatWake: createBoatWakeTexture(),
    };
  }
  return sharedPbr;
}

// Helper: Cartesian (gx, gy) -> Three.js world (x = gx, y = elevation, z = -gy)
export function toWorld(gx, gy, wy = 0) {
  return new THREE.Vector3(gx, wy, -gy);
}

function addContactShadow(parent, radiusX, radiusZ = radiusX, opacity = 0.72, y = 0.018) {
  const { contactShadow } = getSharedPbrTextures();
  const mat = new THREE.MeshBasicMaterial({
    map: contactShadow,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}

function enableShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const isSoftOverlay =
        Boolean(child.userData?.noShadow) ||
        mats.some((m) => m && m.transparent && !m.alphaTest && m.depthWrite === false);
      child.castShadow = isSoftOverlay ? false : cast;
      child.receiveShadow = isSoftOverlay ? false : receive;
    }
  });
  return obj;
}

// Smooth, plush, organically sculpted foliage sphere with vertical sunlit-to-shaded vertex coloring
function createSmoothFoliageGeo(
  radius = 0.45,
  seed = 1.0,
  bottomHex = '#23521e',
  midHex = '#4b912f',
  topHex = '#8ecf4d',
  widthSegs = 24,
  heightSegs = 18
) {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBottom = new THREE.Color(bottomHex);
  const cMid = new THREE.Color(midHex);
  const cTop = new THREE.Color(topHex);
  const cOut = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;

    // Gentle continuous organic pillowing (zero jagged spikes!)
    const wave =
      Math.sin(nx * 3.1 + seed) * Math.cos(ny * 2.9 - seed * 0.7) * Math.sin(nz * 3.3 + seed * 1.4) * 0.085 +
      Math.cos(nx * 5.2 - nz * 4.7 + seed * 2.1) * 0.032;
    const r = radius * (1 + wave);
    // Slightly fuller horizontal canopy cushion profile
    pos.setXYZ(i, nx * r * 1.04, ny * r * 0.94, nz * r * 1.04);

    // Rich sunlit vertical gradient + subtle warm top-left key-light boost
    const sunBias = THREE.MathUtils.clamp((ny * 0.85 - nx * 0.16 + nz * 0.1 + 1) * 0.5 + wave * 0.45, 0, 1);
    if (sunBias < 0.48) {
      cOut.lerpColors(cBottom, cMid, sunBias / 0.48);
    } else {
      cOut.lerpColors(cMid, cTop, (sunBias - 0.48) / 0.52);
    }
    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Ghibli/Pixar-style multi-bough cupped alpha-cutout leaf-spray canopy geometry with smooth radial vertex normals!
// Merges ~24-56 gently domed 3x3 foliage spray cards into ONE fast BufferGeometry with seamless volumetric lighting.
function createLeafyCanopyGeo(
  boughs,
  seed = 1.0,
  bottomHex = '#1d4d1a',
  midHex = '#48992d',
  topHex = '#a6e550'
) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const cBottom = new THREE.Color(bottomHex);
  const cMid = new THREE.Color(midHex);
  const cTop = new THREE.Color(topHex);
  const cOut = new THREE.Color();

  // Compute crown bounding center & vertical span for continuous canopy-wide sunlit-to-shaded lighting
  const crownCenter = new THREE.Vector3();
  let weightSum = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  boughs.forEach((b) => {
    const w = b.r || 0.3;
    crownCenter.x += b.cx * w;
    crownCenter.y += b.cy * w;
    crownCenter.z += b.cz * w;
    weightSum += w;
    minY = Math.min(minY, b.cy - w * 1.15);
    maxY = Math.max(maxY, b.cy + w * 1.15);
  });
  if (weightSum > 0) crownCenter.divideScalar(weightSum);
  const spanY = Math.max(0.25, maxY - minY);

  const rand = (n) => (((Math.sin(n * 127.1 + seed * 311.7) * 43758.5453) % 1) + 1) % 1;
  const GA = Math.PI * (3 - Math.sqrt(5));
  const UP_Y = new THREE.Vector3(0, 1, 0);
  const UP_X = new THREE.Vector3(1, 0, 0);
  const pCenter = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const cardN = new THREE.Vector3();
  const T0 = new THREE.Vector3();
  const B0 = new THREE.Vector3();
  const T = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vPos = new THREE.Vector3();
  const radialN = new THREE.Vector3();

  let seq = 1;
  boughs.forEach((b, bIdx) => {
    const cards = b.cards || 8;
    const r = b.r || 0.3;
    for (let k = 0; k < cards; k++) {
      const s = seq++ * 13.7 + bIdx * 5.1;
      const frac = cards === 1 ? 0.5 : k / (cards - 1);
      // Drape lush leaves over crown apex, full rounded sides & lower leafy skirt
      const cosPhi = THREE.MathUtils.lerp(0.94, -0.48, frac);
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      const theta = k * GA + bIdx * 1.95 + seed * 2.3;

      dir.set(sinPhi * Math.cos(theta), cosPhi, sinPhi * Math.sin(theta)).normalize();
      const layerMul = 0.72 + (k % 3) * 0.14 + (rand(s + 1) - 0.5) * 0.08;
      pCenter.set(
        b.cx + dir.x * r * layerMul * 1.06,
        b.cy + dir.y * r * layerMul * 0.88,
        b.cz + dir.z * r * layerMul * 1.06
      );

      // Gentle organic wind-tousled tilt while staying outward-facing
      cardN
        .copy(dir)
        .add(
          new THREE.Vector3(
            (rand(s + 2) - 0.5) * 0.30,
            (rand(s + 3) - 0.5) * 0.22,
            (rand(s + 4) - 0.5) * 0.30
          )
        )
        .normalize();

      const refUp = Math.abs(cardN.y) < 0.9 ? UP_Y : UP_X;
      T0.crossVectors(refUp, cardN).normalize();
      B0.crossVectors(cardN, T0).normalize();
      const roll = rand(s + 5) * Math.PI * 2;
      const cr = Math.cos(roll);
      const sr = Math.sin(roll);
      T.copy(T0).multiplyScalar(cr).addScaledVector(B0, sr);
      B.copy(B0).multiplyScalar(cr).addScaledVector(T0, -sr);

      const sz = (b.cardScale || r * 1.56) * (0.88 + rand(s + 6) * 0.26);
      const cardJitter = (rand(s + 7) - 0.5) * 0.11;
      const depthAO = layerMul < 0.82 ? -0.14 : layerMul > 0.94 ? 0.06 : 0.0;

      const baseV = positions.length / 3;
      // Gently cupped 3x3 grid card (bulges softly outward so leaf tufts read lush from every angle!)
      for (let iv = 0; iv <= 2; iv++) {
        const vNorm = iv * 0.5;
        const v = vNorm - 0.5;
        for (let iu = 0; iu <= 2; iu++) {
          const uNorm = iu * 0.5;
          const u = uNorm - 0.5;
          const cup = sz * 0.17 * (1 - 2.0 * (u * u + v * v));

          vPos
            .copy(pCenter)
            .addScaledVector(T, u * sz)
            .addScaledVector(B, v * sz)
            .addScaledVector(cardN, cup);

          positions.push(vPos.x, vPos.y, vPos.z);
          uvs.push(uNorm, vNorm);

          // Transferred smooth radial spherical normal -> studio sunlight wraps across crown with zero card seams!
          radialN.copy(vPos).sub(crownCenter).normalize();
          radialN.multiplyScalar(0.72).addScaledVector(dir, 0.28);
          radialN.y += 0.26;
          radialN.normalize();
          if (radialN.dot(cardN) < 0.18) {
            radialN.addScaledVector(cardN, 0.45).normalize();
          }
          normals.push(radialN.x, radialN.y, radialN.z);

          // Volumetric sunlit-top + AO-shaded-interior vertex color
          const hNorm = THREE.MathUtils.clamp((vPos.y - minY) / spanY, 0, 1);
          const sunDot = THREE.MathUtils.clamp((radialN.y * 0.62 - radialN.x * 0.16 + radialN.z * 0.14 + 0.56) * 0.72, 0, 1);
          const shade = THREE.MathUtils.clamp(hNorm * 0.52 + sunDot * 0.48 + depthAO + cardJitter, 0, 1);
          if (shade < 0.48) {
            cOut.lerpColors(cBottom, cMid, shade / 0.48);
          } else {
            cOut.lerpColors(cMid, cTop, (shade - 0.48) / 0.52);
          }
          colors.push(cOut.r, cOut.g, cOut.b);
        }
      }

      for (let iv = 0; iv < 2; iv++) {
        for (let iu = 0; iu < 2; iu++) {
          const a = baseV + iv * 3 + iu;
          const bV = baseV + iv * 3 + (iu + 1);
          const c = baseV + (iv + 1) * 3 + (iu + 1);
          const d = baseV + (iv + 1) * 3 + iu;
          indices.push(a, bV, c, a, c, d);
        }
      }
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

// 3 crossed gently arched grass blade cards merged into 1 single lightweight BufferGeometry for tree root tufts!
function createGrassTuftGeo(width = 0.44, height = 0.27) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let p = 0; p < 3; p++) {
    const rotY = (p / 3) * Math.PI + 0.25;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const baseV = positions.length / 3;

    for (let iv = 0; iv <= 2; iv++) {
      const vNorm = iv * 0.5;
      for (let iu = 0; iu <= 2; iu++) {
        const uNorm = iu * 0.5;
        const lx = (uNorm - 0.5) * width;
        const ly = vNorm * height;
        const lz = vNorm * vNorm * width * 0.14;
        const wx = lx * cosY + lz * sinY;
        const wz = -lx * sinY + lz * cosY;
        positions.push(wx, ly, wz);
        // Upward-softened normal so crossing blades shade warmly & evenly
        const nx = sinY * 0.35;
        const nz = cosY * 0.35;
        const nl = Math.hypot(nx, 0.94, nz);
        normals.push(nx / nl, 0.94 / nl, nz / nl);
        uvs.push(uNorm, vNorm);
      }
    }

    for (let iv = 0; iv < 2; iv++) {
      for (let iu = 0; iu < 2; iu++) {
        const a = baseV + iv * 3 + iu;
        const b = baseV + iv * 3 + (iu + 1);
        const c = baseV + (iv + 1) * 3 + (iu + 1);
        const d = baseV + (iv + 1) * 3 + iu;
        indices.push(a, b, c, a, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// Unified sculpted terraced limestone/granite horseshoe waterfall canyon massif (replaces balloon rock spheres!)
function createWaterfallCliffGeo() {
  const RINGS = 32;
  const SEGS = 84;
  const CX = -0.05;
  const CZ = -0.34;

  const smoothstep = (e0, e1, v) => {
    const t = THREE.MathUtils.clamp((v - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const lobe = (x, z, px, pz, rx, rz, h) => {
    const dx = (x - px) / rx;
    const dz = (z - pz) / rz;
    return h * Math.exp(-(dx * dx + dz * dz));
  };

  const positions = [];
  const uvs = [];
  const indices = [];
  const metaGorge = [];
  const metaCrevice = [];

  for (let i = 0; i <= RINGS; i++) {
    const rFrac = i / RINGS;
    for (let j = 0; j <= SEGS; j++) {
      const uTheta = j / SEGS;
      const theta = uTheta * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Organic horseshoe canyon footprint wrapping around the front turquoise plunge cove (+Z)
      const frontCove = Math.pow(Math.max(0, sinT), 2.4) * Math.exp(-Math.pow(cosT / 0.52, 2));
      const sideArms = Math.exp(-Math.pow((sinT - 0.52) / 0.42, 2)) * (0.34 + 0.14 * Math.cos(theta * 2));
      const organicRim = Math.sin(theta * 3 + 0.4) * 0.11 + Math.cos(theta * 5 - 0.8) * 0.065;
      const rOuter = 1.98 + sideArms + organicRim - frontCove * 1.12;

      let r = rFrac * rOuter;
      let x = CX + cosT * r;
      let z = CZ + sinT * r;

      // Sculpt 7 terraced geological canyon cliff bastions framing the open central spillway gorge
      const h1 = lobe(x, z, -0.06, -1.06, 1.08, 0.72, 2.26); // Tall rear headwall behind upper spring
      const h2 = lobe(x, z, -1.06, -0.42, 0.84, 0.80, 2.02); // Left gorge cliff bastion
      const h3 = lobe(x, z, 1.00, -0.38, 0.84, 0.80, 1.96);  // Right gorge cliff bastion
      const h4 = lobe(x, z, -1.56, 0.34, 0.66, 0.70, 1.16);  // Left lower terraced arm
      const h5 = lobe(x, z, 1.50, 0.40, 0.66, 0.70, 1.12);   // Right lower terraced arm
      const h6 = lobe(x, z, -1.32, -0.96, 0.76, 0.68, 1.56); // Rear-left shoulder
      const h7 = lobe(x, z, 1.28, -0.92, 0.76, 0.68, 1.50);  // Rear-right shoulder

      // Soft smooth-maximum combines rock bastions into natural terraced cliff shoulders (never lumpy spheres!)
      const rawHeights = [h1, h2, h3, h4, h5, h6, h7];
      let sumExp = 0;
      const K = 3.2;
      for (let k = 0; k < rawHeights.length; k++) sumExp += Math.exp(rawHeights[k] * K);
      let h = Math.log(sumExp) / K - 0.12;
      h = Math.max(0, h);

      // Carve central vertical limestone waterfall gorge spillway & upper mountain spring trough!
      const gorgeDist = Math.abs(x + 0.08);
      const latMask = smoothstep(0.76, 0.24, gorgeDist);
      const zMask = smoothstep(-0.98, -0.58, z);
      const gorgeMask = latMask * zMask;
      if (gorgeMask > 0.001) {
        // Upper spring sits recessed behind z=-0.34; waterfall drops steeply down a 2-step rock cliff face
        let spillFloor;
        if (z < -0.36) {
          spillFloor = 1.62 + smoothstep(-0.78, -0.36, z) * 0.08;
        } else {
          const dropT = THREE.MathUtils.clamp((z + 0.36) / 0.86, 0, 1);
          const midLedge = Math.exp(-Math.pow((dropT - 0.48) / 0.14, 2)) * 0.22;
          spillFloor = 1.70 * (1 - Math.pow(dropT, 1.22)) + midLedge;
        }
        h = THREE.MathUtils.lerp(h, Math.min(h, spillFloor), gorgeMask * 0.94);
      }

      // Chiseled horizontal sedimentary rock strata ledges + angular ridged granite buttresses!
      const ridge1 = 1 - Math.abs(Math.sin(x * 3.3 + z * 2.2 + 0.5));
      const ridge2 = 1 - Math.abs(Math.cos(x * 5.6 - z * 4.5 + 1.4));
      const strata = Math.sin(h * 7.6 + Math.sin(x * 1.8 + z * 1.6) * 0.55);
      const edgeFade = 1 - smoothstep(0.78, 1.0, rFrac);
      const heightFade = smoothstep(0.08, 0.52, h);

      h += strata * 0.058 * edgeFade * heightFade;
      h += (ridge1 * 0.11 + ridge2 * 0.055 - 0.075) * edgeFade * heightFade;

      // Subtle horizontal overhang/ledge step along radial faces for tactile layered rock silhouette
      const radialStep = strata * 0.032 * edgeFade * heightFade * (1 - gorgeMask * 0.6);
      x += cosT * radialStep;
      z += sinT * radialStep;

      // Seat outer base skirt cleanly flush at y = 0 on the board!
      const baseMask = Math.pow(Math.max(0, 1 - Math.pow(rFrac, 4.2)), 0.72);
      const y = Math.max(0, h * baseMask);

      positions.push(x, y, z);
      // Cylindrical + elevation-aligned rock strata UVs (horizontal rock strata follow contour lines!)
      uvs.push(uTheta * 4.2 + Math.sin(theta) * 0.12, y * 0.72 + rFrac * 0.18);
      metaGorge.push(gorgeMask);
      metaCrevice.push(ridge1 * 0.65 + ridge2 * 0.35);
    }
  }

  // Verified outward (+Y) triangle winding for polar (r, theta) grid
  const row = SEGS + 1;
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SEGS; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Geological slope-based vertex colors: damp dark base -> weathered layered granite cliffs -> mossy flat ledges!
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const colors = new Float32Array(posAttr.count * 3);
  const cWetBase = new THREE.Color('#47535c');
  const cCrevice = new THREE.Color('#5a5f64');
  const cCliff = new THREE.Color('#aba69d');
  const cSunRock = new THREE.Color('#cfc8bc');
  const cMoss = new THREE.Color('#6a9844');
  const cMossSun = new THREE.Color('#8ec255');
  const cOut = new THREE.Color();
  const cTemp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const py = posAttr.getY(i);
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const gorge = metaGorge[i];
    const ridge = metaCrevice[i];

    // Base granite stone variation (darker in crevices, warm sunlit limestone on jutting ribs)
    const rockLit = THREE.MathUtils.clamp(ridge * 0.72 + (-nx * 0.18 + ny * 0.28 + 0.25), 0, 1);
    if (rockLit < 0.5) {
      cOut.lerpColors(cCrevice, cCliff, rockLit * 2);
    } else {
      cOut.lerpColors(cCliff, cSunRock, (rockLit - 0.5) * 2);
    }

    // Damp cool wet granite near plunge pool waterline & inside rushing waterfall gorge
    const wetAmt = Math.max(
      1 - smoothstep(0.08, 0.48, py),
      gorge * 0.78
    );
    cOut.lerp(cWetBase, wetAmt * 0.72);

    // Natural woodland moss growing organically ONLY on flat sunlit upper rock shelves (away from spillway!)
    const mossAmt =
      smoothstep(0.60, 0.84, ny) *
      smoothstep(0.32, 0.88, py) *
      (1 - gorge * 0.92);
    if (mossAmt > 0.01) {
      cTemp.lerpColors(cMoss, cMossSun, THREE.MathUtils.clamp((py - 0.5) / 1.8, 0, 1));
      cOut.lerp(cTemp, mossAmt * 0.86);
    }

    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

// Chiseled angular-beveled natural river boulder (multi-plane fracture sculpting — ZERO shiny plastic spheres!)
function createChiseledBoulderGeo(radius = 1.0, seed = 1.0) {
  const geo = new THREE.SphereGeometry(radius, 20, 14);
  const pos = geo.attributes.position;
  const rand = (n) => (((Math.sin(n * 127.1 + seed * 311.7) * 43758.5453) % 1) + 1) % 1;

  // 9 deterministic geological cleavage planes chiseling flat weathered stone facets with soft beveled edges
  const planes = [];
  for (let p = 0; p < 9; p++) {
    const theta = rand(p * 3 + 1) * Math.PI * 2;
    const y = (rand(p * 3 + 2) - 0.42) * 1.65;
    const rHoriz = Math.sqrt(Math.max(0.05, 1 - Math.min(0.95, y * y)));
    const pn = new THREE.Vector3(Math.cos(theta) * rHoriz, y, Math.sin(theta) * rHoriz).normalize();
    const pd = radius * (0.64 + rand(p * 3 + 3) * 0.24);
    planes.push({ pn, pd });
  }

  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    for (let p = 0; p < planes.length; p++) {
      const { pn, pd } = planes[p];
      const excess = v.dot(pn) - pd;
      if (excess > 0) {
        v.addScaledVector(pn, -excess * 0.74);
      }
    }
    const grit = Math.sin(v.x * 6.5 + seed) * Math.cos(v.z * 6.1 - seed) * 0.035 * radius;
    v.multiplyScalar(1 + grit);
    // Flatten underside naturally so boulders sit solidly in the riverbed/shoreline
    if (v.y < -radius * 0.22) v.y *= 0.56;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cDark = new THREE.Color('#4a545c');
  const cMid = new THREE.Color('#97948b');
  const cTop = new THREE.Color('#7f9470');
  const cOut = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const h = THREE.MathUtils.clamp((pos.getY(i) / radius + 0.8) * 0.62, 0, 1);
    cOut.lerpColors(cDark, cMid, h);
    if (ny > 0.62) {
      cOut.lerp(cTop, (ny - 0.62) / 0.38 * 0.45);
    }
    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

// Smooth gravity-parabola curved 3D waterfall cascade sheet (pours gracefully over cliff lip into pool!)
function createWaterfallCascadeGeo(topWidth = 0.82, botWidth = 1.24, height = 1.96, forwardDrop = 0.98, segY = 22, segX = 14) {
  const geo = new THREE.BufferGeometry();
  const verts = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segY; i++) {
    const t = i / segY; // 0 = top crest, 1 = plunge pool splash
    const y = height * (1 - Math.pow(t, 1.52));
    const zBase = forwardDrop * Math.pow(t, 0.72);
    const halfW = (topWidth + (botWidth - topWidth) * Math.pow(t, 0.88)) * 0.5;

    for (let j = 0; j <= segX; j++) {
      const uNorm = j / segX;
      const u = uNorm * 2 - 1;
      const x = u * halfW;
      // Soft convex curtain bulge so the waterfall looks full & rounded from every camera angle
      const bulge = (1 - u * u) * (0.14 + t * 0.06);
      const ripple = Math.sin(u * Math.PI * 2.5 + t * 4.5) * 0.015;
      verts.push(x, y, zBase + bulge + ripple);
      uvs.push(uNorm, 1 - t);
    }
  }

  const row = segX + 1;
  for (let i = 0; i < segY; i++) {
    for (let j = 0; j < segX; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Smoothly arched, V-folded 3D tropical palm / fern frond ribbon mapped to feathered leaf alpha texture
function createArchedPalmFrondGeo(length = 1.08, width = 0.52, archHeight = 0.28, droop = 0.48, lenSegs = 14, widSegs = 4) {
  const geo = new THREE.BufferGeometry();
  const verts = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= lenSegs; i++) {
    const t = i / lenSegs; // 0 = trunk attachment, 1 = graceful drooping tip
    const x = t * length;
    // Smooth parabolic rise & natural gravity arch droop
    const yBase = Math.sin(t * Math.PI * 0.78) * archHeight - t * t * droop;
    const widthScale = 0.65 + Math.sin(t * Math.PI * 0.85) * 0.42;

    for (let j = 0; j <= widSegs; j++) {
      const u = (j / widSegs) * 2 - 1; // -1 .. +1 across leaflet span
      const z = u * (width * 0.5) * widthScale;
      // Gentle botanical V-fold drooping softly from central spine (rachis)
      const vFold = -Math.abs(u) * (0.068 * (1 - t * 0.42)) - u * u * 0.025;
      verts.push(x, yBase + vFold, z);
      // CanvasTexture flipY=true: v=0 is canvas bottom (frond base), v=1 is canvas top (frond tip)
      uvs.push(j / widSegs, t);
    }
  }

  const row = widSegs + 1;
  for (let i = 0; i < lenSegs; i++) {
    for (let j = 0; j < widSegs; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Smooth high-segment tapering curved trunk with subtle organic root flare
function createTaperedCurvedTrunkGeo(points, baseRadius = 0.095, topRadius = 0.042, tubularSegs = 18, radialSegs = 12) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const verts = [];
  const uvs = [];
  const indices = [];
  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    const flare = 1 + Math.pow(Math.max(0, 1 - t / 0.22), 2) * 0.44;
    const r = (baseRadius + (topRadius - baseRadius) * Math.pow(t, 0.78)) * flare;

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const vx = P.x + r * (cosT * N.x + sinT * B.x);
      const vy = P.y + r * (cosT * N.y + sinT * B.y);
      const vz = P.z + r * (cosT * N.z + sinT * B.z);
      verts.push(vx, vy, vz);
      uvs.push(u, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      // Outward-facing CCW winding: (dP/dtheta) x (+T) = +radial
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Parametric silky-smooth 3D sculpted V-hull ship/yacht geometry (bow faces +X, stern at -X)
function createSculptedHullGeo({
  length = 2.6,
  halfBeam = 0.46,
  depth = 0.38,
  bowRise = 0.14,
  sternTaper = 0.82,
  bowPower = 1.65,
  lenSegs = 28,
  crossSegs = 16,
} = {}) {
  const halfL = length * 0.5;
  const verts = [];
  const uvs = [];
  const indices = [];

  const getHalfWidth = (s) => {
    // Graceful maritime planform: slightly tapered stern -> full midships -> sleek pointed bow
    if (s <= 0.42) {
      const k = s / 0.42;
      return halfBeam * (sternTaper + (1 - sternTaper) * Math.sin(k * Math.PI * 0.5));
    }
    const k = (s - 0.42) / 0.58;
    return halfBeam * Math.pow(Math.max(0, 1 - Math.pow(k, bowPower)), 0.78);
  };

  const getDeckY = (s) => depth + bowRise * Math.pow(s, 2.3) - 0.03 * Math.sin(s * Math.PI);
  const getKeelY = (s) => {
    if (s <= 0.68) return 0.0;
    const k = (s - 0.68) / 0.32;
    return Math.pow(k, 2.1) * (depth + bowRise * 0.72);
  };

  // 1. Outer smooth curved hull skin
  for (let i = 0; i <= lenSegs; i++) {
    const s = i / lenSegs;
    const x = -halfL + s * length;
    const hw = getHalfWidth(s);
    const dy = getDeckY(s);
    const ky = getKeelY(s);

    for (let j = 0; j <= crossSegs; j++) {
      const u = (j / crossSegs) * 2 - 1; // -1 = port gunwale, 0 = keel, +1 = starboard gunwale
      const absU = Math.abs(u);
      const signU = u < 0 ? -1 : u > 0 ? 1 : 0;
      const z = signU * hw * Math.pow(absU, 0.7);
      const y = ky + (dy - ky) * Math.pow(absU, 1.48);
      verts.push(x, y, z);
      uvs.push(s, j / crossSegs);
    }
  }

  const row = crossSegs + 1;
  for (let i = 0; i < lenSegs; i++) {
    for (let j = 0; j < crossSegs; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      // Outward-facing normals across bottom keel, port & starboard walls
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // 2. Subtle recessed interior hull sub-deck (so fitted teak deckGeo sits cleanly inside raised gunwale rims!)
  const deckBase = verts.length / 3;
  for (let i = 0; i <= lenSegs; i++) {
    const s = i / lenSegs;
    const x = -halfL + s * length;
    const hw = getHalfWidth(s);
    const dy = getDeckY(s);
    verts.push(x, dy, -hw);
    uvs.push(s, 0);
    verts.push(x, dy - 0.015, 0);
    uvs.push(s, 0.5);
    verts.push(x, dy, hw);
    uvs.push(s, 1);
  }
  for (let i = 0; i < lenSegs; i++) {
    const l0 = deckBase + i * 3;
    const m0 = l0 + 1;
    const r0 = l0 + 2;
    const l1 = l0 + 3;
    const m1 = l0 + 4;
    const r1 = l0 + 5;
    // Outward +Y upward sub-deck faces
    indices.push(l0, m0, l1, l1, m0, m1);
    indices.push(m0, r0, m1, m1, r0, r1);
  }

  // 3. Clean closed stern transom cap (outward -X)
  const sternBase = verts.length / 3;
  const hw0 = getHalfWidth(0);
  const dy0 = getDeckY(0);
  verts.push(-halfL, dy0 * 0.62, 0);
  uvs.push(0.5, 0.5);
  for (let j = 0; j <= crossSegs; j++) {
    const u = (j / crossSegs) * 2 - 1;
    const absU = Math.abs(u);
    const signU = u < 0 ? -1 : u > 0 ? 1 : 0;
    verts.push(-halfL, dy0 * Math.pow(absU, 1.48), signU * hw0 * Math.pow(absU, 0.7));
    uvs.push(j / crossSegs, 0);
  }
  for (let j = 0; j < crossSegs; j++) {
    indices.push(sternBase, sternBase + 1 + j, sternBase + 2 + j);
  }
  // Close top transom edge cleanly
  indices.push(sternBase, sternBase + 1 + crossSegs, sternBase + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // 4. Exact-fitting contoured curved teak ship deck inlay matching bow & stern curvature (zero flat triangle bleed!)
  const dVerts = [];
  const dUvs = [];
  const dIdx = [];
  const deckAcross = 6;
  const deckInset = 0.036;
  for (let i = 0; i <= lenSegs; i++) {
    const s = 0.015 + (i / lenSegs) * 0.955;
    const x = -halfL + s * length;
    const hw = Math.max(0.004, getHalfWidth(s) - deckInset);
    const dy = getDeckY(s);
    for (let j = 0; j <= deckAcross; j++) {
      const u = (j / deckAcross) * 2 - 1;
      const camber = (1 - u * u) * 0.022 * (1 - s * 0.45);
      dVerts.push(x, dy + 0.008 + camber, u * hw);
      dUvs.push(s * 2.6, (u * 0.5 + 0.5) * 1.4);
    }
  }
  const dRow = deckAcross + 1;
  for (let i = 0; i < lenSegs; i++) {
    for (let j = 0; j < deckAcross; j++) {
      const a = i * dRow + j;
      const b = (i + 1) * dRow + j;
      const c = (i + 1) * dRow + (j + 1);
      const d = i * dRow + (j + 1);
      dIdx.push(a, d, b, b, d, c);
    }
  }
  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(dVerts, 3));
  deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(dUvs, 2));
  deckGeo.setIndex(dIdx);
  deckGeo.computeVertexNormals();

  // Also return curve helper so side stripes & railings hug the EXACT analytical sculpted hull surface (even below gunwale!)
  const getGunwalePoints = (side = 1, yOffset = 0, zPad = 0.008, steps = 20, sStart = 0.02, sEnd = 0.98) => {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const s = sStart + (i / steps) * (sEnd - sStart);
      const dy = getDeckY(s);
      const ky = getKeelY(s);
      const hw = getHalfWidth(s);
      const y = Math.max(ky + 0.02, dy + yOffset);
      let hullZ = hw;
      if (yOffset < 0 && dy > ky + 0.01) {
        const frac = THREE.MathUtils.clamp((y - ky) / (dy - ky), 0.04, 1);
        hullZ = hw * Math.pow(frac, 0.7 / 1.48);
      }
      pts.push(new THREE.Vector3(-halfL + s * length, y, side * (hullZ + zPad)));
    }
    return pts;
  };

  return { geo, deckGeo, getGunwalePoints, getDeckY, getHalfWidth };
}

// Aerodynamic sculpted ship cabin / wheelhouse with raked windshield, tumbled-home walls & cambered domed roof!
function createSweptCabinGeo({
  botLen = 1.1,
  topLen = 0.94,
  botWidth = 0.68,
  topWidth = 0.58,
  height = 0.42,
  topShiftX = -0.08,
  roofCamber = 0.045,
  cornerR = 0.12,
  cornerSegs = 5,
} = {}) {
  const verts = [];
  const uvs = [];
  const indices = [];

  const ringPoints = (halfL, halfW, r, shiftX) => {
    const cr = Math.min(r, halfL * 0.85, halfW * 0.85);
    const ix = halfL - cr;
    const iz = halfW - cr;
    const corners = [
      { cx: ix, cz: -iz, a0: 0, a1: Math.PI * 0.5 },
      { cx: -ix, cz: -iz, a0: Math.PI * 0.5, a1: Math.PI },
      { cx: -ix, cz: iz, a0: Math.PI, a1: Math.PI * 1.5 },
      { cx: ix, cz: iz, a0: Math.PI * 1.5, a1: Math.PI * 2 },
    ];
    const pts = [];
    corners.forEach(({ cx, cz, a0, a1 }) => {
      for (let s = 0; s <= cornerSegs; s++) {
        const a = a0 + (s / cornerSegs) * (a1 - a0);
        pts.push([shiftX + cx + Math.cos(a) * cr, cz - Math.sin(a) * cr]);
      }
    });
    return pts;
  };

  // 7 vertical profile rings from base -> curved walls -> chamfered roof shoulder -> cambered roof cap
  const stations = [
    { t: 0.0, y: 0.0, scale: 1.0 },
    { t: 0.14, y: height * 0.14, scale: 1.015 },
    { t: 0.55, y: height * 0.55, scale: 1.0 },
    { t: 0.88, y: height * 0.88, scale: 0.99 },
    { t: 0.96, y: height * 0.96, scale: 0.955 },
    { t: 1.0, y: height, scale: 0.89 },
    { t: 1.0, y: height + roofCamber * 0.65, scale: 0.54 },
  ];

  const ringLen = (cornerSegs + 1) * 4;
  stations.forEach(({ t, y, scale }) => {
    const hL = THREE.MathUtils.lerp(botLen * 0.5, topLen * 0.5, t) * scale;
    const hW = THREE.MathUtils.lerp(botWidth * 0.5, topWidth * 0.5, t) * scale;
    const sx = THREE.MathUtils.lerp(0, topShiftX, t);
    const pts = ringPoints(hL, hW, cornerR * scale, sx);
    pts.forEach(([px, pz], j) => {
      verts.push(px, y, pz);
      uvs.push(j / ringLen, t);
    });
  });

  // Outward-facing smooth walls & rounded roof shoulder
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringLen; j++) {
      const jNext = (j + 1) % ringLen;
      const a = i * ringLen + j;
      const b = i * ringLen + jNext;
      const c = (i + 1) * ringLen + jNext;
      const d = (i + 1) * ringLen + j;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Smoothly domed roof crown center (outward +Y)
  const apexIdx = verts.length / 3;
  verts.push(topShiftX, height + roofCamber, 0);
  uvs.push(0.5, 1);
  const topRingStart = (stations.length - 1) * ringLen;
  for (let j = 0; j < ringLen; j++) {
    const jNext = (j + 1) % ringLen;
    indices.push(topRingStart + j, topRingStart + jNext, apexIdx);
  }

  // Watertight bottom cap (outward -Y)
  const botApexIdx = verts.length / 3;
  verts.push(0, 0, 0);
  uvs.push(0.5, 0);
  for (let j = 0; j < ringLen; j++) {
    const jNext = (j + 1) % ringLen;
    indices.push(botApexIdx, jNext, j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Unified seamless sculpted seagull torso-neck-head fuselage with soft silver-grey dorsal mantle shading!
function createSculptedGullBodyGeo() {
  // Anatomical stations from rump (-Z) through streamlined breast & S-curved neck to rounded crown (+Z)
  const ctrl = [
    { z: -0.225, cy: 0.008, rx: 0.004, ry: 0.004 },
    { z: -0.195, cy: 0.008, rx: 0.032, ry: 0.022 },
    { z: -0.135, cy: 0.004, rx: 0.056, ry: 0.044 },
    { z: -0.055, cy: 0.000, rx: 0.074, ry: 0.064 },
    { z: 0.035, cy: 0.002, rx: 0.076, ry: 0.068 },
    { z: 0.105, cy: 0.010, rx: 0.058, ry: 0.054 },
    { z: 0.155, cy: 0.026, rx: 0.042, ry: 0.041 },
    { z: 0.198, cy: 0.042, rx: 0.046, ry: 0.044 },
    { z: 0.236, cy: 0.044, rx: 0.038, ry: 0.036 },
    { z: 0.264, cy: 0.038, rx: 0.018, ry: 0.016 },
    { z: 0.275, cy: 0.035, rx: 0.003, ry: 0.003 },
  ];

  // Smooth Catmull-Rom interpolation across 30 rings for organic bird contours (zero egg+ball neck seam!)
  const zCurve = new THREE.CatmullRomCurve3(ctrl.map((p) => new THREE.Vector3(p.z, p.cy, 0)));
  const rCurve = new THREE.CatmullRomCurve3(ctrl.map((p) => new THREE.Vector3(p.rx, p.ry, 0)));
  const LEN_SEGS = 30;
  const RAD_SEGS = 18;

  const verts = [];
  const colors = [];
  const indices = [];
  const cWhite = new THREE.Color('#ffffff');
  const cCream = new THREE.Color('#f1f5f9');
  const cMantle = new THREE.Color('#b6c5d6');
  const cOut = new THREE.Color();

  for (let i = 0; i <= LEN_SEGS; i++) {
    const t = i / LEN_SEGS;
    const pZ = zCurve.getPoint(t);
    const pR = rCurve.getPoint(t);
    const z = pZ.x;
    const cy = pZ.y;
    const rx = Math.max(0.002, pR.x);
    const ry = Math.max(0.002, pR.y);

    // Subtle dove-silver-grey saddle mantle across upper back (t in 0.18..0.58)
    const backZone = Math.exp(-Math.pow((t - 0.36) / 0.17, 2));

    for (let j = 0; j <= RAD_SEGS; j++) {
      const a = (j / RAD_SEGS) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      // Slight aerodynamic keel fullness on breast underside & sleek gentle flattening across crown/back
      const yMul = sinA < 0 ? 1.06 : 0.94;
      verts.push(cosA * rx, cy + sinA * ry * yMul, z);

      const dorsalAmt = Math.max(0, sinA - 0.18) * backZone;
      if (dorsalAmt > 0.02) {
        cOut.lerpColors(cWhite, cMantle, Math.min(1, dorsalAmt * 1.15));
      } else if (sinA < -0.2) {
        cOut.lerpColors(cWhite, cCream, (-sinA - 0.2) * 0.45);
      } else {
        cOut.copy(cWhite);
      }
      colors.push(cOut.r, cOut.g, cOut.b);
    }
  }

  const row = RAD_SEGS + 1;
  for (let i = 0; i < LEN_SEGS; i++) {
    for (let j = 0; j < RAD_SEGS; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      // Verified outward normals: (d-a) x (b-a) = (+Y) x (+Z) = +X outward!
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted 3D cambered airfoil wing section (inner arm OR swept outer hand wing) with authentic gull plumage shading!
function createCamberedWingSectionGeo({
  side = 1,
  span = 0.26,
  isOuter = false,
  spanSegs = 14,
  chordSegs = 16,
} = {}) {
  const verts = [];
  const colors = [];
  const indices = [];

  const cWhite = new THREE.Color('#ffffff');
  const cUnder = new THREE.Color('#f1f5f9');
  const cMantle = new THREE.Color('#b0c0d2');
  const cMidGrey = new THREE.Color('#7f92a8');
  const cBlackTip = new THREE.Color('#1e293b');
  const cOut = new THREE.Color();

  for (let i = 0; i <= spanSegs; i++) {
    const s = i / spanSegs;
    const x = side * s * span;
    let zLead, zTrail, thick, yArch;
    if (!isOuter) {
      // Inner arm wing: rises gently to carpal wrist, broad forward leading edge & full secondary feather trailing curve
      zLead = THREE.MathUtils.lerp(0.088, 0.056, s) + Math.sin(s * Math.PI) * 0.014;
      zTrail = THREE.MathUtils.lerp(-0.095, -0.072, s) - Math.sin(s * Math.PI) * 0.012;
      thick = THREE.MathUtils.lerp(0.028, 0.018, s);
      yArch = Math.sin(s * Math.PI * 0.5) * 0.018;
    } else {
      // Outer hand wing: graceful gull sweep backward tapering cleanly into sleek aerodynamic primary wingtip!
      const tipTaper = 1 - Math.pow(s, 1.85) * 0.88;
      zLead = 0.056 - Math.pow(s, 1.35) * 0.145;
      const chord = 0.128 * tipTaper;
      zTrail = zLead - chord;
      thick = Math.max(0.0025, 0.018 * (1 - Math.pow(s, 1.25) * 0.86));
      yArch = -Math.pow(s, 1.55) * 0.022;
    }

    for (let j = 0; j <= chordSegs; j++) {
      const phi = (j / chordSegs) * Math.PI * 2; // 0 = trailing edge, PI = leading edge
      const c = (1 - Math.cos(phi)) * 0.5;
      const sinP = Math.sin(phi);
      const z = zTrail + c * (zLead - zTrail);
      // Genuine curved aerodynamic airfoil camber (upper dome + gently concave lower surface!)
      const camber = Math.sin(c * Math.PI) * thick * 0.65;
      const halfT = thick * (sinP >= 0 ? 0.66 : 0.34) * Math.pow(Math.sin(c * Math.PI), 0.72);
      const y = yArch + camber + sinP * halfT;
      verts.push(x, y, z);

      // Authentic coastal seagull plumage: silver-grey dorsal coverts, crisp white trailing edge, black tips + white mirror!
      const isUpper = sinP >= -0.08;
      if (!isOuter) {
        if (isUpper) {
          const trailWhite = Math.max(0, 1 - c / 0.24);
          cOut.lerpColors(cMantle, cWhite, trailWhite * 0.92);
        } else {
          cOut.lerpColors(cUnder, cWhite, c);
        }
      } else {
        // Outer wing transitions smoothly from silver-grey coverts -> charcoal-black primary wingtips + white mirror spot!
        const tipBlend = THREE.MathUtils.smoothstep(s, 0.36, 0.64);
        const mirrorSpot =
          isUpper &&
          Math.exp(-Math.pow((s - 0.79) / 0.065, 2)) * Math.exp(-Math.pow((c - 0.55) / 0.28, 2));
        if (isUpper) {
          const trailWhite = (1 - tipBlend) * Math.max(0, 1 - c / 0.22);
          cOut.lerpColors(cMantle, cMidGrey, Math.min(1, s * 1.1));
          cOut.lerp(cBlackTip, tipBlend);
          if (trailWhite > 0.01) cOut.lerp(cWhite, trailWhite * 0.9);
          if (mirrorSpot > 0.15) cOut.lerp(cWhite, Math.min(0.95, mirrorSpot));
        } else {
          cOut.lerpColors(cUnder, cBlackTip, tipBlend * 0.88);
        }
      }
      colors.push(cOut.r, cOut.g, cOut.b);
    }
  }

  const row = chordSegs + 1;
  for (let i = 0; i < spanSegs; i++) {
    for (let j = 0; j < chordSegs; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      if (side > 0) {
        indices.push(a, d, b, b, d, c);
      } else {
        indices.push(a, b, d, b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Smooth sleek double-ended touring kayak hull (bow faces +Z, stern at -Z)
function createSculptedKayakGeo(length = 0.96, halfBeam = 0.145, depth = 0.12) {
  const halfL = length * 0.5;
  const lenSegs = 22;
  const radSegs = 14;
  const verts = [];
  const indices = [];

  for (let i = 0; i <= lenSegs; i++) {
    const s = i / lenSegs;
    const z = -halfL + s * length;
    const profile = Math.sin(s * Math.PI);
    const beam = halfBeam * Math.pow(Math.max(0, profile), 0.72);
    const height = depth * Math.pow(Math.max(0, profile), 0.65);
    const rockerY = Math.pow(Math.abs(s - 0.5) * 2, 2.4) * 0.055;

    for (let j = 0; j <= radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2;
      const x = Math.cos(a) * beam;
      const rawY = Math.sin(a) * height;
      // Slightly flatter top deck, gently rounded keel underneath
      const y = rockerY + (rawY > 0 ? rawY * 0.62 : rawY);
      verts.push(x, y, z);
    }
  }

  const row = radSegs + 1;
  for (let i = 0; i < lenSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildOpenOceanAndIsland(boardTex, seaChartTex, skyTex, seabedTex) {
  const root = new THREE.Group();
  const animatedBuoys = [];
  const smoothCoast = sampleClosedCurve(ISLAND_COAST, 4);

  // 1. Sunlit 360-degree Tropical Sky Dome (horizon seamlessly matches ocean fog #b4e3f6!)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(310, 48, 28),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    })
  );
  skyDome.renderOrder = -10;
  root.add(skyDome);

  // 2. Vast Boundless Tropical Ocean Seabed Disc (r = 280 -> melts completely into horizon fog!)
  const seabedGeo = new THREE.CircleGeometry(280, 96);
  seabedGeo.rotateX(-Math.PI / 2);
  const seabedMat = new THREE.MeshStandardMaterial({
    map: seabedTex,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.14,
  });
  const seabedMesh = new THREE.Mesh(seabedGeo, seabedMat);
  seabedMesh.position.y = -0.26;
  seabedMesh.receiveShadow = true;
  root.add(seabedMesh);

  // 3. Sculpted Gently-Sloping Submerged Golden Sandbank Beach Shelf dipping naturally into the clear turquoise sea!
  const islandShape = new THREE.Shape();
  smoothCoast.forEach(([gx, gy], idx) => {
    if (idx === 0) islandShape.moveTo(gx, gy);
    else islandShape.lineTo(gx, gy);
  });
  islandShape.closePath();

  const sandbankGeo = new THREE.ExtrudeGeometry(islandShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.82,
    bevelSegments: 5,
  });
  sandbankGeo.rotateX(-Math.PI / 2);
  const sandbankMat = new THREE.MeshStandardMaterial({
    color: '#e2c187',
    roughness: 0.84,
    metalness: 0.0,
    envMapIntensity: 0.12,
  });
  const sandbankMesh = new THREE.Mesh(sandbankGeo, sandbankMat);
  sandbankMesh.position.y = -0.285;
  sandbankMesh.receiveShadow = true;
  root.add(sandbankMesh);

  // 4. Crisp Opaque Island Terrain Surface at y = 0 (exact Cartesian UV mapping, crisp building & tile shadows!)
  const boardSize = BOARD_HALF_SIZE * 2;
  const islandFloorGeo = new THREE.ShapeGeometry(islandShape);
  islandFloorGeo.rotateX(-Math.PI / 2);
  const posAttr = islandFloorGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    uvArr[i * 2] = (vx + BOARD_HALF_SIZE) / boardSize;
    uvArr[i * 2 + 1] = (-vz + BOARD_HALF_SIZE) / boardSize;
  }
  islandFloorGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  const boardMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
  const boardMesh = new THREE.Mesh(islandFloorGeo, boardMat);
  boardMesh.position.y = 0;
  boardMesh.receiveShadow = true;
  boardMesh.name = 'RRG_BOARD_FLOOR';
  root.add(boardMesh);

  // 5. Transparent Coastal Nautical Sea-Chart Grid Overlay (-15..15 over open sea, cleanly punched out along coast!)
  const seaChartGeo = new THREE.PlaneGeometry(boardSize, boardSize);
  seaChartGeo.rotateX(-Math.PI / 2);
  const seaChartMat = new THREE.MeshBasicMaterial({
    map: seaChartTex,
    transparent: true,
    depthWrite: false,
  });
  const seaChartMesh = new THREE.Mesh(seaChartGeo, seaChartMat);
  seaChartMesh.position.y = 0.004;
  seaChartMesh.renderOrder = 3;
  root.add(seaChartMesh);

  // 6. Four Charming Floating Red-and-White Maritime Corner Navigation Buoys marking the (-15..15) chart zone!
  const buoyRedMat = new THREE.MeshPhysicalMaterial({ color: '#dc2626', roughness: 0.28, clearcoat: 0.55 });
  const buoyWhiteMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.26, clearcoat: 0.5 });
  const buoySteelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.7 });
  const buoyRingTex = createGlowPoolTexture(
    'rgba(240, 253, 255, 0.52)',
    'rgba(220, 250, 255, 0.22)',
    'rgba(220, 250, 255, 0)'
  );
  const cornerCoords = [
    [-15.55, 15.55],
    [15.55, 15.55],
    [-15.55, -15.55],
    [15.55, -15.55],
  ];
  cornerCoords.forEach(([bx, by], bIdx) => {
    const buoy = new THREE.Group();
    buoy.position.set(bx, -0.02, -by);

    // Flotation drum + white maritime collar + red domed shoulder
    const floatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.20, 18), buoyRedMat);
    floatBase.position.y = 0.04;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.235, 0.065, 18), buoyWhiteMat);
    stripe.position.y = 0.11;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), buoyRedMat);
    dome.position.y = 0.14;
    buoy.add(floatBase, stripe, dome);

    // Miniature 4-strut marine lattice beacon mast + top solar blinker lamp!
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.36, 6), buoySteelMat);
      strut.position.set(Math.cos(sa) * 0.085, 0.36, Math.sin(sa) * 0.085);
      strut.rotation.z = Math.cos(sa) * 0.24;
      strut.rotation.x = -Math.sin(sa) * 0.24;
      buoy.add(strut);
    }
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.045, 12), buoyWhiteMat);
    topCap.position.y = 0.54;
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 2.3,
      toneMapped: false,
    });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), lampMat);
    lamp.position.y = 0.59;
    const ripple = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: buoyRingTex, transparent: true, opacity: 0.65, depthWrite: false })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.022;
    buoy.add(topCap, lamp, ripple);
    enableShadows(buoy);
    root.add(buoy);
    animatedBuoys.push({ group: buoy, lampMat, ripple, baseY: -0.02, phase: bIdx * 1.55 });
  });

  return { root, boardMesh, boardMat, seaChartMat, skyDome, animatedBuoys };
}

export function buildResinOceanAndLagoon() {
  const group = new THREE.Group();
  const animated = {
    foamRings: [],
    sparkles: [],
    waveCrests: [],
    distantSailboats: [],
    distantPalms: [],
  };

  // Note on Shape -> rotateX(-Math.PI/2):
  // Shape point (sx, sy) becomes world (x = sx, y = 0, z = -sy),
  // which matches Cartesian (gx = sx, gy = sy) directly!
  const smoothCoast = sampleClosedCurve(ISLAND_COAST, 4);
  const smoothLagoon = sampleClosedCurve(LAGOON_POLY, 4);
  const smoothPond = sampleClosedCurve(FARM_POND_POLY, 3);

  // 1. Vast Seamless Open Tropical Ocean Water Surface extending all the way to the horizon (r = 280)!
  const oceanShape = new THREE.Shape();
  oceanShape.absarc(0, 0, 280, 0, Math.PI * 2, false);

  const islandHole = new THREE.Path();
  smoothCoast.forEach(([gx, gy], idx) => {
    if (idx === 0) islandHole.moveTo(gx, gy);
    else islandHole.lineTo(gx, gy);
  });
  islandHole.closePath();
  oceanShape.holes.push(islandHole);

  const oceanGeo = new THREE.ShapeGeometry(oceanShape, 64);
  oceanGeo.rotateX(-Math.PI / 2);
  // Uniform world-space planar UVs so animated sea ripples stay crisp & consistent from beach to horizon!
  const oPos = oceanGeo.attributes.position;
  const oUv = new Float32Array(oPos.count * 2);
  for (let i = 0; i < oPos.count; i++) {
    oUv[i * 2] = oPos.getX(i) * 0.052;
    oUv[i * 2 + 1] = -oPos.getZ(i) * 0.052;
  }
  oceanGeo.setAttribute('uv', new THREE.BufferAttribute(oUv, 2));

  const { waterNormal, waterCaustics, sunGlint, palmFrond, bark, boatWake } = getSharedPbrTextures();
  const resinMat = new THREE.MeshPhysicalMaterial({
    color: '#0d8d9e',
    transparent: true,
    opacity: 0.56,
    roughness: 0.16,
    metalness: 0.03,
    ior: 1.38,
    clearcoat: 0.84,
    clearcoatRoughness: 0.14,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.15, 0.15),
    clearcoatNormalMap: waterNormal,
    clearcoatNormalScale: new THREE.Vector2(0.08, 0.08),
    reflectivity: 0.92,
    envMapIntensity: 1.15,
    depthWrite: false,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, resinMat);
  oceanMesh.position.y = -0.025;
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);

  // Shimmering coastal coral-reef sunlight caustics halo drifting gently around Pulau Idaman & fading invisibly into deep sea!
  const reefCausticsTex = waterCaustics.clone();
  reefCausticsTex.needsUpdate = true;
  reefCausticsTex.repeat.set(1, 1);
  const reefRingGeo = new THREE.RingGeometry(11.5, 30.0, 72, 6);
  reefRingGeo.rotateX(-Math.PI / 2);
  const rPos = reefRingGeo.attributes.position;
  const rUv = new Float32Array(rPos.count * 2);
  const rCol = new Float32Array(rPos.count * 3);
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vz = rPos.getZ(i);
    const rad = Math.hypot(vx, vz);
    rUv[i * 2] = vx * 0.16;
    rUv[i * 2 + 1] = -vz * 0.16;
    // Fade smoothly from luminous aqua reef (r <= 17.5) down to pure black (0) at r = 30 for seamless AdditiveBlending!
    const fade = 1 - THREE.MathUtils.smoothstep(rad, 16.5, 29.8);
    rCol[i * 3] = 0.55 * fade;
    rCol[i * 3 + 1] = 0.95 * fade;
    rCol[i * 3 + 2] = 0.96 * fade;
  }
  reefRingGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2));
  reefRingGeo.setAttribute('color', new THREE.BufferAttribute(rCol, 3));
  const reefCausticsMesh = new THREE.Mesh(
    reefRingGeo,
    new THREE.MeshBasicMaterial({
      map: reefCausticsTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  reefCausticsMesh.position.y = -0.095;
  group.add(reefCausticsMesh);
  animated.reefCaustics = reefCausticsTex;

  // 2. Lapping Double-Band White Seafoam Shoreline Surf Collar hugging the sandy beach!
  const foamCurvePoints = smoothCoast.map(([gx, gy]) => new THREE.Vector3(gx, 0.002, -gy));
  const foamCurve = new THREE.CatmullRomCurve3(foamCurvePoints, true);
  const innerFoamGeo = new THREE.TubeGeometry(foamCurve, 190, 0.145, 7, true);
  innerFoamGeo.scale(1, 0.30, 1);
  const foamMat = new THREE.MeshStandardMaterial({
    color: '#ecfdfd',
    emissive: '#9ef0ee',
    emissiveIntensity: 0.16,
    roughness: 0.28,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const innerFoam = new THREE.Mesh(innerFoamGeo, foamMat);
  innerFoam.userData = { baseOpacity: 0.84, phase: 0 };
  group.add(innerFoam);
  animated.foamRings.push(innerFoam);

  // Soft outer breaking surf whisper hugging ~0.46 units offshore
  const outerSurfPts = smoothCoast.map(([gx, gy]) => {
    const r = Math.hypot(gx, gy) || 1;
    const scale = (r + 0.46) / r;
    return new THREE.Vector3(gx * scale, -0.004, -gy * scale);
  });
  const outerSurfGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerSurfPts, true), 180, 0.105, 6, true);
  outerSurfGeo.scale(1, 0.24, 1);
  const outerFoamMat = new THREE.MeshStandardMaterial({
    color: '#dffaf9',
    roughness: 0.24,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const outerFoam = new THREE.Mesh(outerSurfGeo, outerFoamMat);
  outerFoam.userData = { baseOpacity: 0.46, phase: 1.9 };
  group.add(outerFoam);
  animated.foamRings.push(outerFoam);

  // Sweeping open-ocean swell crests around the island AND gentle distant open-sea wave ribbons!
  const outerWavePaths = [
    // Coastal sweeping tropical swells around Pulau Idaman
    [[-15.2, -11.4], [-11.5, -13.8], [-6.8, -14.4], [-2.2, -13.6], [2.6, -14.5], [8.2, -15.6], [13.0, -15.1], [15.4, -12.6]],
    [[-14.2, -14.4], [-8.8, -15.8], [-3.0, -15.5], [3.6, -16.1], [9.8, -15.0]],
    [[-15.6, -8.5], [-15.2, -3.5], [-15.8, 1.5], [-15.4, 6.8], [-14.2, 11.2]],
    [[3.0, 14.3], [7.8, 13.8], [12.5, 14.2], [15.4, 11.8]],
    [[15.8, 6.2], [15.3, 1.0], [15.7, -4.6], [15.9, -9.8]],
    // Delicate open-ocean swells drifting further out across the boundless sea (no box confinement!)
    [[-24.0, 15.5], [-19.5, 18.8], [-13.5, 20.4], [-7.0, 19.6]],
    [[8.5, 19.8], [15.5, 20.6], [21.8, 18.2], [25.6, 13.2]],
    [[21.5, -3.5], [23.2, -9.8], [21.6, -16.2], [17.4, -20.5]],
    [[-18.8, -19.2], [-12.0, -21.6], [-4.2, -21.2], [3.5, -22.0]],
    [[-23.2, 5.2], [-24.4, -1.8], [-23.0, -8.8]],
  ];

  const crestMat = new THREE.MeshPhysicalMaterial({
    color: '#e4fbfa',
    roughness: 0.16,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });

  outerWavePaths.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([gx, gy]) => new THREE.Vector3(gx, -0.012, -gy)));
    const geo = new THREE.TubeGeometry(curve, 44, idx < 5 ? 0.15 : 0.12, 6, false);
    geo.scale(1, 0.34, 1);
    const mesh = new THREE.Mesh(geo, crestMat);
    mesh.userData = { baseY: -0.012, phase: idx * 1.15 };
    group.add(mesh);
    animated.waveCrests.push(mesh);
  });

  // 2b. Subtle Distant Tropical Sandbar Islets & Coral Outcrops way out in the open sea (r = 34..43 — 100% clear of gameplay!)
  const distantSandMat = new THREE.MeshStandardMaterial({ color: '#e6c88e', roughness: 0.86 });
  const distantRockMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.84 });
  const distantTrunkMat = new THREE.MeshStandardMaterial({ map: bark, color: '#9c7853', roughness: 0.86 });
  const distantFrondMat = new THREE.MeshStandardMaterial({
    map: palmFrond,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.62,
  });
  const distFrondGeo = createArchedPalmFrondGeo(0.95, 0.44, 0.24, 0.46, 12, 4);
  const shoalTex = createGlowPoolTexture(
    'rgba(72, 232, 220, 0.42)',
    'rgba(24, 198, 192, 0.16)',
    'rgba(24, 198, 192, 0)'
  );

  [
    { x: -36.5, y: 29.0, rx: 3.4, rz: 2.4, rot: 0.45, palms: 2 },
    { x: 39.0, y: -29.5, rx: 3.8, rz: 2.6, rot: -0.55, palms: 2 },
    { x: -36.0, y: -32.0, rx: 2.8, rz: 2.1, rot: 0.85, palms: 1 },
  ].forEach((isl, iIdx) => {
    const islet = new THREE.Group();
    islet.position.set(isl.x, -0.02, -isl.y);
    islet.rotation.y = isl.rot;

    // Shallow glowing turquoise reef halo underneath distant sandbar
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(isl.rx * 3.8, isl.rz * 3.8),
      new THREE.MeshBasicMaterial({ map: shoalTex, transparent: true, depthWrite: false })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.02;
    islet.add(halo);

    // Smooth low golden sandbar dome rising gently from the sea
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), distantSandMat);
    mound.scale.set(isl.rx, 0.48, isl.rz);
    mound.position.y = -0.08;
    mound.receiveShadow = true;
    islet.add(mound);

    // Soft white breaking surf ring hugging the distant sandbar
    const ringGeo = new THREE.TorusGeometry(1, 0.055, 8, 36);
    ringGeo.rotateX(Math.PI / 2);
    const surfRing = new THREE.Mesh(ringGeo, outerFoamMat);
    surfRing.scale.set(isl.rx * 1.03, 0.35, isl.rz * 1.03);
    surfRing.position.y = 0.008;
    islet.add(surfRing);

    // 2 smooth weathered coastal rocks tucked on the sandbar
    for (let r = 0; r < 2; r++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + r * 0.16, 1), distantRockMat);
      rock.scale.set(1.3, 0.65, 1.05);
      rock.position.set((r === 0 ? -0.9 : 0.75) * (isl.rx * 0.42), 0.16, (r === 0 ? 0.35 : -0.4));
      rock.rotation.set(0.2, r * 1.4 + iIdx, 0.1);
      islet.add(rock);
    }

    // 1-2 graceful distant coconut palm silhouettes swaying in the sea breeze
    for (let p = 0; p < isl.palms; p++) {
      const palm = new THREE.Group();
      palm.position.set((p - (isl.palms - 1) * 0.5) * 1.15, 0.28, (p % 2 ? -0.25 : 0.25));
      palm.rotation.y = p * 2.1 + iIdx * 1.3;
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.14, 0.65, 0.06),
        new THREE.Vector3(0.32, 1.42, 0.12),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.085, 7, false), distantTrunkMat);
      palm.add(trunk);
      const crown = new THREE.Group();
      crown.position.set(0.32, 1.42, 0.12);
      for (let f = 0; f < 6; f++) {
        const fr = new THREE.Mesh(distFrondGeo, distantFrondMat);
        fr.rotation.y = (f / 6) * Math.PI * 2;
        fr.rotation.z = -0.05;
        crown.add(fr);
      }
      palm.add(crown);
      islet.add(palm);
      animated.distantPalms.push({ crown, phase: iIdx * 1.9 + p * 1.1 });
    }

    group.add(islet);
  });

  // 2c. Two Peaceful Distant White-Sailed Coastal Sailboats cruising wide loops out in the open blue sea!
  const sailHullMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.18, clearcoat: 0.85 });
  const sailStripeMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.32 });
  const sailClothMat = new THREE.MeshStandardMaterial({ color: '#fffdf7', roughness: 0.68, side: THREE.DoubleSide });
  const sailMastMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.65 });
  const sailWakeMat = new THREE.MeshBasicMaterial({ map: boatWake, transparent: true, opacity: 0.62, depthWrite: false });
  const sailHullData = createSculptedHullGeo({
    length: 2.2,
    halfBeam: 0.36,
    depth: 0.28,
    bowRise: 0.12,
    sternTaper: 0.72,
    bowPower: 1.6,
    lenSegs: 24,
    crossSegs: 14,
  });

  const mainSailShape = new THREE.Shape();
  mainSailShape.moveTo(0, 0);
  mainSailShape.lineTo(-0.92, 0.04);
  mainSailShape.quadraticCurveTo(-0.44, 0.96, 0, 1.76);
  mainSailShape.closePath();
  const mainSailGeo = new THREE.ShapeGeometry(mainSailShape, 12);
  // Billow gracefully outward along +Z like a fresh tropical trade wind!
  const msPos = mainSailGeo.attributes.position;
  for (let i = 0; i < msPos.count; i++) {
    const mx = msPos.getX(i);
    const my = msPos.getY(i);
    const bulge = Math.sin(Math.min(1, Math.abs(mx) / 0.94) * Math.PI) * Math.sin(Math.min(1, my / 1.78) * Math.PI);
    msPos.setZ(i, bulge * 0.16);
  }
  mainSailGeo.computeVertexNormals();

  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0.08);
  jibShape.lineTo(0.84, 0.04);
  jibShape.quadraticCurveTo(0.36, 0.72, 0, 1.56);
  jibShape.closePath();
  const jibGeo = new THREE.ShapeGeometry(jibShape, 10);

  [
    { cx: 1.5, cy: 1.0, rx: 36.0, ry: 33.0, speed: 0.036, phase: 0.55 },
    { cx: -2.0, cy: -1.5, rx: 52.0, ry: 46.0, speed: -0.026, phase: 3.75 },
  ].forEach((sbSpec) => {
    const sb = new THREE.Group();
    const hull = new THREE.Mesh(sailHullData.geo, sailHullMat);
    const deck = new THREE.Mesh(sailHullData.deckGeo, sailStripeMat);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 2.05, 8), sailMastMat);
    mast.position.set(0.08, 1.24, 0);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.96, 6), sailMastMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.set(-0.42, 0.35, 0);
    const mainSail = new THREE.Mesh(mainSailGeo, sailClothMat);
    mainSail.position.set(0.05, 0.35, 0);
    const jib = new THREE.Mesh(jibGeo, sailClothMat);
    jib.position.set(0.11, 0.36, 0.01);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), sailWakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(-1.95, 0.03, 0);
    sb.add(hull, deck, mast, boom, mainSail, jib, wake);
    group.add(sb);
    animated.distantSailboats.push({ mesh: sb, ...sbSpec });
  });

  // 3. Sparkling NE Turquoise Resin Lagoon
  const lagoonShape = new THREE.Shape();
  smoothLagoon.forEach(([gx, gy], idx) => {
    if (idx === 0) lagoonShape.moveTo(gx, gy);
    else lagoonShape.lineTo(gx, gy);
  });
  lagoonShape.closePath();

  const lagoonGeo = new THREE.ExtrudeGeometry(lagoonShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  lagoonGeo.rotateX(-Math.PI / 2);

  const lagoonMat = new THREE.MeshPhysicalMaterial({
    color: '#19bfb2',
    transparent: true,
    opacity: 0.50,
    roughness: 0.14,
    metalness: 0.03,
    ior: 1.40,
    clearcoat: 0.72,
    clearcoatRoughness: 0.15,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.11, 0.11),
    clearcoatNormalMap: waterNormal,
    clearcoatNormalScale: new THREE.Vector2(0.06, 0.06),
    envMapIntensity: 1.05,
    depthWrite: false,
  });
  const lagoonMesh = new THREE.Mesh(lagoonGeo, lagoonMat);
  lagoonMesh.position.y = 0.025;
  group.add(lagoonMesh);

  // Subtle shimmering tropical sunlight caustic web drifting calmly inside the lagoon (keeps grid lines crisp!)
  const lagoonCausticsGeo = new THREE.ShapeGeometry(lagoonShape);
  lagoonCausticsGeo.rotateX(-Math.PI / 2);
  const lagoonCausticsMesh = new THREE.Mesh(
    lagoonCausticsGeo,
    new THREE.MeshBasicMaterial({
      map: waterCaustics,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lagoonCausticsMesh.position.y = 0.072;
  group.add(lagoonCausticsMesh);
  animated.lagoonCaustics = waterCaustics;

  // Delicate optical 4-point sun-glint star sprites dancing gently on the lagoon (replaces blocky white diamond squares!)
  const sparkleCoords = [
    [4.4, 8.7], [5.8, 9.2], [7.2, 8.8], [8.7, 8.9], [9.4, 7.3],
    [7.6, 6.9], [5.9, 7.1], [4.9, 6.4], [8.5, 6.1], [6.8, 5.8],
  ];
  sparkleCoords.forEach(([gx, gy], i) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunGlint,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.set(gx, 0.125, -gy);
    sp.scale.set(0.36, 0.36, 1);
    sp.userData = { phase: i * 1.15, baseSize: 0.28 + (i % 3) * 0.09 };
    group.add(sp);
    animated.sparkles.push(sp);
  });

  // 4. Small NW Farm Pond
  const pondShape = new THREE.Shape();
  smoothPond.forEach(([gx, gy], idx) => {
    if (idx === 0) pondShape.moveTo(gx, gy);
    else pondShape.lineTo(gx, gy);
  });
  pondShape.closePath();
  const pondGeo = new THREE.ShapeGeometry(pondShape);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMesh = new THREE.Mesh(pondGeo, lagoonMat);
  pondMesh.position.y = 0.06;
  group.add(pondMesh);

  return { group, animated, resinMat, lagoonMat, waterNormal };
}

export function buildBukitKristal() {
  const { rockBump } = getSharedPbrTextures();
  const group = new THREE.Group();
  group.position.copy(toWorld(0, 0, 0));

  // 1. Silky-smooth glowing red-coral circular neon ring rim around Bukit Kristal (blooms optically!)
  const ringGeo = new THREE.TorusGeometry(2.68, 0.105, 24, 96);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#ff6b78',
    emissive: '#ff3b4f',
    emissiveIntensity: 2.15,
    toneMapped: false,
    roughness: 0.18,
  });
  const glowRing = new THREE.Mesh(ringGeo, ringMat);
  glowRing.position.y = 0.085;
  group.add(glowRing);

  // Soft outer red-coral light pool on floor
  const redPoolTex = createGlowPoolTexture('rgba(255, 110, 120, 0.55)', 'rgba(239, 68, 68, 0.28)', 'rgba(239, 68, 68, 0)');
  const redPool = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({ map: redPoolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  redPool.rotation.x = -Math.PI / 2;
  redPool.position.y = 0.04;
  group.add(redPool);

  // 2. Sculpted Multi-Crag Dark Basalt Mountain Massif DEAD-CENTER at (0,0) (authentic to reference photo!)
  const peakGroup = new THREE.Group();
  peakGroup.position.set(0, 0, -0.16);

  // Unified high-resolution polar terrain heightfield with ridged multifractal basalt ribs & dry-brushed highlights
  const createMassifGeo = (radSegs = 72, ringSegs = 32) => {
    const verts = [];
    const uvs = [];
    const colors = [];
    const indices = [];

    const cCrevice = new THREE.Color('#16110f');
    const cBasalt = new THREE.Color('#302520');
    const cDryBrush = new THREE.Color('#755d4e');
    const cEmber = new THREE.Color('#7c2414');
    const cOut = new THREE.Color();

    // Secondary sculpted peak spurs fused organically into the central volcanic massif
    const spurs = [
      { x: 0.0, z: -0.05, h: 2.28, sx: 0.62, sz: 0.58 },
      { x: -0.68, z: 0.18, h: 1.48, sx: 0.48, sz: 0.46 },
      { x: 0.72, z: 0.16, h: 1.54, sx: 0.48, sz: 0.44 },
      { x: -0.40, z: -0.58, h: 1.32, sx: 0.45, sz: 0.44 },
      { x: 0.46, z: -0.54, h: 1.26, sx: 0.44, sz: 0.44 },
      { x: 0.06, z: 0.62, h: 0.96, sx: 0.46, sz: 0.38 },
      { x: -1.04, z: -0.18, h: 0.78, sx: 0.38, sz: 0.36 },
      { x: 1.04, z: -0.16, h: 0.80, sx: 0.38, sz: 0.36 },
    ];

    const ridged = (v) => {
      const s = 1.0 - Math.abs(Math.sin(v));
      return s * s;
    };

    for (let i = 0; i <= ringSegs; i++) {
      const rho = i / ringSegs; // 0 = center summit, 1 = outer skirt seated flush on board
      const edgeTaper = Math.pow(Math.max(0, 1 - Math.pow(rho, 2.6)), 0.9);

      for (let j = 0; j <= radSegs; j++) {
        const theta = (j / radSegs) * Math.PI * 2;
        const maxR =
          1.62 *
          (1 +
            Math.sin(theta * 3 + 0.5) * 0.1 +
            Math.cos(theta * 5 - 1.1) * 0.075 +
            Math.sin(theta * 7 + 1.8) * 0.045);
        const r = rho * maxR;
        const x = Math.cos(theta) * r;
        const z = Math.sin(theta) * r;

        // Smooth blend of central peak & radiating volcanic rock spurs
        let baseH = 0;
        for (const sp of spurs) {
          const dx = (x - sp.x) / sp.sx;
          const dz = (z - sp.z) / sp.sz;
          const contrib = sp.h * Math.exp(-0.5 * (dx * dx + dz * dz));
          if (contrib > baseH) {
            baseH = contrib + baseH * 0.16;
          } else {
            baseH += contrib * 0.16;
          }
        }

        // Authentic carved basalt rock ribs & strata (ridged multifractal noise — crisp yet silky smooth!)
        const rib1 = ridged(theta * 4.5 + x * 1.4 - z * 1.2 + 0.7);
        const rib2 = ridged(x * 3.8 + z * 3.4 + Math.sin(theta * 3) * 0.9);
        const rib3 = ridged(x * 7.2 - z * 6.5 + 1.4);
        const ridgeVal = rib1 * 0.52 + rib2 * 0.32 + rib3 * 0.16;

        const detailMask = Math.sin(rho * Math.PI) * edgeTaper;
        const y = Math.max(0, (baseH * 0.86 + ridgeVal * 0.58 * detailMask) * edgeTaper);

        verts.push(x, y, z);
        uvs.push(x * 0.38 + 0.5, z * 0.38 + 0.5);

        // Hand-painted tabletop miniature rock shading (dark crevices + dry-brushed warm bronze ridge highlights!)
        const heightNorm = THREE.MathUtils.clamp(y / 2.4, 0, 1);
        const highlight = THREE.MathUtils.clamp(ridgeVal * 0.78 + heightNorm * 0.36 - 0.18, 0, 1);
        if (highlight < 0.45) {
          cOut.lerpColors(cCrevice, cBasalt, highlight / 0.45);
        } else {
          cOut.lerpColors(cBasalt, cDryBrush, Math.pow((highlight - 0.45) / 0.55, 1.15));
        }
        // Subtle warm volcanic glow deep near the summit cleft
        if (rho < 0.18 && heightNorm > 0.72) {
          cOut.lerp(cEmber, (1 - rho / 0.18) * 0.42);
        }
        colors.push(cOut.r, cOut.g, cOut.b);
      }
    }

    const row = radSegs + 1;
    for (let i = 0; i < ringSegs; i++) {
      for (let j = 0; j < radSegs; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + (j + 1);
        const d = i * row + (j + 1);
        // Outward +Y upward winding
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const massifMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: rockBump,
    bumpScale: 0.075,
    roughness: 0.76,
    metalness: 0.08,
    envMapIntensity: 0.65,
    transparent: false,
    opacity: 1.0,
  });

  const massifMesh = new THREE.Mesh(createMassifGeo(72, 32), massifMat);
  massifMesh.castShadow = true;
  massifMesh.receiveShadow = true;
  massifMesh.renderOrder = 5;
  peakGroup.add(massifMesh);

  // 3. Iconic Yellow & Black Radioactive Medallion crowning the exact summit (matches reference photo!)
  const radTex = createRadiationMedallionTexture();
  const radMat = new THREE.MeshStandardMaterial({
    map: radTex,
    roughness: 0.24,
    metalness: 0.12,
    emissive: '#facc15',
    emissiveIntensity: 0.26,
    transparent: false,
    opacity: 1.0,
  });
  const coinRimMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.34,
    metalness: 0.45,
    transparent: false,
    opacity: 1.0,
  });
  const coinGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.11, 32);
  coinGeo.rotateX(Math.PI / 2);
  const medallion = new THREE.Mesh(coinGeo, [coinRimMat, radMat, radMat]);
  medallion.position.set(0, 2.38, 0.06);
  medallion.rotation.x = -0.28; // tilted gently up toward tabletop camera
  medallion.castShadow = true;
  medallion.renderOrder = 6;
  peakGroup.add(medallion);

  // Subtle warm crimson accent light right at Bukit Kristal
  const hillLight = new THREE.PointLight('#ff3b4f', 1.35, 7.5, 1.8);
  hillLight.position.set(0, 1.35, 0);
  peakGroup.add(hillLight);

  // Delicate wispy feathered volcanic smoke curls & tiny glowing sparks rising from the summit
  const smokePuffs = [];
  const volSmokeTex = createGlowPoolTexture(
    'rgba(82, 72, 68, 0.36)',
    'rgba(58, 50, 48, 0.14)',
    'rgba(48, 42, 40, 0)'
  );
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: volSmokeTex, transparent: true, opacity: 0.3, depthWrite: false })
    );
    puff.userData = { phase: i / 6, speed: 0.2 + (i % 3) * 0.035, drift: (i % 2 === 0 ? 1 : -1) * 0.28 };
    peakGroup.add(puff);
    smokePuffs.push(puff);
  }

  const embers = [];
  const sparkGeo = new THREE.SphereGeometry(0.04, 8, 8);
  const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.25, 0.22), toneMapped: false });
  for (let i = 0; i < 7; i++) {
    const sp = new THREE.Mesh(sparkGeo, sparkMat);
    sp.userData = { phase: i / 7, angle: i * 1.9, radius: 0.24 + (i % 3) * 0.15, speed: 0.58 + (i % 3) * 0.16 };
    peakGroup.add(sp);
    embers.push(sp);
  }

  group.add(peakGroup);

  return {
    group,
    peakGroup,
    massifMesh,
    massifMat,
    medallion,
    radMat,
    coinRimMat,
    glowRing,
    ringMat,
    hillLight,
    smokePuffs,
    embers,
  };
}

export function buildRedBarnAndRanch() {
  const { barnWood, wood, tilledSoil, mossBump, palmFrond, leafSpray, foliageCluster } = getSharedPbrTextures();
  const group = new THREE.Group();
  const cows = [];

  // 1. Handcrafted Storybook Red Gambrel Barn at (-4.9, 7.5)
  const barn = new THREE.Group();
  barn.position.copy(toWorld(-4.9, 7.5, 0));
  barn.rotation.y = 0.26;
  addContactShadow(barn, 1.65, 1.85, 0.72);

  const redWood = new THREE.MeshStandardMaterial({ map: barnWood, roughness: 0.64 });
  const darkRedWood = new THREE.MeshStandardMaterial({ map: barnWood, color: '#991b1b', roughness: 0.68 });
  const whiteTrim = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.50 });
  const stonePlinthMat = new THREE.MeshStandardMaterial({ color: '#949aa4', roughness: 0.86 });
  const slateShingleTex = createRoofShingleTexture('#4e596b', '#323a48', '#6e7b90', 3.4, 2.8);
  const slateRoofMat = new THREE.MeshPhysicalMaterial({ map: slateShingleTex, roughness: 0.56, clearcoat: 0.14 });
  const ridgeMetalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.52 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.40, metalness: 0.62 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.24, metalness: 0.82 });
  const hayMat = new THREE.MeshStandardMaterial({ color: '#e5b94c', roughness: 0.90 });
  const twineMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.86 });
  const darkInteriorMat = new THREE.MeshStandardMaterial({ color: '#271710', roughness: 0.92 });
  const warmBarnGlass = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 0.75,
    roughness: 0.18,
  });
  const lanternBulbMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fbbf24',
    emissiveIntensity: 2.6,
    toneMapped: false,
  });
  const barnLampHaloTex = createGlowPoolTexture(
    'rgba(255, 245, 195, 0.92)',
    'rgba(251, 191, 36, 0.36)',
    'rgba(251, 191, 36, 0)'
  );

  // Bevelled weathered limestone foundation plinth grounding the barn solidly on the board
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.26, 0.14, 2.66, 3, 0.035), stonePlinthMat);
  plinth.position.y = 0.07;
  barn.add(plinth);

  // Chamfered red vertical board-and-batten main barn body
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.12, 1.32, 2.52, 3, 0.03), redWood);
  body.position.y = 0.78;
  barn.add(body);

  // Red gambrel upper gable end infill
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.05, 0);
  gableShape.lineTo(-0.72, 0.64);
  gableShape.lineTo(0, 0.98);
  gableShape.lineTo(0.72, 0.64);
  gableShape.lineTo(1.05, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 2.50, bevelEnabled: false });
  gableGeo.translate(0, 0, -1.25);
  const gable = new THREE.Mesh(gableGeo, redWood);
  gable.position.y = 1.42;
  barn.add(gable);

  // Shingled overhanging 4-panel gambrel slate roof + crisp white bargeboard fascia trim on front & rear eaves!
  const addRoofPanel = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const panel = new THREE.Mesh(new RoundedBoxGeometry(len + 0.09, 0.105, 2.84, 3, 0.024), slateRoofMat);
    panel.position.set((x1 + x2) / 2, 1.42 + (y1 + y2) / 2 + 0.04, 0);
    panel.rotation.z = angle;
    barn.add(panel);

    // Crisp white painted bargeboard fascia framing front & rear gable edges
    [-1.40, 1.40].forEach((fz) => {
      const fascia = new THREE.Mesh(new RoundedBoxGeometry(len + 0.08, 0.055, 0.045, 2, 0.012), whiteTrim);
      fascia.position.set((x1 + x2) / 2, 1.42 + (y1 + y2) / 2 - 0.005, fz);
      fascia.rotation.z = angle;
      barn.add(fascia);
    });
  };
  addRoofPanel(-1.24, -0.06, -0.74, 0.66);
  addRoofPanel(-0.74, 0.66, 0, 1.04);
  addRoofPanel(0, 1.04, 0.74, 0.66);
  addRoofPanel(0.74, 0.66, 1.24, -0.06);

  // Metal gambrel apex ridge cap beam
  const ridgeCap = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.08, 2.88, 2, 0.025), ridgeMetalMat);
  ridgeCap.position.set(0, 2.51, 0);
  barn.add(ridgeCap);

  // Iconic Miniature Louvered Roof Cupola & Golden Brass Weathervane crowning the barn!
  const cupola = new THREE.Group();
  cupola.position.set(0, 2.50, 0);
  const cupBase = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.10, 0.46, 2, 0.02), whiteTrim);
  cupBase.position.y = 0.05;
  const cupBody = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.30, 0.38, 2, 0.02), whiteTrim);
  cupBody.position.y = 0.24;
  // Louvered dark vent panels on all 4 cupola faces
  for (let side = 0; side < 4; side++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.03), ridgeMetalMat);
    const a = (side * Math.PI) / 2;
    louver.position.set(Math.sin(a) * 0.185, 0.24, Math.cos(a) * 0.185);
    louver.rotation.y = a;
    cupola.add(louver);
  }
  const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 4), slateRoofMat);
  cupRoof.rotation.y = Math.PI / 4;
  cupRoof.position.y = 0.50;
  // Delicate brass weathervane spire + directional arrow
  const vaneSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.28, 8), brassMat);
  vaneSpire.position.y = 0.72;
  const vaneBall = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), brassMat);
  vaneBall.position.y = 0.66;
  const vaneArrow = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6), brassMat);
  vaneArrow.rotation.z = Math.PI / 2;
  vaneArrow.position.y = 0.80;
  const vaneTip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.06, 6), brassMat);
  vaneTip.rotation.z = -Math.PI / 2;
  vaneTip.position.set(0.15, 0.80, 0);
  cupola.add(cupBase, cupBody, cupRoof, vaneSpire, vaneBall, vaneArrow, vaneTip);
  barn.add(cupola);

  // Detailed Open Hayloft Window with Hinged Shutter Doors, Golden Hay Bale Peeking Out & Hoist Pulley Beam!
  const hoistBeam = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.10, 0.42, 2, 0.018), whiteTrim);
  hoistBeam.position.set(0, 2.24, 1.38);
  const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 14), darkIronMat);
  pulleyWheel.rotation.y = Math.PI / 2;
  pulleyWheel.position.set(0, 2.14, 1.50);
  barn.add(hoistBeam, pulleyWheel);

  const loftFrame = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.44, 0.08, 2, 0.018), whiteTrim);
  loftFrame.position.set(0, 1.76, 1.25);
  const loftRecess = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.09), darkInteriorMat);
  loftRecess.position.set(0, 1.76, 1.255);
  // Warm golden hay bale peeking right out of the open barn loft!
  const loftHay = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.16, 0.18, 2, 0.025), hayMat);
  loftHay.position.set(-0.02, 1.67, 1.27);
  // Pair of open hinged red barn hayloft shutters angled cleanly outward!
  [-1, 1].forEach((side) => {
    const shutter = new THREE.Group();
    shutter.position.set(side * 0.21, 1.76, 1.27);
    shutter.rotation.y = side * 0.58;
    const sBorder = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.36, 0.032, 2, 0.008), whiteTrim);
    sBorder.position.x = side * 0.095;
    const sPanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.30, 0.038), darkRedWood);
    sPanel.position.x = side * 0.095;
    shutter.add(sBorder, sPanel);
    barn.add(shutter);
  });
  barn.add(loftFrame, loftRecess, loftHay);

  // Iconic Sliding White X-Braced Double Barn Doors + Iron Overhead Track Rail + Warm Gooseneck Barn Sconce!
  const doorFrame = new THREE.Mesh(new RoundedBoxGeometry(1.06, 1.00, 0.08, 2, 0.02), whiteTrim);
  doorFrame.position.set(0, 0.62, 1.255);
  const doorInner = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.88, 0.09, 2, 0.015), darkRedWood);
  doorInner.position.set(0, 0.62, 1.265);
  const centerSplit = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.88, 0.105), whiteTrim);
  centerSplit.position.set(0, 0.62, 1.27);
  barn.add(doorFrame, doorInner, centerSplit);

  // Double-leaf crisp X-braces (left door leaf + right door leaf!) + forged-iron handles
  [-0.225, 0.225].forEach((dx) => {
    const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.90, 0.105), whiteTrim);
    d1.position.set(dx, 0.62, 1.27);
    d1.rotation.z = 0.44;
    const d2 = d1.clone();
    d2.rotation.z = -0.44;
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.025, 0.14, 0.04, 2, 0.008), darkIronMat);
    handle.position.set(dx > 0 ? 0.065 : -0.065, 0.60, 1.325);
    barn.add(d1, d2, handle);
  });

  // Overhead forged-iron sliding door track rail & 4 roller hangers
  const doorTrack = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.045, 0.06, 2, 0.01), darkIronMat);
  doorTrack.position.set(0, 1.16, 1.29);
  barn.add(doorTrack);
  [-0.36, -0.10, 0.10, 0.36].forEach((hx) => {
    const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.10, 0.05), darkIronMat);
    hanger.position.set(hx, 1.13, 1.30);
    barn.add(hanger);
  });

  // Warm glowing gooseneck barn lantern mounted above the sliding doors!
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8), darkIronMat);
  lampArm.rotation.x = Math.PI / 2;
  lampArm.position.set(0, 1.34, 1.34);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.06, 14), darkIronMat);
  lampShade.position.set(0, 1.32, 1.42);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), lanternBulbMat);
  lampBulb.position.set(0, 1.28, 1.42);
  const lampHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: barnLampHaloTex, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  lampHalo.position.set(0, 1.28, 1.44);
  lampHalo.scale.set(0.55, 0.55, 1);
  barn.add(lampArm, lampShade, lampBulb, lampHalo);

  // Crisp chamfered white corner pilasters + warm-glowing framed 4-pane side barn windows on BOTH sides!
  [[-1.05, 1.25], [1.05, 1.25], [-1.05, -1.25], [1.05, -1.25]].forEach(([cx, cz]) => {
    const trim = new THREE.Mesh(new RoundedBoxGeometry(0.11, 1.34, 0.11, 2, 0.02), whiteTrim);
    trim.position.set(cx, 0.79, cz);
    barn.add(trim);
  });
  [-1, 1].forEach((side) => {
    [-0.64, 0.0, 0.64].forEach((wz) => {
      const wg = new THREE.Group();
      wg.position.set(side * 1.06, 0.88, wz);
      wg.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      const wf = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.40, 0.055, 2, 0.012), whiteTrim);
      const wp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.065), warmBarnGlass);
      const mh = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.025, 0.072), whiteTrim);
      const mv = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.32, 0.072), whiteTrim);
      const sill = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.04, 0.09, 2, 0.01), whiteTrim);
      sill.position.set(0, -0.21, 0.02);
      wg.add(wf, wp, mh, mv, sill);
      barn.add(wg);
    });
  });

  // Charming farmyard props beside the barn: stacked golden hay bales tied with twine + oak water barrel!
  [
    [-1.24, 0.16, 0.78, 0.12],
    [-1.26, 0.16, 0.34, -0.08],
    [-1.25, 0.38, 0.56, 0.05],
  ].forEach(([hx, hy, hz, hRot]) => {
    const bale = new THREE.Group();
    bale.position.set(hx, hy, hz);
    bale.rotation.y = hRot;
    bale.add(new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.22, 0.40, 3, 0.04), hayMat));
    [-0.10, 0.10].forEach((tz) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.232, 0.018), twineMat);
      strap.position.z = tz;
      bale.add(strap);
    });
    barn.add(bale);
  });
  // Miniature oak rain barrel with forged-iron hoops near front-left corner
  const barrelMat = new THREE.MeshStandardMaterial({ map: wood, color: '#9c673b', roughness: 0.72 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.115, 0.34, 14), barrelMat);
  barrel.position.set(-1.24, 0.17, 1.15);
  barn.add(barrel);
  [0.10, 0.25].forEach((hy) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.010, 6, 16), darkIronMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(-1.24, hy, 1.15);
    barn.add(hoop);
  });

  enableShadows(barn);
  group.add(barn);

  // Handcrafted 12-Blade Galvanized Steel Countryside Farm Windmill (spaced cleanly clear of barn roof eaves!)
  const windmill = new THREE.Group();
  windmill.position.copy(toWorld(-2.82, 7.35, 0));
  windmill.rotation.y = 0.52;
  addContactShadow(windmill, 0.56, 0.56, 0.56);
  const wmTowerMat = new THREE.MeshStandardMaterial({ map: wood, color: '#7a5233', roughness: 0.78 });
  const wmSteelMat = new THREE.MeshPhysicalMaterial({ color: '#d5dde8', roughness: 0.30, metalness: 0.65, clearcoat: 0.35 });
  const wmDarkSteel = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.42, metalness: 0.68 });
  const wmRedTipMat = new THREE.MeshPhysicalMaterial({ color: '#dc2626', roughness: 0.34, clearcoat: 0.45 });

  // 4 tapered smooth wooden derrick legs anchored on stone footing pads
  const legCorners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const towerH = 2.42;
  const botSpread = 0.32;
  const topSpread = 0.095;
  const addTowerStrut = (p0, p1, r, mat) => {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, len, 10), mat);
    strut.position.copy(p0).add(p1).multiplyScalar(0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    windmill.add(strut);
  };

  legCorners.forEach(([sx, sz]) => {
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.07, 0.14, 2, 0.018), stonePlinthMat);
    pad.position.set(sx * botSpread, 0.035, sz * botSpread);
    windmill.add(pad);
    addTowerStrut(
      new THREE.Vector3(sx * botSpread, 0.04, sz * botSpread),
      new THREE.Vector3(sx * topSpread, towerH, sz * topSpread),
      0.036,
      wmTowerMat
    );
  });

  // 3 tiers of horizontal girts + fine steel diagonal X-braces across all 4 tower bays + upper maintenance platform!
  const tierHeights = [0.68, 1.34, 1.96];
  const spreadAt = (y) => THREE.MathUtils.lerp(botSpread, topSpread, y / towerH);
  const edgePairs = [
    [[-1, -1], [1, -1]],
    [[1, -1], [1, 1]],
    [[1, 1], [-1, 1]],
    [[-1, 1], [-1, -1]],
  ];
  tierHeights.forEach((ty, tIdx) => {
    const sp = spreadAt(ty);
    const prevY = tIdx === 0 ? 0.06 : tierHeights[tIdx - 1];
    const prevSp = spreadAt(prevY);
    edgePairs.forEach(([[ax, az], [bx, bz]]) => {
      // Horizontal wooden girt bar
      addTowerStrut(new THREE.Vector3(ax * sp, ty, az * sp), new THREE.Vector3(bx * sp, ty, bz * sp), 0.020, wmTowerMat);
      // Criss-crossing slim steel tension X-braces
      addTowerStrut(new THREE.Vector3(ax * prevSp, prevY, az * prevSp), new THREE.Vector3(bx * sp, ty, bz * sp), 0.0085, wmDarkSteel);
      addTowerStrut(new THREE.Vector3(bx * prevSp, prevY, bz * prevSp), new THREE.Vector3(ax * sp, ty, az * sp), 0.0085, wmDarkSteel);
    });
  });

  // Cute wooden upper maintenance deck platform & iron turntable crown
  const wmDeck = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.045, 0.38, 2, 0.012), wmTowerMat);
  wmDeck.position.y = 1.98;
  const wmCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.12, 16), wmDarkSteel);
  wmCrown.position.y = towerH + 0.02;
  const wmGearbox = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.16, 0.30, 3, 0.04), wmDarkSteel);
  wmGearbox.position.set(0, towerH + 0.14, 0.04);
  windmill.add(wmDeck, wmCrown, wmGearbox);

  // Authentic galvanized steel tail boom & trapezoidal red-tipped directional rudder vane!
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.62, 8), wmDarkSteel);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, towerH + 0.14, -0.34);
  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(0, -0.06);
  vaneShape.lineTo(0.42, -0.18);
  vaneShape.lineTo(0.42, 0.18);
  vaneShape.lineTo(0, 0.08);
  vaneShape.closePath();
  const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
  vaneGeo.rotateY(Math.PI / 2);
  const vaneMesh = new THREE.Mesh(vaneGeo, wmSteelMat);
  vaneMesh.position.set(-0.008, towerH + 0.15, -0.34);
  const vaneRedTip = new THREE.Mesh(new RoundedBoxGeometry(0.026, 0.32, 0.10, 2, 0.006), wmRedTipMat);
  vaneRedTip.position.set(0, towerH + 0.15, -0.71);
  windmill.add(tailBoom, vaneMesh, vaneRedTip);

  // Authentic 12-Blade Galvanized Steel Farm Wind-Wheel with Concentric Support Rings & Nose Cone Spinner!
  const windmillBlades = new THREE.Group();
  windmillBlades.position.set(0, towerH + 0.14, 0.24);
  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 16), wmRedTipMat);
  noseCone.rotation.x = Math.PI / 2;
  noseCone.position.z = 0.05;
  const hubDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 16), wmDarkSteel);
  hubDisc.rotation.x = Math.PI / 2;
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.014, 8, 36), wmDarkSteel);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.011, 8, 28), wmDarkSteel);
  windmillBlades.add(noseCone, hubDisc, outerRim, innerRim);

  // 6 crisp radial steel spokes + 12 pitched fan blades catching studio sunlight gracefully!
  const spokeGeo = new THREE.CylinderGeometry(0.008, 0.010, 0.54, 6);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.042, 0.14);
  bladeShape.lineTo(0.042, 0.14);
  bladeShape.lineTo(0.088, 0.60);
  bladeShape.quadraticCurveTo(0, 0.63, -0.088, 0.60);
  bladeShape.closePath();
  const fanBladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.008, bevelEnabled: false });
  fanBladeGeo.translate(0, 0, -0.004);

  for (let s = 0; s < 6; s++) {
    const spokeWrap = new THREE.Group();
    spokeWrap.rotation.z = (s / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(spokeGeo, wmDarkSteel);
    sp.position.y = 0.27;
    spokeWrap.add(sp);
    windmillBlades.add(spokeWrap);
  }
  for (let b = 0; b < 12; b++) {
    const arm = new THREE.Group();
    arm.rotation.z = (b / 12) * Math.PI * 2;
    const blade = new THREE.Mesh(fanBladeGeo, wmSteelMat);
    blade.rotation.y = 0.44;
    arm.add(blade);
    windmillBlades.add(arm);
  }
  windmill.add(windmillBlades);
  enableShadows(windmill);
  group.add(windmill);

  // 2. Smooth Wood-Textured Post-and-Rail Ranch Fence Enclosure (NW pasture)
  const fenceMat = new THREE.MeshStandardMaterial({ map: wood, color: '#a57144', roughness: 0.76 });
  const fenceCorners = [
    [-9.8, 8.6],
    [-9.8, 10.9],
    [-3.1, 10.9],
    [-3.1, 8.6],
    [-6.6, 8.6],
  ];
  const fencePostGeo = new THREE.CylinderGeometry(0.054, 0.062, 0.56, 12);
  const addFenceSpan = (a, b) => {
    const pA = toWorld(a[0], a[1], 0);
    const pB = toWorld(b[0], b[1], 0);
    const dist = pA.distanceTo(pB);
    const posts = Math.max(2, Math.round(dist / 0.85));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const post = new THREE.Mesh(fencePostGeo, fenceMat);
      post.position.lerpVectors(pA, pB, t);
      post.position.y = 0.28;
      post.castShadow = true;
      group.add(post);
    }
    const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
    const angle = Math.atan2(pB.x - pA.x, pB.z - pA.z);
    [0.2, 0.42].forEach((ry) => {
      const rail = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.058, dist, 2, 0.012), fenceMat);
      rail.position.set(mid.x, ry, mid.z);
      rail.rotation.y = angle;
      rail.castShadow = true;
      group.add(rail);
    });
  };
  for (let i = 0; i < fenceCorners.length - 1; i++) {
    addFenceSpan(fenceCorners[i], fenceCorners[i + 1]);
  }

  // 3. Five adorable silky-smooth sculpted Holstein dairy cows grazing across the pasture!
  const cowCoatMats = [0, 1, 2].map(
    (v) =>
      new THREE.MeshPhysicalMaterial({
        map: createHolsteinCoatTexture(v),
        roughness: 0.44,
        clearcoat: 0.24,
        clearcoatRoughness: 0.42,
      })
  );
  const cowCreamMat = new THREE.MeshPhysicalMaterial({ color: '#faf6ee', roughness: 0.45, clearcoat: 0.2 });
  const cowDarkMat = new THREE.MeshPhysicalMaterial({ color: '#1e242c', roughness: 0.38, clearcoat: 0.35 });
  const cowPinkMat = new THREE.MeshPhysicalMaterial({ color: '#f3b2b9', roughness: 0.5, clearcoat: 0.18 });
  const cowHornMat = new THREE.MeshStandardMaterial({ color: '#e5d4b3', roughness: 0.48 });
  const cowEyeMat = new THREE.MeshPhysicalMaterial({ color: '#09090b', roughness: 0.08, clearcoat: 1.0 });

  // Shared smooth sculpted Holstein cow geometries
  const cowBodyGeo = new THREE.CapsuleGeometry(0.165, 0.34, 12, 22);
  cowBodyGeo.rotateZ(Math.PI / 2);
  const cowNeckGeo = new THREE.CylinderGeometry(0.082, 0.118, 0.18, 16);
  cowNeckGeo.rotateZ(-0.78);
  const cowHeadGeo = new THREE.SphereGeometry(0.112, 18, 14);
  const cowSnoutGeo = new THREE.CapsuleGeometry(0.062, 0.048, 8, 14);
  cowSnoutGeo.rotateX(Math.PI / 2);
  const cowEarGeo = new THREE.SphereGeometry(0.052, 12, 10);
  const cowHornGeo = new THREE.ConeGeometry(0.022, 0.075, 10);
  const cowEyeGeo = new THREE.SphereGeometry(0.019, 10, 8);
  const cowNostrilGeo = new THREE.SphereGeometry(0.012, 8, 6);
  const cowUdderGeo = new THREE.SphereGeometry(0.072, 14, 10);
  const cowLegUpperGeo = new THREE.CylinderGeometry(0.04, 0.028, 0.18, 12);
  const cowHoofGeo = new THREE.CylinderGeometry(0.027, 0.032, 0.045, 12);
  const cowTailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.045, -0.055, 0),
    new THREE.Vector3(-0.068, -0.145, 0),
    new THREE.Vector3(-0.052, -0.22, 0),
  ]);
  const cowTailGeo = new THREE.TubeGeometry(cowTailCurve, 12, 0.014, 8, false);
  const cowTailTuftGeo = new THREE.SphereGeometry(0.032, 10, 8);

  const cowSpots = [
    { x: -8.9, y: 9.2, rot: 0.45 },
    { x: -7.7, y: 10.2, rot: -0.7 },
    { x: -6.6, y: 9.2, rot: 1.8 },
    { x: -5.5, y: 10.2, rot: 2.5 },
    { x: -4.4, y: 9.3, rot: -1.3 },
  ];
  cowSpots.forEach((spot, idx) => {
    const cow = new THREE.Group();
    cow.position.copy(toWorld(spot.x, spot.y, 0));
    cow.rotation.y = spot.rot;
    addContactShadow(cow, 0.46, 0.34, 0.46);

    // Smooth plump rounded barrel torso with organic spotted Holstein coat
    const torso = new THREE.Mesh(cowBodyGeo, cowCoatMats[idx % cowCoatMats.length]);
    torso.scale.set(1.0, 0.96, 0.92);
    torso.position.set(0, 0.345, 0);
    cow.add(torso);

    // Subtle rosy udder neatly underneath rear belly
    const udder = new THREE.Mesh(cowUdderGeo, cowPinkMat);
    udder.scale.set(1.15, 0.72, 0.95);
    udder.position.set(-0.09, 0.195, 0);
    cow.add(udder);

    // Smooth arched neck & adorable sculpted head with rosy muzzle, eyes, ears & little horns!
    const headGroup = new THREE.Group();
    headGroup.position.set(0.28, 0.41, 0);

    const neck = new THREE.Mesh(cowNeckGeo, cowCreamMat);
    neck.position.set(0.03, 0.02, 0);
    headGroup.add(neck);

    const head = new THREE.Mesh(cowHeadGeo, cowCreamMat);
    head.scale.set(1.16, 0.94, 0.88);
    head.position.set(0.115, 0.065, 0);
    headGroup.add(head);

    // Cute dark forehead spot patch on alternating cows
    const browSpot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), cowDarkMat);
    browSpot.scale.set(0.95, 0.72, 0.85);
    browSpot.position.set(0.105, 0.115, idx % 2 === 0 ? 0.042 : -0.042);
    headGroup.add(browSpot);

    const snout = new THREE.Mesh(cowSnoutGeo, cowPinkMat);
    snout.scale.set(0.88, 0.82, 1.05);
    snout.position.set(0.215, 0.028, 0);
    headGroup.add(snout);

    [-0.032, 0.032].forEach((nz) => {
      const nostril = new THREE.Mesh(cowNostrilGeo, cowDarkMat);
      nostril.position.set(0.264, 0.035, nz);
      headGroup.add(nostril);
    });

    [-0.072, 0.072].forEach((ez) => {
      const eye = new THREE.Mesh(cowEyeGeo, cowEyeMat);
      eye.position.set(0.165, 0.088, ez);
      headGroup.add(eye);

      const ear = new THREE.Mesh(cowEarGeo, idx % 2 === 0 ? cowDarkMat : cowCreamMat);
      ear.scale.set(0.68, 0.42, 1.38);
      ear.position.set(0.058, 0.118, ez * 1.65);
      ear.rotation.x = ez > 0 ? -0.35 : 0.35;
      ear.rotation.y = ez > 0 ? -0.25 : 0.25;
      headGroup.add(ear);

      const horn = new THREE.Mesh(cowHornGeo, cowHornMat);
      horn.position.set(0.088, 0.162, ez * 0.85);
      horn.rotation.x = ez > 0 ? 0.42 : -0.42;
      horn.rotation.z = -0.18;
      headGroup.add(horn);
    });
    cow.add(headGroup);

    // Graceful curved swishing tail with brushy dark tip
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.31, 0.40, 0);
    const tail = new THREE.Mesh(cowTailGeo, cowCreamMat);
    const tuft = new THREE.Mesh(cowTailTuftGeo, cowDarkMat);
    tuft.scale.set(0.85, 1.45, 0.85);
    tuft.position.set(-0.05, -0.23, 0);
    tailPivot.add(tail, tuft);
    cow.add(tailPivot);

    // 4 smooth tapering cream legs ending in dark glossy hooves
    const legs = [];
    [[-0.19, -0.095], [-0.19, 0.095], [0.19, -0.095], [0.19, 0.095]].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.225, lz);
      const leg = new THREE.Mesh(cowLegUpperGeo, cowCreamMat);
      leg.position.y = -0.09;
      const hoof = new THREE.Mesh(cowHoofGeo, cowDarkMat);
      hoof.position.y = -0.20;
      hip.add(leg, hoof);
      cow.add(hip);
      legs.push(hip);
    });

    enableShadows(cow);
    group.add(cow);
    cows.push({
      group: cow,
      head: headGroup,
      tail: tailPivot,
      legs,
      gx: spot.x,
      gy: spot.y,
      targetX: spot.x + (idx % 2 ? -0.65 : 0.65),
      targetY: spot.y + (idx % 3 === 0 ? 0.45 : -0.35),
      facing: spot.rot,
      grazeTimer: idx * 1.1,
      speed: 0.32 + (idx % 3) * 0.07,
      phase: idx * 1.4,
    });
  });

  // 4. Handcrafted Botanical Kitchen Vegetable Garden Plot at (-9.6, 4.6)
  const garden = new THREE.Group();
  garden.position.copy(toWorld(-9.6, 4.6, 0));
  garden.rotation.y = 0.08;
  addContactShadow(garden, 1.56, 1.14, 0.56);

  const soilMat = new THREE.MeshStandardMaterial({
    map: tilledSoil,
    bumpMap: mossBump,
    bumpScale: 0.036,
    roughness: 0.94,
    envMapIntensity: 0.14,
  });
  const borderWoodMat = new THREE.MeshStandardMaterial({ map: wood, color: '#9c683c', roughness: 0.78 });
  const borderCornerMat = new THREE.MeshStandardMaterial({ map: wood, color: '#784c29', roughness: 0.82 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#c4a46a', roughness: 0.68 });
  const zincMat = new THREE.MeshPhysicalMaterial({ color: '#b8c4d0', roughness: 0.34, metalness: 0.68, clearcoat: 0.3 });
  const cabbageHeartMat = new THREE.MeshStandardMaterial({ color: '#d9f99d', roughness: 0.52 });
  const carrotMat = new THREE.MeshPhysicalMaterial({ color: '#f97316', roughness: 0.42, clearcoat: 0.22 });
  const pumpkinMat = new THREE.MeshPhysicalMaterial({ color: '#ea580c', roughness: 0.38, clearcoat: 0.32 });
  const tomatoFruitMat = new THREE.MeshPhysicalMaterial({ color: '#ef4444', roughness: 0.16, clearcoat: 0.88, envMapIntensity: 1.2 });
  const calyxMat = new THREE.MeshStandardMaterial({ color: '#2f7a24', roughness: 0.62 });
  const carrotTopMat = new THREE.MeshStandardMaterial({
    map: palmFrond,
    alphaTest: 0.34,
    roughness: 0.62,
    side: THREE.DoubleSide,
    envMapIntensity: 0.30,
  });
  const tomatoLeafMat = new THREE.MeshStandardMaterial({
    map: leafSpray,
    alphaTest: 0.38,
    vertexColors: true,
    roughness: 0.66,
    side: THREE.DoubleSide,
    envMapIntensity: 0.28,
  });
  const tomatoCoreMat = new THREE.MeshStandardMaterial({ map: foliageCluster, color: '#1b4d1a', roughness: 0.9 });
  const cuppedLeafMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.56,
    side: THREE.DoubleSide,
    envMapIntensity: 0.24,
  });

  // Helper: genuine curved 3D cupped & ruffled botanical leaf blade for layered cabbages & butterhead lettuce!
  const makeCuppedLeafGeo = (len, wid, cupDepth, liftY, curlTip, baseHex, midHex, edgeHex) => {
    const segL = 6;
    const segW = 4;
    const verts = [];
    const cols = [];
    const idxs = [];
    const cBase = new THREE.Color(baseHex);
    const cMid = new THREE.Color(midHex);
    const cEdge = new THREE.Color(edgeHex);
    const cOut = new THREE.Color();

    for (let i = 0; i <= segL; i++) {
      const s = i / segL;
      const wHalf = wid * 0.5 * Math.pow(Math.sin(s * Math.PI), 0.65) * (0.68 + 0.52 * Math.sin(s * Math.PI * 0.82));
      for (let j = 0; j <= segW; j++) {
        const u = (j / segW) * 2 - 1;
        const ruffle = Math.sin(u * Math.PI * 2.5 + s * 4.5) * 0.008 * Math.abs(u) * s;
        const x = u * wHalf;
        const y = Math.sin(s * Math.PI * 0.72) * liftY - Math.pow(s, 2.3) * curlTip + u * u * cupDepth + ruffle;
        const z = s * len;
        verts.push(x, y, z);

        const edgeAmt = Math.min(1, Math.abs(u) * 0.65 + s * 0.55);
        if (edgeAmt < 0.45) cOut.lerpColors(cBase, cMid, edgeAmt / 0.45);
        else cOut.lerpColors(cMid, cEdge, (edgeAmt - 0.45) / 0.55);
        cols.push(cOut.r, cOut.g, cOut.b);
      }
    }
    const rowW = segW + 1;
    for (let i = 0; i < segL; i++) {
      for (let j = 0; j < segW; j++) {
        const a = i * rowW + j;
        const b = (i + 1) * rowW + j;
        const c = (i + 1) * rowW + (j + 1);
        const d = i * rowW + (j + 1);
        idxs.push(a, d, b, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idxs);
    g.computeVertexNormals();
    return g;
  };

  // Sculpted dark tilled loam base + chamfered cedar sleeper frame + 4 corner pegs!
  const plotBase = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.09, 1.82, 2, 0.015), soilMat);
  plotBase.position.y = 0.045;
  garden.add(plotBase);

  [
    [0, 0.072, -0.93, 2.74, 0.145, 0.095],
    [0, 0.072, 0.93, 2.74, 0.145, 0.095],
    [-1.33, 0.072, 0, 0.095, 0.145, 1.92],
    [1.33, 0.072, 0, 0.095, 0.145, 1.92],
  ].forEach(([bx, by, bz, bw, bh, bd]) => {
    const rail = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, bd, 2, 0.018), borderWoodMat);
    rail.position.set(bx, by, bz);
    garden.add(rail);
  });
  [[-1.33, -0.93], [1.33, -0.93], [-1.33, 0.93], [1.33, 0.93]].forEach(([px, pz]) => {
    const peg = new THREE.Mesh(new RoundedBoxGeometry(0.125, 0.185, 0.125, 2, 0.022), borderCornerMat);
    peg.position.set(px, 0.092, pz);
    garden.add(peg);
  });

  // Shared botanical crop geometries
  const cabInnerLeafGeo = makeCuppedLeafGeo(0.115, 0.11, 0.028, 0.075, 0.016, '#ecfccb', '#84cc16', '#4d9b36');
  const cabOuterLeafGeo = makeCuppedLeafGeo(0.145, 0.135, 0.026, 0.058, 0.032, '#bef264', '#4da332', '#2f7a24');
  const letInnerLeafGeo = makeCuppedLeafGeo(0.115, 0.115, 0.026, 0.088, 0.014, '#f7fee7', '#a3e635', '#65a30d');
  const letOuterLeafGeo = makeCuppedLeafGeo(0.155, 0.14, 0.022, 0.068, 0.036, '#d9f99d', '#7cc73b', '#4d9b36');
  const cabHeartGeo = new THREE.SphereGeometry(0.058, 12, 10);
  const carrotBodyGeo = new THREE.ConeGeometry(0.048, 0.15, 12);
  carrotBodyGeo.rotateX(Math.PI);
  const carrotFrondGeo = createArchedPalmFrondGeo(0.18, 0.085, 0.075, 0.055, 6, 3);
  const tomatoVineGeo = createLeafyCanopyGeo(
    [
      { cx: 0, cy: 0.14, cz: 0, r: 0.105, cards: 8, cardScale: 0.20 },
      { cx: 0, cy: 0.26, cz: 0, r: 0.085, cards: 7, cardScale: 0.17 },
    ],
    9.4,
    '#1c521b',
    '#43942a',
    '#9ae04a'
  );
  const tomatoCoreGeo = new THREE.SphereGeometry(0.065, 10, 8);
  const tomatoFruitGeo = new THREE.SphereGeometry(0.033, 12, 10);
  const calyxGeo = new THREE.ConeGeometry(0.018, 0.016, 5);
  const stakeGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.44, 8);
  const ridgeGeo = new THREE.CapsuleGeometry(0.088, 2.16, 6, 12);
  ridgeGeo.rotateZ(Math.PI / 2);

  // Subtle horizontal bamboo trellis rail linking the cherry-tomato stakes along Row 3!
  const trellisRail = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 2.12, 8), bambooMat);
  trellisRail.rotation.z = Math.PI / 2;
  trellisRail.position.set(0, 0.36, -0.62 + 3 * 0.42);
  garden.add(trellisRail);

  const markerColors = ['#4d9b36', '#84cc16', '#f97316', '#ef4444'];
  for (let row = 0; row < 4; row++) {
    const rz = -0.62 + row * 0.42;
    const ridge = new THREE.Mesh(ridgeGeo, soilMat);
    ridge.scale.set(1, 0.62, 1.28);
    ridge.position.set(0, 0.075, rz);
    garden.add(ridge);

    // Cute tiny wooden row marker stake at the left end of each soil bed
    const markerStick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), borderWoodMat);
    markerStick.position.set(-1.19, 0.15, rz);
    const markerTag = new THREE.Mesh(
      new RoundedBoxGeometry(0.03, 0.068, 0.095, 1, 0.008),
      new THREE.MeshStandardMaterial({ color: markerColors[row], roughness: 0.5 })
    );
    markerTag.position.set(-1.19, 0.23, rz);
    markerTag.rotation.z = -0.22;
    garden.add(markerStick, markerTag);

    for (let col = 0; col < 6; col++) {
      const cx = -0.96 + col * 0.385;
      if (row === 0) {
        // Row 0: Sculpted Multi-Layered Cupped Emerald Cabbages (11 curved overlapping leaves cradling pale heart!)
        const cab = new THREE.Group();
        cab.position.set(cx, 0.115, rz);
        cab.rotation.y = col * 1.05;
        const heart = new THREE.Mesh(cabHeartGeo, cabbageHeartMat);
        heart.scale.set(1.0, 0.85, 1.0);
        heart.position.y = 0.042;
        cab.add(heart);
        for (let lf = 0; lf < 5; lf++) {
          const leaf = new THREE.Mesh(cabInnerLeafGeo, cuppedLeafMat);
          leaf.rotation.y = (lf / 5) * Math.PI * 2;
          leaf.position.y = 0.02;
          cab.add(leaf);
        }
        for (let lf = 0; lf < 6; lf++) {
          const leaf = new THREE.Mesh(cabOuterLeafGeo, cuppedLeafMat);
          leaf.rotation.y = ((lf + 0.5) / 6) * Math.PI * 2;
          leaf.position.y = 0.005;
          cab.add(leaf);
        }
        garden.add(cab);
      } else if (row === 1) {
        // Row 1: Lush Ruffled Butterhead Lettuce Rosettes (12 airy overlapping curly salad leaves!)
        const letHead = new THREE.Group();
        letHead.position.set(cx, 0.115, rz);
        letHead.rotation.y = col * 1.35 + 0.4;
        for (let lf = 0; lf < 5; lf++) {
          const leaf = new THREE.Mesh(letInnerLeafGeo, cuppedLeafMat);
          leaf.rotation.y = (lf / 5) * Math.PI * 2;
          leaf.position.y = 0.022;
          letHead.add(leaf);
        }
        for (let lf = 0; lf < 7; lf++) {
          const leaf = new THREE.Mesh(letOuterLeafGeo, cuppedLeafMat);
          leaf.rotation.y = ((lf + 0.4) / 7) * Math.PI * 2;
          leaf.position.y = 0.004;
          letHead.add(leaf);
        }
        garden.add(letHead);
      } else if (row === 2) {
        // Row 2: Plump Bright-Orange Carrots Visibly Peeking Out of Rich Soil + Feathery Lacy Frond Tops!
        const car = new THREE.Group();
        car.position.set(cx, 0.135, rz);
        const carrot = new THREE.Mesh(carrotBodyGeo, carrotMat);
        carrot.position.y = -0.025;
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 8), carrotMat);
        crown.scale.set(1, 0.45, 1);
        crown.position.y = 0.048;
        car.add(carrot, crown);
        for (let fl = 0; fl < 5; fl++) {
          const frond = new THREE.Mesh(carrotFrondGeo, carrotTopMat);
          frond.position.y = 0.048;
          frond.rotation.y = (fl / 5) * Math.PI * 2 + col * 0.7;
          frond.rotation.z = 0.22 + (fl % 2) * 0.18;
          car.add(frond);
        }
        garden.add(car);
      } else {
        // Row 3: Staked Leafy Cherry-Tomato Vines with Bamboo Stakes & Glossy Red Tomatoes Peeking Out!
        const vine = new THREE.Group();
        vine.position.set(cx, 0.10, rz);
        const stake = new THREE.Mesh(stakeGeo, bambooMat);
        stake.position.set(0.02, 0.21, -0.02);
        vine.add(stake);

        const foliage = new THREE.Mesh(tomatoVineGeo, tomatoLeafMat);
        foliage.rotation.y = col * 1.4;
        vine.add(foliage);
        const core = new THREE.Mesh(tomatoCoreGeo, tomatoCoreMat);
        core.scale.set(0.9, 1.35, 0.9);
        core.position.y = 0.16;
        vine.add(core);

        for (let tm = 0; tm < 4; tm++) {
          const a = (tm / 4) * Math.PI * 2 + col * 1.1;
          const rOff = 0.088 + (tm % 2) * 0.022;
          const ty = 0.12 + tm * 0.055;
          const fruit = new THREE.Mesh(tomatoFruitGeo, tomatoFruitMat);
          fruit.position.set(Math.cos(a) * rOff, ty, Math.sin(a) * rOff);
          const cap = new THREE.Mesh(calyxGeo, calyxMat);
          cap.position.set(Math.cos(a) * rOff, ty + 0.032, Math.sin(a) * rOff);
          vine.add(fruit, cap);
        }
        garden.add(vine);
      }
    }
  }

  // Charming Miniature Galvanized Watering Can & Plump Ribbed Heirloom Pumpkin right beside the garden corner!
  const can = new THREE.Group();
  can.position.set(1.16, 0.09, -0.78);
  can.rotation.y = -0.65;
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.098, 0.18, 16), zincMat);
  canBody.position.y = 0.09;
  const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.19, 10), zincMat);
  canSpout.position.set(0.11, 0.12, 0);
  canSpout.rotation.z = -0.72;
  const canRose = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.015, 0.028, 12), brassMat);
  canRose.position.set(0.18, 0.19, 0);
  canRose.rotation.z = -0.72;
  const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 16, Math.PI * 1.25), zincMat);
  canHandle.position.set(-0.04, 0.14, 0);
  canHandle.rotation.z = 0.45;
  can.add(canBody, canSpout, canRose, canHandle);
  garden.add(can);

  // Cute ribbed heirloom pumpkin resting beside the wooden garden corner
  const pumpkin = new THREE.Group();
  pumpkin.position.set(1.14, 0.17, 0.74);
  for (let rib = 0; rib < 6; rib++) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), pumpkinMat);
    const a = (rib / 6) * Math.PI * 2;
    lobe.scale.set(0.85, 0.78, 1.0);
    lobe.position.set(Math.cos(a) * 0.032, 0, Math.sin(a) * 0.032);
    pumpkin.add(lobe);
  }
  const pStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.06, 8), calyxMat);
  pStem.position.set(0, 0.075, 0);
  pStem.rotation.z = 0.25;
  pumpkin.add(pStem);
  garden.add(pumpkin);

  enableShadows(garden);
  group.add(garden);

  return { group, cows, barn, windmillBlades };
}

export function buildWaterfallAndStables() {
  const { cliffRock, cliffBump, wood, foliageCluster, palmFrond, waterNormal, hardwoodBark, leafSpray, grassTuft } = getSharedPbrTextures();
  const group = new THREE.Group();
  const animated = { streams: [], ripples: [], mistPuffs: [], foamCushions: [] };

  // 1. Sculpted Stratified Canyon Waterfall, Calm Crystal Plunge Cove & Lush Rainforest Foliage at (-5.8, -6.2)
  const wf = new THREE.Group();
  wf.position.copy(toWorld(-5.8, -6.2, 0));
  addContactShadow(wf, 2.85, 2.55, 0.56);

  // Natural matte-weathered stratified granite/limestone cliff material (ZERO shiny plasticine blobs!)
  const cliffRockMat = new THREE.MeshStandardMaterial({
    map: cliffRock,
    bumpMap: cliffBump,
    bumpScale: 0.088,
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.24,
  });
  const riverBoulderMat = new THREE.MeshStandardMaterial({
    map: cliffRock,
    bumpMap: cliffBump,
    bumpScale: 0.068,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.03,
    envMapIntensity: 0.34,
  });

  // 1a. Unified Carved Horseshoe Terraced Limestone/Granite Cliff Massif!
  const cliffGeo = createWaterfallCliffGeo();
  const cliffMesh = new THREE.Mesh(cliffGeo, cliffRockMat);
  cliffMesh.castShadow = true;
  cliffMesh.receiveShadow = true;
  wf.add(cliffMesh);

  // Chiseled angular-beveled natural granite river boulders & waterfall splash stones (ZERO shiny rubber spheres!)
  const boulderGeos = [
    createChiseledBoulderGeo(1.0, 1.4),
    createChiseledBoulderGeo(1.0, 4.7),
    createChiseledBoulderGeo(1.0, 8.3),
  ];
  [
    // Damp rugged granite splash boulders framing the cascade base
    [-0.74, 0.24, 0.56, 0.42, 0.34, 0.38, 0.5],
    [0.54, 0.26, 0.46, 0.44, 0.36, 0.40, -0.7],
    // Weathered river cobbles rimming the organic turquoise plunge pool shoreline
    [-1.42, 0.16, 1.12, 0.36, 0.22, 0.32, 1.2],
    [-1.08, 0.12, 1.56, 0.28, 0.16, 0.25, 2.1],
    [-0.74, 0.09, 1.80, 0.22, 0.12, 0.19, 0.4],
    [1.34, 0.16, 1.18, 0.38, 0.23, 0.32, -1.1],
    [0.98, 0.12, 1.62, 0.28, 0.16, 0.25, -2.0],
    [0.62, 0.09, 1.82, 0.22, 0.12, 0.19, 0.8],
    [1.64, 0.16, 0.78, 0.32, 0.20, 0.28, -0.4],
    [-1.68, 0.16, 0.74, 0.32, 0.20, 0.28, 1.6],
  ].forEach(([cx, cy, cz, sx, sy, sz, rot], i) => {
    const stone = new THREE.Mesh(boulderGeos[i % boulderGeos.length], riverBoulderMat);
    stone.position.set(cx, cy, cz);
    stone.scale.set(sx, sy, sz);
    stone.rotation.y = rot;
    stone.castShadow = true;
    stone.receiveShadow = true;
    wf.add(stone);
  });

  // 1b. Calm Crystal-Turquoise Mountain Plunge Cove (zero noisy white pixel-static sparkles!)
  const poolPts = sampleClosedCurve(
    [
      [-1.35, -0.35],
      [-1.55, -1.12],
      [-1.12, -1.78],
      [-0.22, -2.02],
      [0.68, -1.88],
      [1.32, -1.35],
      [1.38, -0.58],
      [0.62, -0.15],
      [-0.55, -0.15],
    ],
    6
  );
  const poolShape = new THREE.Shape();
  poolPts.forEach(([px, py], i) => {
    if (i === 0) poolShape.moveTo(px, py);
    else poolShape.lineTo(px, py);
  });
  poolShape.closePath();

  // Soft turquoise cove depth gradient fading organically into damp sand
  const shoreGradTex = createGlowPoolTexture(
    'rgba(16, 168, 188, 0.90)',
    'rgba(82, 214, 224, 0.56)',
    'rgba(218, 245, 240, 0)'
  );
  const shorePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 2.75),
    new THREE.MeshBasicMaterial({ map: shoreGradTex, transparent: true, depthWrite: false })
  );
  shorePlane.rotation.x = -Math.PI / 2;
  shorePlane.position.set(-0.08, 0.025, 1.08);
  wf.add(shorePlane);

  // Silky calm crystal-emerald resin pool surface (gentle smooth ripple scale -> zero specular pixel aliasing!)
  const poolGeo = new THREE.ExtrudeGeometry(poolShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.09,
    bevelSegments: 3,
  });
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: '#17b9c4',
    roughness: 0.14,
    metalness: 0.03,
    ior: 1.38,
    clearcoat: 0.68,
    clearcoatRoughness: 0.16,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.10, 0.10),
    clearcoatNormalMap: waterNormal,
    clearcoatNormalScale: new THREE.Vector2(0.06, 0.06),
    transparent: true,
    opacity: 0.78,
    envMapIntensity: 1.0,
    depthWrite: false,
  });
  const poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.position.set(0, 0.045, 0);
  wf.add(poolMesh);

  // Recessed upper mountain headwater spring tucked cleanly behind the carved stone spillway lip!
  const upperPond = new THREE.Mesh(new THREE.CircleGeometry(0.36, 22), poolMat);
  upperPond.rotation.x = -Math.PI / 2;
  upperPond.position.set(-0.08, 1.67, -0.60);
  wf.add(upperPond);

  // 1c. Silky Dual-Layer Continuously Scrolling Curved Waterfall Cascade pouring over carved stone lip!
  const waterfallTex1 = createWaterfallStreamTexture(false);
  const waterfallTex2 = createWaterfallStreamTexture(true);
  waterfallTex1.repeat.set(1, 1.25);
  waterfallTex2.repeat.set(1, 1.55);

  const mainCascadeGeo = createWaterfallCascadeGeo(0.68, 1.14, 1.66, 1.04, 24, 16);
  const mainCascadeMat = new THREE.MeshPhysicalMaterial({
    map: waterfallTex1,
    transparent: true,
    opacity: 0.94,
    roughness: 0.14,
    clearcoat: 0.75,
    emissive: '#38bdf8',
    emissiveIntensity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mainCascade = new THREE.Mesh(mainCascadeGeo, mainCascadeMat);
  mainCascade.position.set(-0.08, 0.065, -0.32);
  wf.add(mainCascade);

  const foamVeilGeo = createWaterfallCascadeGeo(0.60, 1.08, 1.68, 1.09, 24, 16);
  const foamVeilMat = new THREE.MeshBasicMaterial({
    map: waterfallTex2,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const foamVeil = new THREE.Mesh(foamVeilGeo, foamVeilMat);
  foamVeil.position.set(-0.08, 0.065, -0.28);
  wf.add(foamVeil);

  // Delicate secondary side trickle spilling gracefully over the wet right granite step!
  const sideTrickleGeo = createWaterfallCascadeGeo(0.20, 0.36, 0.86, 0.52, 14, 10);
  const sideTrickle = new THREE.Mesh(sideTrickleGeo, mainCascadeMat);
  sideTrickle.position.set(0.35, 0.065, 0.22);
  sideTrickle.rotation.y = 0.22;
  wf.add(sideTrickle);

  animated.waterfallTex1 = waterfallTex1;
  animated.waterfallTex2 = waterfallTex2;

  // 1d. Seamless Churning White Splash-Foam Apron + Billowing Foam Cushions + Soft Ripples + Dreamy Mist!
  const splashFoamTex = createGlowPoolTexture(
    'rgba(255, 255, 255, 0.95)',
    'rgba(224, 248, 255, 0.52)',
    'rgba(224, 248, 255, 0)'
  );
  // Flat feathered splash-foam apron seamlessly blending cascade base into turquoise water (zero cut-line!)
  const foamApron = new THREE.Mesh(
    new THREE.PlaneGeometry(1.78, 0.96),
    new THREE.MeshBasicMaterial({ map: splashFoamTex, transparent: true, opacity: 0.86, depthWrite: false })
  );
  foamApron.rotation.x = -Math.PI / 2;
  foamApron.position.set(-0.06, 0.095, 0.74);
  wf.add(foamApron);

  [
    [-0.10, 0.16, 0.78, 1.08],
    [-0.46, 0.14, 0.74, 0.76],
    [0.24, 0.14, 0.78, 0.80],
    [0.52, 0.12, 0.74, 0.56],
    [-0.08, 0.24, 0.72, 0.88],
    [-0.28, 0.18, 0.82, 0.68],
  ].forEach(([fx, fy, fz, fs], i) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: splashFoamTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      })
    );
    sp.position.set(fx, fy, fz);
    sp.scale.set(fs, fs * 0.58, 1);
    sp.userData = { baseScale: fs, phase: i * 1.15 };
    wf.add(sp);
    animated.foamCushions.push(sp);
  });

  // Soft feathered expanding concentric splash ripples
  const softRippleTex = createSoftRippleTexture();
  const rippleGeo = new THREE.PlaneGeometry(1.0, 1.0);
  rippleGeo.rotateX(-Math.PI / 2);
  for (let r = 0; r < 3; r++) {
    const rip = new THREE.Mesh(
      rippleGeo,
      new THREE.MeshBasicMaterial({
        map: softRippleTex,
        transparent: true,
        opacity: 0.60,
        depthWrite: false,
      })
    );
    rip.position.set(-0.08, 0.112, 0.88);
    rip.userData.phase = r / 3;
    wf.add(rip);
    animated.ripples.push(rip);
  }

  // Dreamy soft feathered radial mist sprites drifting gently upward from plunge cove
  const softMistTex = createGlowPoolTexture(
    'rgba(244, 252, 255, 0.44)',
    'rgba(220, 244, 255, 0.15)',
    'rgba(220, 244, 255, 0)'
  );
  for (let m = 0; m < 7; m++) {
    const mist = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softMistTex,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      })
    );
    mist.userData = { phase: m / 7, xOff: -0.45 + (m % 4) * 0.28 };
    wf.add(mist);
    animated.mistPuffs.push(mist);
  }

  // 1e. Lush Botanical Rainforest Bushes, Overhanging Cliff Trees, Multi-Frond Fern Rosettes & Grass Tufts (ZERO green balls!)
  const wfFoliagePalettes = [
    ['#266822', '#4da830', '#aef056'], // Sunlit Rainforest Emerald
    ['#337320', '#69b432', '#c8f25c'], // Warm Tropical Olive
    ['#1c5e2c', '#37953d', '#87e061'], // Deep Jungle Jade
  ];
  const wfBarkMat = new THREE.MeshStandardMaterial({ map: hardwoodBark, roughness: 0.88, envMapIntensity: 0.18 });
  const wfLeafMat = new THREE.MeshStandardMaterial({
    map: leafSpray,
    alphaTest: 0.38,
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.28,
  });
  const wfCoreMat = new THREE.MeshStandardMaterial({
    map: foliageCluster,
    color: '#1b4719',
    roughness: 0.92,
    envMapIntensity: 0.14,
  });
  const wfGrassMat = new THREE.MeshStandardMaterial({
    map: grassTuft,
    alphaTest: 0.34,
    roughness: 0.68,
    side: THREE.DoubleSide,
    envMapIntensity: 0.24,
  });
  const wfCoreGeo = createSmoothFoliageGeo(0.24, 3.1, '#133a14', '#1d4c19', '#2b6622', 12, 10);
  const wfGrassGeo = createGrassTuftGeo(0.42, 0.25);

  // Two lush irregular multi-bough rainforest bush shapes built from plush overlapping broadleaf cards!
  const jungleBushSpecA = [
    { cx: 0.0, cy: 0.24, cz: 0.0, r: 0.30, cards: 11, cardScale: 0.48 },
    { cx: -0.26, cy: 0.14, cz: 0.12, r: 0.24, cards: 8, cardScale: 0.40 },
    { cx: 0.25, cy: 0.15, cz: -0.10, r: 0.24, cards: 8, cardScale: 0.40 },
    { cx: 0.05, cy: 0.12, cz: 0.22, r: 0.20, cards: 7, cardScale: 0.36 },
  ];
  const jungleBushSpecB = [
    { cx: 0.0, cy: 0.22, cz: 0.0, r: 0.26, cards: 10, cardScale: 0.44 },
    { cx: 0.22, cy: 0.12, cz: 0.14, r: 0.20, cards: 7, cardScale: 0.36 },
    { cx: -0.20, cy: 0.14, cz: -0.12, r: 0.20, cards: 7, cardScale: 0.36 },
  ];
  const jungleBushGeos = wfFoliagePalettes.map((pal, pIdx) => [
    createLeafyCanopyGeo(jungleBushSpecA, 11.2 + pIdx * 2.9, pal[0], pal[1], pal[2]),
    createLeafyCanopyGeo(jungleBushSpecB, 17.5 + pIdx * 2.9, pal[0], pal[1], pal[2]),
  ]);

  // 11 organic rainforest foliage clusters draping the terraced cliff rim, shelves & canyon flanks!
  [
    // Lush upper rainforest crest framing the headwater spring
    { x: -0.92, y: 1.76, z: -0.84, s: 1.02, shape: 0, pal: 0 },
    { x: -0.10, y: 1.98, z: -1.24, s: 1.12, shape: 0, pal: 1 },
    { x: 0.86, y: 1.72, z: -0.80, s: 0.98, shape: 0, pal: 2 },
    // Mid terraced cliff shoulders
    { x: -1.58, y: 1.14, z: -0.58, s: 0.96, shape: 0, pal: 1 },
    { x: 1.52, y: 1.10, z: -0.52, s: 0.94, shape: 0, pal: 0 },
    { x: -1.84, y: 0.56, z: 0.26, s: 0.92, shape: 1, pal: 2 },
    { x: 1.78, y: 0.54, z: 0.32, s: 0.90, shape: 1, pal: 1 },
    // Lower rocky shore & rear cliff foothills
    { x: -1.68, y: 0.22, z: 0.92, s: 0.78, shape: 1, pal: 0 },
    { x: 1.62, y: 0.22, z: 0.96, s: 0.78, shape: 1, pal: 2 },
    { x: -1.32, y: 0.38, z: -1.18, s: 0.88, shape: 1, pal: 0 },
    { x: 1.26, y: 0.38, z: -1.14, s: 0.88, shape: 1, pal: 1 },
  ].forEach(({ x, y, z, s, shape, pal }, bIdx) => {
    const bush = new THREE.Group();
    bush.position.set(x, y, z);
    bush.scale.setScalar(s);
    bush.rotation.y = bIdx * 1.45;
    bush.add(new THREE.Mesh(jungleBushGeos[pal][shape], wfLeafMat));

    const core = new THREE.Mesh(wfCoreGeo, wfCoreMat);
    core.position.set(0, 0.16, 0);
    core.scale.set(shape === 0 ? 0.95 : 0.75, 0.65, shape === 0 ? 0.90 : 0.72);
    bush.add(core);

    enableShadows(bush);
    wf.add(bush);
  });

  // Two graceful miniature woodland canopy trees rooted on the upper left & right canyon shelves!
  const wfMiniBoughs = [
    { cx: 0.0, cy: 0.28, cz: 0.0, r: 0.28, cards: 9, cardScale: 0.45 },
    { cx: -0.25, cy: 0.09, cz: 0.14, r: 0.22, cards: 7, cardScale: 0.38 },
    { cx: 0.24, cy: 0.10, cz: -0.10, r: 0.22, cards: 7, cardScale: 0.38 },
    { cx: 0.04, cy: 0.06, cz: 0.22, r: 0.20, cards: 6, cardScale: 0.36 },
  ];
  const wfTwigGeo = createTaperedCurvedTrunkGeo(
    [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.11, 0.14, 0.04), new THREE.Vector3(0.22, 0.26, 0.08)],
    0.036,
    0.015,
    6,
    7
  );
  [
    { x: -1.24, y: 1.42, z: -0.22, leanX: 0.22, leanZ: 0.14, scale: 0.86, palIdx: 1 },
    { x: 1.18, y: 1.36, z: -0.14, leanX: -0.18, leanZ: 0.16, scale: 0.82, palIdx: 0 },
  ].forEach(({ x, y, z, leanX, leanZ, scale, palIdx }, tIdx) => {
    const miniTree = new THREE.Group();
    miniTree.position.set(x, y, z);
    miniTree.scale.setScalar(scale);

    const tGeo = createTaperedCurvedTrunkGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(leanX * 0.5, 0.38, leanZ * 0.5),
        new THREE.Vector3(leanX, 0.78, leanZ),
      ],
      0.095,
      0.046,
      10,
      10
    );
    miniTree.add(new THREE.Mesh(tGeo, wfBarkMat));

    for (let br = 0; br < 3; br++) {
      const tw = new THREE.Mesh(wfTwigGeo, wfBarkMat);
      tw.position.set(leanX * 0.82, 0.62 + (br % 2) * 0.08, leanZ * 0.82);
      tw.rotation.y = (br / 3) * Math.PI * 2 + tIdx * 0.9;
      miniTree.add(tw);
    }

    const mCrown = new THREE.Group();
    mCrown.position.set(leanX, 0.80, leanZ);
    const pal = wfFoliagePalettes[palIdx % wfFoliagePalettes.length];
    mCrown.add(new THREE.Mesh(createLeafyCanopyGeo(wfMiniBoughs, 4.2 + tIdx * 3.1, pal[0], pal[1], pal[2]), wfLeafMat));

    const core = new THREE.Mesh(wfCoreGeo, wfCoreMat);
    core.position.set(0, 0.15, 0);
    core.scale.set(0.82, 0.64, 0.82);
    mCrown.add(core);

    miniTree.add(mCrown);
    enableShadows(miniTree);
    wf.add(miniTree);
  });

  // 7 lush multi-frond tropical fern rosettes springing organically from stone crevices & river boulders!
  const wfFernGeo = createArchedPalmFrondGeo(0.58, 0.28, 0.16, 0.22, 10, 4);
  const wfFernMat = new THREE.MeshStandardMaterial({
    map: palmFrond,
    alphaTest: 0.34,
    roughness: 0.62,
    side: THREE.DoubleSide,
    envMapIntensity: 0.32,
  });
  [
    { x: -1.56, y: 0.24, z: 1.18, count: 4, baseRot: -2.1, s: 1.0 },
    { x: -1.12, y: 0.18, z: 1.54, count: 3, baseRot: -1.8, s: 0.85 },
    { x: 1.50, y: 0.24, z: 1.24, count: 4, baseRot: -0.6, s: 1.0 },
    { x: 1.06, y: 0.18, z: 1.60, count: 3, baseRot: -1.1, s: 0.85 },
    { x: -1.04, y: 1.18, z: 0.26, count: 3, baseRot: -1.5, s: 0.88 },
    { x: 0.98, y: 1.12, z: 0.32, count: 3, baseRot: -0.9, s: 0.88 },
    { x: -0.74, y: 1.72, z: -0.44, count: 3, baseRot: -1.3, s: 0.78 },
  ].forEach(({ x, y, z, count, baseRot, s }) => {
    for (let f = 0; f < count; f++) {
      const fern = new THREE.Mesh(wfFernGeo, wfFernMat);
      fern.position.set(x, y, z);
      fern.rotation.y = baseRot + (f - (count - 1) * 0.5) * 0.78;
      fern.rotation.z = -0.06 + (f % 2) * 0.12;
      fern.scale.setScalar(s * (0.85 + (f % 2) * 0.22));
      fern.castShadow = true;
      wf.add(fern);
    }
  });

  // 8 crisp wild grass & meadow clover tufts softening the transition from rock base into warm sand!
  [
    [-1.78, 0.02, 0.68, 1.05], [-1.32, 0.02, 1.48, 0.92], [-0.88, 0.02, 1.78, 0.82],
    [1.72, 0.02, 0.72, 1.05], [1.24, 0.02, 1.54, 0.92], [0.78, 0.02, 1.82, 0.82],
    [-1.92, 0.02, -0.32, 1.0], [1.86, 0.02, -0.28, 1.0],
  ].forEach(([gx, gy, gz, gs], gIdx) => {
    const tuft = new THREE.Mesh(wfGrassGeo, wfGrassMat);
    tuft.position.set(gx, gy, gz);
    tuft.rotation.y = gIdx * 1.1;
    tuft.scale.setScalar(gs);
    wf.add(tuft);
  });

  // 5 dainty clustered tropical wildflower sprigs nestled organically INSIDE the leafy shore & rim bushes!
  const blossomGeo = new THREE.SphereGeometry(0.028, 8, 6);
  const blossomMats = [
    new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 0.16, roughness: 0.46 }),
    new THREE.MeshStandardMaterial({ color: '#fbcfe8', emissive: '#f472b6', emissiveIntensity: 0.12, roughness: 0.46 }),
    new THREE.MeshStandardMaterial({ color: '#fffbf0', roughness: 0.42 }),
  ];
  [
    [-1.66, 0.50, 0.96],
    [1.60, 0.50, 1.00],
    [-1.84, 0.86, 0.30],
    [1.76, 0.84, 0.36],
    [-0.90, 2.08, -0.78],
    [0.84, 2.04, -0.74],
  ].forEach(([bx, by, bz], cIdx) => {
    const bMat = blossomMats[cIdx % blossomMats.length];
    for (let p = 0; p < 3; p++) {
      const a = (p / 3) * Math.PI * 2 + cIdx;
      const fl = new THREE.Mesh(blossomGeo, bMat);
      fl.position.set(bx + Math.cos(a) * 0.042, by + (p === 0 ? 0.02 : 0), bz + Math.sin(a) * 0.042);
      fl.scale.set(1.1, 0.65, 1.1);
      wf.add(fl);
    }
  });

  group.add(wf);

  // 2. Two Handcrafted Rustic Wooden Horse Stables cleanly spaced NW of waterfall (zero roof overlap!)
  const shedWood = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.78 });
  const shedTrimWood = new THREE.MeshStandardMaterial({ color: '#4c2f1a', roughness: 0.76 });
  const shedCreamTrim = new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.62 });
  const shedRoofTex = createRoofShingleTexture('#6d4629', '#452814', '#8b5e3b', 3.0, 2.0);
  const shedRoofMat = new THREE.MeshStandardMaterial({ map: shedRoofTex, roughness: 0.8 });
  const shedDark = new THREE.MeshStandardMaterial({ color: '#1c120b', roughness: 0.92 });
  const stonePlinthMat = new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 0.85 });
  const hayMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.88 });
  const twineMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
  const barnLanternMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fbbf24',
    emissiveIntensity: 2.5,
    toneMapped: false,
  });
  const troughWaterMat = new THREE.MeshPhysicalMaterial({ color: '#22d3ee', roughness: 0.08, clearcoat: 1.0 });

  [
    { x: -7.35, y: -0.85, rot: 0.07, prop: 'hay' },
    { x: -10.15, y: -2.15, rot: -0.06, prop: 'trough' },
  ].forEach(({ x, y, rot, prop }) => {
    const shed = new THREE.Group();
    shed.position.copy(toWorld(x, y, 0));
    shed.rotation.y = rot;
    addContactShadow(shed, 1.24, 0.78, 0.58);

    // Bevelled stone footing base
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.1, 1.12, 2, 0.025), stonePlinthMat);
    plinth.position.y = 0.05;
    shed.add(plinth);

    // Warm planked timber stable walls
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.86, 1.04, 2, 0.02), shedWood);
    base.position.y = 0.51;
    shed.add(base);

    // Vertical structural corner timber posts & top fascia beam
    [[-0.94, 0.51], [0.94, 0.51], [-0.94, -0.51], [0.94, -0.51]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.9, 0.08, 2, 0.015), shedTrimWood);
      post.position.set(px, 0.52, pz);
      shed.add(post);
    });

    // Recessed Dutch split horse stall door (open dark upper hatch + cream X-braced lower door!)
    const doorFrame = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.72, 0.06, 2, 0.015), shedTrimWood);
    doorFrame.position.set(-0.28, 0.44, 0.515);
    shed.add(doorFrame);
    const stallHole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.64, 0.05), shedDark);
    stallHole.position.set(-0.28, 0.43, 0.53);
    shed.add(stallHole);
    // Lower Dutch half-door with rustic X-brace
    const lowerDoor = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.34, 0.05, 2, 0.01), shedWood);
    lowerDoor.position.set(-0.28, 0.27, 0.55);
    shed.add(lowerDoor);
    const doorTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.06), shedCreamTrim);
    doorTopBar.position.set(-0.28, 0.43, 0.56);
    shed.add(doorTopBar);
    [-0.68, 0.68].forEach((ang) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.055), shedCreamTrim);
      brace.position.set(-0.28, 0.27, 0.562);
      brace.rotation.z = ang;
      shed.add(brace);
    });

    // Side framed stall window with wooden cross-mullions
    const winFrame = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.06, 2, 0.012), shedCreamTrim);
    winFrame.position.set(0.46, 0.58, 0.52);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.065), shedDark);
    winGlass.position.set(0.46, 0.58, 0.525);
    const winBarH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.072), shedCreamTrim);
    winBarH.position.set(0.46, 0.58, 0.528);
    const winBarV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.072), shedCreamTrim);
    winBarV.position.set(0.46, 0.58, 0.528);
    shed.add(winFrame, winGlass, winBarH, winBarV);

    // Warm glowing miniature brass lantern hung beside the stable door
    const lBracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.14), shedTrimWood);
    lBracket.position.set(0.14, 0.72, 0.56);
    const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), barnLanternMat);
    lBulb.position.set(0.14, 0.68, 0.61);
    shed.add(lBracket, lBulb);

    // Overhanging shingled sloped cedar roof with exposed rafter ends & bevelled trim
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 1.0, 0.02);
    roofGroup.rotation.x = 0.16;
    const roofMain = new THREE.Mesh(new RoundedBoxGeometry(2.14, 0.11, 1.32, 2, 0.025), shedRoofMat);
    roofGroup.add(roofMain);
    const fascia = new THREE.Mesh(new RoundedBoxGeometry(2.16, 0.065, 0.05, 2, 0.015), shedTrimWood);
    fascia.position.set(0, -0.02, 0.65);
    roofGroup.add(fascia);
    // Exposed wooden rafter tails peeking beneath the front eaves
    for (let r = -3; r <= 3; r++) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.14), shedTrimWood);
      rafter.position.set(r * 0.3, -0.065, 0.56);
      roofGroup.add(rafter);
    }
    shed.add(roofGroup);

    // Charming ranch prop right beside each stable entrance!
    if (prop === 'hay') {
      const bale = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.24, 0.26, 3, 0.06), hayMat);
      bale.position.set(0.56, 0.14, 0.72);
      bale.rotation.y = 0.18;
      [-0.12, 0.12].forEach((tx) => {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.25, 0.27), twineMat);
        tie.position.set(tx, 0, 0);
        bale.add(tie);
      });
      shed.add(bale);
    } else {
      const trough = new THREE.Group();
      trough.position.set(0.54, 0.11, 0.72);
      trough.rotation.y = -0.1;
      const tBody = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.22, 0.26, 2, 0.03), shedWood);
      const tWater = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.18), troughWaterMat);
      tWater.position.y = 0.098;
      trough.add(tBody, tWater);
      shed.add(trough);
    }

    enableShadows(shed);
    group.add(shed);
  });

  // 3. Graceful Sculpted Miniature Chestnut Horse trotting/grazing outside the stables!
  const horse = new THREE.Group();
  horse.position.copy(toWorld(-10.95, -4.05, 0));
  addContactShadow(horse, 0.58, 0.36, 0.5);

  const horseCoat = new THREE.MeshPhysicalMaterial({
    color: '#7c4523',
    roughness: 0.42,
    clearcoat: 0.28,
    clearcoatRoughness: 0.38,
  });
  const horseChestTint = new THREE.MeshPhysicalMaterial({
    color: '#6b391b',
    roughness: 0.46,
    clearcoat: 0.24,
  });
  const horseMane = new THREE.MeshStandardMaterial({ color: '#24140a', roughness: 0.65 });
  const horseSock = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.52 });
  const horseHoof = new THREE.MeshPhysicalMaterial({ color: '#1c1917', roughness: 0.26, clearcoat: 0.6 });
  const horseEyeMat = new THREE.MeshPhysicalMaterial({ color: '#09090b', roughness: 0.06, clearcoat: 1.0 });

  // Sculpted equine barrel torso + smooth rounded muscular chest & croup hindquarters
  const hBarrelGeo = new THREE.CapsuleGeometry(0.165, 0.44, 12, 22);
  hBarrelGeo.rotateZ(Math.PI / 2);
  const hBarrel = new THREE.Mesh(hBarrelGeo, horseCoat);
  hBarrel.scale.set(1.0, 1.06, 0.94);
  hBarrel.position.set(0, 0.57, 0);
  horse.add(hBarrel);

  const hChest = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), horseCoat);
  hChest.scale.set(1.05, 1.08, 0.94);
  hChest.position.set(0.24, 0.60, 0);
  horse.add(hChest);

  const hCroup = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), horseCoat);
  hCroup.scale.set(1.12, 1.05, 0.96);
  hCroup.position.set(-0.24, 0.60, 0);
  horse.add(hCroup);

  // Graceful arched tapering neck + sculpted equine head with white blaze, flowing mane & alert ears!
  // Horse faces +X in local space so facing angle matches atan2 cleanly!
  const hNeckGroup = new THREE.Group();
  hNeckGroup.position.set(0.32, 0.65, 0);

  const hNeckGeo = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(-0.04, -0.02, 0),
      new THREE.Vector3(0.08, 0.14, 0),
      new THREE.Vector3(0.18, 0.30, 0),
      new THREE.Vector3(0.24, 0.42, 0),
    ],
    0.118,
    0.072,
    14,
    14
  );
  hNeckGroup.add(new THREE.Mesh(hNeckGeo, horseCoat));

  // Flowing sculpted espresso mane tracing the arched crest of the neck + cute forelock
  const maneTuftGeo = new THREE.SphereGeometry(0.052, 12, 10);
  [
    [-0.02, 0.11, 0.01, 1.15],
    [0.03, 0.20, 0.015, 1.25],
    [0.08, 0.29, 0.015, 1.2],
    [0.13, 0.37, 0.012, 1.12],
    [0.18, 0.44, 0.008, 1.0],
    [0.24, 0.48, 0.0, 0.82],
  ].forEach(([mx, my, mz, ms]) => {
    const tuft = new THREE.Mesh(maneTuftGeo, horseMane);
    tuft.scale.set(1.15 * ms, 0.72 * ms, 0.62 * ms);
    tuft.position.set(mx, my, mz);
    hNeckGroup.add(tuft);
  });

  // Sculpted equine cranium + tapered muzzle + charming cream nose blaze!
  const hHeadGroup = new THREE.Group();
  hHeadGroup.position.set(0.24, 0.42, 0);
  hHeadGroup.rotation.z = -0.44;

  const hCranium = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), horseCoat);
  hCranium.scale.set(1.12, 0.96, 0.88);
  hHeadGroup.add(hCranium);

  const hMuzzleGeo = new THREE.CylinderGeometry(0.052, 0.084, 0.24, 16);
  hMuzzleGeo.rotateZ(-Math.PI / 2);
  const hMuzzle = new THREE.Mesh(hMuzzleGeo, horseCoat);
  hMuzzle.position.set(0.145, -0.018, 0);
  hHeadGroup.add(hMuzzle);

  const hNose = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 10), horseChestTint);
  hNose.scale.set(1.05, 0.92, 0.92);
  hNose.position.set(0.265, -0.022, 0);
  hHeadGroup.add(hNose);

  // Elegant cream-white facial blaze along the bridge of the horse's nose
  const hBlaze = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.14, 6, 8), horseSock);
  hBlaze.rotation.z = Math.PI / 2;
  hBlaze.position.set(0.15, 0.044, 0);
  hHeadGroup.add(hBlaze);

  // Glossy dark expressive eyes & alert sculpted pointed ears
  const hEarGeo = new THREE.ConeGeometry(0.028, 0.095, 12);
  [-0.062, 0.062].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), horseEyeMat);
    eye.position.set(0.068, 0.022, ez);
    hHeadGroup.add(eye);

    const ear = new THREE.Mesh(hEarGeo, horseCoat);
    ear.position.set(-0.018, 0.115, ez * 0.85);
    ear.rotation.z = -0.18;
    ear.rotation.x = ez > 0 ? 0.18 : -0.18;
    hHeadGroup.add(ear);
  });

  hNeckGroup.add(hHeadGroup);
  horse.add(hNeckGroup);

  // Flowing sculpted curved dark espresso horse tail
  const hTailPivot = new THREE.Group();
  hTailPivot.position.set(-0.42, 0.64, 0);
  const hTailGeo = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.08, -0.04, 0),
      new THREE.Vector3(-0.14, -0.18, 0),
      new THREE.Vector3(-0.12, -0.36, 0),
      new THREE.Vector3(-0.08, -0.47, 0),
    ],
    0.045,
    0.022,
    14,
    10
  );
  const hTail = new THREE.Mesh(hTailGeo, horseMane);
  const hTailEnd = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), horseMane);
  hTailEnd.scale.set(0.85, 1.5, 0.85);
  hTailEnd.position.set(-0.08, -0.45, 0);
  hTailPivot.add(hTail, hTailEnd);
  horse.add(hTailPivot);

  // 4 sculpted muscular equine legs with slender lower cannon, cream ankle socks & dark hooves!
  const horseLegs = [];
  const hThighGeo = new THREE.CapsuleGeometry(0.056, 0.13, 8, 12);
  const hCannonGeo = new THREE.CylinderGeometry(0.034, 0.026, 0.22, 12);
  const hSockGeo = new THREE.CylinderGeometry(0.028, 0.027, 0.075, 12);
  const hHoofGeo = new THREE.CylinderGeometry(0.028, 0.036, 0.048, 12);

  [[-0.28, -0.105], [-0.28, 0.105], [0.27, -0.105], [0.27, 0.105]].forEach(([lx, lz]) => {
    const hip = new THREE.Group();
    hip.position.set(lx, 0.44, lz);
    const thigh = new THREE.Mesh(hThighGeo, horseCoat);
    thigh.position.y = -0.075;
    const cannon = new THREE.Mesh(hCannonGeo, horseChestTint);
    cannon.position.y = -0.255;
    const sock = new THREE.Mesh(hSockGeo, horseSock);
    sock.position.y = -0.355;
    const hoof = new THREE.Mesh(hHoofGeo, horseHoof);
    hoof.position.y = -0.415;
    hip.add(thigh, cannon, sock, hoof);
    horse.add(hip);
    horseLegs.push(hip);
  });

  enableShadows(horse);
  group.add(horse);
  animated.horse = { group: horse, neck: hNeckGroup, tail: hTailPivot, legs: horseLegs };

  return { group, animated, waterfallGroup: wf };
}

export function buildLagoonBridgeAndBoats() {
  const { boatWake, wood, cliffRock, cliffBump, palmFrond, grassTuft, goldGlint } = getSharedPbrTextures();
  const group = new THREE.Group();
  const animated = { kayaks: [], lagoonBoat: null, buoys: [], lilies: [] };

  // Shared handcrafted timber, brass & resort cove materials
  const woodDark = new THREE.MeshStandardMaterial({ map: wood, color: '#8f5d34', roughness: 0.78 });
  const woodLight = new THREE.MeshStandardMaterial({ map: wood, color: '#ba8854', roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.26, metalness: 0.78 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#f59e0b',
    emissiveIntensity: 2.2,
    toneMapped: false,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#e7d5b5', roughness: 0.9 });

  // 1. Handcrafted Arched Cedar Footbridge spanning the north side of the lagoon (7.5, 11.1)
  const bridge = new THREE.Group();
  bridge.position.copy(toWorld(7.5, 11.1, 0));
  bridge.rotation.y = -0.12;

  const span = 3.1;
  const planks = 14;
  const bridgePlankGeo = new RoundedBoxGeometry(0.19, 0.075, 0.90, 2, 0.018);
  const bridgePostGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.50, 10);
  const postCapGeo = new THREE.SphereGeometry(0.044, 10, 8);
  for (let i = 0; i <= planks; i++) {
    const t = i / planks;
    const bx = (t - 0.5) * span;
    const archY = Math.sin(t * Math.PI) * 0.62 + 0.12;
    const slope = Math.cos(t * Math.PI) * 0.42;
    const plank = new THREE.Mesh(bridgePlankGeo, i % 2 ? woodLight : woodDark);
    plank.position.set(bx, archY, 0);
    plank.rotation.z = slope;
    bridge.add(plank);

    if (i % 3 === 0 || i === planks) {
      [-0.41, 0.41].forEach((rz) => {
        const post = new THREE.Mesh(bridgePostGeo, woodDark);
        post.position.set(bx, archY + 0.25, rz);
        const cap = new THREE.Mesh(postCapGeo, i === 0 || i === planks ? brassMat : woodLight);
        cap.position.set(bx, archY + 0.52, rz);
        bridge.add(post, cap);
      });
    }
  }
  // Curved arched timber side rails & subtle lower support stringers
  [-0.41, 0.41].forEach((rz) => {
    const railPts = [];
    const beamPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const px = (t - 0.5) * span;
      const py = Math.sin(t * Math.PI) * 0.62;
      railPts.push(new THREE.Vector3(px, py + 0.58, rz));
      beamPts.push(new THREE.Vector3(px, py + 0.10, rz * 0.92));
    }
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 22, 0.038, 8, false), woodLight));
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beamPts), 22, 0.042, 8, false), woodDark));
  });
  enableShadows(bridge);
  group.add(bridge);

  // 1b. Charming Miniature Resort Timber Boat Jetty / Pier anchoring the north cove beside the cruiser!
  const jetty = new THREE.Group();
  jetty.position.copy(toWorld(5.32, 10.12, 0));
  jetty.rotation.y = 0.26;
  const jettyPlankGeo = new RoundedBoxGeometry(0.66, 0.052, 0.115, 2, 0.014);
  const pilingGeo = new THREE.CylinderGeometry(0.044, 0.048, 0.42, 10);
  const ropeLoopGeo = new THREE.TorusGeometry(0.056, 0.014, 6, 14);
  ropeLoopGeo.rotateX(Math.PI / 2);

  // Two longitudinal pier stringers & 9 weathered cedar deck planks
  [-0.22, 0.22].forEach((sx) => {
    const beam = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.05, 1.24, 2, 0.01), woodDark);
    beam.position.set(sx, 0.14, 0.34);
    jetty.add(beam);
  });
  for (let p = 0; p < 9; p++) {
    const plank = new THREE.Mesh(jettyPlankGeo, p % 2 === 0 ? woodLight : woodDark);
    plank.position.set(0, 0.175, -0.22 + p * 0.138);
    jetty.add(plank);
  }
  // Sturdy wooden mooring pilings + coiled cream docking rope + cozy glowing warm brass pier lantern!
  [
    [-0.31, -0.14, false], [0.31, -0.14, false],
    [-0.31, 0.38, false], [0.31, 0.38, false],
    [-0.31, 0.90, true], [0.31, 0.90, true],
  ].forEach(([px, pz, tall], idx) => {
    const pile = new THREE.Mesh(pilingGeo, woodDark);
    pile.scale.y = tall ? 1.24 : 0.92;
    pile.position.set(px, tall ? 0.18 : 0.12, pz);
    jetty.add(pile);
    if (tall) {
      const rope = new THREE.Mesh(ropeLoopGeo, ropeMat);
      rope.position.set(px, 0.28, pz);
      jetty.add(rope);
      if (idx === 5) {
        // Warm miniature resort dock lantern atop seaward piling
        const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.03, 10), brassMat);
        lampBase.position.set(px, 0.45, pz);
        const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.09, 10), lanternGlowMat);
        lampGlass.position.set(px, 0.51, pz);
        const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.045, 10), brassMat);
        lampCap.position.set(px, 0.57, pz);
        const lampHalo = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: goldGlint, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        lampHalo.position.set(px, 0.51, pz);
        lampHalo.scale.set(0.45, 0.45, 1);
        jetty.add(lampBase, lampGlass, lampCap, lampHalo);
      }
    }
  });
  enableShadows(jetty);
  group.add(jetty);

  // 1c. Chiseled Coastal Cove Stones, Shoreline Reeds, Water Lily Pads with Lotus Blossoms & Floating Swim Buoys!
  const coveRockMat = new THREE.MeshStandardMaterial({
    map: cliffRock,
    bumpMap: cliffBump,
    bumpScale: 0.065,
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.02,
    envMapIntensity: 0.30,
  });
  const coveBoulderGeos = [createChiseledBoulderGeo(1.0, 3.3), createChiseledBoulderGeo(1.0, 7.1)];
  const reedTuftGeo = createGrassTuftGeo(0.46, 0.34);
  const reedMat = new THREE.MeshStandardMaterial({
    map: grassTuft,
    alphaTest: 0.34,
    roughness: 0.68,
    side: THREE.DoubleSide,
    envMapIntensity: 0.24,
  });
  const coveFernGeo = createArchedPalmFrondGeo(0.46, 0.22, 0.14, 0.18, 8, 4);
  const coveFernMat = new THREE.MeshStandardMaterial({
    map: palmFrond,
    alphaTest: 0.34,
    roughness: 0.62,
    side: THREE.DoubleSide,
    envMapIntensity: 0.30,
  });

  // Perimeter cove rock & reed vignettes (carefully placed strictly on shoreline edges, zero grid interference!)
  [
    { x: 2.58, y: 7.55, s: 0.28, rot: 0.6, reeds: true },
    { x: 3.12, y: 6.22, s: 0.24, rot: 1.8, reeds: true },
    { x: 10.45, y: 8.20, s: 0.28, rot: -0.9, reeds: true },
    { x: 10.18, y: 6.32, s: 0.25, rot: -2.1, reeds: true },
    { x: 9.28, y: 9.88, s: 0.24, rot: 0.3, reeds: true },
  ].forEach(({ x, y, s, rot, reeds }, rIdx) => {
    const cluster = new THREE.Group();
    cluster.position.copy(toWorld(x, y, 0));
    const st1 = new THREE.Mesh(coveBoulderGeos[rIdx % 2], coveRockMat);
    st1.scale.set(s * 1.25, s * 0.72, s * 1.05);
    st1.position.set(0, s * 0.38, 0);
    st1.rotation.y = rot;
    const st2 = new THREE.Mesh(coveBoulderGeos[(rIdx + 1) % 2], coveRockMat);
    st2.scale.set(s * 0.85, s * 0.56, s * 0.78);
    st2.position.set(Math.cos(rot) * s * 0.95, s * 0.26, Math.sin(rot) * s * 0.95);
    st2.rotation.y = rot + 1.4;
    cluster.add(st1, st2);

    if (reeds) {
      const tuft = new THREE.Mesh(reedTuftGeo, reedMat);
      tuft.position.set(-Math.sin(rot) * 0.16, 0.02, Math.cos(rot) * 0.16);
      tuft.rotation.y = rot;
      tuft.scale.setScalar(0.86);
      cluster.add(tuft);
      for (let f = 0; f < 2; f++) {
        const fern = new THREE.Mesh(coveFernGeo, coveFernMat);
        fern.position.set(0, 0.08, 0);
        fern.rotation.y = rot + f * 1.15 - 0.4;
        fern.scale.setScalar(0.85);
        cluster.add(fern);
      }
    }
    enableShadows(cluster);
    group.add(cluster);
  });

  // 3 Serene Floating Water Lily Pad & Sculpted Pink/Ivory Lotus Flower Clusters in sheltered cove shallows!
  const lilyPadMatA = new THREE.MeshStandardMaterial({ color: '#2f8540', roughness: 0.56, side: THREE.DoubleSide });
  const lilyPadMatB = new THREE.MeshStandardMaterial({ color: '#469e48', roughness: 0.54, side: THREE.DoubleSide });
  const lotusPinkMat = new THREE.MeshStandardMaterial({ color: '#f9a8d4', emissive: '#ec4899', emissiveIntensity: 0.08, roughness: 0.44, side: THREE.DoubleSide });
  const lotusCreamMat = new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.42, side: THREE.DoubleSide });
  const lotusCoreMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 });
  const lilyPadGeo = new THREE.CircleGeometry(1.0, 20, 0.18, Math.PI * 2 - 0.36);
  lilyPadGeo.rotateX(-Math.PI / 2);
  const lotusPetalGeo = new THREE.ConeGeometry(0.032, 0.085, 5);

  [
    { x: 3.48, y: 8.35, pink: true, rot: 0.4 },
    { x: 9.25, y: 5.72, pink: false, rot: 2.1 },
    { x: 4.78, y: 5.52, pink: true, rot: -1.1 },
  ].forEach(({ x, y, pink, rot }, lIdx) => {
    const patch = new THREE.Group();
    patch.position.copy(toWorld(x, y, 0.095));
    [
      [0, 0, 0.22, rot],
      [0.24, 0.12, 0.17, rot + 1.8],
      [-0.20, 0.18, 0.16, rot + 3.4],
      [0.08, -0.22, 0.15, rot + 4.9],
    ].forEach(([ox, oz, rad, pa], pIdx) => {
      const pad = new THREE.Mesh(lilyPadGeo, pIdx % 2 === 0 ? lilyPadMatA : lilyPadMatB);
      pad.position.set(ox, pIdx * 0.002, oz);
      pad.scale.setScalar(rad);
      pad.rotation.y = pa;
      patch.add(pad);
    });
    // Dainty sculpted 2-tier lotus blossom resting gracefully atop the main pad
    const lotus = new THREE.Group();
    lotus.position.set(0, 0.02, 0);
    const pMat = pink ? lotusPinkMat : lotusCreamMat;
    for (let ring = 0; ring < 2; ring++) {
      const cnt = ring === 0 ? 7 : 5;
      for (let k = 0; k < cnt; k++) {
        const a = (k / cnt) * Math.PI * 2 + ring * 0.45;
        const pet = new THREE.Mesh(lotusPetalGeo, pMat);
        pet.scale.set(1, ring === 0 ? 1.0 : 0.78, 0.42);
        pet.position.set(Math.cos(a) * (ring === 0 ? 0.045 : 0.025), 0.022 + ring * 0.012, Math.sin(a) * (ring === 0 ? 0.045 : 0.025));
        pet.rotation.y = -a + Math.PI / 2;
        pet.rotation.x = ring === 0 ? 0.95 : 0.55;
        lotus.add(pet);
      }
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), lotusCoreMat);
    core.position.y = 0.028;
    lotus.add(core);
    patch.add(lotus);

    patch.userData = { baseY: 0.095, phase: lIdx * 1.9 };
    group.add(patch);
    animated.lilies.push(patch);
  });

  // 2 Cute Miniature Floating Red/White Resort Swim Buoys bobbing gently along the lagoon cove
  const buoyRedMat = new THREE.MeshPhysicalMaterial({ color: '#ef4444', roughness: 0.24, clearcoat: 0.7 });
  const buoyWhiteMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.24, clearcoat: 0.7 });
  [
    { x: 4.10, y: 9.32 },
    { x: 9.75, y: 7.45 },
  ].forEach(({ x, y }, bIdx) => {
    const buoy = new THREE.Group();
    buoy.position.copy(toWorld(x, y, 0.11));
    const bLow = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), buoyWhiteMat);
    bLow.scale.set(1, 0.85, 1);
    const bBand = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.090, 0.055, 14), buoyRedMat);
    bBand.position.y = 0.03;
    const bTop = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.095, 14), buoyRedMat);
    bTop.position.y = 0.095;
    const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), brassMat);
    bRing.position.y = 0.15;
    buoy.add(bLow, bBand, bTop, bRing);
    enableShadows(buoy);
    buoy.userData = { baseY: 0.11, phase: bIdx * 2.4 };
    group.add(buoy);
    animated.buoys.push(buoy);
  });

  // 2. Smooth Aerodynamic White Cruiser Boat moored gracefully beside the resort jetty!
  const lBoat = new THREE.Group();
  lBoat.position.copy(toWorld(7.05, 9.65, 0.12));
  lBoat.rotation.y = -0.28;
  const whiteGloss = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.14, clearcoat: 0.95, clearcoatRoughness: 0.08, envMapIntensity: 1.4 });
  const navyTrim = new THREE.MeshPhysicalMaterial({ color: '#1e3a8a', roughness: 0.24, clearcoat: 0.7 });
  const teakMat = new THREE.MeshStandardMaterial({ map: wood, color: '#c88c52', roughness: 0.62 });
  const glassTint = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.08, metalness: 0.2, clearcoat: 1.0, envMapIntensity: 1.8 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.88 });

  const lHullData = createSculptedHullGeo({
    length: 1.84,
    halfBeam: 0.35,
    depth: 0.24,
    bowRise: 0.095,
    sternTaper: 0.84,
    bowPower: 1.55,
    lenSegs: 32,
    crossSegs: 16,
  });
  lBoat.add(new THREE.Mesh(lHullData.geo, whiteGloss));
  // Contoured curved teak deck hugging the exact hull profile seamlessly from stern to bow!
  lBoat.add(new THREE.Mesh(lHullData.deckGeo, teakMat));

  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3(lHullData.getGunwalePoints(side, -0.055, 0.008, 18, 0.02, 0.96));
    lBoat.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.020, 8, false), navyTrim));
    const railCap = new THREE.CatmullRomCurve3(lHullData.getGunwalePoints(side, 0.012, 0.002, 18, 0.01, 0.98));
    lBoat.add(new THREE.Mesh(new THREE.TubeGeometry(railCap, 22, 0.014, 8, false), whiteGloss));
  });

  // Aerodynamic swept-back cruiser cabin + curved tinted wrap-around windshield + cambered navy hardtop!
  const lCabin = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 0.84, topLen: 0.62, botWidth: 0.46, topWidth: 0.38, height: 0.25, topShiftX: -0.09, roofCamber: 0.028, cornerR: 0.11 }),
    whiteGloss
  );
  lCabin.position.set(-0.04, 0.24, 0);
  const lWindshield = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 0.66, topLen: 0.56, botWidth: 0.475, topWidth: 0.415, height: 0.11, topShiftX: -0.04, roofCamber: 0.01, cornerR: 0.09 }),
    glassTint
  );
  lWindshield.position.set(0.01, 0.33, 0);
  const lRoof = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 0.62, topLen: 0.56, botWidth: 0.42, topWidth: 0.38, height: 0.036, topShiftX: -0.01, roofCamber: 0.022, cornerR: 0.09 }),
    navyTrim
  );
  lRoof.position.set(-0.14, 0.485, 0);
  lBoat.add(lCabin, lWindshield, lRoof);

  const lBuoy = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 8, 16), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }));
  lBuoy.position.set(-0.28, 0.33, 0.225);
  lBoat.add(lBuoy);

  const bowRailPts = [
    new THREE.Vector3(0.28, 0.33, -0.24),
    new THREE.Vector3(0.62, 0.37, -0.14),
    new THREE.Vector3(0.84, 0.41, 0),
    new THREE.Vector3(0.62, 0.37, 0.14),
    new THREE.Vector3(0.28, 0.33, 0.24),
  ];
  lBoat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bowRailPts), 18, 0.011, 6, false), chromeMat));

  enableShadows(lBoat);
  group.add(lBoat);
  animated.lagoonBoat = lBoat;

  // 3. Three Cleanly Separated Scenic Kayakers (ZERO paddle collisions, clear of Diamond & Chest!)
  const paddleShaftMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.55 });
  const paddleBladeMat = new THREE.MeshPhysicalMaterial({ color: '#facc15', roughness: 0.28, clearcoat: 0.6 });
  const strawHatMat = new THREE.MeshStandardMaterial({ color: '#f3d9a4', roughness: 0.78 });
  const kayakHullGeo = createSculptedKayakGeo(0.98, 0.145, 0.115);
  const cockpitRimGeo = new THREE.TorusGeometry(0.105, 0.018, 8, 20);
  cockpitRimGeo.rotateX(Math.PI / 2);
  cockpitRimGeo.scale(0.85, 1, 1.45);
  const cockpitHoleGeo = new THREE.CircleGeometry(0.095, 16);
  cockpitHoleGeo.rotateX(-Math.PI / 2);
  cockpitHoleGeo.scale(0.82, 1, 1.4);
  const kayakCockpitMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
  const kayakWakeMat = new THREE.MeshBasicMaterial({
    map: boatWake,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Three completely disjoint non-overlapping scenic ovals clear of (6,8) Diamond & (8,8) Chest!
  [
    { cx: 4.55, cy: 7.15, rx: 0.90, ry: 0.62, speed: 0.34, color: '#ef4444', vest: '#f97316', ribbon: '#dc2626', phase: 0.2 },
    { cx: 6.75, cy: 6.45, rx: 1.08, ry: 0.54, speed: -0.28, color: '#f59e0b', vest: '#2563eb', ribbon: '#1d4ed8', phase: 2.3 },
    { cx: 9.10, cy: 7.45, rx: 0.70, ry: 0.74, speed: 0.36, color: '#0d9488', vest: '#f43f5e', ribbon: '#0f766e', phase: 4.5 },
  ].forEach((k, idx) => {
    const kayak = new THREE.Group();
    kayak.position.copy(toWorld(k.cx, k.cy, 0.13));
    const kMat = new THREE.MeshPhysicalMaterial({ color: k.color, roughness: 0.22, clearcoat: 0.82 });
    kayak.add(new THREE.Mesh(kayakHullGeo, kMat));

    const rim = new THREE.Mesh(cockpitRimGeo, kayakCockpitMat);
    rim.position.y = 0.068;
    const hole = new THREE.Mesh(cockpitHoleGeo, kayakCockpitMat);
    hole.position.y = 0.064;
    kayak.add(rim, hole);

    // Sleek white bow deck trim line
    const bowTrim = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.012, 0.22, 1, 0.004), whiteGloss);
    bowTrim.position.set(0, 0.088, 0.26);
    kayak.add(bowTrim);

    const vestMat = new THREE.MeshStandardMaterial({ color: k.vest, roughness: 0.52 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.09, 6, 12), vestMat);
    torso.position.set(0, 0.145, -0.01);
    kayak.add(torso);
    const skinMat = new THREE.MeshStandardMaterial({ color: '#fde0b6', roughness: 0.55 });
    const paddler = new THREE.Mesh(new THREE.SphereGeometry(0.074, 14, 12), skinMat);
    paddler.position.set(0, 0.26, -0.01);
    kayak.add(paddler);

    // Cute wide-brimmed resort straw sunhat with colored ribbon band!
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.132, 0.014, 16), strawHatMat);
    hatBrim.position.set(0, 0.305, -0.015);
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.078, 0.052, 14), strawHatMat);
    hatCrown.position.set(0, 0.332, -0.015);
    const hatRibbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.079, 0.080, 0.016, 14),
      new THREE.MeshStandardMaterial({ color: k.ribbon, roughness: 0.5 })
    );
    hatRibbon.position.set(0, 0.316, -0.015);
    kayak.add(hatBrim, hatCrown, hatRibbon);

    // Double-bladed touring kayak paddle dipping left & right in rhythm!
    const paddleGroup = new THREE.Group();
    paddleGroup.position.set(0, 0.17, 0.075);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.94, 10), paddleShaftMat);
    shaft.rotation.z = Math.PI / 2;
    paddleGroup.add(shaft);
    [-0.47, 0.47].forEach((bx) => {
      const blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.11, 6, 10), paddleBladeMat);
      blade.rotation.z = Math.PI / 2;
      blade.scale.set(1, 1, 0.26);
      blade.position.x = bx;
      paddleGroup.add(blade);
    });
    kayak.add(paddleGroup);

    const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.42), kayakWakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.rotation.z = -Math.PI / 2;
    wake.position.set(0, 0.015, -0.78);
    kayak.add(wake);

    enableShadows(kayak);
    group.add(kayak);
    animated.kayaks.push({
      mesh: kayak,
      paddle: paddleGroup,
      wake,
      cx: k.cx,
      cy: k.cy,
      rx: k.rx,
      ry: k.ry,
      speed: k.speed,
      phase: k.phase + idx * 0.4,
    });
  });

  // 4. Four Vibrant Ornamental Nishikigoi Koi Fish (Kohaku, Yamabuki Gold, Sanke Calico) with sweeping fins!
  animated.fish = [];
  const koiTextures = [createKoiPatternTexture(0), createKoiPatternTexture(1), createKoiPatternTexture(2)];
  const koiBodyGeo = new THREE.SphereGeometry(0.078, 16, 12);
  koiBodyGeo.scale(0.82, 0.68, 2.35);
  const koiTailGeo = new THREE.ConeGeometry(0.088, 0.20, 10);
  koiTailGeo.scale(0.24, 1, 1);
  const koiFinGeo = new THREE.CircleGeometry(0.068, 10, 0, Math.PI);
  koiFinGeo.rotateX(-Math.PI / 2);
  const koiFinMat = new THREE.MeshStandardMaterial({
    color: '#fff7ed',
    transparent: true,
    opacity: 0.78,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });

  [
    { cx: 6.45, cy: 8.65, rx: 1.35, ry: 0.52, speed: 0.46, pat: 0 },
    { cx: 8.15, cy: 8.75, rx: 0.95, ry: 0.55, speed: -0.40, pat: 1 },
    { cx: 5.10, cy: 8.35, rx: 0.85, ry: 0.48, speed: 0.50, pat: 2 },
    { cx: 7.20, cy: 7.45, rx: 1.15, ry: 0.50, speed: -0.44, pat: 0 },
  ].forEach((f, idx) => {
    const fish = new THREE.Group();
    const fMat = new THREE.MeshPhysicalMaterial({
      map: koiTextures[f.pat],
      roughness: 0.24,
      clearcoat: 0.75,
      emissive: f.pat === 1 ? '#f59e0b' : '#f97316',
      emissiveIntensity: 0.14,
    });
    fish.add(new THREE.Mesh(koiBodyGeo, fMat));

    // Sweeping translucent left & right pectoral fins
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(koiFinGeo, koiFinMat);
      fin.position.set(side * 0.055, -0.005, 0.04);
      fin.rotation.y = side > 0 ? -0.45 : Math.PI + 0.45;
      fin.scale.set(0.95, 1, 1.25);
      fish.add(fin);
    });

    const fTail = new THREE.Mesh(koiTailGeo, koiFinMat);
    fTail.rotation.x = -Math.PI / 2;
    fTail.position.z = -0.185;
    fish.add(fTail);

    fish.position.copy(toWorld(f.cx, f.cy, 0.068));
    group.add(fish);
    animated.fish.push({ mesh: fish, tail: fTail, ...f, phase: idx * 1.65 });
  });

  return { group, animated, bridge };
}

export function buildLighthouse() {
  const { cliffRock, cliffBump } = getSharedPbrTextures();
  const group = new THREE.Group();
  group.position.copy(toWorld(14.0, 9.2, 0));

  // Carved stratified coastal granite plinth & chiseled ocean boulders!
  const rockMat = new THREE.MeshStandardMaterial({
    map: cliffRock,
    bumpMap: cliffBump,
    bumpScale: 0.075,
    color: '#8f969e',
    roughness: 0.82,
    metalness: 0.03,
    envMapIntensity: 0.28,
  });
  const boulderMat = new THREE.MeshStandardMaterial({
    map: cliffRock,
    bumpMap: cliffBump,
    bumpScale: 0.075,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.03,
    envMapIntensity: 0.30,
  });
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.38, 0.44, 32), rockMat);
  mound.position.y = 0.22;
  group.add(mound);
  const lhBoulders = [createChiseledBoulderGeo(1.0, 2.3), createChiseledBoulderGeo(1.0, 6.1)];
  [
    [-0.92, 0.18, 0.42, 0.46],
    [0.88, 0.16, 0.48, 0.42],
    [0.12, 0.18, 0.98, 0.48],
    [-0.68, 0.16, -0.78, 0.44],
    [0.72, 0.15, -0.72, 0.42],
  ].forEach(([rx, ry, rz, rr], i) => {
    const boulder = new THREE.Mesh(lhBoulders[i % lhBoulders.length], boulderMat);
    boulder.scale.set(rr * 1.25, rr * 0.68, rr * 1.12);
    boulder.rotation.y = i * 1.35;
    boulder.position.set(rx, ry, rz);
    group.add(boulder);
  });

  // Iconic silky-smooth alternating red-and-white striped tapered lighthouse tower
  const redMat = new THREE.MeshPhysicalMaterial({ color: '#dc2626', roughness: 0.32, clearcoat: 0.42 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.3, clearcoat: 0.38 });
  const darkIron = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.22, metalness: 0.82 });

  const bands = 6;
  const totalH = 3.6;
  const bandH = totalH / bands;
  for (let i = 0; i < bands; i++) {
    const rBot = 0.78 - (i / bands) * 0.28;
    const rTop = 0.78 - ((i + 1) / bands) * 0.28;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, bandH + 0.01, 36), i % 2 === 0 ? whiteMat : redMat);
    seg.position.y = 0.44 + (i + 0.5) * bandH;
    group.add(seg);
  }

  // Cute arched wooden lighthouse entrance door & round brass-framed porthole windows
  const doorMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.7 });
  const door = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.54, 0.12, 2, 0.04), doorMat);
  door.position.set(-0.52, 0.72, 0.52);
  door.rotation.y = -Math.PI * 0.25;
  group.add(door);

  const portGlowMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.9, roughness: 0.2 });
  [1.62, 2.52, 3.36].forEach((wy, idx) => {
    const tFrac = (wy - 0.44) / totalH;
    const rAtY = 0.78 - tFrac * 0.28;
    const ang = -Math.PI * 0.25 + (idx % 2 === 0 ? 0 : 0.45);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 16), darkIron);
    frame.position.set(Math.sin(ang) * (rAtY + 0.01), wy, Math.cos(ang) * (rAtY + 0.01));
    frame.rotation.y = ang;
    const pane = new THREE.Mesh(new THREE.CircleGeometry(0.078, 14), portGlowMat);
    pane.position.set(Math.sin(ang) * (rAtY + 0.012), wy, Math.cos(ang) * (rAtY + 0.012));
    pane.rotation.y = ang;
    group.add(frame, pane);
  });

  // Smooth gallery balcony walkway & dark-iron baluster railing
  const galleryY = 0.44 + totalH;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.14, 36), darkIron);
  deck.position.y = galleryY;
  group.add(deck);

  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.026, 10, 36), darkIron);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = galleryY + 0.24;
  group.add(rail);

  const postGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8);
  for (let p = 0; p < 12; p++) {
    const pa = (p / 12) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, darkIron);
    post.position.set(Math.cos(pa) * 0.63, galleryY + 0.13, Math.sin(pa) * 0.63);
    group.add(post);
  }

  // Clear-frosted glass lantern room framed by slim dark-iron mullions
  const lanternCenterY = galleryY + 0.39;
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.44, 0.64, 32),
    new THREE.MeshPhysicalMaterial({
      color: '#fffbeb',
      emissive: '#fbbf24',
      emissiveIntensity: 1.55,
      roughness: 0.14,
      transmission: 0.25,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
    })
  );
  lanternGlass.position.y = lanternCenterY;
  group.add(lanternGlass);

  const mullionGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.66, 8);
  for (let m = 0; m < 8; m++) {
    const ma = (m / 8) * Math.PI * 2;
    const mul = new THREE.Mesh(mullionGeo, darkIron);
    mul.position.set(Math.cos(ma) * 0.445, lanternCenterY, Math.sin(ma) * 0.445);
    group.add(mul);
  }

  // Smooth red curved cupola dome roof + polished brass finial spire!
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.50, 0.08, 36), redMat);
  cornice.position.y = galleryY + 0.72;
  group.add(cornice);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.49, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    redMat
  );
  dome.scale.set(1, 1.05, 1);
  dome.position.y = galleryY + 0.74;
  group.add(dome);

  const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), brassMat);
  finialBall.position.y = galleryY + 1.28;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.03, 0.24, 10), brassMat);
  spire.position.y = galleryY + 1.42;
  group.add(finialBall, spire);

  enableShadows(group);

  // Pure natural lighting — ZERO visible cone meshes!
  // 1. Soft dreamy radial golden halo glowing naturally around the lantern glass (like reference photo!)
  const haloTex = createGlowPoolTexture(
    'rgba(255, 251, 224, 0.86)',
    'rgba(251, 191, 36, 0.30)',
    'rgba(251, 191, 36, 0)'
  );
  const lanternHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  lanternHalo.position.set(0, lanternCenterY + 0.02, 0);
  lanternHalo.scale.set(2.55, 2.55, 1);
  group.add(lanternHalo);

  // 2. Rotating miniature optical Fresnel lens core + real soft-penumbra SpotLight sweeping ocean & beach!
  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, lanternCenterY, 0);

  const coreBulbMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fde047',
    emissiveIntensity: 3.4,
    toneMapped: false,
  });
  const coreBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), coreBulbMat);
  beamGroup.add(coreBulb);

  const fresnelRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 10, 20), brassMat);
  fresnelRing.rotation.y = Math.PI / 2;
  beamGroup.add(fresnelRing);

  const sweepLight = new THREE.SpotLight('#ffdf80', 7.5, 17, Math.PI * 0.26, 0.94, 1.35);
  sweepLight.position.set(0.25, 0, 0);
  const sweepTarget = new THREE.Object3D();
  sweepTarget.position.set(8.0, -4.1, 0);
  beamGroup.add(sweepLight, sweepTarget);
  sweepLight.target = sweepTarget;
  group.add(beamGroup);

  // Warm ambient golden lantern radiance illuminating the lighthouse top & surrounding surf
  const lanternLight = new THREE.PointLight('#fbbf24', 2.4, 10.5, 1.7);
  lanternLight.position.set(0, lanternCenterY + 0.05, 0);
  group.add(lanternLight);

  return { group, beamGroup, lanternLight };
}

export function buildTownAndVillage() {
  const { pinkPlaster, brick } = getSharedPbrTextures();
  const group = new THREE.Group();

  const windowMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.1,
    metalness: 0.18,
    clearcoat: 0.95,
    envMapIntensity: 1.6,
  });
  const creamTrimMat = new THREE.MeshStandardMaterial({ color: '#fffbf2', roughness: 0.48 });
  const stoneBaseMat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.82 });
  const brassKnobMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.22, metalness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.88 });

  // Soft feathered radial smoke/steam sprite texture (replaces blocky grey spheres!)
  const softPuffTex = createGlowPoolTexture(
    'rgba(255, 255, 255, 0.68)',
    'rgba(241, 245, 249, 0.28)',
    'rgba(241, 245, 249, 0)'
  );
  const softLampHaloTex = createGlowPoolTexture(
    'rgba(255, 251, 220, 0.88)',
    'rgba(251, 191, 36, 0.34)',
    'rgba(251, 191, 36, 0)'
  );

  // Reusable helper: crisp framed 4-pane architectural window
  const makeFramedWindow = (w, h, glassMat, frameMat = creamTrimMat, hasSill = true) => {
    const grp = new THREE.Group();
    const frame = new THREE.Mesh(new RoundedBoxGeometry(w + 0.07, h + 0.07, 0.055, 2, 0.015), frameMat);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.062), glassMat);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.022, 0.07), frameMat);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.022, h + 0.01, 0.07), frameMat);
    grp.add(frame, glass, barH, barV);
    if (hasSill) {
      const sill = new THREE.Mesh(new RoundedBoxGeometry(w + 0.12, 0.04, 0.095, 2, 0.012), frameMat);
      sill.position.set(0, -h * 0.5 - 0.03, 0.022);
      grp.add(sill);
    }
    return grp;
  };

  // 1. Handcrafted Civic Police Headquarters & Parked Patrol Cruiser at (4.7, 1.5)
  const police = new THREE.Group();
  police.position.copy(toWorld(4.7, 1.5, 0));
  addContactShadow(police, 1.72, 1.12, 0.66);

  const policeWall = new THREE.MeshStandardMaterial({ color: '#9fb0c4', roughness: 0.56 });
  const policeWainscot = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.68 });
  const policeNavy = new THREE.MeshPhysicalMaterial({ color: '#1e3a5f', roughness: 0.34, clearcoat: 0.42 });
  const policeTrim = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.48 });
  const policeRoofDeckMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 });
  const policeGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    emissive: '#fef3c7',
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    envMapIntensity: 1.7,
  });
  const precinctLampMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fbbf24',
    emissiveIntensity: 2.5,
    toneMapped: false,
  });
  const darkIronCivic = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.6 });
  const policeWhiteCar = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.18, clearcoat: 0.88 });
  const policeTireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.78 });
  const policeHeadLamp = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 2.0, toneMapped: false });
  const policeTailLamp = new THREE.MeshStandardMaterial({ color: '#fca5a5', emissive: '#ef4444', emissiveIntensity: 1.8, toneMapped: false });

  // Multi-tiered granite plinth, stone wainscot lower course & architectural civic stone main body
  const pPlinth = new THREE.Mesh(new RoundedBoxGeometry(2.82, 0.12, 1.44, 3, 0.03), stoneBaseMat);
  pPlinth.position.y = 0.06;
  const pWainscot = new THREE.Mesh(new RoundedBoxGeometry(2.68, 0.22, 1.32, 2, 0.025), policeWainscot);
  pWainscot.position.y = 0.22;
  const pBody = new THREE.Mesh(new RoundedBoxGeometry(2.62, 1.24, 1.26, 3, 0.038), policeWall);
  pBody.position.y = 0.74;
  // Crisp cream horizontal belt-course string molding dividing ground & upper floors
  const pBeltCourse = new THREE.Mesh(new RoundedBoxGeometry(2.70, 0.055, 1.33, 2, 0.015), creamTrimMat);
  pBeltCourse.position.y = 0.78;
  // Upper sculpted cornice overhang + recessed roof deck + raised stone-capped parapet walls!
  const pCornice = new THREE.Mesh(new RoundedBoxGeometry(2.84, 0.10, 1.46, 3, 0.03), creamTrimMat);
  pCornice.position.y = 1.38;
  const pRoofDeck = new THREE.Mesh(new RoundedBoxGeometry(2.64, 0.08, 1.28, 2, 0.02), policeRoofDeckMat);
  pRoofDeck.position.y = 1.43;
  police.add(pPlinth, pWainscot, pBody, pBeltCourse, pCornice, pRoofDeck);

  // Raised dark-slate architectural parapet walls framing the rooftop cleanly
  [
    [0, 1.49, 0.67, 2.76, 0.12, 0.08],
    [0, 1.49, -0.67, 2.76, 0.12, 0.08],
    [-1.34, 1.49, 0, 0.08, 0.12, 1.38],
    [1.34, 1.49, 0, 0.08, 0.12, 1.38],
  ].forEach(([px, py, pz, pw, ph, pd]) => {
    const para = new THREE.Mesh(new RoundedBoxGeometry(pw, ph, pd, 2, 0.02), policeTrim);
    para.position.set(px, py, pz);
    police.add(para);
  });

  // 4 Vertical sculpted civic stone pilasters giving architectural depth to the front facade
  [-1.28, -0.44, 0.44, 1.28].forEach((px) => {
    const pilaster = new THREE.Mesh(new RoundedBoxGeometry(0.11, 1.22, 0.08, 2, 0.02), creamTrimMat);
    pilaster.position.set(px, 0.74, 0.625);
    police.add(pilaster);
  });

  // Crisp luminous framed 4-pane civic windows with stone header lintels (front + both sides, 2 floors!)
  for (let row = 0; row < 2; row++) {
    for (let col = -2; col <= 2; col++) {
      if (row === 0 && col === 0) continue;
      const w = makeFramedWindow(0.28, 0.25, policeGlassMat, creamTrimMat, true);
      w.position.set(col * 0.48, 0.50 + row * 0.50, 0.63);
      const lintel = new THREE.Mesh(new RoundedBoxGeometry(0.40, 0.036, 0.075, 2, 0.01), policeNavy);
      lintel.position.set(col * 0.48, 0.675 + row * 0.50, 0.645);
      police.add(w, lintel);
    }
  }
  [-1.31, 1.31].forEach((sx) => {
    [0.50, 1.00].forEach((wy) => {
      const sw = makeFramedWindow(0.40, 0.26, policeGlassMat, creamTrimMat, true);
      sw.position.set(sx, wy, 0);
      sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      police.add(sw);
    });
  });

  // Grand Civic Portico Entrance: 2 granite steps, twin white columns, beveled navy canopy, double doors & brass globe lamps!
  const pStep1 = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.06, 0.34, 2, 0.018), stoneBaseMat);
  pStep1.position.set(0, 0.03, 0.78);
  const pStep2 = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.06, 0.22, 2, 0.016), stoneBaseMat);
  pStep2.position.set(0, 0.09, 0.73);
  const pDoorFrame = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.64, 0.07, 2, 0.018), creamTrimMat);
  pDoorFrame.position.set(0, 0.42, 0.63);
  const pDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.08), policeGlassMat);
  pDoorGlass.position.set(0, 0.41, 0.635);
  const pDoorDiv = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 0.09), policeNavy);
  pDoorDiv.position.set(0, 0.41, 0.64);
  [-0.06, 0.06].forEach((hx) => {
    const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 8), chromeMat);
    pushBar.position.set(hx, 0.38, 0.69);
    police.add(pushBar);
  });
  // Twin portico columns supporting beveled navy canopy with gold accent trim
  [-0.31, 0.31].forEach((cx) => {
    const colBase = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.06, 0.09, 2, 0.012), stoneBaseMat);
    colBase.position.set(cx, 0.13, 0.84);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.60, 12), creamTrimMat);
    colShaft.position.set(cx, 0.44, 0.84);
    const colCap = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.045, 0.095, 2, 0.01), creamTrimMat);
    colCap.position.set(cx, 0.74, 0.84);
    // Warm glowing heritage precinct globe lamp beside each entrance column!
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.16, 8), darkIronCivic);
    lampStem.position.set(cx * 1.46, 0.20, 0.76);
    const lampGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), precinctLampMat);
    lampGlobe.position.set(cx * 1.46, 0.30, 0.76);
    const lampHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: softLampHaloTex, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    lampHalo.position.set(cx * 1.46, 0.30, 0.78);
    lampHalo.scale.set(0.36, 0.36, 1);
    police.add(colBase, colShaft, colCap, lampStem, lampGlobe, lampHalo);
  });
  const pCanopy = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.08, 0.36, 3, 0.022), policeNavy);
  pCanopy.position.set(0, 0.79, 0.76);
  const pCanopyBrass = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.022, 0.37, 2, 0.008), brassKnobMat);
  pCanopyBrass.position.set(0, 0.77, 0.76);
  // Golden police badge shield crest mounted neatly above the entrance portico!
  const pBadgeCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.062, 0.035, 6), brassKnobMat);
  pBadgeCrest.rotation.x = Math.PI / 2;
  pBadgeCrest.position.set(0, 0.90, 0.65);
  police.add(pStep1, pStep2, pDoorFrame, pDoorGlass, pDoorDiv, pCanopy, pCanopyBrass, pBadgeCrest);

  // Rooftop illuminated POLICE marquee sign on chrome standoffs + radio mast + satellite dish + HVAC vent!
  const policeSignTex = createBuildingSignTexture('POLICE', { bg: '#1e3a8a', fg: '#ffffff', border: '#93c5fd' });
  const policeSign = new THREE.Mesh(
    new RoundedBoxGeometry(1.42, 0.36, 0.12, 2, 0.025),
    new THREE.MeshStandardMaterial({ map: policeSignTex, roughness: 0.34 })
  );
  policeSign.position.set(0, 1.72, 0.34);
  [-0.48, 0.48].forEach((sx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 10), chromeMat);
    leg.position.set(sx, 1.53, 0.34);
    police.add(leg);
  });
  police.add(policeSign);

  // Rooftop HVAC mechanical unit & police dispatch communications mast + dish!
  const pHvac = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.18, 0.36, 2, 0.02), stoneBaseMat);
  pHvac.position.set(-0.74, 1.54, -0.22);
  const pFanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), darkIronCivic);
  pFanRing.position.set(-0.74, 1.635, -0.22);
  const pMast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.68, 10), chromeMat);
  pMast.position.set(0.86, 1.80, -0.24);
  const pMastCross = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8), chromeMat);
  pMastCross.rotation.z = Math.PI / 2;
  pMastCross.position.set(0.86, 1.98, -0.24);
  const pDish = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), policeWhiteCar);
  pDish.position.set(0.56, 1.56, -0.26);
  pDish.rotation.set(0.75, 0.4, 0);
  police.add(pHvac, pFanRing, pMast, pMastCross, pDish);

  // Polished chrome-mounted Red/Blue flashing emergency beacons!
  const policeSirenRedMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ff1e38', emissiveIntensity: 3.0, toneMapped: false });
  const policeSirenBlueMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', emissive: '#2563eb', emissiveIntensity: 0.2, toneMapped: false });
  const sirenBase = new THREE.Mesh(new RoundedBoxGeometry(2.12, 0.055, 0.18, 2, 0.02), darkIronCivic);
  sirenBase.position.set(0, 1.50, 0.34);
  [-0.92, 0.92].forEach((sx, sIdx) => {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.096, 0.045, 14), chromeMat);
    collar.position.set(sx, 1.545, 0.34);
    const dome = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.05, 8, 14), sIdx === 0 ? policeSirenRedMat : policeSirenBlueMat);
    dome.position.set(sx, 1.605, 0.34);
    police.add(collar, dome);
  });
  police.add(sirenBase);

  // Sleek Miniature Rounded Navy-and-White Police Patrol Cruiser parked ready outside!
  const patrolCar = new THREE.Group();
  patrolCar.position.set(0.86, 0, 0.96);
  patrolCar.rotation.y = -0.26;
  const pcChassis = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.18, 0.36, 3, 0.055), policeNavy);
  pcChassis.position.y = 0.15;
  const pcDoors = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.185, 0.368, 2, 0.03), policeWhiteCar);
  pcDoors.position.set(-0.02, 0.155, 0);
  const pcCab = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.145, 0.31, 3, 0.05), policeWhiteCar);
  pcCab.position.set(-0.04, 0.28, 0);
  const pcGlass = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.10, 0.324, 2, 0.03), policeGlassMat);
  pcGlass.position.set(-0.03, 0.285, 0);
  // Flashing Red/Blue mini lightbar on patrol cruiser roof!
  const pcBar = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.025, 0.22, 2, 0.008), darkIronCivic);
  pcBar.position.set(-0.04, 0.36, 0);
  const pcRed = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.036, 0.085, 2, 0.012), policeSirenRedMat);
  pcRed.position.set(-0.04, 0.382, -0.052);
  const pcBlue = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.036, 0.085, 2, 0.012), policeSirenBlueMat);
  pcBlue.position.set(-0.04, 0.382, 0.052);
  // Chrome bumpers + glowing warm headlights + ruby taillights
  const pcBumpF = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.05, 0.35, 2, 0.015), chromeMat);
  pcBumpF.position.set(0.39, 0.11, 0);
  const pcBumpR = pcBumpF.clone();
  pcBumpR.position.x = -0.39;
  [-0.11, 0.11].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), policeHeadLamp);
    hl.position.set(0.385, 0.165, lz);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), policeTailLamp);
    tl.position.set(-0.385, 0.165, lz);
    patrolCar.add(hl, tl);
  });
  [[-0.22, -0.18], [-0.22, 0.18], [0.22, -0.18], [0.22, 0.18]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.055, 16), policeTireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.078, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.062, 12), chromeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.078, wz);
    patrolCar.add(wheel, hub);
  });
  patrolCar.add(pcChassis, pcDoors, pcCab, pcGlass, pcBar, pcRed, pcBlue, pcBumpF, pcBumpR);
  police.add(patrolCar);

  enableShadows(police);
  group.add(police);

  // 2. Cheerful Handcrafted Shop / Cafe Building at (7.4, 2.8)
  const shop = new THREE.Group();
  shop.position.copy(toWorld(7.4, 2.8, 0));
  addContactShadow(shop, 1.05, 0.85, 0.56);
  const shopWall = new THREE.MeshStandardMaterial({ color: '#fef0c7', roughness: 0.58 });
  const shopBlue = new THREE.MeshPhysicalMaterial({ color: '#2563eb', roughness: 0.38, clearcoat: 0.35 });
  const shopAwningTex = createStripedAwningTexture('#f97316', '#fffbeb', 8);
  const shopAwningMat = new THREE.MeshStandardMaterial({ map: shopAwningTex, roughness: 0.58 });
  const warmShopGlass = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.5,
    roughness: 0.18,
  });

  const sPlinth = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.1, 1.26, 2, 0.025), stoneBaseMat);
  sPlinth.position.y = 0.05;
  const sBody = new THREE.Mesh(new RoundedBoxGeometry(1.52, 1.16, 1.16, 3, 0.04), shopWall);
  sBody.position.y = 0.64;
  const sTop = new THREE.Mesh(new RoundedBoxGeometry(1.68, 0.24, 1.32, 3, 0.04), shopBlue);
  sTop.position.y = 1.3;
  const sAwning = new THREE.Mesh(new RoundedBoxGeometry(1.54, 0.1, 0.48, 3, 0.03), shopAwningMat);
  sAwning.position.set(0, 0.84, 0.72);
  sAwning.rotation.x = 0.32;
  const sWin = makeFramedWindow(0.72, 0.44, warmShopGlass, creamTrimMat, true);
  sWin.position.set(-0.22, 0.46, 0.58);
  const sDoor = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.58, 0.06, 2, 0.015), shopBlue);
  sDoor.position.set(0.42, 0.36, 0.58);
  const sDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.07), warmShopGlass);
  sDoorGlass.position.set(0.42, 0.45, 0.585);
  shop.add(sPlinth, sBody, sTop, sAwning, sWin, sDoor, sDoorGlass);
  enableShadows(shop);
  group.add(shop);

  // 3. Sleek Rounded Retro Pizza Food Truck at (10.3, 2.7)
  const truck = new THREE.Group();
  truck.position.copy(toWorld(10.3, 2.7, 0));
  truck.rotation.y = -0.08;
  addContactShadow(truck, 1.22, 0.65, 0.54);
  const truckBodyMat = new THREE.MeshPhysicalMaterial({ color: '#5eead4', roughness: 0.24, clearcoat: 0.75 });
  const truckStripeMat = new THREE.MeshPhysicalMaterial({ color: '#ef4444', roughness: 0.28, clearcoat: 0.6 });
  const truckRoofMat = new THREE.MeshPhysicalMaterial({ color: '#f59e0b', roughness: 0.34, clearcoat: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.78 });
  const pizzaAwningTex = createStripedAwningTexture('#ef4444', '#ffffff', 8);

  const van = new THREE.Mesh(new RoundedBoxGeometry(2.04, 0.92, 0.96, 4, 0.12), truckBodyMat);
  van.position.y = 0.64;
  truck.add(van);
  const vStripe = new THREE.Mesh(new RoundedBoxGeometry(2.07, 0.22, 0.98, 3, 0.05), truckStripeMat);
  vStripe.position.y = 0.38;
  truck.add(vStripe);
  // Curved cab front windshield (-X front nose) + headlights + chrome bumper!
  const vCabGlass = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.34, 0.74, 2, 0.03), windowMat);
  vCabGlass.position.set(-1.01, 0.78, 0);
  const vBumper = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.09, 0.94, 2, 0.03), chromeMat);
  vBumper.position.set(-1.04, 0.28, 0);
  const headLampMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.8, toneMapped: false });
  [-0.32, 0.32].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), headLampMat);
    hl.position.set(-1.02, 0.44, lz);
    truck.add(hl);
  });
  truck.add(vCabGlass, vBumper);

  // Cute rounded pizza roof crest & striped serving awning over warm glowing counter!
  const vRoof = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.14, 0.76, 3, 0.05), creamTrimMat);
  vRoof.position.set(0.08, 1.13, 0);
  const vPizzaSign = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20), truckRoofMat);
  vPizzaSign.rotation.x = Math.PI / 2;
  vPizzaSign.position.set(0.18, 1.38, 0);
  truck.add(vRoof, vPizzaSign);

  const vAwning = new THREE.Mesh(
    new RoundedBoxGeometry(1.12, 0.07, 0.42, 2, 0.02),
    new THREE.MeshStandardMaterial({ map: pizzaAwningTex, roughness: 0.55 })
  );
  vAwning.position.set(0.22, 0.98, 0.62);
  vAwning.rotation.x = 0.28;
  const vWindow = new THREE.Mesh(
    new RoundedBoxGeometry(0.98, 0.36, 0.08, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fbbf24', emissiveIntensity: 1.15 })
  );
  vWindow.position.set(0.22, 0.72, 0.48);
  const vCounter = new THREE.Mesh(new RoundedBoxGeometry(1.04, 0.05, 0.18, 2, 0.015), creamTrimMat);
  vCounter.position.set(0.22, 0.52, 0.54);
  truck.add(vAwning, vWindow, vCounter);

  // Soft feathered rising cooking steam sprites (replaces blocky spheres!)
  const foodSteam = [];
  for (let s = 0; s < 4; s++) {
    const puff = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: softPuffTex, transparent: true, opacity: 0.42, depthWrite: false })
    );
    puff.userData = { phase: s / 4 };
    truck.add(puff);
    foodSteam.push(puff);
  }
  [[-0.64, -0.47], [-0.64, 0.47], [0.64, -0.47], [0.64, 0.47]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 20), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.22, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.155, 16), chromeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.22, wz);
    truck.add(wheel, hub);
  });
  enableShadows(truck);
  group.add(truck);

  // 4. Charming Striped Beach Kiosk at (12.2, 4.6)
  const kiosk = new THREE.Group();
  kiosk.position.copy(toWorld(12.2, 4.6, 0));
  addContactShadow(kiosk, 0.8, 0.68, 0.48);
  const kBase = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.72, 0.9, 3, 0.04), creamTrimMat);
  kBase.position.y = 0.36;
  const kCounter = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.07, 1.0, 2, 0.025), new THREE.MeshStandardMaterial({ color: '#b47b49', roughness: 0.62 }));
  kCounter.position.y = 0.74;
  const kCanopy = new THREE.Mesh(
    new RoundedBoxGeometry(1.36, 0.18, 1.16, 3, 0.04),
    new THREE.MeshStandardMaterial({ map: pizzaAwningTex, roughness: 0.55 })
  );
  kCanopy.position.y = 1.12;
  kCanopy.rotation.x = 0.16;
  kiosk.add(kBase, kCounter, kCanopy);
  [[-0.48, 0.38], [0.48, 0.38], [-0.48, -0.38], [0.48, -0.38]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.98, 12), creamTrimMat);
    pole.position.set(px, 0.6, pz);
    kiosk.add(pole);
  });
  enableShadows(kiosk);
  group.add(kiosk);

  // 5. Sleek Modern Klinik Building at (9.3, -3.4) with bold "KLINIK +" roof plaque
  const clinic = new THREE.Group();
  clinic.position.copy(toWorld(9.3, -3.4, 0));
  addContactShadow(clinic, 1.28, 0.96, 0.64);
  const cWall = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.42, clearcoat: 0.25 });
  const cAccent = new THREE.MeshPhysicalMaterial({ color: '#dc2626', roughness: 0.32, clearcoat: 0.55 });
  const cPlinth = new THREE.Mesh(new RoundedBoxGeometry(1.98, 0.1, 1.42, 2, 0.025), stoneBaseMat);
  cPlinth.position.y = 0.05;
  const cBody = new THREE.Mesh(new RoundedBoxGeometry(1.86, 1.34, 1.3, 3, 0.05), cWall);
  cBody.position.y = 0.72;
  const cRoof = new THREE.Mesh(new RoundedBoxGeometry(2.04, 0.16, 1.48, 3, 0.045), cAccent);
  cRoof.position.y = 1.44;
  clinic.add(cPlinth, cBody, cRoof);

  // Recessed sliding glass double entrance + overhanging clinic awning + framed windows on front & sides
  const cStep = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.06, 0.22, 2, 0.02), stoneBaseMat);
  cStep.position.set(0, 0.03, 0.72);
  const cEntryCanopy = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.065, 0.28, 2, 0.02), cAccent);
  cEntryCanopy.position.set(0, 0.74, 0.75);
  const cDoor = makeFramedWindow(0.48, 0.56, windowMat, chromeMat, false);
  cDoor.position.set(0, 0.36, 0.65);
  clinic.add(cStep, cEntryCanopy, cDoor);

  [-0.58, 0.58].forEach((wx) => {
    const w = makeFramedWindow(0.32, 0.42, windowMat, chromeMat, true);
    w.position.set(wx, 0.62, 0.65);
    clinic.add(w);
  });
  [-0.93, 0.93].forEach((sx) => {
    const sw = makeFramedWindow(0.48, 0.38, windowMat, chromeMat, true);
    sw.position.set(sx, 0.72, 0);
    sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    clinic.add(sw);
  });

  const clinicSignTex = createBuildingSignTexture('KLINIK', {
    bg: '#ffffff',
    fg: '#1e293b',
    border: '#dc2626',
    accentCross: true,
  });
  const clinicSign = new THREE.Mesh(
    new RoundedBoxGeometry(1.7, 0.52, 0.14, 2, 0.03),
    new THREE.MeshStandardMaterial({ map: clinicSignTex, roughness: 0.35 })
  );
  clinicSign.position.set(0, 1.78, 0.36);
  [-0.54, 0.54].forEach((px) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 10), chromeMat);
    leg.position.set(px, 1.54, 0.36);
    clinic.add(leg);
  });
  clinic.add(clinicSign);

  // Smooth glowing medical beacon dome above clinic roof
  const clinicBeaconMat = new THREE.MeshStandardMaterial({ color: '#fecaca', emissive: '#ef4444', emissiveIntensity: 2.2, toneMapped: false });
  const clinicBeacon = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.05, 8, 12), clinicBeaconMat);
  clinicBeacon.position.set(0.72, 1.58, 0.54);
  clinic.add(clinicBeacon);
  enableShadows(clinic);
  group.add(clinic);

  // 6. Six Enchanting Handcrafted Pastel Pink / Lavender Village Cottages (exact SE cluster from photo!)
  const pinkWall = new THREE.MeshStandardMaterial({ map: pinkPlaster, roughness: 0.6 });
  const shingleTex = createRoofShingleTexture('#b572ac', '#86487e', '#d295ca', 2.4, 2.2);
  const pinkRoofMat = new THREE.MeshPhysicalMaterial({ map: shingleTex, roughness: 0.54, clearcoat: 0.16 });
  const pinkRidgeMat = new THREE.MeshStandardMaterial({ color: '#9c5b93', roughness: 0.56 });
  const pinkDoorMat = new THREE.MeshStandardMaterial({ color: '#58325c', roughness: 0.58 });
  const flowerBoxMat = new THREE.MeshStandardMaterial({ color: '#8d5b34', roughness: 0.78 });
  const boxLeafMat = new THREE.MeshStandardMaterial({ color: '#4d9a32', roughness: 0.72 });
  const houseWin = new THREE.MeshStandardMaterial({
    color: '#fef9d8',
    emissive: '#f59e0b',
    emissiveIntensity: 0.62,
    roughness: 0.2,
    envMapIntensity: 1.2,
  });
  const porchGlowMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fbbf24',
    emissiveIntensity: 2.2,
    toneMapped: false,
  });
  const chimneyMat = new THREE.MeshStandardMaterial({ color: '#9f6b8d', roughness: 0.72 });
  const flowerDotGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const flowerDotMats = [
    new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 }),
  ];

  const chimneySmoke = [];

  const gableWallShape = new THREE.Shape();
  gableWallShape.moveTo(-0.74, 0);
  gableWallShape.lineTo(0, 0.72);
  gableWallShape.lineTo(0.74, 0);
  gableWallShape.closePath();
  const gableWallGeo = new THREE.ExtrudeGeometry(gableWallShape, { depth: 1.36, bevelEnabled: false });
  gableWallGeo.translate(0, 0, -0.68);

  const roofSlopeLen = Math.hypot(0.94, 0.84);
  const roofSlopeAng = Math.atan2(0.84, 0.94);
  const roofSlabGeo = new RoundedBoxGeometry(roofSlopeLen, 0.105, 1.64, 2, 0.025);
  const bargeTrimGeo = new RoundedBoxGeometry(roofSlopeLen + 0.02, 0.06, 0.055, 2, 0.015);

  VILLAGE_HOUSES.forEach(({ x, y, rot, scale }, hIdx) => {
    const house = new THREE.Group();
    house.position.copy(toWorld(x, y, 0));
    house.rotation.y = rot;
    house.scale.setScalar(scale);
    addContactShadow(house, 1.08, 1.0, 0.62);

    // Bevelled stone cottage plinth & front doorstep
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.11, 1.46, 2, 0.03), stoneBaseMat);
    plinth.position.y = 0.055;
    const step = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.065, 0.22, 2, 0.02), stoneBaseMat);
    step.position.set(0, 0.032, 0.77);
    house.add(plinth, step);

    // Smooth chamfered pastel cottage body + front/back gable walls
    const hBody = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.9, 1.36, 2, 0.03), pinkWall);
    hBody.position.y = 0.52;
    house.add(hBody);

    const hGable = new THREE.Mesh(gableWallGeo, pinkWall);
    hGable.position.y = 0.95;
    house.add(hGable);

    // Overhanging scalloped shingle roof slopes + crisp cream gable bargeboard trim + smooth rounded ridge!
    const roofL = new THREE.Mesh(roofSlabGeo, pinkRoofMat);
    roofL.position.set(-0.46, 1.35, 0);
    roofL.rotation.z = roofSlopeAng;
    house.add(roofL);

    const roofR = new THREE.Mesh(roofSlabGeo, pinkRoofMat);
    roofR.position.set(0.46, 1.35, 0);
    roofR.rotation.z = -roofSlopeAng;
    house.add(roofR);

    [-0.81, 0.81].forEach((bz) => {
      const trimL = new THREE.Mesh(bargeTrimGeo, creamTrimMat);
      trimL.position.set(-0.46, 1.33, bz);
      trimL.rotation.z = roofSlopeAng;
      const trimR = new THREE.Mesh(bargeTrimGeo, creamTrimMat);
      trimR.position.set(0.46, 1.33, bz);
      trimR.rotation.z = -roofSlopeAng;
      house.add(trimL, trimR);
    });

    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.66, 16), pinkRidgeMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, 1.76, 0);
    house.add(ridge);

    // Detailed cottage chimney with crown cap, terracotta pot & soft feathered hearth smoke sprites!
    const chimney = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.48, 0.22, 2, 0.02), chimneyMat);
    chimney.position.set(0.42, 1.7, -0.26);
    const chimCap = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.06, 0.28, 2, 0.015), creamTrimMat);
    chimCap.position.set(0.42, 1.94, -0.26);
    const chimPot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 12), pinkRidgeMat);
    chimPot.position.set(0.42, 2.0, -0.26);
    house.add(chimney, chimCap, chimPot);

    if (hIdx % 2 === 0) {
      for (let sp = 0; sp < 3; sp++) {
        const puff = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: softPuffTex, transparent: true, opacity: 0.34, depthWrite: false })
        );
        puff.userData = { phase: sp / 3 + hIdx * 0.2, baseX: 0.42, baseY: 2.08, baseZ: -0.26 };
        house.add(puff);
        chimneySmoke.push(puff);
      }
    }

    // Framed cottage front door + brass doorknob + warm glowing porch lantern!
    const dFrame = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.58, 0.06, 2, 0.015), creamTrimMat);
    dFrame.position.set(0, 0.37, 0.675);
    const door = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.52, 0.075, 2, 0.012), pinkDoorMat);
    door.position.set(0, 0.36, 0.682);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), brassKnobMat);
    knob.position.set(0.1, 0.34, 0.728);
    const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), porchGlowMat);
    porchLamp.position.set(-0.24, 0.58, 0.72);
    house.add(dFrame, door, knob, porchLamp);

    // Framed 4-pane front windows + charming wooden flowerboxes with colorful tiny blossoms!
    [-0.45, 0.45].forEach((wx, wIdx) => {
      const win = makeFramedWindow(0.24, 0.25, houseWin, creamTrimMat, true);
      win.position.set(wx, 0.56, 0.68);
      house.add(win);

      const fBox = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.07, 0.1, 2, 0.015), flowerBoxMat);
      fBox.position.set(wx, 0.38, 0.72);
      const foliage = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 10), boxLeafMat);
      foliage.rotation.z = Math.PI / 2;
      foliage.position.set(wx, 0.425, 0.72);
      house.add(fBox, foliage);

      [-0.08, 0, 0.08].forEach((fx, fIdx) => {
        const dot = new THREE.Mesh(flowerDotGeo, flowerDotMats[(hIdx + wIdx + fIdx) % flowerDotMats.length]);
        dot.position.set(wx + fx, 0.455, 0.74);
        house.add(dot);
      });
    });

    // Framed round attic porthole window with crisp white cross-mullions
    const atticRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 10, 22), creamTrimMat);
    atticRing.position.set(0, 1.24, 0.695);
    const atticWin = new THREE.Mesh(new THREE.CircleGeometry(0.135, 20), houseWin);
    atticWin.position.set(0, 1.24, 0.695);
    const atticBarH = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.02, 0.025), creamTrimMat);
    atticBarH.position.set(0, 1.24, 0.705);
    const atticBarV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.27, 0.025), creamTrimMat);
    atticBarV.position.set(0, 1.24, 0.705);
    house.add(atticRing, atticWin, atticBarH, atticBarV);

    // Side framed windows so cottages look lush & detailed from every camera angle!
    [-0.74, 0.74].forEach((sx) => {
      const sw = makeFramedWindow(0.26, 0.26, houseWin, creamTrimMat, true);
      sw.position.set(sx, 0.56, 0.05);
      sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      house.add(sw);
    });

    enableShadows(house);
    group.add(house);
  });

  // 7. Handcrafted Brick Balai Bomba (Fire Station) & Smooth Fire Engine at (-2.2, -10.2)
  const fire = new THREE.Group();
  fire.position.copy(toWorld(-2.2, -10.2, 0));
  addContactShadow(fire, 1.44, 0.96, 0.66);
  const brickMat = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.7 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: '#f5eceb', roughness: 0.55 });
  const bayRedMat = new THREE.MeshPhysicalMaterial({ color: '#b91c1c', roughness: 0.38, clearcoat: 0.35 });

  const fPlinth = new THREE.Mesh(new RoundedBoxGeometry(2.26, 0.1, 1.32, 2, 0.025), stoneBaseMat);
  fPlinth.position.y = 0.05;
  const fBody = new THREE.Mesh(new RoundedBoxGeometry(2.16, 1.26, 1.22, 3, 0.035), brickMat);
  fBody.position.y = 0.68;
  const fTop = new THREE.Mesh(new RoundedBoxGeometry(2.34, 0.16, 1.36, 3, 0.04), corniceMat);
  fTop.position.y = 1.36;
  fire.add(fPlinth, fBody, fTop);

  [-0.64, 0, 0.64].forEach((bx) => {
    const bayFrame = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.6, 0.07, 2, 0.018), corniceMat);
    bayFrame.position.set(bx, 0.34, 0.61);
    const bay = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.54, 0.08, 2, 0.012), bayRedMat);
    bay.position.set(bx, 0.33, 0.618);
    const bayGlass = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.085), windowMat);
    bayGlass.position.set(bx, 0.48, 0.62);
    const uw = makeFramedWindow(0.32, 0.25, windowMat, corniceMat, true);
    uw.position.set(bx, 0.94, 0.615);
    fire.add(bayFrame, bay, bayGlass, uw);
  });

  // Smooth emergency siren beacon + rounded miniature red fire engine parked ready!
  const fireBeaconMat = new THREE.MeshStandardMaterial({ color: '#fca5a5', emissive: '#ff2222', emissiveIntensity: 3.0, toneMapped: false });
  const fireBeacon = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.05, 8, 12), fireBeaconMat);
  fireBeacon.position.set(0, 1.52, 0.46);
  fire.add(fireBeacon);

  const fireEngine = new THREE.Group();
  fireEngine.position.set(0.1, 0, 0.98);
  fireEngine.rotation.y = 0.28;
  const feRedMat = new THREE.MeshPhysicalMaterial({ color: '#dc2626', roughness: 0.2, clearcoat: 0.9 });
  const feBody = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.34, 0.4, 3, 0.06), feRedMat);
  feBody.position.y = 0.26;
  const feCabWin = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.14, 0.32, 2, 0.02), windowMat);
  feCabWin.position.set(0.43, 0.31, 0);
  const feBumper = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.07, 0.42, 2, 0.02), chromeMat);
  feBumper.position.set(0.45, 0.14, 0);
  const feLadder = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.06, 0.14, 2, 0.015), chromeMat);
  feLadder.position.set(-0.06, 0.45, 0);
  const feSiren = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.03, 6, 10), fireBeaconMat);
  feSiren.position.set(0.28, 0.46, 0);
  fireEngine.add(feBody, feCabWin, feBumper, feLadder, feSiren);
  [[-0.26, -0.2], [-0.26, 0.2], [0.26, -0.2], [0.26, 0.2]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 16), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.105, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.078, 12), chromeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.105, wz);
    fireEngine.add(wheel, hub);
  });
  fire.add(fireEngine);

  enableShadows(fire);
  group.add(fire);

  // 8. Ornate Smooth Vintage Wrought-Iron Gooseneck Street Lamps!
  const poleMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.38, metalness: 0.65 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde047', emissiveIntensity: 3.1, toneMapped: false });
  const gooseneckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.24, 0),
    new THREE.Vector3(0.04, 1.44, 0),
    new THREE.Vector3(0.22, 1.48, 0),
    new THREE.Vector3(0.32, 1.34, 0),
  ]);
  const gooseneckGeo = new THREE.TubeGeometry(gooseneckCurve, 16, 0.022, 10, false);

  STREET_LAMPS.forEach(({ x, y, rot }) => {
    const lamp = new THREE.Group();
    lamp.position.copy(toWorld(x, y, 0));
    lamp.rotation.y = rot;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.18, 14), poleMat);
    ped.position.y = 0.09;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.052, 1.26, 12), poleMat);
    post.position.y = 0.66;
    const arm = new THREE.Mesh(gooseneckGeo, poleMat);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.09, 14), poleMat);
    hood.position.set(0.32, 1.33, 0);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), bulbMat);
    globe.position.set(0.32, 1.25, 0);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softLampHaloTex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.position.set(0.32, 1.25, 0);
    halo.scale.set(0.75, 0.75, 1);
    lamp.add(ped, post, arm, hood, globe, halo);
    enableShadows(lamp, true, false);
    group.add(lamp);
  });

  return {
    group,
    slots: { police, clinic, 'fire-station': fire },
    animated: {
      policeSirenRedMat,
      policeSirenBlueMat,
      clinicBeaconMat,
      fireBeaconMat,
      foodSteam,
      chimneySmoke,
    },
  };
}

export function buildCoastalShipsAndRafts() {
  const { boatWake, wood } = getSharedPbrTextures();
  const group = new THREE.Group();
  const animatedBoats = [];

  const whiteHull = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.5,
  });
  const stripeBlue = new THREE.MeshPhysicalMaterial({ color: '#1d4ed8', roughness: 0.24, clearcoat: 0.8 });
  const glassDark = new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    roughness: 0.07,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.9,
  });
  const teakDeckMat = new THREE.MeshStandardMaterial({ map: wood, color: '#c98d52', roughness: 0.62 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.16, metalness: 0.9 });
  const navRedMat = new THREE.MeshStandardMaterial({ color: '#fca5a5', emissive: '#ef4444', emissiveIntensity: 2.2, toneMapped: false });
  const navGreenMat = new THREE.MeshStandardMaterial({ color: '#86efac', emissive: '#22c55e', emissiveIntensity: 2.2, toneMapped: false });
  const warmLampMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fbbf24', emissiveIntensity: 2.4, toneMapped: false });

  const wakeMat = new THREE.MeshBasicMaterial({
    map: boatWake,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Ultra-Smooth Aerodynamic White Luxury Superyacht at NW ocean (-12.5, 11.2)
  const yacht = new THREE.Group();
  yacht.position.copy(toWorld(-12.5, 11.2, -0.03));
  yacht.rotation.y = 0.22;

  const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.24, metalness: 0.82 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.56 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#e7d5b5', roughness: 0.9 });
  const funnelSmokeTex = createGlowPoolTexture(
    'rgba(244, 248, 254, 0.72)',
    'rgba(218, 228, 242, 0.28)',
    'rgba(218, 228, 242, 0)'
  );
  const lampHaloTex = createGlowPoolTexture(
    'rgba(255, 248, 200, 0.92)',
    'rgba(251, 191, 36, 0.35)',
    'rgba(251, 191, 36, 0)'
  );

  const yHullData = createSculptedHullGeo({
    length: 2.95,
    halfBeam: 0.50,
    depth: 0.36,
    bowRise: 0.15,
    sternTaper: 0.84,
    bowPower: 1.55,
    lenSegs: 40,
    crossSegs: 22,
  });
  yacht.add(new THREE.Mesh(yHullData.geo, whiteHull));
  // Contoured curved teak deck inlay running seamlessly from stern swim platform right to the sleek bow!
  yacht.add(new THREE.Mesh(yHullData.deckGeo, teakDeckMat));

  // Sweeping royal-blue sheerline accent, raised white bulwark lip & stainless rub-rail hugging both hull sides
  [-1, 1].forEach((side) => {
    const lowCurve = new THREE.CatmullRomCurve3(yHullData.getGunwalePoints(side, -0.15, 0.002, 24, 0.02, 0.93));
    yacht.add(new THREE.Mesh(new THREE.TubeGeometry(lowCurve, 28, 0.024, 8, false), stripeBlue));
    const bulwarkCurve = new THREE.CatmullRomCurve3(yHullData.getGunwalePoints(side, 0.022, -0.006, 24, 0.01, 0.99));
    yacht.add(new THREE.Mesh(new THREE.TubeGeometry(bulwarkCurve, 28, 0.024, 8, false), whiteHull));
    const rubCurve = new THREE.CatmullRomCurve3(yHullData.getGunwalePoints(side, -0.012, 0.014, 24, 0.02, 0.98));
    yacht.add(new THREE.Mesh(new THREE.TubeGeometry(rubCurve, 28, 0.014, 8, false), chromeMat));

    // Sleek recessed tinted hull portholes along midships
    [-0.55, -0.22, 0.12, 0.44].forEach((px) => {
      const s = (px + 1.475) / 2.95;
      const hz = side * (yHullData.getHalfWidth(s) * 0.94);
      const hy = yHullData.getDeckY(s) - 0.11;
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 14), glassDark);
      port.rotation.x = Math.PI / 2;
      port.scale.set(1.45, 1, 0.72);
      port.position.set(px, hy, hz);
      yacht.add(port);
    });
  });

  // Plush foredeck leather sun-lounger pad & aft swim-deck steps
  const yForePad = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.05, 0.46, 3, 0.022), cushionMat);
  yForePad.position.set(0.68, 0.425, 0);
  const yAftLounge = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.09, 0.56, 3, 0.03), cushionMat);
  yAftLounge.position.set(-1.12, 0.41, 0);
  yacht.add(yForePad, yAftLounge);

  // Aerodynamic swept-back Italian Superyacht main salon + curved wrap-around panoramic glass!
  const yDeck1 = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 1.66, topLen: 1.24, botWidth: 0.72, topWidth: 0.58, height: 0.34, topShiftX: -0.18, roofCamber: 0.032, cornerR: 0.14 }),
    whiteHull
  );
  yDeck1.position.set(-0.18, 0.36, 0);
  const ySalonGlass = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 1.38, topLen: 1.16, botWidth: 0.735, topWidth: 0.635, height: 0.15, topShiftX: -0.09, roofCamber: 0.01, cornerR: 0.12 }),
    glassDark
  );
  ySalonGlass.position.set(-0.14, 0.48, 0);
  yacht.add(yDeck1, ySalonGlass);

  // Sleek upper flybridge cabin + swept tinted windscreen + wing-profile cantilevered hardtop canopy!
  const yBridge = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 1.02, topLen: 0.76, botWidth: 0.54, topWidth: 0.44, height: 0.24, topShiftX: -0.12, roofCamber: 0.028, cornerR: 0.12 }),
    whiteHull
  );
  yBridge.position.set(-0.34, 0.69, 0);
  const yBridgeGlass = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 0.84, topLen: 0.72, botWidth: 0.555, topWidth: 0.48, height: 0.105, topShiftX: -0.06, roofCamber: 0.008, cornerR: 0.10 }),
    glassDark
  );
  yBridgeGlass.position.set(-0.31, 0.77, 0);
  const yCanopy = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 0.88, topLen: 0.80, botWidth: 0.52, topWidth: 0.46, height: 0.042, topShiftX: -0.03, roofCamber: 0.025, cornerR: 0.11 }),
    whiteHull
  );
  yCanopy.position.set(-0.46, 0.93, 0);
  yacht.add(yBridge, yBridgeGlass, yCanopy);

  // Sculpted swept radar arch + twin white satcom domes + slim chrome mast antenna!
  const archPts = [
    new THREE.Vector3(-0.36, 0.86, -0.23),
    new THREE.Vector3(-0.48, 1.10, -0.15),
    new THREE.Vector3(-0.54, 1.16, 0),
    new THREE.Vector3(-0.48, 1.10, 0.15),
    new THREE.Vector3(-0.36, 0.86, 0.23),
  ];
  yacht.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 20, 0.024, 10, false), whiteHull));
  [-0.11, 0.11].forEach((dz) => {
    const satDome = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 12), whiteHull);
    satDome.scale.set(1, 0.85, 1);
    satDome.position.set(-0.52, 1.21, dz);
    yacht.add(satDome);
  });
  const yMast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.34, 8), chromeMat);
  yMast.position.set(-0.56, 1.32, 0);
  yMast.rotation.z = 0.24;
  yacht.add(yMast);

  // Stainless steel bow pulpit railing with crisp vertical stanchions
  const yRailPts = [
    new THREE.Vector3(0.45, 0.49, -0.39),
    new THREE.Vector3(0.96, 0.54, -0.24),
    new THREE.Vector3(1.40, 0.60, 0),
    new THREE.Vector3(0.96, 0.54, 0.24),
    new THREE.Vector3(0.45, 0.49, 0.39),
  ];
  yacht.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(yRailPts), 22, 0.012, 8, false), chromeMat));
  [
    [0.52, -0.37], [0.96, -0.24], [0.52, 0.37], [0.96, 0.24],
  ].forEach(([sx, sz]) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 6), chromeMat);
    st.position.set(sx, 0.46, sz);
    yacht.add(st);
  });

  const navGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const yPort = new THREE.Mesh(navGeo, navRedMat);
  yPort.position.set(0.22, 0.66, -0.35);
  const yStbd = new THREE.Mesh(navGeo, navGreenMat);
  yStbd.position.set(0.22, 0.66, 0.35);
  yacht.add(yPort, yStbd);

  const yachtWake = new THREE.Group();
  const yWakePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.18), wakeMat);
  yWakePlane.rotation.x = -Math.PI / 2;
  yWakePlane.position.set(-2.40, 0.04, 0);
  yachtWake.add(yWakePlane);
  yacht.add(yachtWake);
  enableShadows(yacht);
  group.add(yacht);
  const yachtRoute = new THREE.CatmullRomCurve3(
    [
      [-21.2, 13.5],
      [-19.8, 20.8],
      [-7.5, 23.2],
      [9.5, 22.8],
      [20.8, 19.6],
      [23.4, 7.0],
      [23.0, -9.0],
      [20.4, -20.2],
      [7.2, -23.2],
      [-9.8, -22.8],
      [-20.6, -19.2],
      [-23.2, -4.5],
    ].map(([gx, gy]) => new THREE.Vector3(gx, 0, -gy)),
    true,
    'centripetal'
  );
  animatedBoats.push({
    mesh: yacht,
    wake: yachtWake,
    route: yachtRoute,
    speed: 0.0175,
    baseY: -0.03,
    phase: 0.0,
    bobAmp: 0.04,
    kind: 'yacht',
  });

  // 2. Handcrafted Classic Red-and-White Maritime Trawler (contoured teak deck, arched wheelhouse, rigged mast & soft smoke!)
  const trawler = new THREE.Group();
  trawler.position.copy(toWorld(7.6, 14.0, -0.03));
  trawler.rotation.y = -0.05;
  const redHull = new THREE.MeshPhysicalMaterial({ color: '#b91c1c', roughness: 0.26, clearcoat: 0.65, envMapIntensity: 1.05 });
  const roofRedMat = new THREE.MeshPhysicalMaterial({ color: '#991b1b', roughness: 0.34, clearcoat: 0.45, envMapIntensity: 0.85 });
  const creamTrim = new THREE.MeshPhysicalMaterial({ color: '#fbfaf7', roughness: 0.24, clearcoat: 0.52 });
  const darkIron = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.46, metalness: 0.45 });
  const orangeBuoy = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
  const cabinGlowGlass = new THREE.MeshPhysicalMaterial({
    color: '#1e293b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });

  const tHullData = createSculptedHullGeo({
    length: 3.16,
    halfBeam: 0.52,
    depth: 0.44,
    bowRise: 0.19,
    sternTaper: 0.78,
    bowPower: 1.48,
    lenSegs: 40,
    crossSegs: 22,
  });
  trawler.add(new THREE.Mesh(tHullData.geo, redHull));
  // Full-length contoured curved teak wood deck fitting 100% seamlessly into bow & stern (ZERO pink triangles!)
  trawler.add(new THREE.Mesh(tHullData.deckGeo, teakDeckMat));

  // Continuous smooth cream gunwale cap rail, stern transom cap rail, dark waterline band & brass hull portholes!
  [-1, 1].forEach((side) => {
    const capCurve = new THREE.CatmullRomCurve3(tHullData.getGunwalePoints(side, 0.032, 0.002, 24, 0.008, 0.995));
    trawler.add(new THREE.Mesh(new THREE.TubeGeometry(capCurve, 28, 0.034, 10, false), creamTrim));
    const wlCurve = new THREE.CatmullRomCurve3(tHullData.getGunwalePoints(side, -0.22, -0.008, 22, 0.015, 0.91));
    trawler.add(new THREE.Mesh(new THREE.TubeGeometry(wlCurve, 26, 0.026, 8, false), darkIron));

    // 3 miniature brass-rimmed circular hull portholes along each side
    [-0.78, -0.32, 0.14].forEach((px) => {
      const s = (px + 1.58) / 3.16;
      const hz = side * (tHullData.getHalfWidth(s) * 0.95);
      const hy = tHullData.getDeckY(s) - 0.115;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.010, 8, 16), brassMat);
      ring.position.set(px, hy, hz);
      const pane = new THREE.Mesh(new THREE.CircleGeometry(0.038, 14), cabinGlowGlass);
      pane.position.set(px, hy, hz + side * 0.003);
      if (side < 0) pane.rotation.y = Math.PI;
      trawler.add(ring, pane);
    });
  });
  // Clean curved cream transom rail connecting port & starboard sterns seamlessly
  const sternRailPts = [
    new THREE.Vector3(-1.55, 0.47, -0.40),
    new THREE.Vector3(-1.56, 0.48, 0),
    new THREE.Vector3(-1.55, 0.47, 0.40),
  ];
  trawler.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sternRailPts), 12, 0.032, 10, false), creamTrim));

  // Graceful classic maritime wheelhouse (tumbled-home walls, slightly forward-raked bridge brow & cambered domed roof!)
  const tLowerCabin = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 1.18, topLen: 1.08, botWidth: 0.72, topWidth: 0.65, height: 0.34, topShiftX: 0.02, roofCamber: 0.02, cornerR: 0.11 }),
    creamTrim
  );
  tLowerCabin.position.set(-0.34, 0.45, 0);
  const tUpperBridge = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 0.96, topLen: 1.02, botWidth: 0.64, topWidth: 0.62, height: 0.30, topShiftX: 0.04, roofCamber: 0.02, cornerR: 0.10 }),
    creamTrim
  );
  tUpperBridge.position.set(-0.32, 0.78, 0);
  // Continuous wraparound bridge glass windows + crisp white mullion dividers
  const tBridgeGlass = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 0.90, topLen: 0.94, botWidth: 0.655, topWidth: 0.642, height: 0.16, topShiftX: 0.025, roofCamber: 0.006, cornerR: 0.09 }),
    cabinGlowGlass
  );
  tBridgeGlass.position.set(-0.27, 0.85, 0);
  // Gracefully cambered overhanging crimson maritime wheelhouse roof with cream drip trim
  const tRoofVisor = new THREE.Mesh(
    createSweptCabinGeo({ botLen: 1.18, topLen: 1.06, botWidth: 0.76, topWidth: 0.68, height: 0.068, topShiftX: 0.01, roofCamber: 0.048, cornerR: 0.12 }),
    roofRedMat
  );
  tRoofVisor.position.set(-0.29, 1.07, 0);
  trawler.add(tLowerCabin, tUpperBridge, tBridgeGlass, tRoofVisor);

  // Subtle brass bridge radar T-bar & maritime horn perched atop the arched roof
  const radarStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.12, 8), darkIron);
  radarStem.position.set(-0.08, 1.22, 0);
  const radarBar = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.028, 0.24, 2, 0.01), creamTrim);
  radarBar.position.set(-0.08, 1.29, 0);
  const tPortNav = new THREE.Mesh(navGeo, navRedMat);
  tPortNav.position.set(0.14, 1.11, -0.35);
  const tStbdNav = new THREE.Mesh(navGeo, navGreenMat);
  tStbdNav.position.set(0.14, 1.11, 0.35);
  trawler.add(radarStem, radarBar, tPortNav, tStbdNav);

  // Cute miniature orange life-ring buoys mounted neatly on both lower cabin flanks
  const buoyGeo = new THREE.TorusGeometry(0.082, 0.025, 10, 18);
  [-0.36, 0.36].forEach((bz) => {
    const buoy = new THREE.Mesh(buoyGeo, orangeBuoy);
    buoy.position.set(-0.54, 0.65, bz);
    trawler.add(buoy);
  });

  // Charming wooden aft cargo hatch & coiled foredeck mooring hawser rope!
  const cargoHatch = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.12, 0.44, 3, 0.025), teakDeckMat);
  cargoHatch.position.set(-1.18, 0.50, 0);
  const hatchTrim = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.035, 0.48, 2, 0.012), creamTrim);
  hatchTrim.position.set(-1.18, 0.56, 0);
  const bowCoil = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 8, 16), ropeMat);
  bowCoil.rotation.x = Math.PI / 2;
  bowCoil.position.set(0.94, 0.54, 0.08);
  trawler.add(cargoHatch, hatchTrim, bowCoil);

  // Smooth tapered red-black-gold maritime funnel smokestack + brass steam whistle pipe!
  const tFunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.148, 0.54, 20), redHull);
  tFunnel.position.set(-0.64, 1.32, 0);
  const tFunnelGold = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.126, 0.08, 20), brassMat);
  tFunnelGold.position.set(-0.64, 1.44, 0);
  const tFunnelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.116, 0.12, 20), darkIron);
  tFunnelCap.position.set(-0.64, 1.59, 0);
  const whistlePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.42, 8), brassMat);
  whistlePipe.position.set(-0.50, 1.38, 0);
  trawler.add(tFunnel, tFunnelGold, tFunnelCap, whistlePipe);

  // Rigged varnished wooden forward mast + derrick boom + taut dark stay wires + glowing masthead lantern!
  const tMast = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.048, 1.42, 14), teakDeckMat);
  tMast.position.set(0.56, 1.16, 0);
  const tMastCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.08, 12), creamTrim);
  tMastCollar.position.set(0.56, 0.50, 0);
  const tBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.92, 10), teakDeckMat);
  tBoom.position.set(0.84, 1.18, 0);
  tBoom.rotation.z = -0.78;
  const tCross = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 10), darkIron);
  tCross.rotation.x = Math.PI / 2;
  tCross.position.set(0.56, 1.56, 0);
  const tLamp = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), warmLampMat);
  tLamp.position.set(0.56, 1.88, 0);
  const tLampHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: lampHaloTex, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  tLampHalo.position.set(0.56, 1.88, 0);
  tLampHalo.scale.set(0.36, 0.36, 1);
  // Taut maritime rigging stay cables from masthead to bow & wheelhouse roof!
  [
    [new THREE.Vector3(0.56, 1.82, 0), new THREE.Vector3(1.44, 0.62, 0)],
    [new THREE.Vector3(0.56, 1.76, 0), new THREE.Vector3(-0.08, 1.15, -0.24)],
    [new THREE.Vector3(0.56, 1.76, 0), new THREE.Vector3(-0.08, 1.15, 0.24)],
    [new THREE.Vector3(0.56, 1.66, 0), new THREE.Vector3(1.16, 1.50, 0)],
  ].forEach(([p0, p1]) => {
    const stay = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.LineCurve3(p0, p1), 4, 0.006, 5, false),
      darkIron
    );
    trawler.add(stay);
  });
  trawler.add(tMast, tMastCollar, tBoom, tCross, tLamp, tLampHalo);

  // Soft feathered billowing funnel smoke sprites (replaces hard soap-bubble spheres!)
  const trawlerSmoke = [];
  for (let s = 0; s < 6; s++) {
    const puff = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: funnelSmokeTex, transparent: true, opacity: 0.44, depthWrite: false })
    );
    puff.userData = { phase: s / 6 };
    trawler.add(puff);
    trawlerSmoke.push(puff);
  }

  // Feathered bubbly V-wake behind trawler stern
  const trawlerWake = new THREE.Group();
  const tWakePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.40, 1.24), wakeMat);
  tWakePlane.rotation.x = -Math.PI / 2;
  tWakePlane.position.set(-2.58, 0.04, 0);
  trawlerWake.add(tWakePlane);
  trawler.add(trawlerWake);
  enableShadows(trawler);
  group.add(trawler);
  const trawlerRoute = new THREE.CatmullRomCurve3(
    [
      [7.6, 17.4],
      [-4.8, 17.6],
      [-11.8, 17.8],
      [-17.2, 17.2],
      [-18.0, 5.8],
      [-17.9, -6.8],
      [-16.9, -16.9],
      [-5.2, -17.8],
      [7.8, -17.9],
      [16.9, -16.9],
      [17.9, -4.8],
      [17.8, 7.6],
      [16.9, 16.9],
    ].map(([gx, gy]) => new THREE.Vector3(gx, 0, -gy)),
    true,
    'centripetal'
  );
  animatedBoats.push({
    mesh: trawler,
    wake: trawlerWake,
    smoke: trawlerSmoke,
    route: trawlerRoute,
    speed: 0.018,
    baseY: -0.03,
    phase: 0.0,
    bobAmp: 0.045,
    kind: 'trawler',
  });

  // 3. Silky-Smooth Glossy Red Inflatable Rescue Boats (Zodiacs) around perimeter waves!
  const raftRed = new THREE.MeshPhysicalMaterial({
    color: '#dc2626',
    roughness: 0.2,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.3,
  });
  const raftFloorMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.72 });
  const raftRimMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.28, clearcoat: 0.5 });
  const raftRubberMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.58 });

  // Authentic smooth U-shaped inflatable Zodiac pontoon tube (bow curves gracefully up at +X, open stern at -X!)
  const zodiacPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 0.11, -0.22),
    new THREE.Vector3(-0.14, 0.11, -0.24),
    new THREE.Vector3(0.22, 0.12, -0.21),
    new THREE.Vector3(0.45, 0.145, -0.11),
    new THREE.Vector3(0.51, 0.155, 0.0),
    new THREE.Vector3(0.45, 0.145, 0.11),
    new THREE.Vector3(0.22, 0.12, 0.21),
    new THREE.Vector3(-0.14, 0.11, 0.24),
    new THREE.Vector3(-0.46, 0.11, 0.22),
  ]);
  const zodiacTubeGeo = new THREE.TubeGeometry(zodiacPath, 44, 0.105, 16, false);

  // Sleek outer white rub-strake trim hugging the inflatable pontoon perimeter
  const rubPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.44, 0.115, -0.32),
    new THREE.Vector3(-0.1, 0.115, -0.342),
    new THREE.Vector3(0.24, 0.125, -0.305),
    new THREE.Vector3(0.51, 0.15, -0.14),
    new THREE.Vector3(0.61, 0.16, 0.0),
    new THREE.Vector3(0.51, 0.15, 0.14),
    new THREE.Vector3(0.24, 0.125, 0.305),
    new THREE.Vector3(-0.1, 0.115, 0.342),
    new THREE.Vector3(-0.44, 0.115, 0.32),
  ]);
  const rubStrakeGeo = new THREE.TubeGeometry(rubPath, 36, 0.015, 8, false);

  // Pointed sculpted rubber end-cones capping the port & starboard rear pontoons
  const endConeGeo = new THREE.ConeGeometry(0.104, 0.22, 16);
  endConeGeo.rotateZ(Math.PI / 2);

  // Smooth rounded interior cockpit deck + transom board + molded white thwart seats + miniature outboard engine!
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-0.36, -0.19);
  floorShape.lineTo(0.22, -0.17);
  floorShape.quadraticCurveTo(0.44, 0, 0.22, 0.17);
  floorShape.lineTo(-0.36, 0.19);
  floorShape.closePath();
  const zodiacFloorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.055, bevelEnabled: false });
  zodiacFloorGeo.rotateX(-Math.PI / 2);

  const transomGeo = new RoundedBoxGeometry(0.05, 0.17, 0.36, 2, 0.015);
  const thwartSeatGeo = new RoundedBoxGeometry(0.12, 0.042, 0.42, 2, 0.016);
  const motorHeadGeo = new RoundedBoxGeometry(0.13, 0.12, 0.095, 2, 0.03);
  const motorShaftGeo = new THREE.CylinderGeometry(0.018, 0.015, 0.18, 8);

  RESCUE_RAFTS.forEach(({ x, y, rot }, idx) => {
    const raft = new THREE.Group();
    raft.position.copy(toWorld(x, y, -0.02));
    raft.rotation.y = rot;

    raft.add(new THREE.Mesh(zodiacTubeGeo, raftRed));
    raft.add(new THREE.Mesh(rubStrakeGeo, raftRimMat));

    // Port & starboard sculpted black rubber stern end-cones
    [-0.22, 0.22].forEach((cz) => {
      const cone = new THREE.Mesh(endConeGeo, raftRubberMat);
      cone.position.set(-0.56, 0.11, cz);
      raft.add(cone);
    });

    // Recessed ribbed dark deck & rear wooden/composite transom
    const floor = new THREE.Mesh(zodiacFloorGeo, raftFloorMat);
    floor.position.y = 0.035;
    raft.add(floor);

    const transom = new THREE.Mesh(transomGeo, raftRimMat);
    transom.position.set(-0.36, 0.12, 0);
    raft.add(transom);

    // Two sleek molded white bench seats
    const seat1 = new THREE.Mesh(thwartSeatGeo, raftRimMat);
    seat1.position.set(0.12, 0.145, 0);
    const seat2 = new THREE.Mesh(thwartSeatGeo, raftRimMat);
    seat2.position.set(-0.14, 0.145, 0);
    raft.add(seat1, seat2);

    // Cute miniature glossy black outboard motor on stern transom!
    const motorHead = new THREE.Mesh(motorHeadGeo, raftRubberMat);
    motorHead.position.set(-0.42, 0.24, 0);
    const motorShaft = new THREE.Mesh(motorShaftGeo, chromeMat);
    motorShaft.position.set(-0.41, 0.12, 0);
    raft.add(motorHead, motorShaft);

    // Three solo open-channel Zodiacs actively cruise smooth coastal patrol ovals with tiny foam wakes!
    const patrolLoops = {
      5: { cx: 15.65, cy: 1.2, rx: 0.45, ry: 2.6, speed: 0.34 },
      6: { cx: 15.3, cy: -6.2, rx: 0.45, ry: 2.4, speed: -0.36 },
      14: { cx: -15.4, cy: -0.4, rx: 0.45, ry: 3.1, speed: 0.32 },
    };
    const patrol = patrolLoops[idx] || null;
    if (patrol) {
      const rWake = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.48), wakeMat);
      rWake.rotation.x = -Math.PI / 2;
      rWake.position.set(-0.92, 0.03, 0);
      raft.add(rWake);
    }

    enableShadows(raft);
    group.add(raft);
    animatedBoats.push({
      mesh: raft,
      patrol,
      baseX: x,
      baseYGrid: y,
      baseY: -0.02,
      baseRot: rot,
      phase: idx * 0.75,
      bobAmp: 0.035,
      kind: 'raft',
    });
  });

  // 4. Living Flock of 6 Articulated Sculpted Coastal Seagulls soaring, gliding & flapping gracefully over Pulau Idaman!
  const seabirds = [];
  const plumageMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.48,
  });
  const whiteFeatherMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.46, clearcoat: 0.14 });
  const primaryFeatherMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48 });
  const beakMat = new THREE.MeshPhysicalMaterial({ color: '#f59e0b', roughness: 0.34, clearcoat: 0.42 });
  const beakSpotMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
  const gullEyeMat = new THREE.MeshPhysicalMaterial({ color: '#090d16', roughness: 0.06, clearcoat: 1.0 });
  const footMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.55 });

  // Unified sculpted torso-neck-head fuselage + articulated 2-joint cambered airfoil wings + fanned tail & primary feathers!
  const gullBodyGeo = createSculptedGullBodyGeo();
  const innerWingGeoL = createCamberedWingSectionGeo({ side: -1, span: 0.25, isOuter: false, spanSegs: 12, chordSegs: 16 });
  const outerWingGeoL = createCamberedWingSectionGeo({ side: -1, span: 0.34, isOuter: true, spanSegs: 14, chordSegs: 16 });
  const innerWingGeoR = createCamberedWingSectionGeo({ side: 1, span: 0.25, isOuter: false, spanSegs: 12, chordSegs: 16 });
  const outerWingGeoR = createCamberedWingSectionGeo({ side: 1, span: 0.34, isOuter: true, spanSegs: 14, chordSegs: 16 });

  // Slightly downward-hooked sculpted coastal seagull beak!
  const gullBeakGeo = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0.036, 0.256),
      new THREE.Vector3(0, 0.036, 0.305),
      new THREE.Vector3(0, 0.025, 0.344),
    ],
    0.017,
    0.0025,
    8,
    10
  );
  const beakSpotGeo = new THREE.SphereGeometry(0.007, 8, 6);
  const eyeGeo = new THREE.SphereGeometry(0.0105, 10, 8);

  // Delicate sculpted individual feather blade reused for fanned tail rectrices & splayed wingtip primaries!
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0);
  featherShape.quadraticCurveTo(0.018, 0.055, 0.012, 0.135);
  featherShape.quadraticCurveTo(0, 0.165, -0.012, 0.135);
  featherShape.quadraticCurveTo(-0.018, 0.055, 0, 0);
  const featherGeo = new THREE.ExtrudeGeometry(featherShape, { depth: 0.004, bevelEnabled: false });
  featherGeo.rotateX(Math.PI / 2);

  const footGeo = new THREE.ConeGeometry(0.014, 0.042, 6);
  footGeo.rotateX(-Math.PI / 2);
  footGeo.scale(1.2, 0.35, 1);

  const buildArticulatedWing = (side) => {
    const innerPivot = new THREE.Group();
    innerPivot.position.set(side * 0.042, 0.014, 0.018);
    innerPivot.add(new THREE.Mesh(side < 0 ? innerWingGeoL : innerWingGeoR, plumageMat));

    const outerPivot = new THREE.Group();
    outerPivot.position.set(side * 0.246, 0.017, 0.0);
    outerPivot.add(new THREE.Mesh(side < 0 ? outerWingGeoL : outerWingGeoR, plumageMat));

    // 5 crisp splayed primary wingtip flight feathers fanning delicately outward & swept back off the wingtip!
    for (let f = 0; f < 5; f++) {
      const pf = new THREE.Mesh(featherGeo, primaryFeatherMat);
      const frac = f / 4;
      const s = 0.76 + frac * 0.21;
      const zLead = 0.056 - Math.pow(s, 1.35) * 0.145;
      const chord = 0.128 * (1 - Math.pow(s, 1.85) * 0.88);
      pf.position.set(side * (s * 0.34), -Math.pow(s, 1.55) * 0.022, zLead - chord * 0.52);
      pf.rotation.y = side * (1.82 + frac * 0.44);
      pf.rotation.x = 0.04 + frac * 0.03;
      pf.scale.set(0.58 - frac * 0.06, 1.0, 0.74 - frac * 0.12);
      outerPivot.add(pf);
    }

    innerPivot.add(outerPivot);
    return { inner: innerPivot, outer: outerPivot };
  };

  const birdConfigs = [
    { cx: 5.5, cy: 7.5, rx: 10.5, ry: 7.8, h: 4.8, speed: 0.28, phase: 0, scale: 1.12 },
    { cx: 4.2, cy: 6.8, rx: 9.6, ry: 7.2, h: 5.3, speed: 0.28, phase: 0.45, scale: 1.02 },
    { cx: -6.5, cy: 7.0, rx: 14.5, ry: 11.5, h: 4.9, speed: -0.22, phase: 1.8, scale: 1.08 },
    { cx: -3.0, cy: -3.5, rx: 19.5, ry: 16.0, h: 5.4, speed: 0.18, phase: 3.1, scale: 1.04 },
    { cx: 7.0, cy: 2.5, rx: 17.5, ry: 14.0, h: 5.7, speed: -0.20, phase: 4.2, scale: 1.14 },
    { cx: 0.5, cy: -5.5, rx: 22.0, ry: 15.5, h: 5.2, speed: 0.16, phase: 5.0, scale: 1.06 },
  ];
  birdConfigs.forEach((cfg, idx) => {
    const bird = new THREE.Group();
    bird.scale.setScalar(cfg.scale);
    bird.add(new THREE.Mesh(gullBodyGeo, plumageMat));

    // Hooked yellow gull beak with iconic tiny scarlet gonys spot + pair of glossy dark eyes!
    bird.add(new THREE.Mesh(gullBeakGeo, beakMat));
    const bSpot = new THREE.Mesh(beakSpotGeo, beakSpotMat);
    bSpot.position.set(0, 0.026, 0.312);
    bird.add(bSpot);

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, gullEyeMat);
      eye.position.set(side * 0.036, 0.048, 0.218);
      bird.add(eye);
      // Dainty tucked webbed orange feet streamlined under the tail coverts
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(side * 0.022, -0.026, -0.165);
      bird.add(foot);
    });

    // Graceful 7-feather fanned snow-white seagull tail!
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.008, -0.195);
    for (let tf = -3; tf <= 3; tf++) {
      const rf = new THREE.Mesh(featherGeo, whiteFeatherMat);
      rf.rotation.y = Math.PI + tf * 0.145;
      rf.position.y = Math.abs(tf) * -0.0012;
      rf.scale.set(0.82, 1.0, 0.92 - Math.abs(tf) * 0.045);
      tailGroup.add(rf);
    }
    bird.add(tailGroup);

    const wL = buildArticulatedWing(-1);
    const wR = buildArticulatedWing(1);
    bird.add(wL.inner, wR.inner);

    enableShadows(bird, true, false);
    group.add(bird);
    seabirds.push({
      mesh: bird,
      wingL: wL.inner,
      wingR: wR.inner,
      outerL: wL.outer,
      outerR: wR.outer,
      tail: tailGroup,
      ...cfg,
      flapSpeed: 5.8 + (idx % 3) * 0.65,
    });
  });

  return { group, animatedBoats, seabirds, yacht, trawler };
}

export function buildTrees() {
  const { palmFrond, palmBark, hardwoodBark, foliageCluster, leafSpray, grassTuft } = getSharedPbrTextures();
  const group = new THREE.Group();
  const animatedTrees = [];

  // Shared smooth bark, feathered palm frond & crisp botanical alpha-cutout broadleaf foliage materials
  const palmTrunkMat = new THREE.MeshStandardMaterial({
    map: palmBark,
    roughness: 0.84,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const hardwoodTrunkMat = new THREE.MeshStandardMaterial({
    map: hardwoodBark,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    map: palmFrond,
    alphaTest: 0.34,
    roughness: 0.62,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.36,
  });
  const coconutMat = new THREE.MeshPhysicalMaterial({
    color: '#5c4020',
    roughness: 0.38,
    clearcoat: 0.45,
    envMapIntensity: 0.45,
  });
  const greenCoconutMat = new THREE.MeshPhysicalMaterial({
    color: '#4d7c1f',
    roughness: 0.34,
    clearcoat: 0.5,
    envMapIntensity: 0.45,
  });
  const leafCanopyMat = new THREE.MeshStandardMaterial({
    map: leafSpray,
    alphaTest: 0.38,
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.30,
  });
  const innerCoreMat = new THREE.MeshStandardMaterial({
    map: foliageCluster,
    color: '#1b4719',
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.14,
  });
  const grassTuftMat = new THREE.MeshStandardMaterial({
    map: grassTuft,
    alphaTest: 0.34,
    roughness: 0.68,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.24,
  });
  const blossomGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const blossomMats = [
    new THREE.MeshStandardMaterial({ color: '#fffbf0', roughness: 0.42 }),
    new THREE.MeshStandardMaterial({ color: '#fbcfe8', emissive: '#f472b6', emissiveIntensity: 0.12, roughness: 0.46 }),
    new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 0.16, roughness: 0.46 }),
  ];

  // Shared silky-smooth geometries reused across all trees for crisp 60fps performance
  const palmTrunkGeoA = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.07, 0.52, 0.03),
      new THREE.Vector3(0.22, 1.06, 0.09),
      new THREE.Vector3(0.32, 1.54, 0.13),
    ],
    0.092,
    0.044,
    20,
    12
  );
  const palmTrunkGeoB = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.04, 0.54, 0.06),
      new THREE.Vector3(0.14, 1.1, 0.12),
      new THREE.Vector3(0.24, 1.58, 0.14),
    ],
    0.088,
    0.042,
    20,
    12
  );
  const outerFrondGeo = createArchedPalmFrondGeo(1.08, 0.52, 0.24, 0.54, 14, 4);
  const upperFrondGeo = createArchedPalmFrondGeo(0.84, 0.44, 0.32, 0.3, 12, 4);
  const baseFernGeo = createArchedPalmFrondGeo(0.42, 0.24, 0.14, 0.18, 8, 4);
  const coconutGeo = new THREE.SphereGeometry(0.068, 12, 10);

  // Two sculpted gnarled hardwood trunk silhouettes + flared surface roots + forked wooden limbs!
  const canopyTrunkGeoA = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.045, 0.34, 0.02),
      new THREE.Vector3(-0.025, 0.72, -0.02),
      new THREE.Vector3(0.02, 1.02, 0.01),
    ],
    0.13,
    0.062,
    16,
    12
  );
  const canopyTrunkGeoB = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.045, 0.36, 0.03),
      new THREE.Vector3(0.03, 0.74, -0.015),
      new THREE.Vector3(-0.02, 1.04, 0.02),
    ],
    0.125,
    0.060,
    16,
    12
  );
  const rootButtressGeo = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0.03, 0.24, 0),
      new THREE.Vector3(0.12, 0.08, 0.01),
      new THREE.Vector3(0.23, -0.01, 0.02),
    ],
    0.056,
    0.018,
    8,
    8
  );
  const limbGeoA = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.16, 0.16, 0.05),
      new THREE.Vector3(0.35, 0.34, 0.09),
    ],
    0.052,
    0.018,
    8,
    8
  );
  const limbGeoB = createTaperedCurvedTrunkGeo(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.11, 0.22, -0.03),
      new THREE.Vector3(0.24, 0.42, -0.06),
    ],
    0.042,
    0.015,
    8,
    8
  );

  // 3 curated lush tropical botanical palettes (rich emerald shade -> vibrant mid -> sunlit golden-emerald tips!)
  const canopyPalettes = [
    ['#296b24', '#50ab32', '#b3f259'], // Sunlit Tropical Emerald
    ['#367622', '#6eb834', '#cef55f'], // Warm Golden-Olive Canopy
    ['#1e622f', '#399940', '#8ce364'], // Deep Rainforest Jade
  ];

  // Two distinct organic multi-bough botanical silhouettes (tall storybook oak + spreading tropical shade tree!)
  const boughSpecA = [
    { cx: 0.02, cy: 0.50, cz: -0.02, r: 0.34, cards: 10, cardScale: 0.56 },
    { cx: -0.34, cy: 0.18, cz: 0.18, r: 0.28, cards: 8, cardScale: 0.49 },
    { cx: 0.35, cy: 0.20, cz: -0.10, r: 0.29, cards: 8, cardScale: 0.50 },
    { cx: 0.08, cy: 0.14, cz: 0.34, r: 0.26, cards: 8, cardScale: 0.47 },
    { cx: -0.22, cy: 0.24, cz: -0.31, r: 0.27, cards: 8, cardScale: 0.48 },
    { cx: 0.24, cy: 0.40, cz: 0.20, r: 0.25, cards: 7, cardScale: 0.46 },
    { cx: -0.22, cy: 0.42, cz: -0.14, r: 0.24, cards: 7, cardScale: 0.45 },
  ];
  const boughSpecB = [
    { cx: -0.02, cy: 0.46, cz: 0.03, r: 0.33, cards: 10, cardScale: 0.55 },
    { cx: -0.38, cy: 0.22, cz: -0.08, r: 0.29, cards: 8, cardScale: 0.50 },
    { cx: 0.34, cy: 0.18, cz: 0.20, r: 0.28, cards: 8, cardScale: 0.49 },
    { cx: -0.06, cy: 0.16, cz: 0.35, r: 0.26, cards: 8, cardScale: 0.47 },
    { cx: 0.24, cy: 0.24, cz: -0.30, r: 0.27, cards: 8, cardScale: 0.48 },
    { cx: -0.20, cy: 0.38, cz: 0.22, r: 0.24, cards: 6, cardScale: 0.45 },
    { cx: 0.22, cy: 0.40, cz: -0.12, r: 0.24, cards: 6, cardScale: 0.45 },
  ];

  // Prebuild 6 merged leafy canopy geometries (3 palettes x 2 silhouettes -> just 1 draw call per tree crown!)
  const canopyLeafGeos = canopyPalettes.map((pal, pIdx) => [
    createLeafyCanopyGeo(boughSpecA, 1.4 + pIdx * 2.7, pal[0], pal[1], pal[2]),
    createLeafyCanopyGeo(boughSpecB, 5.9 + pIdx * 2.7, pal[0], pal[1], pal[2]),
  ]);
  const innerCoreGeo = createSmoothFoliageGeo(0.26, 2.5, '#133a14', '#1d4c19', '#2b6622', 14, 10);
  const grassTuftGeo = createGrassTuftGeo(0.42, 0.25);

  // Lush miniature botanical shrub geometries (real layered leaf-sprig domes instead of clay pebbles!)
  const shrubBoughsA = [
    { cx: 0.0, cy: 0.20, cz: 0.0, r: 0.18, cards: 10, cardScale: 0.31 },
    { cx: 0.17, cy: 0.14, cz: 0.08, r: 0.14, cards: 7, cardScale: 0.26 },
    { cx: -0.14, cy: 0.13, cz: -0.07, r: 0.13, cards: 6, cardScale: 0.25 },
  ];
  const shrubLeafGeos = canopyPalettes.map((pal, pIdx) =>
    createLeafyCanopyGeo(shrubBoughsA, 8.2 + pIdx * 3.3, pal[0], pal[1], pal[2])
  );

  BOARD_TREES.forEach((t, idx) => {
    const tree = new THREE.Group();
    tree.position.copy(toWorld(t.x, t.y, 0));
    tree.scale.setScalar(t.scale || 1);
    tree.rotation.y = t.rot || 0;
    addContactShadow(tree, 0.62, 0.62, 0.54);

    if (t.kind === 'palm') {
      const useAlt = idx % 2 === 1;
      const trunk = new THREE.Mesh(useAlt ? palmTrunkGeoB : palmTrunkGeoA, palmTrunkMat);
      tree.add(trunk);

      // Soft coastal fern rosette hugging the palm's sandy base
      for (let bf = 0; bf < 5; bf++) {
        const fern = new THREE.Mesh(baseFernGeo, palmFrondMat);
        fern.position.set(0, 0.03, 0);
        fern.rotation.y = (bf / 5) * Math.PI * 2 + idx * 0.4;
        tree.add(fern);
      }

      const crown = new THREE.Group();
      crown.position.set(useAlt ? 0.24 : 0.32, useAlt ? 1.56 : 1.52, useAlt ? 0.14 : 0.13);

      // Cute cluster of 3 smooth miniature coconuts tucked beneath the crown!
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2 + idx * 0.7;
        const nut = new THREE.Mesh(coconutGeo, c === 0 ? greenCoconutMat : coconutMat);
        nut.scale.set(0.95, 1.15, 0.95);
        nut.position.set(Math.cos(ca) * 0.085, -0.06, Math.sin(ca) * 0.085);
        crown.add(nut);
      }

      // Lower tier: 5 gracefully arching wide feathered tropical fronds
      for (let f = 0; f < 5; f++) {
        const angle = (f / 5) * Math.PI * 2 + (idx % 3) * 0.22;
        const frond = new THREE.Mesh(outerFrondGeo, palmFrondMat);
        frond.rotation.y = angle;
        frond.rotation.z = -0.08 + (f % 2) * 0.05;
        crown.add(frond);
      }

      // Upper tier: 4 sunlit uplifted inner fronds staggered nicely between outer fronds
      for (let f = 0; f < 4; f++) {
        const angle = ((f + 0.5) / 4) * Math.PI * 2 + (idx % 3) * 0.22;
        const frond = new THREE.Mesh(upperFrondGeo, palmFrondMat);
        frond.position.y = 0.05;
        frond.rotation.y = angle;
        frond.rotation.z = 0.18 + (f % 2) * 0.06;
        crown.add(frond);
      }

      tree.add(crown);
      enableShadows(tree);
      group.add(tree);
      animatedTrees.push({ crown, phase: idx * 0.9 });
    } else {
      // Museum-grade botanical broadleaf tree: furrowed hardwood trunk, flared roots, forked limbs & crisp leafy canopy!
      const useAlt = idx % 2 === 1;
      const trunk = new THREE.Mesh(useAlt ? canopyTrunkGeoB : canopyTrunkGeoA, hardwoodTrunkMat);
      tree.add(trunk);

      // 4 sculpted flared surface roots gripping the sandy terrain organically
      for (let r = 0; r < 4; r++) {
        const root = new THREE.Mesh(rootButtressGeo, hardwoodTrunkMat);
        root.rotation.y = (r / 4) * Math.PI * 2 + idx * 0.55 + (r % 2) * 0.22;
        root.scale.setScalar(0.9 + (r % 2) * 0.18);
        tree.add(root);
      }

      // 5 forked wooden branches rising visibly into the leafy bough undersides!
      for (let br = 0; br < 5; br++) {
        const branch = new THREE.Mesh(br % 2 === 0 ? limbGeoA : limbGeoB, hardwoodTrunkMat);
        branch.position.set(useAlt ? -0.01 : 0.01, 0.62 + (br % 3) * 0.09, 0);
        branch.rotation.y = (br / 5) * Math.PI * 2 + idx * 0.7;
        tree.add(branch);
      }

      // Delicate wild grass blade tufts & clover hugging the roots (replaces goofy clay spheres!)
      for (let g = 0; g < 2; g++) {
        const gAngle = g * 2.4 + idx * 1.1;
        const tuft = new THREE.Mesh(grassTuftGeo, grassTuftMat);
        tuft.position.set(Math.cos(gAngle) * 0.17, 0.01, Math.sin(gAngle) * 0.17);
        tuft.rotation.y = gAngle + 0.5;
        tuft.scale.setScalar(0.84 + g * 0.18);
        tree.add(tuft);
      }

      const crown = new THREE.Group();
      crown.position.set(useAlt ? -0.02 : 0.02, 0.96, useAlt ? 0.02 : 0.01);
      crown.rotation.y = idx * 1.35;

      // Single merged 56-card cupped botanical leaf-spray crown with Ghibli radial-normal lighting & dappled shadows!
      const palIdx = (t.tint ?? idx) % canopyLeafGeos.length;
      const leafyCrown = new THREE.Mesh(canopyLeafGeos[palIdx][useAlt ? 1 : 0], leafCanopyMat);
      crown.add(leafyCrown);

      // Recessed deep-emerald inner foliage shadow heart (eliminates hollow see-through gaps without protruding!)
      [
        [0.0, 0.34, 0.0, 1.05, 0.92, 1.05],
        [-0.20, 0.20, 0.12, 0.76, 0.68, 0.76],
        [0.20, 0.22, -0.10, 0.78, 0.70, 0.78],
      ].forEach(([cx, cy, cz, sx, sy, sz]) => {
        const core = new THREE.Mesh(innerCoreGeo, innerCoreMat);
        core.position.set(cx, cy, cz);
        core.scale.set(sx, sy, sz);
        crown.add(core);
      });

      // Delicate clustered micro-blossoms nestled gently on outer sunlit leaf tips (select flowering trees!)
      if (idx % 3 === 0) {
        const bMat = blossomMats[(idx / 3) % blossomMats.length];
        [
          [0.39, 0.62, 0.27],
          [-0.43, 0.49, 0.31],
          [0.07, 0.84, -0.14],
          [0.52, 0.32, -0.16],
          [-0.29, 0.64, -0.35],
        ].forEach(([bx, by, bz], cIdx) => {
          for (let p = 0; p < 3; p++) {
            const pa = (p / 3) * Math.PI * 2 + cIdx;
            const bud = new THREE.Mesh(blossomGeo, bMat);
            bud.position.set(bx + Math.cos(pa) * 0.042, by + (p === 0 ? 0.02 : 0), bz + Math.sin(pa) * 0.042);
            bud.scale.set(1.1, 0.68, 1.1);
            crown.add(bud);
          }
        });
      }

      tree.add(crown);
      enableShadows(tree);
      group.add(tree);
      animatedTrees.push({ crown, phase: idx * 1.1 });
    }
  });

  // Lush botanical flowering garden shrubs tucked neatly beside village houses & barn (real layered leaves!)
  [
    { x: 1.75, y: -4.4, s: 0.92, flower: 1 },
    { x: 3.65, y: -4.5, s: 0.80, flower: 0 },
    { x: 7.25, y: -3.2, s: 0.86, flower: 2 },
    { x: 8.65, y: -6.1, s: 0.90, flower: 1 },
    { x: 7.25, y: -8.0, s: 0.84, flower: 0 },
    { x: 1.65, y: -9.0, s: 0.86, flower: 2 },
    { x: 8.35, y: -11.1, s: 0.90, flower: 1 },
    { x: -3.45, y: 7.2, s: 0.96, flower: 2 },
    { x: 10.4, y: -3.6, s: 0.84, flower: 0 },
  ].forEach(({ x, y, s, flower }, sIdx) => {
    const bush = new THREE.Group();
    bush.position.copy(toWorld(x, y, 0));
    bush.scale.setScalar(s);
    bush.rotation.y = sIdx * 1.35;
    addContactShadow(bush, 0.36, 0.36, 0.38);

    const leafyBush = new THREE.Mesh(shrubLeafGeos[sIdx % shrubLeafGeos.length], leafCanopyMat);
    bush.add(leafyBush);

    const sCore = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    sCore.position.set(0.02, 0.14, 0.01);
    sCore.scale.set(0.55, 0.44, 0.52);
    bush.add(sCore);

    const baseGrass = new THREE.Mesh(grassTuftGeo, grassTuftMat);
    baseGrass.position.set(-0.08, 0.01, 0.10);
    baseGrass.scale.setScalar(0.68);
    bush.add(baseGrass);

    const bMat = blossomMats[flower % blossomMats.length];
    [
      [-0.08, 0.34, 0.10],
      [0.14, 0.30, -0.06],
      [0.24, 0.24, 0.11],
      [-0.18, 0.22, -0.08],
    ].forEach(([bx, by, bz], fIdx) => {
      for (let p = 0; p < 2; p++) {
        const fl = new THREE.Mesh(blossomGeo, bMat);
        fl.position.set(bx + (p - 0.5) * 0.045, by + p * 0.015, bz + (fIdx % 2 ? 0.02 : -0.02));
        fl.scale.set(1.0, 0.65, 1.0);
        bush.add(fl);
      }
    });

    enableShadows(bush);
    group.add(bush);
  });

  return { group, animatedTrees };
}

export function buildInteractiveItems(items) {
  const { wood, goldGlint, purpleGlint } = getSharedPbrTextures();
  const group = new THREE.Group();
  const animatedItems = [];

  const goldGlowTex = createGlowPoolTexture('rgba(255, 245, 185, 0.95)', 'rgba(251, 191, 36, 0.5)', 'rgba(251, 191, 36, 0)');
  const purpleGlowTex = createGlowPoolTexture('rgba(233, 213, 255, 0.85)', 'rgba(168, 85, 247, 0.4)', 'rgba(168, 85, 247, 0)');
  const moneyBagTex = createMoneyBagLabelTexture();

  const woodChestMat = new THREE.MeshStandardMaterial({ map: wood, color: '#7a421e', roughness: 0.64 });
  const chestInnerMat = new THREE.MeshStandardMaterial({ color: '#3b1d0b', roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    roughness: 0.18,
    metalness: 0.86,
    emissive: '#ca8a04',
    emissiveIntensity: 0.34,
    envMapIntensity: 1.85,
  });
  const coinMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    roughness: 0.16,
    metalness: 0.9,
    emissive: '#eab308',
    emissiveIntensity: 0.32,
    envMapIntensity: 1.9,
  });
  const jewelMats = [
    new THREE.MeshPhysicalMaterial({ color: '#f43f5e', emissive: '#e11d48', emissiveIntensity: 0.5, roughness: 0.08, clearcoat: 1.0 }),
    new THREE.MeshPhysicalMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.45, roughness: 0.08, clearcoat: 1.0 }),
    new THREE.MeshPhysicalMaterial({ color: '#3b82f6', emissive: '#2563eb', emissiveIntensity: 0.45, roughness: 0.08, clearcoat: 1.0 }),
  ];
  const diamondMat = new THREE.MeshPhysicalMaterial({
    color: '#e9d5ff',
    emissive: '#9333ea',
    emissiveIntensity: 0.85,
    roughness: 0.06,
    metalness: 0.08,
    ior: 2.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.2,
    flatShading: true,
    transparent: true,
    opacity: 0.94,
  });
  // True brilliant-cut multi-faceted amethyst diamond geometry (pavilion + girdle + angled crown + flat table!)
  const brilliantGemGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.26),
      new THREE.Vector2(0.28, 0.04),
      new THREE.Vector2(0.30, 0.08),
      new THREE.Vector2(0.18, 0.21),
      new THREE.Vector2(0.0, 0.21),
    ],
    8
  );
  const coinGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.018, 12);
  const jewelGeo = new THREE.OctahedronGeometry(0.046, 0);
  const chestStrapHoopGeo = new THREE.TorusGeometry(0.244, 0.022, 8, 18, Math.PI);
  const orbMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fbbf24',
    emissiveIntensity: 3.4,
    toneMapped: false,
    roughness: 0.1,
  });
  const bombIronMat = new THREE.MeshPhysicalMaterial({ color: '#18181b', roughness: 0.2, metalness: 0.6, clearcoat: 0.85, envMapIntensity: 1.5 });
  const bombSparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.2, 0.3), toneMapped: false });
  const bagMat = new THREE.MeshStandardMaterial({ map: moneyBagTex, roughness: 0.8 });

  items.forEach((item, idx) => {
    const holder = new THREE.Group();
    holder.position.copy(toWorld(item.x, item.y, 0));

    if (item.kind === 'reward') {
      // Glowing warm golden LED orb + luminous fairy-light halo & floor light pool (SIGNATURE photo look!)
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(2.35, 2.35),
        new THREE.MeshBasicMaterial({ map: goldGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.055;
      holder.add(pool);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 12), goldMat);
      collar.position.y = 0.06;
      holder.add(collar);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), orbMat);
      orb.position.y = 0.3;
      holder.add(orb);

      // Soft warm glowing fairy-light air bloom sprite around the orb
      const haloSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: goldGlowTex,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      haloSprite.position.y = 0.34;
      haloSprite.scale.set(1.25, 1.25, 1);
      holder.add(haloSprite);

      animatedItems.push({ kind: 'reward', mesh: orb, pool, haloSprite, baseY: 0.3, phase: idx * 0.9 });
    } else if (item.kind === 'diamond') {
      // Sparkling brilliant-cut multi-faceted amethyst gemstone + twinkling crown star glint!
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 1.4),
        new THREE.MeshBasicMaterial({ map: purpleGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.05;
      holder.add(pool);

      const gem = new THREE.Mesh(brilliantGemGeo, diamondMat);
      gem.position.y = 0.36;
      gem.castShadow = true;
      holder.add(gem);

      const glint = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: purpleGlint, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      glint.position.set(0.14, 0.56, 0.12);
      glint.scale.set(0.42, 0.42, 1);
      holder.add(glint);

      animatedItems.push({ kind: 'diamond', mesh: gem, pool, glint, baseY: 0.36, phase: idx * 1.3 });
    } else if (item.kind === 'chest') {
      // Handcrafted chamfered oak treasure chest overflowing with stacked gold coins & colorful jewels!
      const chest = new THREE.Group();
      const base = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.34, 0.48, 3, 0.045), woodChestMat);
      base.position.y = 0.17;
      chest.add(base);

      // Dark wood recessed interior tray
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.36), chestInnerMat);
      inner.position.y = 0.32;
      chest.add(inner);

      // Riveted brass straps & ornate front lock escutcheon
      [-0.24, 0.24].forEach((bx) => {
        const band = new THREE.Mesh(new RoundedBoxGeometry(0.068, 0.36, 0.505, 2, 0.015), goldMat);
        band.position.set(bx, 0.18, 0);
        chest.add(band);
      });
      const lockPlate = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.13, 0.03, 2, 0.012), goldMat);
      lockPlate.position.set(0, 0.27, 0.245);
      const keyhole = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.048, 0.035), chestInnerMat);
      keyhole.position.set(0, 0.26, 0.25);
      chest.add(lockPlate, keyhole);

      // Overflowing sculpted pile of 20 individual glistening gold coins & sparkling jewels (ZERO giant egg!)
      const coinLayout = [
        [-0.18, 0.355, 0.08, 0.2, 0.1], [-0.10, 0.365, -0.06, -0.15, 0.2], [0.02, 0.375, 0.04, 0.1, -0.15],
        [0.14, 0.36, -0.04, 0.25, 0.1], [0.20, 0.355, 0.09, -0.2, 0.15], [-0.04, 0.395, -0.02, 0.12, 0.22],
        [0.08, 0.39, 0.06, -0.18, -0.12], [-0.14, 0.38, 0.01, 0.3, -0.2], [0.16, 0.375, 0.02, -0.25, 0.18],
        [0.0, 0.415, 0.01, 0.18, -0.18], [-0.08, 0.41, 0.07, -0.12, 0.25], [0.09, 0.405, -0.05, 0.22, 0.14],
        [-0.21, 0.355, -0.08, 0.15, -0.2], [0.22, 0.352, -0.09, -0.18, -0.1], [-0.02, 0.36, 0.11, 0.28, 0.08],
        [0.11, 0.365, 0.10, -0.14, -0.22], [-0.12, 0.36, -0.10, 0.1, 0.18], [0.04, 0.425, -0.01, -0.2, 0.1],
      ];
      coinLayout.forEach(([cx, cy, cz, rx, rz]) => {
        const coin = new THREE.Mesh(coinGeo, coinMat);
        coin.position.set(cx, cy, cz);
        coin.rotation.set(rx, 0, rz);
        chest.add(coin);
      });
      [
        [-0.07, 0.43, 0.04, 0],
        [0.10, 0.42, 0.02, 1],
        [-0.15, 0.39, -0.04, 2],
        [0.03, 0.44, -0.05, 0],
      ].forEach(([jx, jy, jz, jIdx]) => {
        const jw = new THREE.Mesh(jewelGeo, jewelMats[jIdx % jewelMats.length]);
        jw.position.set(jx, jy, jz);
        jw.rotation.set(0.4, jIdx * 0.9, 0.3);
        chest.add(jw);
      });

      // Hinged vaulted oak lid with matching curved brass hoop bands
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.34, -0.22);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 16, 1, false, 0, Math.PI), woodChestMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.set(0, 0.02, 0.22);
      lidPivot.add(lid);
      [-0.24, 0.24].forEach((bx) => {
        const hoop = new THREE.Mesh(chestStrapHoopGeo, goldMat);
        hoop.rotation.y = Math.PI / 2;
        hoop.position.set(bx, 0.02, 0.22);
        lidPivot.add(hoop);
      });
      lidPivot.rotation.x = -0.85;
      chest.add(lidPivot);

      chest.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.32;
      enableShadows(chest);
      holder.add(chest);

      // Rising soft 4-point golden star glint sprites drifting gently out of the open chest!
      const glints = [];
      for (let g = 0; g < 3; g++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: goldGlint,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        sp.userData = { phase: g / 3 + idx * 0.25, xOff: (g - 1) * 0.16 };
        holder.add(sp);
        glints.push(sp);
      }

      animatedItems.push({ kind: 'chest', mesh: lidPivot, glints, baseY: 0.34, phase: idx * 1.1 });
    } else if (item.kind === 'penalty') {
      // Glossy dark miniature bomb with brass fuse collar and tiny sparking tip
      const bomb = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), bombIronMat);
      sphere.position.y = 0.28;
      bomb.add(sphere);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 10), goldMat);
      cap.position.y = 0.56;
      bomb.add(cap);

      const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), new THREE.MeshStandardMaterial({ color: '#d6c3a5' }));
      fuse.position.set(0.05, 0.68, 0);
      fuse.rotation.z = -0.45;
      bomb.add(fuse);

      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), bombSparkMat);
      spark.position.set(0.11, 0.78, 0);
      bomb.add(spark);

      enableShadows(bomb);
      holder.add(bomb);
      animatedItems.push({ kind: 'penalty', mesh: spark, baseY: 0.78, phase: idx * 1.7 });
    } else {
      // Cute miniature RM money sack
      const sack = new THREE.Group();
      const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bagMat);
      pouch.scale.set(1, 0.95, 0.88);
      pouch.position.y = 0.24;
      sack.add(pouch);

      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), goldMat);
      neck.rotation.x = Math.PI / 2;
      neck.position.y = 0.44;
      sack.add(neck);

      const topFrill = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 8), new THREE.MeshStandardMaterial({ color: '#d4b483', roughness: 0.85 }));
      topFrill.rotation.x = Math.PI;
      topFrill.position.y = 0.52;
      sack.add(topFrill);

      enableShadows(sack);
      holder.add(sack);
      animatedItems.push({ kind: 'money', mesh: sack, baseY: 0, phase: idx * 1.2 });
    }

    group.add(holder);
  });

  return { group, animatedItems };
}

export function buildPlayerPawn(colorHex) {
  const group = new THREE.Group();

  // Classic turned wooden/lacquered tabletop board-game pawn profile (matches red & blue pawns in photo!)
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.48, 0.09),
    new THREE.Vector2(0.42, 0.18),
    new THREE.Vector2(0.32, 0.28),
    new THREE.Vector2(0.24, 0.58),
    new THREE.Vector2(0.17, 0.88),
    new THREE.Vector2(0.23, 0.96),
    new THREE.Vector2(0.16, 1.04),
    new THREE.Vector2(0.27, 1.18),
    new THREE.Vector2(0.29, 1.32),
    new THREE.Vector2(0.22, 1.46),
    new THREE.Vector2(0.09, 1.54),
    new THREE.Vector2(0.0, 1.56),
  ];

  const pawnGeo = new THREE.LatheGeometry(profile, 28);
  const pawnMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    envMapIntensity: 1.65,
  });
  const body = new THREE.Mesh(pawnGeo, pawnMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  addContactShadow(group, 0.6, 0.6, 0.62, 0.015);

  return { group, body, pawnMat };
}

export function buildIvoryDie() {
  const group = new THREE.Group();
  // Resting gracefully on the SE board area (exact spot as the cream wooden die in the photo!)
  group.position.copy(toWorld(7.35, -5.45, 0.54));

  const dieMesh = new THREE.Group();

  // Smooth chamfered ivory wooden die body
  const bodyGeo = new RoundedBoxGeometry(1.06, 1.06, 1.06, 4, 0.16);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#efe4cc',
    roughness: 0.26,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.35,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  dieMesh.add(body);

  // 6 flush painted pip plates on each face (Red = Translasi, Green = Pantulan, Blue = Putaran!)
  const faceSpecs = [
    { pips: 1, tint: '#fde8e8', pip: '#dc2626', pos: [0.535, 0, 0], rot: [0, Math.PI / 2, 0] },
    { pips: 6, tint: '#f4ebd4', pip: '#2a1f16', pos: [-0.535, 0, 0], rot: [0, -Math.PI / 2, 0] },
    { pips: 3, tint: '#e0f2fe', pip: '#1d4ed8', pos: [0, 0.535, 0], rot: [-Math.PI / 2, 0, 0] },
    { pips: 4, tint: '#f4ebd4', pip: '#2a1f16', pos: [0, -0.535, 0], rot: [Math.PI / 2, 0, 0] },
    { pips: 2, tint: '#dcfce7', pip: '#15803d', pos: [0, 0, 0.535], rot: [0, 0, 0] },
    { pips: 5, tint: '#f4ebd4', pip: '#2a1f16', pos: [0, 0, -0.535], rot: [0, Math.PI, 0] },
  ];

  const plateGeo = new THREE.PlaneGeometry(0.76, 0.76);
  faceSpecs.forEach(({ pips, tint, pip, pos, rot }) => {
    const plateMat = new THREE.MeshStandardMaterial({
      map: createDieFaceTexture(pips, tint, pip),
      roughness: 0.34,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(pos[0], pos[1], pos[2]);
    plate.rotation.set(rot[0], rot[1], rot[2]);
    dieMesh.add(plate);
  });

  group.add(dieMesh);
  return { group, dieMesh };
}

export function buildRrgPlaqueAndSafeZones(lang = 'ms', maxAnisotropy = 8) {
  const group = new THREE.Group();

  // 1. Anchored Floating "RRG - RUNNING RANGERS GAME" Maritime Pontoon Sign bobbing gently in the NW open ocean!
  const pontoon = new THREE.Group();
  pontoon.position.copy(toWorld(-12.6, 14.05, 0.03));

  const plaqueTex = createRrgPlaqueTexture(maxAnisotropy);
  const pontoonTimberMat = new THREE.MeshStandardMaterial({ color: '#92623a', roughness: 0.66 });
  const plaqueSideMat = new THREE.MeshStandardMaterial({ color: '#ca8a04', roughness: 0.38 });
  const plaqueTopMat = new THREE.MeshPhysicalMaterial({
    map: plaqueTex,
    roughness: 0.34,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.26,
  });
  const floatRedMat = new THREE.MeshPhysicalMaterial({ color: '#dc2626', roughness: 0.3, clearcoat: 0.45 });
  const cleatBrassMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.82 });

  // Soft white water ripple aura around the floating pontoon base
  const rippleTex = createGlowPoolTexture(
    'rgba(240, 253, 255, 0.45)',
    'rgba(204, 251, 255, 0.18)',
    'rgba(204, 251, 255, 0)'
  );
  const pontoonRipple = new THREE.Mesh(
    new THREE.PlaneGeometry(6.3, 3.6),
    new THREE.MeshBasicMaterial({ map: rippleTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  pontoonRipple.rotation.x = -Math.PI / 2;
  pontoonRipple.position.y = -0.025;
  pontoon.add(pontoonRipple);

  // Rounded floating wooden pontoon deck beneath the yellow RRG sign
  const deckBase = new THREE.Mesh(new RoundedBoxGeometry(5.32, 0.14, 2.72, 3, 0.05), pontoonTimberMat);
  deckBase.position.y = 0.01;
  deckBase.castShadow = true;
  deckBase.receiveShadow = true;
  pontoon.add(deckBase);

  // Glossy yellow RRG title plate inset cleanly atop the floating pontoon deck
  const plaqueMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.06, 0.10, 2.46),
    [plaqueSideMat, plaqueSideMat, plaqueTopMat, plaqueSideMat, plaqueSideMat, plaqueSideMat]
  );
  plaqueMesh.position.y = 0.085;
  plaqueMesh.castShadow = true;
  plaqueMesh.receiveShadow = true;
  pontoon.add(plaqueMesh);

  // 4 corner red flotation drums + tiny brass mooring bollards so it reads unmistakably as an ocean pontoon!
  [[-2.58, -1.28], [2.58, -1.28], [-2.58, 1.28], [2.58, 1.28]].forEach(([fx, fz]) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.18, 14), floatRedMat);
    drum.position.set(fx, -0.01, fz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.11, 10), cleatBrassMat);
    bollard.position.set(fx * 0.96, 0.11, fz * 0.94);
    pontoon.add(drum, bollard);
  });

  group.add(pontoon);

  // 2. Crisp bright white "ZON SELAMAT" / "SAFE ZONE" decals cleanly atop the turquoise coastal ocean!
  let safeTex = createSafeZoneDecalTexture(lang, maxAnisotropy);
  const safeMat = new THREE.MeshBasicMaterial({
    map: safeTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.94,
  });
  const decalGeo = new THREE.PlaneGeometry(5.6, 1.05);
  decalGeo.rotateX(-Math.PI / 2);

  const placements = [
    { x: 3.6, y: 14.55, rotY: 0 },
    { x: -3.8, y: -14.55, rotY: 0 },
    { x: -14.55, y: 4.0, rotY: Math.PI / 2 },
    { x: 14.55, y: -3.5, rotY: -Math.PI / 2 },
  ];
  placements.forEach(({ x, y, rotY }) => {
    const decal = new THREE.Mesh(decalGeo, safeMat);
    decal.position.copy(toWorld(x, y, 0.009));
    decal.rotation.y = rotY;
    decal.renderOrder = 4;
    group.add(decal);
  });

  const updateLanguage = (newLang) => {
    const nextTex = createSafeZoneDecalTexture(newLang, maxAnisotropy);
    safeMat.map = nextTex;
    safeMat.needsUpdate = true;
    safeTex.dispose();
    safeTex = nextTex;
  };

  return { group, pontoon, updateLanguage };
}

// Physical 3D Tactile White (Objek) & Sky-Blue (Imej Preview) Foam Polygon Tokens
// matching the user's real classroom RRG cutout pieces — resting flush at 1:1 grid scale so EVERY corner
// (A, B, C, D, E, F, G) locks unmistakably onto exact integer Cartesian grid intersections!
export function buildFoamPolygonTile(vertices, options = {}) {
  const {
    mode = 'object', // 'object' = matte white tile, 'image' = sky-blue preview tile
    playerColor = '#ef4444',
    playerTag = '',
    opacity = 1,
    isFinished = false,
  } = options;

  const isImage = mode === 'image';
  const group = new THREE.Group();
  if (!vertices || vertices.length < 3) {
    return { group, bounds: { minX: 0, maxX: 1, minY: 0, maxY: 1 }, dispose: () => {} };
  }

  const polyPairs = vertices.map((v) => [v.dx, v.dy]);

  // Ensure CCW winding for Three.js Shape so extruded normals & top cap face +Y cleanly even after reflections!
  let signedArea = 0;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    signedArea += a.dx * b.dy - b.dx * a.dy;
  }
  const ccwVerts = signedArea < 0 ? [...vertices].reverse() : vertices;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  vertices.forEach((v) => {
    if (v.dx < minX) minX = v.dx;
    if (v.dx > maxX) maxX = v.dx;
    if (v.dy < minY) minY = v.dy;
    if (v.dy > maxY) maxY = v.dy;
  });
  const spanX = Math.max(0.5, maxX - minX);
  const spanY = Math.max(0.5, maxY - minY);

  // 1. Sleek, Low-Parallax 3D Bevelled EVA Foam Tile Body (lies flat on grid with crisp exact edges!)
  const shape = new THREE.Shape();
  ccwVerts.forEach((v, idx) => {
    if (idx === 0) shape.moveTo(v.dx, v.dy);
    else shape.lineTo(v.dx, v.dy);
  });
  shape.closePath();

  const depth = isImage ? 0.065 : 0.078;
  const bevelT = 0.012;
  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelT,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  extrudeGeo.rotateX(-Math.PI / 2);

  const accentHex = isImage ? '#1d4ed8' : (isFinished ? '#16a34a' : playerColor);
  const sideColor = isImage ? '#3b82f6' : (isFinished ? '#22c55e' : '#94a3b8');
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: isImage ? '#5ca3e6' : '#f8fafc',
    roughness: isImage ? 0.36 : 0.44,
    metalness: 0.02,
    clearcoat: isImage ? 0.32 : 0.2,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.3,
    transparent: opacity < 1,
    opacity,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: sideColor,
    roughness: 0.52,
    envMapIntensity: 0.22,
    transparent: opacity < 1,
    opacity,
  });

  const bodyMesh = new THREE.Mesh(extrudeGeo, [bodyMat, edgeMat]);
  bodyMesh.position.y = bevelT + 0.012;
  bodyMesh.castShadow = !isImage || opacity > 0.85;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // 2. High-Res Crisp Painted Top Face Texture (authentic white / sky-blue foam + 1x1 sub-grid + navy A, B, C...)
  const basePx = 512;
  const texW = Math.round(spanX >= spanY ? basePx : Math.max(224, basePx * (spanX / spanY)));
  const texH = Math.round(spanY >= spanX ? basePx : Math.max(224, basePx * (spanY / spanX)));
  const canvas = document.createElement('canvas');
  canvas.width = texW;
  canvas.height = texH;
  const ctx = canvas.getContext('2d');

  const toCanvas = (gx, gy) => ({
    cx: ((gx - minX) / spanX) * texW,
    cy: (1 - (gy - minY) / spanY) * texH,
  });

  // Base tactile foam fill (white object vs sky-blue image matching the user's photo!)
  const grad = ctx.createLinearGradient(0, 0, texW, texH);
  if (isImage) {
    grad.addColorStop(0, '#6bb2f0');
    grad.addColorStop(0.5, '#599ee0');
    grad.addColorStop(1, '#4a8dd0');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#f6f8fb');
    grad.addColorStop(1, '#eaeff5');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, texW, texH);

  // Subtle EVA foam micro-grain for tactile realism
  for (let i = 0; i < 1100; i++) {
    const px = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * texW;
    const py = (((Math.sin(i * 78.233) * 24634.6345) % 1) + 1) % 1 * texH;
    ctx.fillStyle = isImage
      ? (i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(20,55,105,0.05)')
      : (i % 2 ? 'rgba(148,163,184,0.08)' : 'rgba(255,255,255,0.14)');
    ctx.fillRect(px, py, 2, 2);
  }

  // Delicate 1x1 Cartesian sub-grid hairlines seamlessly continuing the board's integer grid across the tile!
  ctx.save();
  ctx.strokeStyle = isImage ? 'rgba(255, 255, 255, 0.36)' : 'rgba(30, 58, 138, 0.22)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 6]);
  for (let gx = Math.ceil(minX); gx <= Math.floor(maxX); gx++) {
    const pTop = toCanvas(gx, maxY);
    const pBot = toCanvas(gx, minY);
    ctx.beginPath();
    ctx.moveTo(pTop.cx, pTop.cy);
    ctx.lineTo(pBot.cx, pBot.cy);
    ctx.stroke();
  }
  for (let gy = Math.ceil(minY); gy <= Math.floor(maxY); gy++) {
    const pLeft = toCanvas(minX, gy);
    const pRight = toCanvas(maxX, gy);
    ctx.beginPath();
    ctx.moveTo(pLeft.cx, pLeft.cy);
    ctx.lineTo(pRight.cx, pRight.cy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Subtle integer grid intersection micro-dots inside the tile
  ctx.fillStyle = isImage ? 'rgba(255, 255, 255, 0.45)' : 'rgba(30, 58, 138, 0.28)';
  for (let gx = Math.ceil(minX); gx <= Math.floor(maxX); gx++) {
    for (let gy = Math.ceil(minY); gy <= Math.floor(maxY); gy++) {
      const pt = toCanvas(gx, gy);
      ctx.beginPath();
      ctx.arc(pt.cx, pt.cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Crisp colored perimeter border tracing exact integer edges
  ctx.save();
  ctx.beginPath();
  vertices.forEach((v, idx) => {
    const { cx, cy } = toCanvas(v.dx, v.dy);
    if (idx === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.closePath();
  ctx.lineWidth = isImage ? 13 : 15;
  ctx.strokeStyle = accentHex;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Compute mathematically safe inward corner positions for EVERY vertex letter (convex & concave corners!)
  const n = vertices.length;
  const pxPerUnit = Math.min(texW / spanX, texH / spanY);
  const fontSize = Math.round(Math.max(34, Math.min(58, pxPerUnit * 0.30)));
  const letterWorldCoords = [];

  ctx.font = `900 ${fontSize}px "Inter", "Comic Sans MS", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < n; i++) {
    const prev = vertices[(i - 1 + n) % n];
    const curr = vertices[i];
    const next = vertices[(i + 1) % n];

    const e1x = prev.dx - curr.dx;
    const e1y = prev.dy - curr.dy;
    const l1 = Math.hypot(e1x, e1y) || 1;
    const u1x = e1x / l1;
    const u1y = e1y / l1;

    const e2x = next.dx - curr.dx;
    const e2y = next.dy - curr.dy;
    const l2 = Math.hypot(e2x, e2y) || 1;
    const u2x = e2x / l2;
    const u2y = e2y / l2;

    let bx = u1x + u2x;
    let by = u1y + u2y;
    const bLen = Math.hypot(bx, by);
    if (bLen < 0.01) {
      bx = -u1y;
      by = u1x;
    } else {
      bx /= bLen;
      by /= bLen;
    }

    // Check if +bisector points inside polygon (convex) or outside (concave corner like D/E/C)
    const testInside = pointInPolygon(curr.dx + bx * 0.14, curr.dy + by * 0.14, polyPairs);
    let dist;
    if (testInside) {
      const dot = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));
      const angle = Math.acos(dot);
      const halfSin = Math.max(0.36, Math.sin(angle / 2));
      dist = Math.min(0.45, 0.215 / halfSin);
    } else {
      bx = -bx;
      by = -by;
      dist = 0.28;
    }

    const lx = curr.dx + bx * dist;
    const ly = curr.dy + by * dist;
    letterWorldCoords.push({ x: lx, y: ly });
    const pos = toCanvas(lx, ly);

    // Navy-blue marker lettering matching the real foam tokens in the user's photo!
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = isImage ? 'rgba(186, 224, 255, 0.78)' : 'rgba(255, 255, 255, 0.94)';
    ctx.strokeText(curr.label, pos.cx, pos.cy);
    ctx.fillStyle = isImage ? '#0d2666' : '#1a368a';
    ctx.fillText(curr.label, pos.cx, pos.cy);
  }

  // Smart non-overlapping player tag pill (P1..P6) placed at the most open interior point clear of all corner letters
  if (!isImage && playerTag) {
    let bestPt = null;
    let bestScore = -1;
    for (let sx = 1; sx <= 7; sx++) {
      for (let sy = 1; sy <= 7; sy++) {
        const px = minX + (sx / 8) * spanX;
        const py = minY + (sy / 8) * spanY;
        if (!pointInPolygon(px, py, polyPairs)) continue;
        let minLetterDist = Infinity;
        for (const lc of letterWorldCoords) {
          const d = Math.hypot(px - lc.x, py - lc.y);
          if (d < minLetterDist) minLetterDist = d;
        }
        let minEdgeDist = Infinity;
        for (let i = 0; i < n; i++) {
          const a = vertices[i];
          const b = vertices[(i + 1) % n];
          const abx = b.dx - a.dx;
          const aby = b.dy - a.dy;
          const len2 = abx * abx + aby * aby || 1;
          const proj = Math.max(0, Math.min(1, ((px - a.dx) * abx + (py - a.dy) * aby) / len2));
          const ed = Math.hypot(px - (a.dx + proj * abx), py - (a.dy + proj * aby));
          if (ed < minEdgeDist) minEdgeDist = ed;
        }
        const score = Math.min(minLetterDist, minEdgeDist * 1.45);
        if (score > bestScore) {
          bestScore = score;
          bestPt = { x: px, y: py };
        }
      }
    }
    if (bestPt && bestScore > 0.30) {
      const centerPx = toCanvas(bestPt.x, bestPt.y);
      const tagR = Math.max(18, Math.round(pxPerUnit * 0.145));
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(centerPx.cx, centerPx.cy, tagR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(tagR * 0.94)}px "Inter", sans-serif`;
      ctx.fillText(playerTag, centerPx.cx, centerPx.cy + 1);
    }
  }

  const topTex = new THREE.CanvasTexture(canvas);
  topTex.colorSpace = THREE.SRGBColorSpace;
  topTex.anisotropy = 8;

  // Flat top cap ShapeGeometry with exact Cartesian -> UV mapping so letters & grid lines are 100% distortion-free!
  const capGeo = new THREE.ShapeGeometry(shape);
  capGeo.rotateX(-Math.PI / 2);
  const posAttr = capGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = -posAttr.getZ(i);
    uvArr[i * 2] = (vx - minX) / spanX;
    uvArr[i * 2 + 1] = (vy - minY) / spanY;
  }
  capGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  const capY = depth + bevelT * 2 + 0.015;
  const capMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: isImage ? 0.38 : 0.52,
    metalness: 0.0,
    envMapIntensity: 0.15,
    transparent: opacity < 1,
    opacity,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.position.y = capY;
  capMesh.receiveShadow = true;
  group.add(capMesh);

  // 3. Precision Corner Vertex Alignment Pins right on EVERY exact mathematical grid corner (v.dx, -v.dy)!
  const outerPinGeoA = new THREE.CircleGeometry(0.105, 16);
  outerPinGeoA.rotateX(-Math.PI / 2);
  const outerPinGeoOther = new THREE.CircleGeometry(0.082, 16);
  outerPinGeoOther.rotateX(-Math.PI / 2);
  const innerPinGeo = new THREE.CircleGeometry(0.036, 12);
  innerPinGeo.rotateX(-Math.PI / 2);
  const groundRingGeo = new THREE.RingGeometry(0.08, 0.125, 16);
  groundRingGeo.rotateX(-Math.PI / 2);

  const outerPinMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: opacity < 1,
    opacity: Math.min(1, opacity + 0.15),
    depthWrite: false,
  });
  const innerPinMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: opacity < 1,
    opacity: Math.min(1, opacity + 0.2),
    depthWrite: false,
  });
  const groundRingMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: opacity * 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  vertices.forEach((v, i) => {
    const outerDot = new THREE.Mesh(i === 0 ? outerPinGeoA : outerPinGeoOther, outerPinMat);
    outerDot.position.set(v.dx, capY + 0.005, -v.dy);
    outerDot.renderOrder = 16;
    group.add(outerDot);

    const innerDot = new THREE.Mesh(innerPinGeo, innerPinMat);
    innerDot.position.set(v.dx, capY + 0.008, -v.dy);
    innerDot.renderOrder = 17;
    group.add(innerDot);

    const gRing = new THREE.Mesh(groundRingGeo, groundRingMat);
    gRing.position.set(v.dx, 0.014, -v.dy);
    gRing.renderOrder = 12;
    group.add(gRing);
  });

  // Subtle AO grounding shadow under tile centroid
  const shadow = addContactShadow(group, spanX * 0.56, spanY * 0.56, isImage ? 0.22 : 0.42, 0.011);
  shadow.position.set((minX + maxX) * 0.5, 0.011, -((minY + maxY) * 0.5));

  const dispose = () => {
    extrudeGeo.dispose();
    capGeo.dispose();
    outerPinGeoA.dispose();
    outerPinGeoOther.dispose();
    innerPinGeo.dispose();
    groundRingGeo.dispose();
    bodyMat.dispose();
    edgeMat.dispose();
    capMat.dispose();
    outerPinMat.dispose();
    innerPinMat.dispose();
    groundRingMat.dispose();
    topTex.dispose();
    shadow.geometry.dispose();
    shadow.material.dispose();
  };

  return {
    group,
    bodyMat,
    capMat,
    edgeMat,
    bounds: { minX, maxX, minY, maxY },
    dispose,
  };
}
