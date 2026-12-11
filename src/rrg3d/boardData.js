// Shared geometry and coordinate definitions for the RRG Pulau Idaman 3D Tabletop Board.
// Coordinate convention:
//   Cartesian (gx, gy) in [-15, 15] x [-15, 15]
//   Three.js world: x = gx, z = -gy, y = elevation above board surface.

export const BOARD_GRID_MIN = -15;
export const BOARD_GRID_MAX = 15;
export const BOARD_HALF_SIZE = 15.65; // slightly beyond -15..15 ticks so border sits neatly outside

// Authentic Pulau Idaman island coastline matching the physical board & reference photo
export const ISLAND_COAST = [
  [-10.4, 12.1],
  [-9.1, 13.4],
  [-7.2, 14.5],
  [-5.1, 14.4],
  [-3.2, 13.6],
  [-1.3, 12.4],
  [-0.2, 13.7],
  [1.2, 14.1],
  [2.3, 13.0],
  [2.4, 11.5],
  [4.5, 12.1],
  [7.2, 12.0],
  [9.6, 11.4],
  [11.4, 11.9],
  [12.5, 10.6],
  [12.9, 8.6],
  [13.8, 6.5],
  [14.8, 4.4],
  [14.4, 2.6],
  [13.6, 0.8],
  [13.4, -1.6],
  [12.7, -3.8],
  [12.8, -6.1],
  [13.9, -8.5],
  [14.4, -10.8],
  [13.7, -12.7],
  [12.0, -14.1],
  [9.8, -14.5],
  [7.2, -14.0],
  [4.4, -13.7],
  [1.8, -12.7],
  [-0.4, -11.6],
  [-2.6, -11.3],
  [-5.2, -11.8],
  [-7.6, -12.6],
  [-10.1, -12.4],
  [-11.8, -11.0],
  [-13.0, -8.9],
  [-13.9, -6.4],
  [-14.1, -4.1],
  [-13.1, -2.0],
  [-13.6, 0.4],
  [-14.2, 2.8],
  [-13.7, 5.2],
  [-12.2, 7.2],
  [-11.3, 9.2],
  [-11.0, 11.0],
];

// Sparkling turquoise lagoon in the northeast quadrant (matching reference photo)
export const LAGOON_POLY = [
  [2.6, 8.9],
  [4.2, 10.2],
  [6.8, 10.6],
  [9.4, 10.1],
  [10.7, 8.7],
  [10.6, 6.7],
  [9.4, 5.3],
  [7.2, 4.8],
  [4.7, 5.2],
  [3.0, 6.5],
  [2.3, 7.8],
];

// Small farm pond in the northwest quadrant
export const FARM_POND_POLY = [
  [-6.8, 4.4],
  [-5.7, 5.0],
  [-4.4, 4.8],
  [-4.2, 3.8],
  [-5.4, 3.3],
  [-6.7, 3.6],
];

export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isOnIsland(gx, gy) {
  return pointInPolygon(gx, gy, ISLAND_COAST);
}

export function isInLagoon(gx, gy) {
  return pointInPolygon(gx, gy, LAGOON_POLY);
}

export function isInFarmPond(gx, gy) {
  return pointInPolygon(gx, gy, FARM_POND_POLY);
}

// Smooth Catmull-Rom closed curve sampler returning [x, y] points
export function sampleClosedCurve(points, subdivisions = 4) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  return out;
}

// Pastel pink village houses in SE quadrant (carefully placed clear of RRG_ITEMS)
export const VILLAGE_HOUSES = [
  { x: 2.7, y: -4.2, rot: 0.04, scale: 1.02 },
  { x: 6.3, y: -3.0, rot: -0.05, scale: 1.0 },
  { x: 9.7, y: -5.8, rot: 0.03, scale: 1.04 },
  { x: 6.3, y: -7.7, rot: -0.02, scale: 1.02 },
  { x: 2.6, y: -8.8, rot: 0.05, scale: 1.0 },
  { x: 9.3, y: -10.8, rot: -0.04, scale: 1.02 },
];

