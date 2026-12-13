import * as THREE from 'three';
import {
  BOARD_GRID_MIN,
  BOARD_GRID_MAX,
  BOARD_HALF_SIZE,
  ISLAND_COAST,
  LAGOON_POLY,
  FARM_POND_POLY,
  sampleClosedCurve,
} from './boardData';

function drawSmoothPoly(ctx, points, toCanvas, subdivisions = 4) {
  const smooth = sampleClosedCurve(points, subdivisions);
  ctx.beginPath();
  smooth.forEach(([gx, gy], idx) => {
    const { cx, cy } = toCanvas(gx, gy);
    if (idx === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.closePath();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createBoardFloorTexture(lang = 'ms', maxAnisotropy = 8) {
  const SIZE = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  const span = BOARD_HALF_SIZE * 2;
  const cellPx = SIZE / span;
  const toCanvas = (gx, gy) => ({
    cx: ((gx + BOARD_HALF_SIZE) / span) * SIZE,
    cy: ((BOARD_HALF_SIZE - gy) / span) * SIZE,
  });

  // 1. Warm coastal sand bleed base so bilinear UV filtering along ISLAND_COAST has ZERO dark edge fringe!
  ctx.fillStyle = '#e5c892';
  ctx.fillRect(0, 0, SIZE, SIZE);

  // 2. Island warm parchment-sand surface (rich sunlit tropical golden beach sand!)
  ctx.save();
  drawSmoothPoly(ctx, ISLAND_COAST, toCanvas);
  const sandGrad = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  sandGrad.addColorStop(0, '#e3be84');
  sandGrad.addColorStop(0.42, '#d8ae70');
  sandGrad.addColorStop(0.78, '#cda061');
  sandGrad.addColorStop(1, '#bf9052');
  ctx.fillStyle = sandGrad;
  ctx.fill();

  // Subtle inner shoreline rim
  ctx.strokeStyle = '#ebd3a4';
  ctx.lineWidth = cellPx * 0.24;
  ctx.stroke();

  // Clip inside island for subtle terrain details & printed board paper texture
  ctx.clip();

  // Tactile parchment/board-print micro grain
  for (let i = 0; i < 4500; i++) {
    const px = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * SIZE;
    const py = ((Math.sin(i * 78.233) * 24634.6345) % 1 + 1) % 1 * SIZE;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 96, 44, 0.045)' : 'rgba(255, 248, 224, 0.055)';
    ctx.fillRect(px, py, 2.5, 2.5);
  }

  // Subtle warm pasture tint inside NW ranch enclosure
  const ranchTL = toCanvas(-9.9, 11.1);
  const ranchBR = toCanvas(-3.2, 8.2);
  const pastureGrad = ctx.createLinearGradient(ranchTL.cx, ranchTL.cy, ranchBR.cx, ranchBR.cy);
  pastureGrad.addColorStop(0, 'rgba(163, 184, 96, 0.26)');
  pastureGrad.addColorStop(1, 'rgba(184, 174, 102, 0.18)');
  ctx.fillStyle = pastureGrad;
  drawRoundedRect(ctx, ranchTL.cx, ranchTL.cy, ranchBR.cx - ranchTL.cx, ranchBR.cy - ranchTL.cy, 16);
  ctx.fill();

  // NE Lagoon seabed painted beneath the 3D resin lagoon
  drawSmoothPoly(ctx, LAGOON_POLY, toCanvas);
  const lagGrad = ctx.createRadialGradient(
    toCanvas(6.8, 7.8).cx,
    toCanvas(6.8, 7.8).cy,
    cellPx * 0.5,
    toCanvas(6.8, 7.8).cx,
    toCanvas(6.8, 7.8).cy,
    cellPx * 4.5
  );
  lagGrad.addColorStop(0, '#1ab5b2');
  lagGrad.addColorStop(0.7, '#2ec9be');
  lagGrad.addColorStop(1, '#7ce0d2');
  ctx.fillStyle = lagGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 234, 194, 0.85)';
  ctx.lineWidth = cellPx * 0.22;
  ctx.stroke();

  // Small NW Farm Pond seabed
  drawSmoothPoly(ctx, FARM_POND_POLY, toCanvas);
  ctx.fillStyle = '#3bc3c8';
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 229, 186, 0.8)';
  ctx.lineWidth = cellPx * 0.14;
  ctx.stroke();

  // Subtle decorative boardwalk/village ground patches
  ctx.restore();

  // 4. Central Bukit Kristal coral-red glowing circle print on floor (DRAWN BENEATH grid so (0,0), (0,1), (1,1)... stay 100% crisp!)
  const center = toCanvas(0, 0);
  const ringR = cellPx * 2.7;
  ctx.save();
  const redDisc = ctx.createRadialGradient(center.cx, center.cy, ringR * 0.25, center.cx, center.cy, ringR * 1.15);
  redDisc.addColorStop(0, 'rgba(220, 38, 38, 0.72)');
  redDisc.addColorStop(0.75, 'rgba(239, 68, 68, 0.68)');
  redDisc.addColorStop(0.92, 'rgba(251, 113, 133, 0.56)');
  redDisc.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = redDisc;
  ctx.beginPath();
  ctx.arc(center.cx, center.cy, ringR * 1.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(225, 45, 57, 0.58)';
  ctx.beginPath();
  ctx.arc(center.cx, center.cy, ringR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffe4e6';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();

  // 4b. Delicate printed diagonal symmetry reference lines (y = x and y = -x) like original board
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 64, 120, 0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  const d1 = toCanvas(-15, -15);
  const d2 = toCanvas(15, 15);
  ctx.beginPath();
  ctx.moveTo(d1.cx, d1.cy);
  ctx.lineTo(d2.cx, d2.cy);
  ctx.stroke();
  const d3 = toCanvas(-15, 15);
  const d4 = toCanvas(15, -15);
  ctx.beginPath();
  ctx.moveTo(d3.cx, d3.cy);
  ctx.lineTo(d4.cx, d4.cy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 5. Crisp Printed Cartesian Grid (-15 to 15) across the ENTIRE board (including across Bukit Kristal!)
  ctx.save();
  for (let i = BOARD_GRID_MIN; i <= BOARD_GRID_MAX; i++) {
    const isAxis = i === 0;
    const isMajor = i % 5 === 0 && !isAxis;
    const vx = toCanvas(i, 0).cx;
    const hy = toCanvas(0, i).cy;
    const top = toCanvas(0, BOARD_GRID_MAX + 0.45).cy;
    const bottom = toCanvas(0, BOARD_GRID_MIN - 0.45).cy;
    const left = toCanvas(BOARD_GRID_MIN - 0.45, 0).cx;
    const right = toCanvas(BOARD_GRID_MAX + 0.45, 0).cx;

    if (!isAxis) {
      ctx.strokeStyle = isMajor ? 'rgba(24, 15, 8, 0.68)' : 'rgba(28, 18, 10, 0.46)';
      ctx.lineWidth = isMajor ? 2.7 : 1.9;
      ctx.beginPath();
      ctx.moveTo(vx, top);
      ctx.lineTo(vx, bottom);
      ctx.moveTo(left, hy);
      ctx.lineTo(right, hy);
      ctx.stroke();
    }
  }

  // Intersection micro-dots for pinpoint coordinate picking
  ctx.fillStyle = 'rgba(24, 14, 7, 0.56)';
  for (let gx = BOARD_GRID_MIN; gx <= BOARD_GRID_MAX; gx++) {
    for (let gy = BOARD_GRID_MIN; gy <= BOARD_GRID_MAX; gy++) {
      const { cx, cy } = toCanvas(gx, gy);
      ctx.beginPath();
      ctx.arc(cx, cy, gx === 0 || gy === 0 ? 3.4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bold primary X and Y axes
  const axisXStart = toCanvas(BOARD_GRID_MIN - 0.45, 0);
  const axisXEnd = toCanvas(BOARD_GRID_MAX + 0.5, 0);
  const axisYTop = toCanvas(0, BOARD_GRID_MAX + 0.5);
  const axisYBot = toCanvas(0, BOARD_GRID_MIN - 0.45);

  ctx.strokeStyle = 'rgba(255, 250, 238, 0.58)';
  ctx.lineWidth = 6.8;
  ctx.beginPath();
  ctx.moveTo(axisXStart.cx, axisXStart.cy);
  ctx.lineTo(axisXEnd.cx, axisXEnd.cy);
  ctx.moveTo(axisYTop.cx, axisYTop.cy);
  ctx.lineTo(axisYBot.cx, axisYBot.cy);
  ctx.stroke();

  ctx.strokeStyle = '#1a1109';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(axisXStart.cx, axisXStart.cy);
  ctx.lineTo(axisXEnd.cx, axisXEnd.cy);
  ctx.moveTo(axisYTop.cx, axisYTop.cy);
  ctx.lineTo(axisYBot.cx, axisYBot.cy);
  ctx.stroke();

  // Axis arrowheads
  ctx.fillStyle = '#1a1109';
  // +Y arrow
  ctx.beginPath();
  ctx.moveTo(axisYTop.cx, axisYTop.cy - 10);
  ctx.lineTo(axisYTop.cx - 8, axisYTop.cy + 8);
  ctx.lineTo(axisYTop.cx + 8, axisYTop.cy + 8);
  ctx.closePath();
  ctx.fill();
  // +X arrow
  ctx.beginPath();
  ctx.moveTo(axisXEnd.cx + 10, axisXEnd.cy);
  ctx.lineTo(axisXEnd.cx - 8, axisXEnd.cy - 8);
  ctx.lineTo(axisXEnd.cx - 8, axisXEnd.cy + 8);
  ctx.closePath();
  ctx.fill();

  // Axis Coordinate Numbers (-15..-1, 0, 1..15) with crisp warm halos so every tick reads cleanly even inside Bukit Kristal!
  ctx.font = '800 24px "Inter", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = BOARD_GRID_MIN; i <= BOARD_GRID_MAX; i++) {
    if (i === 0) continue;
    const px = toCanvas(i, 0);
    ctx.strokeStyle = '#1a1109';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px.cx, px.cy - 6);
    ctx.lineTo(px.cx, px.cy + 6);
    ctx.stroke();

    const labelX = String(i);
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = 'rgba(255, 244, 218, 0.92)';
    ctx.strokeText(labelX, px.cx, px.cy + 21);
    ctx.fillStyle = '#1a1109';
    ctx.fillText(labelX, px.cx, px.cy + 21);

    const py = toCanvas(0, i);
    ctx.strokeStyle = '#1a1109';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(py.cx - 6, py.cy);
    ctx.lineTo(py.cx + 6, py.cy);
    ctx.stroke();

    const labelY = String(i);
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = 'rgba(255, 244, 218, 0.92)';
    ctx.strokeText(labelY, py.cx - 24, py.cy);
    ctx.fillStyle = '#1a1109';
    ctx.fillText(labelY, py.cx - 24, py.cy);
  }

  // Crisp '0' origin coordinate label tucked neatly in Quadrant III near (0,0)
  const originPos = toCanvas(0, 0);
  ctx.font = '900 22px "Inter", system-ui, -apple-system, sans-serif';
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = 'rgba(255, 244, 218, 0.94)';
  ctx.strokeText('0', originPos.cx - 18, originPos.cy + 19);
  ctx.fillStyle = '#1a1109';
  ctx.fillText('0', originPos.cx - 18, originPos.cy + 19);
  ctx.restore();

  // 6. Bukit Kristal crisp title neatly below the red circle's southern axis ticks
  ctx.save();
  ctx.font = '800 30px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1c140c';
  ctx.strokeStyle = 'rgba(255, 240, 240, 0.72)';
  ctx.lineWidth = 4;
  const hillLabel = lang === 'en' ? 'Crystal Hill' : 'Bukit Kristal';
  const hillPos = toCanvas(0, -2.35);
  ctx.strokeText(hillLabel, hillPos.cx, hillPos.cy);
  ctx.fillText(hillLabel, hillPos.cx, hillPos.cy);
  ctx.restore();

  // 7. "Pulau Idaman" title printed on the NW sandy bay (just like the reference photo!)
  ctx.save();
  const titlePos = toCanvas(-5.8, 12.95);
  ctx.font = '700 58px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#6c4f31';
  ctx.shadowColor = 'rgba(255, 245, 220, 0.7)';
  ctx.shadowBlur = 4;
  ctx.fillText(lang === 'en' ? 'Dream Island' : 'Pulau Idaman', titlePos.cx, titlePos.cy);
  ctx.restore();

  // 8. "ZON SELAMAT" crisp subtle base lettering (surface decals sit cleanly on top of resin)
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createRrgPlaqueTexture(maxAnisotropy = 8) {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const yellowGrad = ctx.createLinearGradient(0, 0, 0, H);
  yellowGrad.addColorStop(0, '#fef08a');
  yellowGrad.addColorStop(0.35, '#facc15');
  yellowGrad.addColorStop(1, '#eab308');
  ctx.fillStyle = yellowGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  // Crisp white inner letter box
  drawRoundedRect(ctx, 26, 22, W - 52, 160, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.font = '900 132px "Arial Black", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dc2626';
  ctx.fillText('R', W * 0.24, 108);
  ctx.fillStyle = '#dc2626';
  ctx.fillText('R', W * 0.50, 108);
  ctx.fillStyle = '#4d7c0f';
  ctx.fillText('G', W * 0.76, 108);

  ctx.font = '900 28px "Inter", Arial, sans-serif';
  ctx.fillStyle = '#1f2937';
  ctx.fillText('RUNNING RANGERS GAME', W * 0.5, 218);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createSafeZoneDecalTexture(lang = 'ms', maxAnisotropy = 8) {
  const W = 512;
  const H = 96;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const text = lang === 'en' ? 'SAFE ZONE' : 'ZON SELAMAT';
  ctx.font = '900 54px "Inter", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(4, 42, 50, 0.7)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(250, 255, 254, 0.96)';
  ctx.fillText(text, W / 2, H / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createWalnutTableTexture(maxAnisotropy = 8) {
  const SIZE = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Rich warm dark walnut studio desk tone matching reference photo
  const bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  bg.addColorStop(0, '#4c3424');
  bg.addColorStop(0.5, '#3e291c');
  bg.addColorStop(1, '#311f14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Plank seams & horizontal wood grain streaks
  const planks = 6;
  const plankH = SIZE / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const shade = (p % 3 - 1) * 7;
    ctx.fillStyle = `rgb(${66 + shade}, ${44 + shade * 0.7}, ${30 + shade * 0.5})`;
    ctx.fillRect(0, y0, SIZE, plankH);

    // Subtle wood grain fibers
    for (let s = 0; s < 55; s++) {
      const sy = y0 + (s / 55) * plankH;
      const dark = s % 3 === 0;
      ctx.strokeStyle = dark ? 'rgba(26, 14, 8, 0.22)' : 'rgba(128, 92, 62, 0.14)';
      ctx.lineWidth = 1 + (s % 3);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      for (let x = 0; x <= SIZE; x += 64) {
        const wave = Math.sin(x * 0.008 + p * 2.1 + s * 0.35) * 4.5;
        ctx.lineTo(x, sy + wave);
      }
      ctx.stroke();
    }

    // Plank divider line
    ctx.fillStyle = 'rgba(18, 10, 5, 0.45)';
    ctx.fillRect(0, y0, SIZE, 2.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createBirchFrameTexture(maxAnisotropy = 8) {
  const SIZE = 512;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Warm light natural wood / birch tabletop board frame
  const grad = ctx.createLinearGradient(0, 0, 0, SIZE);
  grad.addColorStop(0, '#c8ae8e');
  grad.addColorStop(0.5, '#baa07f');
  grad.addColorStop(1, '#ac8f6d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * SIZE;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(120, 88, 56, 0.08)' : 'rgba(255, 245, 230, 0.09)';
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= SIZE; x += 48) {
      ctx.lineTo(x, y + Math.sin(x * 0.015 + i * 0.4) * 3);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createRadiationMedallionTexture() {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const c = SIZE / 2;

  ctx.clearRect(0, 0, SIZE, SIZE);
  // Black outer border ring
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(c, c, 120, 0, Math.PI * 2);
  ctx.fill();

  // Warm yellow hazard disc
  const yGrad = ctx.createRadialGradient(c - 18, c - 24, 10, c, c, 106);
  yGrad.addColorStop(0, '#fef08a');
  yGrad.addColorStop(0.6, '#facc15');
  yGrad.addColorStop(1, '#eab308');
  ctx.fillStyle = yGrad;
  ctx.beginPath();
  ctx.arc(c, c, 106, 0, Math.PI * 2);
  ctx.fill();

  // Classic 3-blade radioactive trefoil
  ctx.fillStyle = '#111827';
  for (let i = 0; i < 3; i++) {
    const start = -Math.PI / 2 + i * ((Math.PI * 2) / 3) - Math.PI / 6;
    const end = start + Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, 86, start, end);
    ctx.closePath();
    ctx.fill();
  }

  // Yellow center ring + black hub dot
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(c, c, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(c, c, 18, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}


export function createGlowPoolTexture(innerColor = 'rgba(255, 240, 170, 1)', midColor = 'rgba(255, 195, 55, 0.55)', outerColor = 'rgba(255, 165, 20, 0)') {
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const c = SIZE / 2;
  const g = ctx.createRadialGradient(c, c, 2, c, c, c);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.38, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}


export function createBuildingSignTexture(text, { bg = '#ffffff', fg = '#1e293b', border = '#dc2626', accentCross = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 88);

  ctx.fillStyle = fg;
  ctx.font = '900 42px "Inter", Arial, sans-serif';
  ctx.textAlign = accentCross ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, accentCross ? 24 : 128, 50);

  if (accentCross) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(210, 48, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(204, 33, 12, 30);
    ctx.fillRect(195, 42, 30, 12);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}


export function createMoneyBagLabelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d4b483';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#3b2412';
  ctx.font = '900 50px "Inter", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RM', 64, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}


export function createDieFaceTexture(pips, tint = '#f4ebd4', pipColor = '#2a1f16') {
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Warm ivory wooden die face with subtle bevel
  const g = ctx.createRadialGradient(54, 48, 8, 64, 64, 86);
  g.addColorStop(0, '#fdf8ec');
  g.addColorStop(0.75, tint);
  g.addColorStop(1, '#d9cbb0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.strokeStyle = 'rgba(92, 72, 48, 0.25)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, SIZE - 6, SIZE - 6);

  const pos = {
    1: [[64, 64]],
    2: [[36, 36], [92, 92]],
    3: [[36, 36], [64, 64], [92, 92]],
    4: [[36, 36], [92, 36], [36, 92], [92, 92]],
    5: [[36, 36], [92, 36], [64, 64], [36, 92], [92, 92]],
    6: [[36, 32], [92, 32], [36, 64], [92, 64], [36, 96], [92, 96]],
  }[pips] || [[64, 64]];

  ctx.fillStyle = pipColor;
  pos.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 11.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}


export function createFloatingBadgeTexture(text, { bg = '#1e3a8a', border = '#ffffff', fg = '#ffffff', width = 256, height = 72, fontSize = 30 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  drawRoundedRect(ctx, 6, 6, width - 12, height - 12, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = `900 ${fontSize}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}


// Seamless procedural tangent-space normal map for poured epoxy resin water ripples
export function createWaterNormalMap(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);
  const tau = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Multi-octave tileable resin ripples (integer harmonics guarantee seamless tiling!)
      const h =
        Math.sin((u * 3 + v * 2) * tau) * 0.38 +
        Math.cos((u * 5 - v * 4) * tau + 1.1) * 0.24 +
        Math.sin((u * 8 + v * 7) * tau + 2.4) * 0.16 +
        Math.cos((u * 13 - v * 11) * tau + 0.7) * 0.1 +
        Math.sin((u * 2 - v * 6) * tau + 1.9) * 0.22;
      heights[y * size + x] = h;
    }
  }

  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.5, 3.5);
  texture.needsUpdate = true;
  return texture;
}

// Procedural bump map for volcanic basalt rocks & diorama flocked foliage
export function createOrganicBumpMap(mode = 'rock', size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const count = mode === 'moss' ? 1800 : 650;
  for (let i = 0; i < count; i++) {
    const px = (((Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1) + 1) % 1 * size;
    const py = (((Math.sin(i * 78.233 + 2.7) * 24634.6345) % 1) + 1) % 1 * size;
    const r = mode === 'moss' ? 1.5 + (i % 5) * 1.1 : 3 + (i % 9) * 2.4;
    const v = mode === 'moss' ? 60 + ((i * 53) % 150) : 35 + ((i * 67) % 185);
    ctx.fillStyle = `rgba(${v}, ${v}, ${v}, ${mode === 'moss' ? 0.55 : 0.38})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

// Soft radial tabletop Ambient Occlusion contact shadow decal (grounds miniatures realistically!)
export function createContactShadowTexture() {
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const c = SIZE / 2;
  const g = ctx.createRadialGradient(c, c, 4, c, c, c);
  g.addColorStop(0, 'rgba(28, 16, 8, 0.52)');
  g.addColorStop(0.55, 'rgba(28, 16, 8, 0.24)');
  g.addColorStop(1, 'rgba(28, 16, 8, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

// Hand-painted miniature architectural surface textures (barn planks, bricks, timber, pastel plaster)
export function createMiniatureMaterialTexture(kind = 'barn') {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  if (kind === 'barn') {
    ctx.fillStyle = '#9b1c1c';
    ctx.fillRect(0, 0, SIZE, SIZE);
    for (let x = 0; x < SIZE; x += 16) {
      const shade = ((x / 16) % 3 - 1) * 10;
      ctx.fillStyle = `rgb(${152 + shade}, ${28 + Math.max(0, shade * 0.3)}, ${28 + Math.max(0, shade * 0.3)})`;
      ctx.fillRect(x, 0, 14, SIZE);
      ctx.fillStyle = 'rgba(42, 6, 6, 0.45)';
      ctx.fillRect(x + 14, 0, 2, SIZE);
    }
  } else if (kind === 'brick') {
    ctx.fillStyle = '#cbb9b2';
    ctx.fillRect(0, 0, SIZE, SIZE);
    const bh = 16;
    const bw = 32;
    for (let row = 0; row < SIZE / bh; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col <= SIZE / bw; col++) {
        const shade = ((row * 7 + col * 11) % 5 - 2) * 8;
        ctx.fillStyle = `rgb(${176 + shade}, ${92 + shade * 0.5}, ${98 + shade * 0.5})`;
        ctx.fillRect(col * bw + offset + 1, row * bh + 1, bw - 2, bh - 2);
      }
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#7c4e2a';
    ctx.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 24) {
      const shade = ((y / 24) % 3 - 1) * 11;
      ctx.fillStyle = `rgb(${124 + shade}, ${78 + shade * 0.6}, ${42 + shade * 0.4})`;
      ctx.fillRect(0, y, SIZE, 22);
      ctx.fillStyle = 'rgba(38, 20, 8, 0.35)';
      ctx.fillRect(0, y + 22, SIZE, 2);
    }
  } else {
    // Pastel pink stucco plaster for village houses
    ctx.fillStyle = '#eab2d8';
    ctx.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 650; i++) {
      const px = (((Math.sin(i * 19.3) * 43758.5) % 1) + 1) % 1 * SIZE;
      const py = (((Math.sin(i * 41.7) * 24634.6) % 1) + 1) % 1 * SIZE;
      ctx.fillStyle = i % 2 ? 'rgba(255, 245, 252, 0.12)' : 'rgba(130, 62, 118, 0.08)';
      ctx.fillRect(px, py, 3, 3);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Hand-painted feathered tropical coconut palm frond texture (with clean alpha cutout & sunlit gradient!)
export function createPalmFrondTexture() {
  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const cx = W * 0.5;

  // 22 pairs of gracefully swept, tapered tropical leaflets fanning out from base (y=H) to tip (y=12)
  const pairs = 22;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1); // 0 = base near trunk, 1 = sunlit frond tip
    const baseY = H - 38 - t * (H - 64);
    // Natural botanical envelope: slender near base, fullest around 35-55%, tapering gently to soft pointed tip
    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.94);
    const len = 18 + envelope * 102;
    const width = 9.5 + envelope * 7.5 - t * 3.8;
    const sweepUp = 22 + t * 30;

    for (const side of [-1, 1]) {
      const tipX = cx + side * len;
      const tipY = baseY - sweepUp;
      const ctrl1X = cx + side * (len * 0.42);
      const ctrl1Y = baseY - sweepUp * 0.62 - width * 0.65;
      const ctrl2X = cx + side * (len * 0.48);
      const ctrl2Y = baseY - sweepUp * 0.25 + width * 0.62;

      const leafGrad = ctx.createLinearGradient(cx, baseY, tipX, tipY);
      if (i % 3 === 0) {
        leafGrad.addColorStop(0, '#2d6a22');
        leafGrad.addColorStop(0.55, '#4b982c');
        leafGrad.addColorStop(1, '#84cc3c');
      } else if (i % 3 === 1) {
        leafGrad.addColorStop(0, '#367826');
        leafGrad.addColorStop(0.58, '#5ca834');
        leafGrad.addColorStop(1, '#98d64a');
      } else {
        leafGrad.addColorStop(0, '#29601e');
        leafGrad.addColorStop(0.52, '#448d29');
        leafGrad.addColorStop(1, '#79c236');
      }

      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.moveTo(cx + side * 3, baseY - width * 0.22);
      ctx.quadraticCurveTo(ctrl1X, ctrl1Y, tipX, tipY);
      ctx.quadraticCurveTo(ctrl2X, ctrl2Y, cx + side * 3, baseY + width * 0.34);
      ctx.closePath();
      ctx.fill();

      // Subtle glossy sunlit mid-rib highlight on each leaflet
      ctx.strokeStyle = 'rgba(217, 249, 157, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + side * 4, baseY);
      ctx.quadraticCurveTo(cx + side * (len * 0.45), baseY - sweepUp * 0.48, tipX, tipY);
      ctx.stroke();
    }
  }

  // Graceful terminal spear leaflet at apex
  const tipGrad = ctx.createLinearGradient(cx, 66, cx, 8);
  tipGrad.addColorStop(0, '#4f9c2e');
  tipGrad.addColorStop(1, '#a3e635');
  ctx.fillStyle = tipGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 7, 58);
  ctx.quadraticCurveTo(cx - 3, 24, cx, 6);
  ctx.quadraticCurveTo(cx + 3, 24, cx + 7, 58);
  ctx.closePath();
  ctx.fill();

  // Warm sunlit yellow-olive central spine (rachis) tapering from trunk collar to tip
  const stemGrad = ctx.createLinearGradient(cx, H, cx, 16);
  stemGrad.addColorStop(0, '#6a7d28');
  stemGrad.addColorStop(0.35, '#86a632');
  stemGrad.addColorStop(1, '#a3cc45');
  ctx.fillStyle = stemGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 7.5, H);
  ctx.lineTo(cx - 1.5, 18);
  ctx.lineTo(cx + 1.5, 18);
  ctx.lineTo(cx + 7.5, H);
  ctx.closePath();
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

// Smooth ringed tropical palm & warm miniature tree bark texture
export function createPalmBarkTexture() {
  const W = 128;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, W, 0);
  baseGrad.addColorStop(0, '#7a5233');
  baseGrad.addColorStop(0.5, '#966944');
  baseGrad.addColorStop(1, '#7a5233');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal palm-ring scars & warm wood grain
  for (let y = 0; y < H; y += 16) {
    const shade = ((y / 16) % 3 - 1) * 8;
    ctx.fillStyle = `rgba(${112 + shade}, ${76 + shade * 0.6}, ${48 + shade * 0.5}, 0.55)`;
    ctx.fillRect(0, y, W, 12);
    ctx.fillStyle = 'rgba(54, 33, 18, 0.45)';
    ctx.fillRect(0, y + 12, W, 3);
    ctx.fillStyle = 'rgba(218, 186, 146, 0.22)';
    ctx.fillRect(0, y + 15, W, 1.5);
  }

  for (let i = 0; i < 320; i++) {
    const px = (((Math.sin(i * 17.1) * 43758.5) % 1) + 1) % 1 * W;
    const py = (((Math.sin(i * 53.7) * 24634.6) % 1) + 1) % 1 * H;
    ctx.fillStyle = i % 2 ? 'rgba(42, 24, 12, 0.16)' : 'rgba(235, 206, 168, 0.12)';
    ctx.fillRect(px, py, 2, 10);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2.2);
  return texture;
}

// Soft velvety dappled diorama foliage micro-texture (blends smoothly with vertex color shading!)
export function createFoliageClusterTexture() {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Neutral soft white-tinted leaf stipple base so vertex color gradients shine cleanly without darkening
  ctx.fillStyle = '#e8eee2';
  ctx.fillRect(0, 0, SIZE, SIZE);

  for (let i = 0; i < 1200; i++) {
    const px = (((Math.sin(i * 12.9898 + 0.5) * 43758.5453) % 1) + 1) % 1 * SIZE;
    const py = (((Math.sin(i * 78.233 + 1.7) * 24634.6345) % 1) + 1) % 1 * SIZE;
    const rx = 2.6 + (i % 5) * 1.15;
    const ry = 1.8 + (i % 4) * 0.9;
    const rot = (i * 1.37) % Math.PI;
    const bright = i % 3 === 0 ? 'rgba(255, 255, 244, 0.34)' : i % 3 === 1 ? 'rgba(182, 204, 168, 0.28)' : 'rgba(232, 244, 222, 0.30)';
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.fillStyle = bright;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

// Soft feathered bubbly V-wake seafoam texture for cruising boats & kayaks
export function createBoatWakeTexture() {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // Wake flows from right (stern x=W) tapering softly outward & fading toward left (x=0)
  const cy = H * 0.5;
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(W, cy, 8, cy + side * 44);
    grad.addColorStop(0, 'rgba(240, 252, 255, 0.78)');
    grad.addColorStop(0.45, 'rgba(215, 246, 255, 0.42)');
    grad.addColorStop(1, 'rgba(215, 246, 255, 0)');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';

    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(W - 6, cy + side * 8);
    ctx.quadraticCurveTo(W * 0.52, cy + side * 26, 12, cy + side * 48);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(W - 10, cy + side * 5);
    ctx.quadraticCurveTo(W * 0.58, cy + side * 16, 28, cy + side * 30);
    ctx.stroke();
  }

  // Soft frothy center propeller wash fading cleanly toward tail
  const washGrad = ctx.createLinearGradient(W, cy, 36, cy);
  washGrad.addColorStop(0, 'rgba(240, 252, 255, 0.52)');
  washGrad.addColorStop(0.55, 'rgba(215, 246, 255, 0.2)');
  washGrad.addColorStop(1, 'rgba(215, 246, 255, 0)');
  ctx.fillStyle = washGrad;
  ctx.beginPath();
  ctx.moveTo(W - 4, cy - 10);
  ctx.lineTo(28, cy - 26);
  ctx.lineTo(28, cy + 26);
  ctx.lineTo(W - 4, cy + 10);
  ctx.closePath();
  ctx.fill();

  // Tiny bubbly seafoam speckles
  for (let i = 0; i < 65; i++) {
    const t = ((i * 37) % 100) / 100;
    const x = W - 12 - t * (W - 36);
    const spread = 10 + t * 34;
    const y = cy + ((((Math.sin(i * 19.7) * 43758.5) % 1) + 1) % 1 * 2 - 1) * spread;
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - t) * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Smooth organic spotted Holstein dairy cow coat texture (creamy milk-white with curved charcoal patches!)
export function createHolsteinCoatTexture(variant = 0) {
  const W = 256;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Warm creamy milk-white coat base
  const coatGrad = ctx.createLinearGradient(0, 0, 0, H);
  coatGrad.addColorStop(0, '#ffffff');
  coatGrad.addColorStop(0.65, '#f7f3ea');
  coatGrad.addColorStop(1, '#eae3d6');
  ctx.fillStyle = coatGrad;
  ctx.fillRect(0, 0, W, H);

  // Curated organic rounded blob spots (different pattern per variant so cows look natural & unique!)
  const patchSets = [
    [
      [58, 92, 42, 30, 0.35],
      [152, 134, 48, 34, -0.42],
      [212, 74, 34, 28, 0.6],
      [96, 188, 36, 26, -0.2],
      [24, 168, 28, 24, 0.5],
    ],
    [
      [78, 72, 46, 32, -0.3],
      [178, 108, 42, 36, 0.45],
      [118, 164, 44, 28, 0.18],
      [38, 146, 32, 26, -0.5],
      [218, 182, 34, 26, 0.3],
    ],
    [
      [48, 126, 44, 34, 0.22],
      [134, 84, 48, 30, -0.36],
      [204, 148, 42, 32, 0.48],
      [104, 198, 34, 24, -0.15],
      [172, 54, 28, 22, 0.25],
    ],
  ];
  const patches = patchSets[variant % patchSets.length];

  ctx.fillStyle = '#1f252e';
  patches.forEach(([cx, cy, rx, ry, rot]) => {
    // Draw compound overlapping smooth ellipses so every Holstein spot has natural wavy organic edges!
    const drawBlob = (ox, oy, sx, sy, rAngle) => {
      ctx.save();
      ctx.translate(cx + ox, cy + oy);
      ctx.rotate(rot + rAngle);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * sx, ry * sy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawBlob(0, 0, 1.0, 1.0, 0);
    drawBlob(rx * 0.38, -ry * 0.22, 0.62, 0.58, 0.4);
    drawBlob(-rx * 0.34, ry * 0.26, 0.56, 0.64, -0.35);
    // Tile wrap across horizontal seam
    if (cx + rx > W - 8) drawBlob(-W, 0, 1.0, 1.0, 0);
    if (cx - rx < 8) drawBlob(W, 0, 1.0, 1.0, 0);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Seamless vertically-scrolling silky aqua & white foaming waterfall cascade texture (feathered edges!)
export function createWaterfallStreamTexture(foamHeavy = false) {
  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // Base translucent rushing aqua veil tapering softly to transparent on left & right edges
  const baseGrad = ctx.createLinearGradient(0, 0, W, 0);
  if (foamHeavy) {
    baseGrad.addColorStop(0, 'rgba(224, 247, 255, 0)');
    baseGrad.addColorStop(0.18, 'rgba(224, 247, 255, 0.22)');
    baseGrad.addColorStop(0.5, 'rgba(240, 252, 255, 0.34)');
    baseGrad.addColorStop(0.82, 'rgba(224, 247, 255, 0.22)');
    baseGrad.addColorStop(1, 'rgba(224, 247, 255, 0)');
  } else {
    baseGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    baseGrad.addColorStop(0.14, 'rgba(56, 189, 248, 0.58)');
    baseGrad.addColorStop(0.32, 'rgba(125, 226, 252, 0.84)');
    baseGrad.addColorStop(0.5, 'rgba(186, 242, 255, 0.90)');
    baseGrad.addColorStop(0.68, 'rgba(125, 226, 252, 0.84)');
    baseGrad.addColorStop(0.86, 'rgba(56, 189, 248, 0.58)');
    baseGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Seamless vertical silk threads & frothy white rushing water ribbons (wrapped mod H so zero seam!)
  const strandCount = foamHeavy ? 52 : 44;
  for (let i = 0; i < strandCount; i++) {
    const u = 0.12 + (((Math.sin(i * 19.31 + (foamHeavy ? 3.7 : 0.9)) * 43758.5) % 1 + 1) % 1) * 0.76;
    const x = u * W;
    const edgeFade = Math.sin(((u - 0.08) / 0.84) * Math.PI);
    const yStart = (((Math.sin(i * 73.17 + 1.2) * 24634.6) % 1 + 1) % 1) * H;
    const len = 70 + (i % 5) * 44;
    const width = foamHeavy ? 3.5 + (i % 4) * 2.4 : 4.5 + (i % 5) * 2.8;
    const alpha = (foamHeavy ? 0.52 : 0.44) * Math.max(0.2, edgeFade);

    const drawStreak = (sy) => {
      const sg = ctx.createLinearGradient(x, sy, x, sy + len);
      sg.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sg.addColorStop(0.25, `rgba(248, 253, 255, ${alpha})`);
      sg.addColorStop(0.65, `rgba(255, 255, 255, ${alpha * 1.15})`);
      sg.addColorStop(1, 'rgba(240, 250, 255, 0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, sy);
      ctx.quadraticCurveTo(x + Math.sin(i * 2.4) * 5, sy + len * 0.5, x, sy + len);
      ctx.stroke();
    };

    drawStreak(yStart);
    if (yStart + len > H) drawStreak(yStart - H);
  }

  // Sparkling fine water foam droplets wrapped seamlessly
  for (let i = 0; i < 65; i++) {
    const u = 0.15 + (((Math.sin(i * 31.7 + 2.1) * 43758.5) % 1 + 1) % 1) * 0.7;
    const x = u * W;
    const y = (((Math.sin(i * 91.3) * 24634.6) % 1 + 1) % 1) * H;
    const r = 1.6 + (i % 3) * 1.4;
    ctx.fillStyle = `rgba(255, 255, 255, ${foamHeavy ? 0.65 : 0.45})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Soft feathered circular water ripple ring texture (replaces sharp geometric rings!)
export function createSoftRippleTexture() {
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);

  const c = SIZE / 2;
  const g = ctx.createRadialGradient(c, c, SIZE * 0.22, c, c, SIZE * 0.49);
  g.addColorStop(0, 'rgba(240, 252, 255, 0)');
  g.addColorStop(0.55, 'rgba(240, 252, 255, 0.08)');
  g.addColorStop(0.76, 'rgba(255, 255, 255, 0.72)');
  g.addColorStop(0.88, 'rgba(224, 248, 255, 0.32)');
  g.addColorStop(1, 'rgba(224, 248, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Hand-painted seamless scalloped roof shingle / wood-shake texture for miniature cottages & stables
export function createRoofShingleTexture(baseHex = '#b572ac', darkHex = '#83477c', hiHex = '#cf92c7', repeatX = 2.5, repeatY = 2.2) {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const rows = 8;
  const cols = 8;
  const rowH = SIZE / rows;
  const colW = SIZE / cols;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const hash = ((r * 13 + c * 29) % 5 + 5) % 5;

      const tileGrad = ctx.createLinearGradient(x, y, x, y + rowH);
      tileGrad.addColorStop(0, hash === 0 ? hiHex : baseHex);
      tileGrad.addColorStop(0.75, baseHex);
      tileGrad.addColorStop(1, darkHex);
      ctx.fillStyle = tileGrad;

      ctx.beginPath();
      ctx.moveTo(x + 1, y);
      ctx.lineTo(x + colW - 1, y);
      ctx.lineTo(x + colW - 1, y + rowH * 0.68);
      ctx.quadraticCurveTo(x + colW * 0.5, y + rowH * 1.06, x + 1, y + rowH * 0.68);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(20, 10, 24, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 2);
      ctx.lineTo(x + colW - 3, y + 2);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

// Crisp striped miniature fabric awning texture for Shop, Pizza Truck & Beach Kiosk
export function createStripedAwningTexture(colorA = '#f97316', colorB = '#fffbeb', stripes = 8) {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  const sw = SIZE / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * sw, 0, sw + 0.5, SIZE);
  }
  const g = ctx.createLinearGradient(0, 0, 0, SIZE);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Rich furrowed woodland hardwood bark texture for broadleaf canopy trunks & forked limbs
export function createHardwoodBarkTexture() {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, SIZE, 0);
  bg.addColorStop(0, '#5a3921');
  bg.addColorStop(0.35, '#734b2e');
  bg.addColorStop(0.7, '#644026');
  bg.addColorStop(1, '#5a3921');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Seamless undulating vertical bark ridges & deep organic crevices
  for (let i = 0; i < 48; i++) {
    const baseX = (i / 48) * SIZE + Math.sin(i * 7.3) * 3.5;
    const isCrevice = i % 2 === 0;
    ctx.strokeStyle = isCrevice ? 'rgba(34, 19, 10, 0.56)' : 'rgba(156, 114, 76, 0.34)';
    ctx.lineWidth = isCrevice ? 2.4 + (i % 3) * 1.1 : 3.2 + (i % 3) * 1.2;
    ctx.beginPath();
    for (let y = 0; y <= SIZE; y += 16) {
      const wave = Math.sin((y / SIZE) * Math.PI * 2 + i * 0.9) * 3.2;
      const x = baseX + wave;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle horizontal bark knots & warm micro-grain
  for (let k = 0; k < 220; k++) {
    const px = (((Math.sin(k * 19.7) * 43758.5) % 1) + 1) % 1 * SIZE;
    const py = (((Math.sin(k * 47.3) * 24634.6) % 1) + 1) % 1 * SIZE;
    ctx.fillStyle = k % 3 === 0 ? 'rgba(28, 16, 8, 0.24)' : 'rgba(196, 156, 112, 0.16)';
    ctx.fillRect(px, py, 2.2, 11 + (k % 9));
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

// Painterly Ghibli/Pixar alpha-cutout broadleaf foliage cluster (plump overlapping leaves, zero starburst spikes!)
export function createLeafSprayTexture() {
  const SIZE = 512;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);

  const cx = SIZE * 0.5;
  const cy = SIZE * 0.5;
  const rand = (seed) => (((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1;

  // Draws one plump, rounded-oval tropical broadleaf (centered around its midpoint for natural organic clustering!)
  const drawBroadLeaf = (x, y, angle, rx, ry, baseHex, midHex, tipHex) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Subtle soft ambient occlusion shadow under each leaf so layers read with rich 3D depth
    ctx.fillStyle = 'rgba(22, 38, 18, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.92, 3);
    ctx.bezierCurveTo(-rx * 0.35, -ry * 1.15 + 3, rx * 0.45, -ry * 1.05 + 3, rx * 1.02, 3);
    ctx.bezierCurveTo(rx * 0.45, ry * 1.05 + 3, -rx * 0.35, ry * 1.15 + 3, -rx * 0.92, 3);
    ctx.closePath();
    ctx.fill();

    // Lush plump broadleaf blade (soft rounded belly + gentle botanical point, never a thin needle!)
    const grad = ctx.createLinearGradient(-rx, -ry * 0.3, rx, ry * 0.2);
    grad.addColorStop(0, baseHex);
    grad.addColorStop(0.55, midHex);
    grad.addColorStop(1, tipHex);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(-rx * 0.88, 0);
    ctx.bezierCurveTo(-rx * 0.36, -ry * 1.14, rx * 0.44, -ry * 1.02, rx, 0);
    ctx.bezierCurveTo(rx * 0.44, ry * 1.02, -rx * 0.36, ry * 1.14, -rx * 0.88, 0);
    ctx.closePath();
    ctx.fill();

    // Gentle dark-botanical outline separating overlapping foliage cleanly
    ctx.strokeStyle = 'rgba(26, 48, 22, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Delicate soft central vein
    ctx.strokeStyle = 'rgba(255, 255, 245, 0.26)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.62, 0);
    ctx.quadraticCurveTo(0, -ry * 0.08, rx * 0.72, 0);
    ctx.stroke();

    ctx.restore();
  };

  // Organic multi-subcluster broadleaf cloud (6 natural foliage sub-tufts -> scalloped leafy edge, plush full body!)
  const subClusters = [
    { ox: 0, oy: 0, r: 92, count: 14 },
    { ox: -74, oy: -54, r: 74, count: 10 },
    { ox: 78, oy: -48, r: 72, count: 10 },
    { ox: -78, oy: 56, r: 74, count: 10 },
    { ox: 72, oy: 60, r: 72, count: 10 },
    { ox: 4, oy: -82, r: 66, count: 8 },
    { ox: -6, oy: 82, r: 66, count: 8 },
  ];

  // Pass 1: Shaded lower/back broadleaf layer creating lush scalloped foliage silhouette
  let seq = 1;
  subClusters.forEach((sc, cIdx) => {
    for (let i = 0; i < sc.count; i++) {
      const s = seq++ * 7.3 + cIdx * 11.1;
      const a = (i / sc.count) * Math.PI * 2 + rand(s) * 0.55;
      const d = sc.r * (0.45 + rand(s + 1) * 0.58);
      const lx = cx + sc.ox + Math.cos(a) * d;
      const ly = cy + sc.oy + Math.sin(a) * d;
      // Clamp cleanly inside canvas safety radius so zero leaves ever clip the tile edge!
      const fromC = Math.hypot(lx - cx, ly - cy);
      const scaleIn = fromC > 180 ? 180 / fromC : 1;
      const fx = cx + (lx - cx) * scaleIn;
      const fy = cy + (ly - cy) * scaleIn;
      // Organic relaxed leaf direction (tilted naturally, NOT wheel-spokes!)
      const leafRot = a * 0.45 + (rand(s + 2) - 0.5) * 2.1;
      const rx = 34 + rand(s + 3) * 16;
      const ry = 22 + rand(s + 4) * 10;
      drawBroadLeaf(fx, fy, leafRot, rx, ry, '#88a17d', '#a9c29b', '#c6dcb6');
    }
  });

  // Pass 2: Mid lush overlapping foliage layer knitting sub-clusters into a cohesive leafy spray
  for (let i = 0; i < 34; i++) {
    const s = (i + 90) * 13.7;
    const a = rand(s) * Math.PI * 2;
    const d = Math.sqrt(rand(s + 1)) * 145;
    const fx = cx + Math.cos(a) * d;
    const fy = cy + Math.sin(a) * d;
    const leafRot = (rand(s + 2) - 0.5) * Math.PI * 2;
    const rx = 30 + rand(s + 3) * 15;
    const ry = 20 + rand(s + 4) * 9;
    // Gentle directional brightness from upper-left so clusters read naturally sunlit!
    const topBias = ((cy - fy) / 180 + (cx - fx) / 260) * 0.5 + 0.5;
    const hi = topBias > 0.55;
    drawBroadLeaf(
      fx,
      fy,
      leafRot,
      rx,
      ry,
      hi ? '#acc69d' : '#9ab48c',
      hi ? '#cee3be' : '#bdd4ad',
      hi ? '#e7f6d9' : '#d6e9c6'
    );
  }

  // Pass 3: Soft sunlit top-layer leaves distributed naturally across upper-mid & rim (no bright bullseye center!)
  for (let i = 0; i < 20; i++) {
    const s = (i + 210) * 17.3;
    const a = rand(s) * Math.PI * 2;
    const d = 18 + Math.sqrt(rand(s + 1)) * 124;
    const fx = cx + Math.cos(a) * d;
    const fy = cy + Math.sin(a) * d - 12;
    const leafRot = (rand(s + 2) - 0.5) * Math.PI * 2;
    const rx = 26 + rand(s + 3) * 12;
    const ry = 18 + rand(s + 4) * 8;
    drawBroadLeaf(fx, fy, leafRot, rx, ry, '#bad4a9', '#dcf0cb', '#f2fce6');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Graceful alpha-cutout meadow grass blades & tiny wildflower buds for tree bases (replaces clay root blobs!)
export function createGrassTuftTexture() {
  const W = 256;
  const H = 192;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // 17 gracefully arching slender tropical grass blades sprouting from bottom center (y = H)
  const blades = [
    [-68, 72, -108, 22, 13], [-52, 50, -86, 16, 12], [-40, 26, -68, 12, 13],
    [-26, 36, -54, 14, 11], [-18, 14, -34, 10, 12], [-10, 42, -22, 12, 11],
    [-4, 18, -8, 10, 12], [2, 32, 6, 10, 11], [8, 12, 20, 11, 13],
    [16, 38, 36, 12, 11], [24, 20, 52, 12, 12], [36, 44, 68, 14, 11],
    [46, 26, 84, 14, 12], [58, 52, 102, 18, 11], [70, 74, 112, 22, 11],
    [-30, 62, -62, 16, 10], [30, 60, 62, 16, 10],
  ];

  blades.forEach(([baseOff, tipY, tipOff, halfBase, idxSeed], idx) => {
    const bx = W * 0.5 + baseOff * 0.42;
    const tx = W * 0.5 + tipOff;
    const midX = bx + (tx - bx) * 0.45;
    const midY = H - (H - tipY) * 0.58;

    const grad = ctx.createLinearGradient(bx, H, tx, tipY);
    grad.addColorStop(0, idx % 2 === 0 ? '#1d4f1a' : '#255c1d');
    grad.addColorStop(0.52, idx % 3 === 0 ? '#4e9b2d' : '#3d8627');
    grad.addColorStop(1, idx % 2 === 0 ? '#a3e252' : '#89cf44');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - halfBase * 0.52, H + 2);
    ctx.quadraticCurveTo(midX - halfBase * 0.25, midY, tx, tipY);
    ctx.quadraticCurveTo(midX + halfBase * 0.25, midY + 4, bx + halfBase * 0.52, H + 2);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit edge glint on select taller blades
    if (idxSeed >= 12) {
      ctx.strokeStyle = 'rgba(224, 252, 166, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, H - 8);
      ctx.quadraticCurveTo(midX, midY, tx, tipY + 2);
      ctx.stroke();
    }
  });

  // 3 dainty miniature clover/meadow blossom dots nestled softly among the grass blades
  [
    [W * 0.38, H * 0.52, '#fef08a'],
    [W * 0.60, H * 0.46, '#ffffff'],
    [W * 0.50, H * 0.58, '#fbcfe8'],
  ].forEach(([fx, fy, col]) => {
    ctx.fillStyle = col;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 4.2, fy + Math.sin(a) * 4.2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Photorealistic seamless stratified granite/limestone cliff rock texture (replaces smooth plasticine rock spheres!)
export function createNaturalCliffRockTexture() {
  const SIZE = 512;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const rand = (n) => (((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1;

  // Warm neutral weathered mineral stone base (designed to blend crisply with cliff vertex colors!)
  ctx.fillStyle = '#b4b0a7';
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Horizontal undulating sedimentary limestone & granite rock strata bands
  const strataPalette = ['#9a9790', '#c4bfb4', '#86898c', '#b7ae9e', '#7b8085', '#cbc5b8'];
  const bandCount = 18;
  const bandH = SIZE / bandCount;
  for (let b = 0; b < bandCount; b++) {
    const y0 = b * bandH;
    const col = strataPalette[b % strataPalette.length];
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= SIZE; x += 32) {
      const wave = Math.sin((x / SIZE) * Math.PI * 2 + b * 1.4) * 6 + Math.cos((x / SIZE) * Math.PI * 4 - b) * 3;
      ctx.lineTo(x, y0 + wave);
    }
    ctx.lineTo(SIZE, y0 + bandH + 10);
    ctx.lineTo(0, y0 + bandH + 10);
    ctx.closePath();
    ctx.fill();

    // Crisp horizontal sedimentary bedding crack & sunlit stone lip below each stratum!
    ctx.strokeStyle = 'rgba(28, 30, 34, 0.56)';
    ctx.lineWidth = 2.4 + (b % 3) * 0.9;
    ctx.beginPath();
    for (let x = 0; x <= SIZE; x += 24) {
      const wave = Math.sin((x / SIZE) * Math.PI * 2 + b * 1.4) * 6 + Math.cos((x / SIZE) * Math.PI * 4 - b) * 3;
      if (x === 0) ctx.moveTo(x, y0 + wave);
      else ctx.lineTo(x, y0 + wave);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 245, 236, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= SIZE; x += 24) {
      const wave = Math.sin((x / SIZE) * Math.PI * 2 + b * 1.4) * 6 + Math.cos((x / SIZE) * Math.PI * 4 - b) * 3;
      if (x === 0) ctx.moveTo(x, y0 + wave + 3);
      else ctx.lineTo(x, y0 + wave + 3);
    }
    ctx.stroke();
  }

  // Organic weathered stone fracture fissures & vertical cleft joints between strata
  for (let f = 0; f < 46; f++) {
    const sx = rand(f * 5 + 1) * SIZE;
    const sy = rand(f * 5 + 2) * SIZE;
    const h = 24 + rand(f * 5 + 3) * 62;
    const lean = (rand(f * 5 + 4) - 0.5) * 26;
    ctx.strokeStyle = 'rgba(24, 27, 32, 0.42)';
    ctx.lineWidth = 1.6 + rand(f * 5 + 5) * 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + lean * 0.5 + (rand(f * 9) - 0.5) * 8, sy + h * 0.5);
    ctx.lineTo(sx + lean, sy + h);
    ctx.stroke();
  }

  // Fine tactile granite mineral grain, weathered speckles & subtle stone lichen flecks
  for (let g = 0; g < 2200; g++) {
    const gx = rand(g * 3 + 11) * SIZE;
    const gy = rand(g * 3 + 12) * SIZE;
    const r = 1.1 + rand(g * 3 + 13) * 2.8;
    const kind = g % 7;
    if (kind === 0) ctx.fillStyle = 'rgba(250, 248, 240, 0.24)';
    else if (kind === 1 || kind === 2) ctx.fillStyle = 'rgba(32, 34, 38, 0.22)';
    else if (kind === 3) ctx.fillStyle = 'rgba(138, 122, 98, 0.20)';
    else if (kind === 4) ctx.fillStyle = 'rgba(96, 124, 78, 0.14)';
    else ctx.fillStyle = 'rgba(84, 90, 96, 0.18)';
    ctx.fillRect(gx, gy, r, r * 0.85);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Matching geological strata & fractured limestone bump map for crisp grazing sunlight on cliff ledges
export function createNaturalCliffBumpMap() {
  const SIZE = 512;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const rand = (n) => (((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1;

  ctx.fillStyle = '#888888';
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Horizontal stepped strata ledges (bright protruding stone shelves + dark recessed crevices!)
  const bandCount = 18;
  const bandH = SIZE / bandCount;
  for (let b = 0; b < bandCount; b++) {
    const y0 = b * bandH;
    const luma = 105 + ((b * 37) % 68);
    ctx.fillStyle = `rgb(${luma}, ${luma}, ${luma})`;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= SIZE; x += 32) {
      const wave = Math.sin((x / SIZE) * Math.PI * 2 + b * 1.4) * 6 + Math.cos((x / SIZE) * Math.PI * 4 - b) * 3;
      ctx.lineTo(x, y0 + wave);
    }
    ctx.lineTo(SIZE, y0 + bandH + 10);
    ctx.lineTo(0, y0 + bandH + 10);
    ctx.closePath();
    ctx.fill();

    // Deep recessed bedding fissure line
    ctx.strokeStyle = 'rgb(28, 28, 28)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 0; x <= SIZE; x += 24) {
      const wave = Math.sin((x / SIZE) * Math.PI * 2 + b * 1.4) * 6 + Math.cos((x / SIZE) * Math.PI * 4 - b) * 3;
      if (x === 0) ctx.moveTo(x, y0 + wave);
      else ctx.lineTo(x, y0 + wave);
    }
    ctx.stroke();
  }

  // Vertical fracture cracks
  for (let f = 0; f < 46; f++) {
    const sx = rand(f * 5 + 1) * SIZE;
    const sy = rand(f * 5 + 2) * SIZE;
    const h = 24 + rand(f * 5 + 3) * 62;
    const lean = (rand(f * 5 + 4) - 0.5) * 26;
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + lean * 0.5 + (rand(f * 9) - 0.5) * 8, sy + h * 0.5);
    ctx.lineTo(sx + lean, sy + h);
    ctx.stroke();
  }

  // Matte stone mineral grit
  for (let g = 0; g < 2400; g++) {
    const gx = rand(g * 3 + 11) * SIZE;
    const gy = rand(g * 3 + 12) * SIZE;
    const v = 80 + Math.floor(rand(g * 3 + 13) * 115);
    ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.35)`;
    ctx.fillRect(gx, gy, 2.2, 2.2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Delicate 4-point optical sun-star glint sprite (replaces boxy white octahedron squares on water & chests!)
export function createSunGlintTexture(tintRgba = 'rgba(215, 250, 255, 0.55)') {
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);

  const c = SIZE * 0.5;
  // Soft dreamy radial light aura
  const aura = ctx.createRadialGradient(c, c, 0, c, c, c * 0.82);
  aura.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  aura.addColorStop(0.22, tintRgba);
  aura.addColorStop(0.6, 'rgba(215, 250, 255, 0.08)');
  aura.addColorStop(1, 'rgba(215, 250, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Tapered delicate 4-point cross star rays (horizontal + vertical + subtle diagonal twinkle)
  const drawRay = (angle, len, wid, alpha) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.45, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(1, alpha * 1.15)})`);
    g.addColorStop(0.55, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(0, -wid, len, 0);
    ctx.quadraticCurveTo(0, wid, -len, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawRay(0, c * 0.94, 4.2, 0.92);
  drawRay(Math.PI / 2, c * 0.94, 4.2, 0.92);
  drawRay(Math.PI / 4, c * 0.44, 2.4, 0.45);
  drawRay(-Math.PI / 4, c * 0.44, 2.4, 0.45);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Seamless translucent tropical sunlight caustic shimmer web for calm resort lagoon depth
export function createWaterCausticsTexture() {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(SIZE, SIZE);
  const d = img.data;

  // Periodic multi-wave interference producing soft luminous underwater caustic filaments (100% tileable!)
  for (let y = 0; y < SIZE; y++) {
    const ny = (y / SIZE) * Math.PI * 2;
    for (let x = 0; x < SIZE; x++) {
      const nx = (x / SIZE) * Math.PI * 2;
      const w1 = Math.sin(nx * 3 + Math.sin(ny * 2)) + Math.cos(ny * 3 - Math.cos(nx * 2));
      const w2 = Math.sin(nx * 4 - ny * 2 + 1.1) * Math.cos(ny * 4 + nx * 2 - 0.7);
      const ridge = 1 - Math.min(1, Math.abs(w1 * 0.55 + w2 * 0.75) * 0.72);
      const glow = Math.pow(Math.max(0, ridge), 3.2);
      const idx = (y * SIZE + x) * 4;
      d[idx] = 215;
      d[idx + 1] = 252;
      d[idx + 2] = 255;
      d[idx + 3] = Math.min(255, Math.floor(glow * 145));
    }
  }
  ctx.putImageData(img, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.36, 0.36);
  return texture;
}

// Vibrant Japanese Nishikigoi koi fish dorsal markings (Kohaku / Yamabuki Gold / Sanke Calico)
export function createKoiPatternTexture(variant = 0) {
  const W = 128;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  if (variant === 1) {
    // Yamabuki Ogon (luminous golden koi)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fde047');
    g.addColorStop(0.5, '#f59e0b');
    g.addColorStop(1, '#fbbf24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255, 251, 235, 0.35)';
    for (let y = 14; y < H - 14; y += 16) {
      ctx.beginPath();
      ctx.ellipse(W * 0.5, y, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Pearl-white koi base with vibrant scarlet-orange Kohaku/Sanke saddle spots!
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = variant === 0 ? '#f94f1c' : '#ff5e1a';
    [
      [W * 0.5, H * 0.24, 28, 16, 0.1],
      [W * 0.45, H * 0.56, 34, 20, -0.2],
      [W * 0.56, H * 0.80, 22, 13, 0.25],
    ].forEach(([cx, cy, rx, ry, rot]) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (variant === 2) {
      // Crisp Sanke ink-black accent spots
      ctx.fillStyle = '#1e293b';
      [
        [W * 0.64, H * 0.40, 10, 7],
        [W * 0.36, H * 0.70, 9, 6],
        [W * 0.52, H * 0.62, 7, 5],
      ].forEach(([cx, cy, rx, ry]) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Rich crumbly dark tilled garden soil texture with rake furrows & organic loam flecks
export function createTilledSoilTexture() {
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const rand = (n) => (((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1;

  ctx.fillStyle = '#53351d';
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Subtle horizontal raked garden furrow striations
  for (let y = 0; y < SIZE; y += 8) {
    ctx.fillStyle = (y / 8) % 2 === 0 ? 'rgba(34, 20, 9, 0.32)' : 'rgba(116, 80, 48, 0.22)';
    ctx.fillRect(0, y, SIZE, 4);
  }

  // Organic crumbly dark loam clods, warm humus specks & tiny mineral pebbles
  for (let i = 0; i < 2400; i++) {
    const px = rand(i * 3 + 1) * SIZE;
    const py = rand(i * 3 + 2) * SIZE;
    const r = 1.2 + rand(i * 3 + 3) * 2.8;
    const k = i % 6;
    if (k === 0 || k === 1) ctx.fillStyle = 'rgba(28, 16, 8, 0.44)';
    else if (k === 2 || k === 3) ctx.fillStyle = 'rgba(104, 68, 38, 0.34)';
    else if (k === 4) ctx.fillStyle = 'rgba(148, 108, 68, 0.24)';
    else ctx.fillStyle = 'rgba(180, 152, 118, 0.22)';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.72, rand(i * 5) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

// Transparent nautical sea-chart Cartesian grid (-15..15) floating seamlessly over the open coastal ocean!
// Punches out ISLAND_COAST cleanly so sand uses opaque createBoardFloorTexture and sea uses crisp luminous chart lines.
export function createSeaChartGridTexture(lang = 'ms', maxAnisotropy = 8) {
  const SIZE = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);

  const span = BOARD_HALF_SIZE * 2;
  const toCanvas = (gx, gy) => ({
    cx: ((gx + BOARD_HALF_SIZE) / span) * SIZE,
    cy: ((BOARD_HALF_SIZE - gy) / span) * SIZE,
  });

  // 1. Delicate nautical play-zone boundary frame (-15.42 .. +15.42) — clean maritime chart dashes, NO bulky walls!
  const bTL = toCanvas(-15.42, 15.42);
  const bBR = toCanvas(15.42, -15.42);
  const bW = bBR.cx - bTL.cx;
  const bH = bBR.cy - bTL.cy;
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 249, 255, 0.50)';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(bTL.cx, bTL.cy, bW, bH);
  ctx.setLineDash([]);

  // Crisp bright maritime L-brackets at the 4 corners of the playable coordinate chart
  const cLen = 46;
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  [
    [bTL.cx, bTL.cy, 1, 1],
    [bBR.cx, bTL.cy, -1, 1],
    [bTL.cx, bBR.cy, 1, -1],
    [bBR.cx, bBR.cy, -1, -1],
  ].forEach(([cx, cy, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(cx + sx * cLen, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * cLen);
    ctx.stroke();
  });
  ctx.restore();

  // 2. Delicate diagonal symmetry reference lines (y = x, y = -x) over coastal water
  ctx.save();
  ctx.strokeStyle = 'rgba(220, 248, 255, 0.24)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([12, 12]);
  const d1 = toCanvas(-15, -15);
  const d2 = toCanvas(15, 15);
  ctx.beginPath();
  ctx.moveTo(d1.cx, d1.cy);
  ctx.lineTo(d2.cx, d2.cy);
  ctx.stroke();
  const d3 = toCanvas(-15, 15);
  const d4 = toCanvas(15, -15);
  ctx.beginPath();
  ctx.moveTo(d3.cx, d3.cy);
  ctx.lineTo(d4.cx, d4.cy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. Crisp luminous nautical coordinate grid lines (-15..15)
  ctx.save();
  const topY = toCanvas(0, BOARD_GRID_MAX + 0.42).cy;
  const botY = toCanvas(0, BOARD_GRID_MIN - 0.42).cy;
  const leftX = toCanvas(BOARD_GRID_MIN - 0.42, 0).cx;
  const rightX = toCanvas(BOARD_GRID_MAX + 0.42, 0).cx;

  for (let i = BOARD_GRID_MIN; i <= BOARD_GRID_MAX; i++) {
    if (i === 0) continue;
    const isMajor = i % 5 === 0;
    const vx = toCanvas(i, 0).cx;
    const hy = toCanvas(0, i).cy;
    ctx.strokeStyle = isMajor ? 'rgba(235, 252, 255, 0.54)' : 'rgba(218, 247, 255, 0.30)';
    ctx.lineWidth = isMajor ? 2.6 : 1.7;
    ctx.beginPath();
    ctx.moveTo(vx, topY);
    ctx.lineTo(vx, botY);
    ctx.moveTo(leftX, hy);
    ctx.lineTo(rightX, hy);
    ctx.stroke();
  }

  // Crisp integer intersection dots over coastal sea for effortless coordinate clicking
  ctx.fillStyle = 'rgba(240, 253, 255, 0.64)';
  for (let gx = BOARD_GRID_MIN; gx <= BOARD_GRID_MAX; gx++) {
    for (let gy = BOARD_GRID_MIN; gy <= BOARD_GRID_MAX; gy++) {
      const { cx, cy } = toCanvas(gx, gy);
      ctx.beginPath();
      ctx.arc(cx, cy, gx === 0 || gy === 0 ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Bold maritime X and Y axes extending cleanly across coastal sea + arrowheads + haloed numbers!
  const axisXStart = toCanvas(BOARD_GRID_MIN - 0.42, 0);
  const axisXEnd = toCanvas(BOARD_GRID_MAX + 0.46, 0);
  const axisYTop = toCanvas(0, BOARD_GRID_MAX + 0.46);
  const axisYBot = toCanvas(0, BOARD_GRID_MIN - 0.42);

  ctx.strokeStyle = 'rgba(240, 253, 255, 0.78)';
  ctx.lineWidth = 7.0;
  ctx.beginPath();
  ctx.moveTo(axisXStart.cx, axisXStart.cy);
  ctx.lineTo(axisXEnd.cx, axisXEnd.cy);
  ctx.moveTo(axisYTop.cx, axisYTop.cy);
  ctx.lineTo(axisYBot.cx, axisYBot.cy);
  ctx.stroke();

  ctx.strokeStyle = '#0c2338';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(axisXStart.cx, axisXStart.cy);
  ctx.lineTo(axisXEnd.cx, axisXEnd.cy);
  ctx.moveTo(axisYTop.cx, axisYTop.cy);
  ctx.lineTo(axisYBot.cx, axisYBot.cy);
  ctx.stroke();

  // Crisp arrowheads (+X and +Y)
  ctx.fillStyle = '#0c2338';
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(axisYTop.cx, axisYTop.cy - 10);
  ctx.lineTo(axisYTop.cx - 8, axisYTop.cy + 8);
  ctx.lineTo(axisYTop.cx + 8, axisYTop.cy + 8);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(axisXEnd.cx + 10, axisXEnd.cy);
  ctx.lineTo(axisXEnd.cx - 8, axisXEnd.cy - 8);
  ctx.lineTo(axisXEnd.cx - 8, axisXEnd.cy + 8);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();

  // Crisp axis coordinate labels (-15..15) with bright white-cyan halos for instant readability over water!
  ctx.font = '800 24px "Inter", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = BOARD_GRID_MIN; i <= BOARD_GRID_MAX; i++) {
    if (i === 0) continue;
    const px = toCanvas(i, 0);
    ctx.strokeStyle = '#0c2338';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px.cx, px.cy - 6);
    ctx.lineTo(px.cx, px.cy + 6);
    ctx.stroke();

    const labelX = String(i);
    ctx.lineWidth = 6.0;
    ctx.strokeStyle = 'rgba(236, 254, 255, 0.94)';
    ctx.strokeText(labelX, px.cx, px.cy + 21);
    ctx.fillStyle = '#0c2338';
    ctx.fillText(labelX, px.cx, px.cy + 21);

    const py = toCanvas(0, i);
    ctx.strokeStyle = '#0c2338';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(py.cx - 6, py.cy);
    ctx.lineTo(py.cx + 6, py.cy);
    ctx.stroke();

    const labelY = String(i);
    ctx.lineWidth = 6.0;
    ctx.strokeStyle = 'rgba(236, 254, 255, 0.94)';
    ctx.strokeText(labelY, py.cx - 24, py.cy);
    ctx.fillStyle = '#0c2338';
    ctx.fillText(labelY, py.cx - 24, py.cy);
  }
  ctx.restore();

  // 5. Punch out ISLAND_COAST cleanly so ONLY the surrounding open ocean displays the nautical sea-chart overlay!
  // Uses exact subdivisions = 4 matching islandFloorMesh & oceanHole.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  drawSmoothPoly(ctx, ISLAND_COAST, toCanvas, 4);
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.restore();

  // Keep lang referenced cleanly if needed for future localized compass markings
  void lang;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

// Vast seamless radial South China Sea / tropical coral-reef ocean seabed texture (Radius = 280 world units)
export function createOpenOceanSeabedTexture(maxAnisotropy = 8) {
  const SIZE = 1024;
  const HALF = SIZE * 0.5;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const rand = (n) => (((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1;

  // 1. Rich natural radial ocean depth bathymetry: luminous coral shoal -> emerald teal -> cobalt sapphire -> misty horizon!
  const depthGrad = ctx.createRadialGradient(HALF, HALF, 0, HALF, HALF, HALF);
  depthGrad.addColorStop(0.0, '#6cebe0');   // warm sunlit sandy shallows directly under island
  depthGrad.addColorStop(0.056, '#28cfc5'); // r ~ 15.7: Maldives crystal turquoise reef halo!
  depthGrad.addColorStop(0.075, '#12a3aa'); // r ~ 21: coastal Zon Selamat turquoise
  depthGrad.addColorStop(0.115, '#0b8199'); // r ~ 32: clear emerald-cerulean channel
  depthGrad.addColorStop(0.185, '#0a6592'); // r ~ 52: sunlit open tropical blue
  depthGrad.addColorStop(0.32, '#0c5286');  // r ~ 90: deep sapphire ocean
  depthGrad.addColorStop(0.56, '#1a689b');  // r ~ 157: distant marine horizon blue
  depthGrad.addColorStop(0.82, '#62add3');  // r ~ 230: atmospheric coastal mist blend
  depthGrad.addColorStop(1.0, '#b4e3f6');   // r = 280: exact fog match!
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // 2. Organic shallow coral-reef sandy glow patches hugging the coastline (r = 13..24 world units -> 24..46 px)
  ctx.save();
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + rand(i * 3) * 0.25;
    const radPx = 24 + rand(i * 3 + 1) * 18;
    const px = HALF + Math.cos(a) * radPx;
    const py = HALF + Math.sin(a) * radPx;
    const blobR = 7 + rand(i * 3 + 2) * 11;
    const g = ctx.createRadialGradient(px, py, 1, px, py, blobR);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(130, 248, 236, 0.28)' : 'rgba(56, 224, 214, 0.22)');
    g.addColorStop(1, 'rgba(56, 224, 214, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, blobR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft painterly deep-ocean sunlit current ribbons across the open sea (r = 28..210)
  for (let i = 0; i < 90; i++) {
    const a = rand(i * 7 + 1) * Math.PI * 2;
    const dist = 48 + rand(i * 7 + 2) * 330;
    const px = HALF + Math.cos(a) * dist;
    const py = HALF + Math.sin(a) * dist;
    const rx = 24 + rand(i * 7 + 3) * 62;
    const ry = 10 + rand(i * 7 + 4) * 24;
    const rot = a + Math.PI * 0.5 + (rand(i * 7 + 5) - 0.5) * 0.6;
    const bright = i % 2 === 0;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
    g.addColorStop(0, bright ? 'rgba(92, 206, 234, 0.09)' : 'rgba(6, 48, 86, 0.11)');
    g.addColorStop(1, 'rgba(14, 96, 138, 0)');
    ctx.fillStyle = g;
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

// Sunlit 360-degree seamless tropical sky dome texture with soft horizon mist & dreamy Studio-Ghibli cumulus clouds!
export function createTropicalSkyTexture() {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const rand = (n) => (((Math.sin(n * 91.3 + 217.9) * 43758.5453) % 1) + 1) % 1;

  // Vertical sky dome gradient (y = 0 zenith, y = 0.5 exact horizon matching fog #b4e3f6, y = 1 nadir)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0.0, '#2d8fd8');   // vivid clear tropical azure zenith
  skyGrad.addColorStop(0.18, '#53b1ea');  // bright sunlit coastal blue
  skyGrad.addColorStop(0.35, '#86d0f4');  // warm airy sky blue
  skyGrad.addColorStop(0.465, '#addff5'); // glowing lower sky mist
  skyGrad.addColorStop(0.50, '#b4e3f6');  // EXACT horizon fog color (#b4e3f6) -> zero visible seam!
  skyGrad.addColorStop(0.56, '#7ec2df');  // subtle reflection below horizon
  skyGrad.addColorStop(1.0, '#0d5488');   // deep sea nadir
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle warm golden tropical sun atmospheric bloom in the NW-W sky (matching keyLight direction!)
  const sunX = W * 0.34;
  const sunY = H * 0.33;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, W * 0.22);
  sunGlow.addColorStop(0.0, 'rgba(255, 251, 232, 0.72)');
  sunGlow.addColorStop(0.28, 'rgba(255, 245, 210, 0.30)');
  sunGlow.addColorStop(0.65, 'rgba(255, 242, 204, 0.08)');
  sunGlow.addColorStop(1.0, 'rgba(255, 242, 204, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H * 0.55);

  // Helper to paint a fluffy sunlit tropical cumulus bank wrapped seamlessly across x = 0 / W
  const drawCloudBank = (cx, cy, scaleX, scaleY, alpha) => {
    const puffs = [
      [-0.46, 0.14, 0.32, 0.32],
      [-0.22, -0.04, 0.38, 0.42],
      [0.04, -0.14, 0.44, 0.48],
      [0.30, 0.02, 0.36, 0.38],
      [0.52, 0.16, 0.28, 0.28],
    ];
    [-W, 0, W].forEach((offsetX) => {
      const bx = cx + offsetX;
      if (bx < -scaleX * 2 || bx > W + scaleX * 2) return;
      // Soft cool-blue shaded cloud belly
      puffs.forEach(([px, py, rx, ry]) => {
        const x = bx + px * scaleX;
        const y = cy + (py + 0.14) * scaleY;
        const r = Math.max(rx * scaleX, ry * scaleY);
        const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
        g.addColorStop(0, `rgba(176, 214, 236, ${alpha * 0.45})`);
        g.addColorStop(1, 'rgba(176, 214, 236, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, rx * scaleX, ry * scaleY * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      // Sunlit warm cream-white top billow
      puffs.forEach(([px, py, rx, ry]) => {
        const x = bx + px * scaleX;
        const y = cy + py * scaleY;
        const r = Math.max(rx * scaleX, ry * scaleY);
        const g = ctx.createRadialGradient(x, y - r * 0.16, r * 0.08, x, y, r);
        g.addColorStop(0, `rgba(255, 253, 248, ${alpha})`);
        g.addColorStop(0.55, `rgba(246, 252, 255, ${alpha * 0.65})`);
        g.addColorStop(1, 'rgba(246, 252, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, rx * scaleX, ry * scaleY, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  };

  // Paint 14 tastefully spaced sunlit tropical cloud banks floating gracefully along the upper horizon!
  for (let i = 0; i < 14; i++) {
    const cx = ((i + 0.25 + rand(i * 4 + 1) * 0.5) / 14) * W;
    const cy = H * (0.375 + rand(i * 4 + 2) * 0.075);
    const sx = 46 + rand(i * 4 + 3) * 58;
    const sy = 15 + rand(i * 4 + 4) * 18;
    const alpha = 0.42 + rand(i * 5) * 0.34;
    drawCloudBank(cx, cy, sx, sy, alpha);
  }

  // Soft horizon haze veil so cloud bases dissolve smoothly into the exact fog horizon (#b4e3f6)
  const hazeGrad = ctx.createLinearGradient(0, H * 0.45, 0, H * 0.515);
  hazeGrad.addColorStop(0, 'rgba(180, 227, 246, 0)');
  hazeGrad.addColorStop(0.8, 'rgba(180, 227, 246, 0.92)');
  hazeGrad.addColorStop(1, 'rgba(180, 227, 246, 1)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, H * 0.45, W, H * 0.07);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