// Curated miniature trees & palms matching the lush framing in the reference photo,
// avoiding all RRG_ITEMS intersections and center volcano.
export const BOARD_TREES = [
  // Coastal coconut palms along beaches
  { x: -4.6, y: 14.0, kind: 'palm', scale: 1.05, rot: 0.4 },
  { x: -3.4, y: 13.4, kind: 'palm', scale: 0.88, rot: 1.6 },
  { x: 2.0, y: 12.8, kind: 'palm', scale: 0.96, rot: 2.2 },
  { x: 11.4, y: 11.2, kind: 'palm', scale: 1.05, rot: -0.6 },
  { x: 13.0, y: 7.4, kind: 'palm', scale: 0.92, rot: 0.8 },
  { x: 14.3, y: 4.5, kind: 'palm', scale: 0.94, rot: 2.5 },
  { x: 13.4, y: -8.8, kind: 'palm', scale: 0.96, rot: 1.1 },
  { x: 13.0, y: -12.0, kind: 'palm', scale: 0.98, rot: -0.9 },
  { x: 6.8, y: -13.1, kind: 'palm', scale: 1.02, rot: 0.3 },
  { x: 1.8, y: -12.2, kind: 'palm', scale: 1.04, rot: 1.9 },
  { x: -12.6, y: -8.4, kind: 'palm', scale: 1.0, rot: -1.2 },
  { x: -13.3, y: -4.2, kind: 'palm', scale: 1.04, rot: 0.5 },
  { x: -12.4, y: 5.8, kind: 'palm', scale: 0.98, rot: 2.8 },
  { x: -11.4, y: 9.6, kind: 'palm', scale: 0.92, rot: -0.4 },

  // Sculpted diorama canopy trees (lush rounded multi-tuft miniatures)
  { x: -8.2, y: 11.5, kind: 'canopy', scale: 1.05, tint: 0 },
  { x: -5.4, y: 11.7, kind: 'canopy', scale: 1.12, tint: 1 },
  { x: -2.4, y: 10.6, kind: 'canopy', scale: 0.92, tint: 2 },
  { x: -10.5, y: 2.4, kind: 'canopy', scale: 1.05, tint: 0 },
  { x: -7.6, y: 2.1, kind: 'canopy', scale: 0.96, tint: 1 },
  { x: -4.8, y: 2.2, kind: 'canopy', scale: 0.95, tint: 2 },
  { x: -3.2, y: 5.5, kind: 'canopy', scale: 0.92, tint: 0 },
  { x: 1.6, y: 5.2, kind: 'canopy', scale: 0.95, tint: 1 },
  { x: 2.2, y: 8.4, kind: 'canopy', scale: 1.0, tint: 0 },
  { x: 12.6, y: 1.6, kind: 'canopy', scale: 1.0, tint: 2 },
  { x: 11.6, y: -2.2, kind: 'canopy', scale: 0.95, tint: 1 },
  { x: 11.7, y: -7.5, kind: 'canopy', scale: 1.04, tint: 0 },
  { x: 11.6, y: -11.2, kind: 'canopy', scale: 1.08, tint: 2 },
  { x: 4.5, y: -12.3, kind: 'canopy', scale: 0.98, tint: 1 },
  { x: 1.0, y: -3.2, kind: 'canopy', scale: 0.88, tint: 0 },
  { x: -11.4, y: -6.4, kind: 'canopy', scale: 0.92, tint: 1 },
];

// Miniature red inflatable rescue boats around the resin ocean perimeter (matching reference photo)
export const RESCUE_RAFTS = [
  { x: -2.4, y: 14.3, rot: 0.25 },
  { x: -1.1, y: 14.0, rot: -0.5 },
  { x: 4.3, y: 13.0, rot: 0.35 },
  { x: 10.1, y: 12.9, rot: -0.8 },
  { x: 13.8, y: 11.2, rot: -0.2 },
  { x: 14.7, y: 1.1, rot: -0.65 },
  { x: 13.9, y: -5.4, rot: 0.85 },
  { x: 9.8, y: -14.8, rot: 0.15 },
  { x: 3.4, y: -14.5, rot: -0.2 },
  { x: 1.2, y: -13.6, rot: 0.18 },
  { x: -5.6, y: -13.2, rot: -0.7 },
  { x: -7.5, y: -12.9, rot: -0.55 },
  { x: -13.5, y: -10.5, rot: -0.35 },
  { x: -14.4, y: -7.8, rot: 0.2 },
  { x: -14.6, y: -2.0, rot: 0.4 },
  { x: -13.1, y: 7.4, rot: 0.22 },
  { x: -12.2, y: 8.3, rot: 0.42 },
];

// Vintage miniature streetlamps scattered cleanly near roads/village/lagoon
export const STREET_LAMPS = [
  { x: 1.2, y: 11.4, rot: 0.3 },
  { x: 12.5, y: 6.4, rot: -1.4 },
  { x: 11.4, y: -4.2, rot: -1.8 },
  { x: 6.6, y: -10.2, rot: 0.6 },
  { x: 0.8, y: -8.6, rot: 2.1 },
];
