// =====================================================================
// SHAPE STUDIO AI 2.0 — Modern Gemini 4 Interactions API + Vector Geometry Engine
// Generates clean, balanced, recognizable Cartesian plane shapes with
// mathematically exact outer vertices (A, B, C...) and isometry-safe interior details.
// =====================================================================

const GEMINI_INTERACTIONS_ENDPOINTS = [
  'https://generativelanguage.googleapis.com/v1/interactions',
  'https://generativelanguage.googleapis.com/v1beta/interactions',
];

// Verified Free-Tier & Paid-Tier current models across separate compute pools (no deprecated 2.5/2.0/1.5 or paid-only neon)
const GEMINI_SHAPE_MODELS = [
  { model: 'gemini-4-hydrogen', thinkingLevel: 'low', useSchema: true },
  { model: 'gemini-3.5-flash-lite', thinkingLevel: 'low', useSchema: true },
  { model: 'gemini-3.1-flash-lite', thinkingLevel: 'low', useSchema: true },
  { model: 'gemma-4-31b-it', thinkingLevel: null, useSchema: true },
  { model: 'gemma-4-26b-a4b-it', thinkingLevel: null, useSchema: true },
];

const SHAPE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      description: 'Short, friendly display name of the generated shape (2-4 words).',
    },
    smooth: {
      type: 'boolean',
      description:
        'True for organic or rounded silhouettes (animals, cars, hearts, butterflies, fruits, clouds, boats). False for crisp geometric or architectural polygons (stars, houses, arrows, diamonds, crowns, robots, hexagons).',
    },
    vertices: {
      type: 'array',
      description:
        '8 to 22 ordered perimeter contour vertices tracing ONE clean, non-self-intersecting closed silhouette in counter-clockwise or clockwise order. Centered around (0, 0), spanning roughly x in [-7, 7] and y in [-6, 7]. Use clean integers or .5 increments.',
      items: {
        type: 'object',
        properties: {
          x: { type: 'number' },
          y: { type: 'number' },
        },
        required: ['x', 'y'],
      },
    },
    details: {
      type: 'array',
      description:
        '0 to 10 interior/accent geometric primitives (wheels, windows, eyes, smiles, doors, stripes, wing spots, jewels) in the EXACT same Cartesian coordinate space so the shape looks unmistakable and artistic.',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['circle', 'polygon', 'polyline'],
          },
          style: {
            type: 'string',
            enum: ['wheel', 'window', 'eye', 'accent', 'cutout', 'detail'],
          },
          cx: { type: 'number' },
          cy: { type: 'number' },
          r: { type: 'number' },
          points: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                x: { type: 'number' },
                y: { type: 'number' },
              },
              required: ['x', 'y'],
            },
          },
        },
        required: ['type', 'style'],
      },
    },
  },
  required: ['name', 'smooth', 'vertices', 'details'],
};

const SYSTEM_INSTRUCTION = `You are a master 2D vector illustrator and geometry teacher designing iconic, clean, instantly recognizable shapes on a Cartesian coordinate plane (x from -8 to 8, y from -8 to 8, +y is UP, +x is RIGHT).

CRITICAL DESIGN RULES:
1. PROPORTION & SILHOUETTE:
   - Center the shape nicely around (0, 0) so its width or height spans 10 to 14 units (never tiny, never clipped outside [-8, 8]).
   - Trace the outer silhouette ("vertices") sequentially in ONE clean closed loop (clockwise or counter-clockwise) with ZERO self-intersecting edges.
   - Use 8 to 20 well-placed vertices using clean integers (or .5 halves ONLY where needed for symmetry or smooth curves).
   - NEVER distort the main body polygon with ugly jagged notches for wheels or eyes! Put round wheels, eyes, windows, doors, smiles, stripes, and wing spots into the "details" array instead!
2. SYMMETRY & CLARITY:
   - If the subject is naturally symmetric (butterfly, cat face, heart, star, rocket, crown, house, owl, flower, airplane), enforce EXACT left-right mirror symmetry: every (x, y) on the right has an exact (-x, y) counterpart on the left!
   - Keep side-profile subjects (car, fish, dinosaur, dolphin, whale, boat, bird) facing gracefully with clear recognizable landmarks (tail, nose/beak, fins/wings, windshield/hood, back).
3. RICH INTERIOR DETAILS ("details"):
   - Add 2 to 8 purposeful, crisp details that make the shape unmistakably charming:
     * Cars/vehicles: round "wheel" circles at the bottom (with clean radius 1.2–1.6), slanted "window" polygons for cabin glass, small "accent" headlights.
     * Animals/characters: round "eye" circles, cute nose/beak "accent" polygon, whiskers/smile "detail" polylines, inner ear/wing "accent" polygons.
     * Buildings/rockets/ships: "window" circles or polygons, doors, roof trims, portholes, sail lines.
     * Geometric shapes (star, hexagon, diamond): internal facet "detail" polylines or inner highlight accents.
4. "smooth" FLAG:
   - Set smooth=true for organic/curved subjects (animals, heart, car, fish, flower, butterfly, fruits, clouds, penguin, whale, dolphin, dinosaur).
   - Set smooth=false for crisp straight-edged subjects (star, house, rocket, arrow, diamond, crown, robot, castle, polygon, airplane).

WORKED EXAMPLES OF EXCELLENCE:
Example 1 ("kereta" / "car"):
{
  "name": "Sports Car",
  "smooth": false,
  "vertices": [
    {"x": -7, "y": -2}, {"x": -7, "y": 0.5}, {"x": -6, "y": 1.5}, {"x": -4, "y": 1.5},
    {"x": -2, "y": 4}, {"x": 2.5, "y": 4}, {"x": 4.5, "y": 1.5}, {"x": 7, "y": 1},
    {"x": 7.5, "y": -0.5}, {"x": 7, "y": -2}
  ],
  "details": [
    {"type": "polygon", "style": "window", "points": [{"x": -3.2, "y": 1.8}, {"x": -1.6, "y": 3.5}, {"x": 0, "y": 3.5}, {"x": 0, "y": 1.8}]},
    {"type": "polygon", "style": "window", "points": [{"x": 0.5, "y": 1.8}, {"x": 0.5, "y": 3.5}, {"x": 2.1, "y": 3.5}, {"x": 3.7, "y": 1.8}]},
    {"type": "circle", "style": "wheel", "cx": -4, "cy": -2, "r": 1.5},
    {"type": "circle", "style": "wheel", "cx": 4, "cy": -2, "r": 1.5},
    {"type": "polygon", "style": "accent", "points": [{"x": 6.4, "y": 0.7}, {"x": 7.2, "y": 0.5}, {"x": 7.2, "y": -0.2}, {"x": 6.4, "y": 0}]}
  ]
}

Example 2 ("kucing" / "cat"):
{
  "name": "Cute Cat",
  "smooth": true,
  "vertices": [
    {"x": 0, "y": 4.5}, {"x": 2.5, "y": 4.5}, {"x": 5, "y": 7}, {"x": 5.5, "y": 3},
    {"x": 6.5, "y": 0}, {"x": 5.5, "y": -3.5}, {"x": 3, "y": -5.5}, {"x": 0, "y": -6},
    {"x": -3, "y": -5.5}, {"x": -5.5, "y": -3.5}, {"x": -6.5, "y": 0}, {"x": -5.5, "y": 3},
    {"x": -5, "y": 7}, {"x": -2.5, "y": 4.5}
  ],
  "details": [
    {"type": "polygon", "style": "accent", "points": [{"x": -4.4, "y": 5.4}, {"x": -4.6, "y": 3.1}, {"x": -2.8, "y": 3.9}]},
    {"type": "polygon", "style": "accent", "points": [{"x": 4.4, "y": 5.4}, {"x": 4.6, "y": 3.1}, {"x": 2.8, "y": 3.9}]},
    {"type": "circle", "style": "eye", "cx": -2.2, "cy": 0.8, "r": 0.8},
    {"type": "circle", "style": "eye", "cx": 2.2, "cy": 0.8, "r": 0.8},
    {"type": "polygon", "style": "accent", "points": [{"x": -0.7, "y": -0.6}, {"x": 0.7, "y": -0.6}, {"x": 0, "y": -1.4}]},
    {"type": "polyline", "style": "detail", "points": [{"x": -1.5, "y": -2.4}, {"x": 0, "y": -1.6}, {"x": 1.5, "y": -2.4}]},
    {"type": "polyline", "style": "detail", "points": [{"x": -3.5, "y": -0.8}, {"x": -7, "y": -0.2}]},
    {"type": "polyline", "style": "detail", "points": [{"x": -3.5, "y": -1.8}, {"x": -7, "y": -2.2}]},
    {"type": "polyline", "style": "detail", "points": [{"x": 3.5, "y": -0.8}, {"x": 7, "y": -0.2}]},
    {"type": "polyline", "style": "detail", "points": [{"x": 3.5, "y": -1.8}, {"x": 7, "y": -2.2}]}
  ]
}`;

// =====================================================================
// CURATED DESIGNER VECTOR SHAPE LIBRARY (Instant Showcase + Rich Fallback)
// =====================================================================
export const QUICK_SHAPE_CHIPS = [
  { id: 'star', ms: 'bintang', en: 'star', labelMs: 'Bintang', labelEn: 'Star' },
  { id: 'car', ms: 'kereta', en: 'car', labelMs: 'Kereta', labelEn: 'Car' },
  { id: 'house', ms: 'rumah', en: 'house', labelMs: 'Rumah', labelEn: 'House' },
  { id: 'butterfly', ms: 'rama-rama', en: 'butterfly', labelMs: 'Rama-rama', labelEn: 'Butterfly' },
  { id: 'rocket', ms: 'roket', en: 'rocket', labelMs: 'Roket', labelEn: 'Rocket' },
  { id: 'cat', ms: 'kucing', en: 'cat', labelMs: 'Kucing', labelEn: 'Cat' },
  { id: 'heart', ms: 'hati', en: 'heart', labelMs: 'Hati', labelEn: 'Heart' },
  { id: 'crown', ms: 'mahkota', en: 'crown', labelMs: 'Mahkota', labelEn: 'Crown' },
  { id: 'arrow', ms: 'anak panah', en: 'arrow', labelMs: 'Anak Panah', labelEn: 'Arrow' },
  { id: 'hexagon', ms: 'heksagon', en: 'hexagon', labelMs: 'Heksagon', labelEn: 'Hexagon' },
];

const buildRegularPolygon = (sides, radius = 7, rotationOffset = Math.PI / 2) =>
  Array.from({ length: sides }, (_, i) => {
    const a = rotationOffset - (i * 2 * Math.PI) / sides;
    return {
      x: Math.round(Math.cos(a) * radius * 2) / 2,
      y: Math.round(Math.sin(a) * radius * 2) / 2,
    };
  });

const CURATED_LIBRARY = [
  {
    id: 'car',
    keys: ['kereta', 'car', 'sedan', 'mobil', 'auto', 'vehicle', 'kenderaan', 'sport car', 'kereta lumba'],
    nameMs: 'Kereta Sport',
    nameEn: 'Sports Car',
    smooth: false,
    vertices: [
      { x: -7, y: -2 },
      { x: -7, y: 0.5 },
      { x: -6, y: 1.5 },
      { x: -4, y: 1.5 },
      { x: -2, y: 4 },
      { x: 2.5, y: 4 },
      { x: 4.5, y: 1.5 },
      { x: 7, y: 1 },
      { x: 7.5, y: -0.5 },
      { x: 7, y: -2 },
    ],
    details: [
      {
        type: 'polygon',
        style: 'window',
        points: [
          { x: -3.2, y: 1.8 },
          { x: -1.6, y: 3.5 },
          { x: 0, y: 3.5 },
          { x: 0, y: 1.8 },
        ],
      },
      {
        type: 'polygon',
        style: 'window',
        points: [
          { x: 0.5, y: 1.8 },
          { x: 0.5, y: 3.5 },
          { x: 2.1, y: 3.5 },
          { x: 3.7, y: 1.8 },
        ],
      },
      { type: 'circle', style: 'wheel', cx: -4, cy: -2, r: 1.55 },
      { type: 'circle', style: 'wheel', cx: 4, cy: -2, r: 1.55 },
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: 6.3, y: 0.7 },
          { x: 7.2, y: 0.5 },
          { x: 7.2, y: -0.2 },
          { x: 6.3, y: 0 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -2.2, y: -0.5 },
          { x: 2.2, y: -0.5 },
        ],
      },
    ],
  },
  {
    id: 'star',
    keys: ['bintang', 'star'],
    nameMs: 'Bintang 5 Bucu',
    nameEn: '5-Point Star',
    smooth: false,
    vertices: [
      { x: 0, y: 7.5 },
      { x: 2, y: 2.5 },
      { x: 7, y: 2.5 },
      { x: 3, y: -1 },
      { x: 4.5, y: -6.5 },
      { x: 0, y: -3 },
      { x: -4.5, y: -6.5 },
      { x: -3, y: -1 },
      { x: -7, y: 2.5 },
      { x: -2, y: 2.5 },
    ],
    details: [
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: 0, y: 4 },
          { x: 1, y: 1.2 },
          { x: 3.8, y: 1.2 },
          { x: 1.5, y: -0.6 },
          { x: 2.4, y: -3.5 },
          { x: 0, y: -1.6 },
          { x: -2.4, y: -3.5 },
          { x: -1.5, y: -0.6 },
          { x: -3.8, y: 1.2 },
          { x: -1, y: 1.2 },
        ],
      },
    ],
  },
  {
    id: 'house',
    keys: ['rumah', 'house', 'home', 'banglo', 'cottage'],
    nameMs: 'Rumah Idaman',
    nameEn: 'Cozy House',
    smooth: false,
    vertices: [
      { x: -6, y: -6 },
      { x: -6, y: 1 },
      { x: -7.5, y: 1 },
      { x: 0, y: 7.5 },
      { x: 3, y: 5 },
      { x: 3, y: 7 },
      { x: 4.5, y: 7 },
      { x: 4.5, y: 3.5 },
      { x: 7.5, y: 1 },
      { x: 6, y: 1 },
      { x: 6, y: -6 },
    ],
    details: [
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: -1.5, y: -6 },
          { x: -1.5, y: -1.5 },
          { x: 1.5, y: -1.5 },
          { x: 1.5, y: -6 },
        ],
      },
      {
        type: 'polygon',
        style: 'window',
        points: [
          { x: -4.8, y: -3 },
          { x: -4.8, y: -0.5 },
          { x: -2.5, y: -0.5 },
          { x: -2.5, y: -3 },
        ],
      },
      {
        type: 'polygon',
        style: 'window',
        points: [
          { x: 2.5, y: -3 },
          { x: 2.5, y: -0.5 },
          { x: 4.8, y: -0.5 },
          { x: 4.8, y: -3 },
        ],
      },
      { type: 'circle', style: 'window', cx: 0, cy: 3.5, r: 1.1 },
      { type: 'circle', style: 'eye', cx: 0.8, cy: -3.8, r: 0.25 },
    ],
  },
  {
    id: 'butterfly',
    keys: ['rama-rama', 'rama', 'butterfly', 'kupu'],
    nameMs: 'Rama-rama',
    nameEn: 'Butterfly',
    smooth: true,
    vertices: [
      { x: 0, y: 3 },
      { x: 1.5, y: 5.5 },
      { x: 5.5, y: 6.5 },
      { x: 7.5, y: 3.5 },
      { x: 6, y: 0.5 },
      { x: 3.5, y: -0.5 },
      { x: 6, y: -3 },
      { x: 4.5, y: -6.5 },
      { x: 1.5, y: -5 },
      { x: 0, y: -4 },
      { x: -1.5, y: -5 },
      { x: -4.5, y: -6.5 },
      { x: -6, y: -3 },
      { x: -3.5, y: -0.5 },
      { x: -6, y: 0.5 },
      { x: -7.5, y: 3.5 },
      { x: -5.5, y: 6.5 },
      { x: -1.5, y: 5.5 },
    ],
    details: [
      { type: 'circle', style: 'window', cx: -4.5, cy: 3.5, r: 1.3 },
      { type: 'circle', style: 'window', cx: 4.5, cy: 3.5, r: 1.3 },
      { type: 'circle', style: 'accent', cx: -3.6, cy: -3.5, r: 0.9 },
      { type: 'circle', style: 'accent', cx: 3.6, cy: -3.5, r: 0.9 },
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: -0.5, y: 3 },
          { x: 0.5, y: 3 },
          { x: 0.4, y: -4.2 },
          { x: -0.4, y: -4.2 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -0.3, y: 3.2 },
          { x: -1.4, y: 6 },
          { x: -2.2, y: 6.8 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: 0.3, y: 3.2 },
          { x: 1.4, y: 6 },
          { x: 2.2, y: 6.8 },
        ],
      },
    ],
  },
  {
    id: 'rocket',
    keys: ['roket', 'rocket', 'spaceship', 'angkasa'],
    nameMs: 'Roket Angkasa',
    nameEn: 'Space Rocket',
    smooth: false,
    vertices: [
      { x: 0, y: 8 },
      { x: 2.5, y: 4 },
      { x: 2.5, y: -2 },
      { x: 5.5, y: -5.5 },
      { x: 5, y: -7 },
      { x: 2, y: -5 },
      { x: 1.5, y: -6.5 },
      { x: -1.5, y: -6.5 },
      { x: -2, y: -5 },
      { x: -5, y: -7 },
      { x: -5.5, y: -5.5 },
      { x: -2.5, y: -2 },
      { x: -2.5, y: 4 },
    ],
    details: [
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: 0, y: 8 },
          { x: 2.5, y: 4 },
          { x: -2.5, y: 4 },
        ],
      },
      { type: 'circle', style: 'window', cx: 0, cy: 1.5, r: 1.3 },
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: -1.1, y: -6.5 },
          { x: 1.1, y: -6.5 },
          { x: 0, y: -8.5 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -2.5, y: -2.5 },
          { x: 2.5, y: -2.5 },
        ],
      },
    ],
  },
  {
    id: 'cat',
    keys: ['kucing', 'cat', 'kitten', 'kitty', 'meow'],
    nameMs: 'Kucing Comel',
    nameEn: 'Cute Cat',
    smooth: true,
    vertices: [
      { x: 0, y: 4.5 },
      { x: 2.5, y: 4.5 },
      { x: 5, y: 7 },
      { x: 5.5, y: 3 },
      { x: 6.5, y: 0 },
      { x: 5.5, y: -3.5 },
      { x: 3, y: -5.5 },
      { x: 0, y: -6 },
      { x: -3, y: -5.5 },
      { x: -5.5, y: -3.5 },
      { x: -6.5, y: 0 },
      { x: -5.5, y: 3 },
      { x: -5, y: 7 },
      { x: -2.5, y: 4.5 },
    ],
    details: [
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: -4.4, y: 5.4 },
          { x: -4.6, y: 3.1 },
          { x: -2.8, y: 3.9 },
        ],
      },
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: 4.4, y: 5.4 },
          { x: 4.6, y: 3.1 },
          { x: 2.8, y: 3.9 },
        ],
      },
      { type: 'circle', style: 'eye', cx: -2.2, cy: 0.8, r: 0.8 },
      { type: 'circle', style: 'eye', cx: 2.2, cy: 0.8, r: 0.8 },
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: -0.7, y: -0.6 },
          { x: 0.7, y: -0.6 },
          { x: 0, y: -1.4 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -1.5, y: -2.4 },
          { x: 0, y: -1.6 },
          { x: 1.5, y: -2.4 },
        ],
      },
      { type: 'polyline', style: 'detail', points: [{ x: -3.5, y: -0.8 }, { x: -7, y: -0.2 }] },
      { type: 'polyline', style: 'detail', points: [{ x: -3.5, y: -1.8 }, { x: -7, y: -2.2 }] },
      { type: 'polyline', style: 'detail', points: [{ x: 3.5, y: -0.8 }, { x: 7, y: -0.2 }] },
      { type: 'polyline', style: 'detail', points: [{ x: 3.5, y: -1.8 }, { x: 7, y: -2.2 }] },
    ],
  },
  {
    id: 'heart',
    keys: ['hati', 'heart', 'love', 'cinta'],
    nameMs: 'Hati',
    nameEn: 'Heart',
    smooth: true,
    vertices: [
      { x: 0, y: 3.5 },
      { x: 2, y: 6.5 },
      { x: 5.5, y: 6.5 },
      { x: 7.5, y: 3.5 },
      { x: 6.5, y: -0.5 },
      { x: 3.5, y: -4 },
      { x: 0, y: -7 },
      { x: -3.5, y: -4 },
      { x: -6.5, y: -0.5 },
      { x: -7.5, y: 3.5 },
      { x: -5.5, y: 6.5 },
      { x: -2, y: 6.5 },
    ],
    details: [
      {
        type: 'polyline',
        style: 'accent',
        points: [
          { x: -4.8, y: 4.5 },
          { x: -5.6, y: 3.2 },
          { x: -5.4, y: 1.5 },
        ],
      },
    ],
  },
  {
    id: 'crown',
    keys: ['mahkota', 'crown', 'king', 'queen', 'raja'],
    nameMs: 'Mahkota Diraja',
    nameEn: 'Royal Crown',
    smooth: false,
    vertices: [
      { x: -6.5, y: -4.5 },
      { x: -7.5, y: 4 },
      { x: -3.5, y: 0.5 },
      { x: 0, y: 6 },
      { x: 3.5, y: 0.5 },
      { x: 7.5, y: 4 },
      { x: 6.5, y: -4.5 },
    ],
    details: [
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -6.7, y: -2.5 },
          { x: 6.7, y: -2.5 },
        ],
      },
      { type: 'circle', style: 'window', cx: 0, cy: -1, r: 0.9 },
      { type: 'circle', style: 'accent', cx: -3.6, cy: -1, r: 0.65 },
      { type: 'circle', style: 'accent', cx: 3.6, cy: -1, r: 0.65 },
      { type: 'circle', style: 'accent', cx: 0, cy: 6.6, r: 0.55 },
      { type: 'circle', style: 'accent', cx: -7.5, cy: 4.6, r: 0.5 },
      { type: 'circle', style: 'accent', cx: 7.5, cy: 4.6, r: 0.5 },
    ],
  },
  {
    id: 'airplane',
    keys: ['kapal terbang', 'pesawat', 'airplane', 'plane', 'jet', 'terbang'],
    nameMs: 'Kapal Terbang',
    nameEn: 'Airplane',
    smooth: false,
    vertices: [
      { x: 0, y: 8 },
      { x: 1.5, y: 5.5 },
      { x: 1.5, y: 2 },
      { x: 8, y: -1.5 },
      { x: 8, y: -3 },
      { x: 1.5, y: -1.5 },
      { x: 1, y: -5 },
      { x: 3.5, y: -7 },
      { x: 3.5, y: -8 },
      { x: 0.5, y: -7 },
      { x: 0, y: -7.5 },
      { x: -0.5, y: -7 },
      { x: -3.5, y: -8 },
      { x: -3.5, y: -7 },
      { x: -1, y: -5 },
      { x: -1.5, y: -1.5 },
      { x: -8, y: -3 },
      { x: -8, y: -1.5 },
      { x: -1.5, y: 2 },
      { x: -1.5, y: 5.5 },
    ],
    details: [
      {
        type: 'polygon',
        style: 'window',
        points: [
          { x: 0, y: 6.6 },
          { x: 0.9, y: 5.2 },
          { x: -0.9, y: 5.2 },
        ],
      },
      { type: 'polyline', style: 'detail', points: [{ x: 0, y: 4.2 }, { x: 0, y: -5.5 }] },
    ],
  },
  {
    id: 'fish',
    keys: ['ikan', 'fish', 'goldfish'],
    nameMs: 'Ikan Tropika',
    nameEn: 'Tropical Fish',
    smooth: true,
    vertices: [
      { x: -7, y: 0 },
      { x: -4.5, y: 3.5 },
      { x: -0.5, y: 4.5 },
      { x: 2.5, y: 2 },
      { x: 5.5, y: 4.5 },
      { x: 7, y: 3.5 },
      { x: 5.5, y: 0 },
      { x: 7, y: -3.5 },
      { x: 5.5, y: -4.5 },
      { x: 2.5, y: -2 },
      { x: -0.5, y: -4.5 },
      { x: -4.5, y: -3.5 },
    ],
    details: [
      { type: 'circle', style: 'eye', cx: -4, cy: 1, r: 0.65 },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -2, y: 2.2 },
          { x: -1.2, y: 0 },
          { x: -2, y: -2.2 },
        ],
      },
      {
        type: 'polyline',
        style: 'accent',
        points: [
          { x: 0.2, y: 2.8 },
          { x: 0.8, y: 0 },
          { x: 0.2, y: -2.8 },
        ],
      },
    ],
  },
  {
    id: 'arrow',
    keys: ['anak panah', 'panah', 'arrow'],
    nameMs: 'Anak Panah',
    nameEn: 'Arrow',
    smooth: false,
    vertices: [
      { x: -7.5, y: -2 },
      { x: 1, y: -2 },
      { x: 1, y: -5 },
      { x: 8, y: 0 },
      { x: 1, y: 5 },
      { x: 1, y: 2 },
      { x: -7.5, y: 2 },
    ],
    details: [
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -5.5, y: 0 },
          { x: 5, y: 0 },
        ],
      },
    ],
  },
  {
    id: 'hexagon',
    keys: ['hexagon', 'heksagon', 'segi enam'],
    nameMs: 'Heksagon Sekata',
    nameEn: 'Regular Hexagon',
    smooth: false,
    vertices: buildRegularPolygon(6, 7, 0),
    details: [
      { type: 'polygon', style: 'window', points: buildRegularPolygon(6, 3.5, 0) },
    ],
  },
  {
    id: 'pentagon',
    keys: ['pentagon', 'segi lima'],
    nameMs: 'Pentagon Sekata',
    nameEn: 'Regular Pentagon',
    smooth: false,
    vertices: buildRegularPolygon(5, 7, Math.PI / 2),
    details: [
      { type: 'polygon', style: 'window', points: buildRegularPolygon(5, 3.5, Math.PI / 2) },
    ],
  },
  {
    id: 'octagon',
    keys: ['oktagon', 'octagon', 'segi lapan'],
    nameMs: 'Oktagon Sekata',
    nameEn: 'Regular Octagon',
    smooth: false,
    vertices: buildRegularPolygon(8, 7, Math.PI / 8),
    details: [],
  },
  {
    id: 'kite',
    keys: ['layang', 'kite', 'wau'],
    nameMs: 'Layang-layang',
    nameEn: 'Kite',
    smooth: false,
    vertices: [
      { x: 0, y: 7.5 },
      { x: 5, y: 1.5 },
      { x: 0, y: -7.5 },
      { x: -5, y: 1.5 },
    ],
    details: [
      { type: 'polyline', style: 'detail', points: [{ x: 0, y: 7.5 }, { x: 0, y: -7.5 }] },
      { type: 'polyline', style: 'detail', points: [{ x: -5, y: 1.5 }, { x: 5, y: 1.5 }] },
    ],
  },
  {
    id: 'trapezoid',
    keys: ['trapezium', 'trapezoid'],
    nameMs: 'Trapezium',
    nameEn: 'Trapezoid',
    smooth: false,
    vertices: [
      { x: -4, y: 4.5 },
      { x: 4, y: 4.5 },
      { x: 7.5, y: -4.5 },
      { x: -7.5, y: -4.5 },
    ],
    details: [],
  },
  {
    id: 'diamond',
    keys: ['diamond', 'berlian', 'permata', 'gem', 'rombus'],
    nameMs: 'Berlian',
    nameEn: 'Diamond',
    smooth: false,
    vertices: [
      { x: -4, y: 5.5 },
      { x: 4, y: 5.5 },
      { x: 7.5, y: 2 },
      { x: 0, y: -7 },
      { x: -7.5, y: 2 },
    ],
    details: [
      { type: 'polyline', style: 'detail', points: [{ x: -7.5, y: 2 }, { x: 7.5, y: 2 }] },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -4, y: 5.5 },
          { x: -2.5, y: 2 },
          { x: 0, y: -7 },
          { x: 2.5, y: 2 },
          { x: 4, y: 5.5 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -2.5, y: 2 },
          { x: 0, y: 5.5 },
          { x: 2.5, y: 2 },
        ],
      },
    ],
  },
  {
    id: 'boat',
    keys: ['perahu', 'bot', 'boat', 'kapal', 'ship', 'sailboat'],
    nameMs: 'Bot Layar',
    nameEn: 'Sailboat',
    smooth: false,
    vertices: [
      { x: -7, y: -1.5 },
      { x: -0.5, y: -1.5 },
      { x: -0.5, y: 7.5 },
      { x: 6, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: -1.5 },
      { x: 7, y: -1.5 },
      { x: 5, y: -5.5 },
      { x: -5, y: -5.5 },
    ],
    details: [
      {
        type: 'polygon',
        style: 'window',
        points: [
          { x: -0.8, y: 5.5 },
          { x: -0.8, y: -0.5 },
          { x: -5.5, y: -0.5 },
        ],
      },
      { type: 'circle', style: 'window', cx: -2.2, cy: -3.5, r: 0.6 },
      { type: 'circle', style: 'window', cx: 0, cy: -3.5, r: 0.6 },
      { type: 'circle', style: 'window', cx: 2.2, cy: -3.5, r: 0.6 },
    ],
  },
  {
    id: 'tree',
    keys: ['pokok', 'tree', 'pine', 'cemara'],
    nameMs: 'Pokok Cemara',
    nameEn: 'Evergreen Tree',
    smooth: false,
    vertices: [
      { x: 0, y: 8 },
      { x: 4, y: 3.5 },
      { x: 2, y: 3.5 },
      { x: 5.5, y: -0.5 },
      { x: 3, y: -0.5 },
      { x: 6.5, y: -4 },
      { x: 1.5, y: -4 },
      { x: 1.5, y: -7.5 },
      { x: -1.5, y: -7.5 },
      { x: -1.5, y: -4 },
      { x: -6.5, y: -4 },
      { x: -3, y: -0.5 },
      { x: -5.5, y: -0.5 },
      { x: -2, y: 3.5 },
      { x: -4, y: 3.5 },
    ],
    details: [
      { type: 'circle', style: 'accent', cx: 0, cy: 4.5, r: 0.55 },
      { type: 'circle', style: 'accent', cx: -2, cy: 1, r: 0.55 },
      { type: 'circle', style: 'accent', cx: 2, cy: 0.5, r: 0.55 },
      { type: 'circle', style: 'accent', cx: -2.5, cy: -2.5, r: 0.55 },
      { type: 'circle', style: 'accent', cx: 2.2, cy: -2.5, r: 0.55 },
    ],
  },
  {
    id: 'moon',
    keys: ['bulan', 'moon', 'crescent'],
    nameMs: 'Bulan Sabit',
    nameEn: 'Crescent Moon',
    smooth: true,
    vertices: [
      { x: 1, y: 7 },
      { x: 5.5, y: 4.5 },
      { x: 7, y: 0 },
      { x: 5.5, y: -4.5 },
      { x: 1, y: -7 },
      { x: -3.5, y: -6 },
      { x: -1, y: -4 },
      { x: 1.5, y: -2 },
      { x: 2, y: 0 },
      { x: 1.5, y: 2 },
      { x: -1, y: 4 },
      { x: -3.5, y: 6 },
    ],
    details: [
      { type: 'circle', style: 'accent', cx: -4.5, cy: 2, r: 0.65 },
      { type: 'circle', style: 'accent', cx: -2.5, cy: -0.5, r: 0.4 },
    ],
  },
  {
    id: 'flower',
    keys: ['bunga', 'flower', 'rose', 'hibiscus', 'bunga raya'],
    nameMs: 'Bunga Mekar',
    nameEn: 'Blooming Flower',
    smooth: true,
    vertices: Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      const r = i % 2 === 0 ? 7.2 : 3.4;
      return {
        x: Math.round(Math.cos(a) * r * 2) / 2,
        y: Math.round(Math.sin(a) * r * 2) / 2,
      };
    }),
    details: [
      { type: 'circle', style: 'window', cx: 0, cy: 0, r: 2.1 },
      { type: 'circle', style: 'accent', cx: 0, cy: 0, r: 0.8 },
    ],
  },
  {
    id: 'robot',
    keys: ['robot'],
    nameMs: 'Robot Pintar',
    nameEn: 'Friendly Robot',
    smooth: false,
    vertices: [
      { x: -5, y: -6.5 },
      { x: -5, y: 4.5 },
      { x: -0.5, y: 4.5 },
      { x: -0.5, y: 6.5 },
      { x: 0.5, y: 6.5 },
      { x: 0.5, y: 4.5 },
      { x: 5, y: 4.5 },
      { x: 5, y: -6.5 },
    ],
    details: [
      { type: 'circle', style: 'accent', cx: 0, cy: 7.2, r: 0.7 },
      {
        type: 'polygon',
        style: 'window',
        points: [
          { x: -3.6, y: 2.8 },
          { x: 3.6, y: 2.8 },
          { x: 3.6, y: 0.2 },
          { x: -3.6, y: 0.2 },
        ],
      },
      { type: 'circle', style: 'eye', cx: -1.8, cy: 1.5, r: 0.65 },
      { type: 'circle', style: 'eye', cx: 1.8, cy: 1.5, r: 0.65 },
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: -3, y: -2 },
          { x: 3, y: -2 },
          { x: 3, y: -4.8 },
          { x: -3, y: -4.8 },
        ],
      },
    ],
  },
  {
    id: 'owl',
    keys: ['burung hantu', 'owl', 'burung', 'bird'],
    nameMs: 'Burung Hantu',
    nameEn: 'Cute Owl',
    smooth: true,
    vertices: [
      { x: 0, y: 5 },
      { x: 3, y: 7 },
      { x: 4.5, y: 4 },
      { x: 5.5, y: 0 },
      { x: 4.5, y: -4.5 },
      { x: 2, y: -6.5 },
      { x: 0, y: -6.5 },
      { x: -2, y: -6.5 },
      { x: -4.5, y: -4.5 },
      { x: -5.5, y: 0 },
      { x: -4.5, y: 4 },
      { x: -3, y: 7 },
    ],
    details: [
      { type: 'circle', style: 'window', cx: -2, cy: 2.2, r: 1.5 },
      { type: 'circle', style: 'window', cx: 2, cy: 2.2, r: 1.5 },
      { type: 'circle', style: 'eye', cx: -2, cy: 2.2, r: 0.65 },
      { type: 'circle', style: 'eye', cx: 2, cy: 2.2, r: 0.65 },
      {
        type: 'polygon',
        style: 'accent',
        points: [
          { x: -0.7, y: 1.2 },
          { x: 0.7, y: 1.2 },
          { x: 0, y: -0.5 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: -3.5, y: -0.5 },
          { x: -2.2, y: -3.8 },
        ],
      },
      {
        type: 'polyline',
        style: 'detail',
        points: [
          { x: 3.5, y: -0.5 },
          { x: 2.2, y: -3.8 },
        ],
      },
    ],
  },
  {
    id: 'triangle',
    keys: ['segi tiga', 'segitiga', 'triangle'],
    nameMs: 'Segi Tiga',
    nameEn: 'Triangle',
    smooth: false,
    vertices: [
      { x: 0, y: 7 },
      { x: 6.5, y: -5 },
      { x: -6.5, y: -5 },
    ],
    details: [],
  },
  {
    id: 'square',
    keys: ['segi empat sama', 'segi empat', 'square', 'kotak'],
    nameMs: 'Segi Empat Sama',
    nameEn: 'Square',
    smooth: false,
    vertices: [
      { x: -5, y: 5 },
      { x: 5, y: 5 },
      { x: 5, y: -5 },
      { x: -5, y: -5 },
    ],
    details: [],
  },
  {
    id: 'rectangle',
    keys: ['segi panjang', 'segi empat tepat', 'rectangle'],
    nameMs: 'Segi Empat Tepat',
    nameEn: 'Rectangle',
    smooth: false,
    vertices: [
      { x: -7, y: 4 },
      { x: 7, y: 4 },
      { x: 7, y: -4 },
      { x: -7, y: -4 },
    ],
    details: [],
  },
];

// =====================================================================
// GEOMETRY SANITIZER, 2-OPT SELF-INTERSECTION UNTANGLER & SMOOTH SPLINE
// =====================================================================

const snapHalf = (v) => Math.round(v * 2) / 2;

function segmentsProperlyIntersect(a, b, c, d) {
  const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
    ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6));
}

// Removes accidental self-crossing polygon edges via classic 2-opt segment swap
function untanglePolygon(points) {
  const pts = points.map((p) => ({ x: p.x, y: p.y }));
  const n = pts.length;
  if (n < 4) return pts;

  for (let pass = 0; pass < 40; pass++) {
    let swapped = false;
    for (let i = 0; i < n; i++) {
      const iNext = (i + 1) % n;
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const jNext = (j + 1) % n;
        if (segmentsProperlyIntersect(pts[i], pts[iNext], pts[j], pts[jNext])) {
          // Reverse sub-segment [iNext .. j] to uncross edges
          let left = iNext;
          let right = j;
          while (left < right) {
            const tmp = pts[left];
            pts[left] = pts[right];
            pts[right] = tmp;
            left++;
            right--;
          }
          swapped = true;
          break;
        }
      }
      if (swapped) break;
    }
    if (!swapped) break;
  }
  return pts;
}

export function sanitizeAndNormalizeShape(raw, fallbackName = 'AI Shape') {
  const rawVerts = Array.isArray(raw?.vertices) ? raw.vertices : [];
  let verts = rawVerts
    .filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)))
    .map((p) => ({ x: Number(p.x), y: Number(p.y) }));

  // Remove consecutive duplicates & closing duplicate
  verts = verts.filter((p, i, arr) => i === 0 || Math.hypot(p.x - arr[i - 1].x, p.y - arr[i - 1].y) > 0.15);
  if (verts.length > 2 && Math.hypot(verts[0].x - verts[verts.length - 1].x, verts[0].y - verts[verts.length - 1].y) < 0.15) {
    verts.pop();
  }
  if (verts.length < 3) return null;

  // Untangle any self-intersecting edges
  verts = untanglePolygon(verts);

  // Sanitize optional detail primitives before bounding-box normalization
  const rawDetails = Array.isArray(raw?.details) ? raw.details : [];
  const validStyles = new Set(['wheel', 'window', 'eye', 'accent', 'cutout', 'detail']);
  const details = [];

  rawDetails.slice(0, 12).forEach((d) => {
    if (!d || typeof d !== 'object') return;
    const style = validStyles.has(d.style) ? d.style : 'detail';
    if (d.type === 'circle') {
      const cx = Number(d.cx);
      const cy = Number(d.cy);
      const r = Number(d.r);
      if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(r) && r >= 0.15 && r <= 6) {
        details.push({ type: 'circle', style, cx, cy, r });
      }
    } else if ((d.type === 'polygon' || d.type === 'polyline') && Array.isArray(d.points)) {
      const pts = d.points
        .filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)))
        .map((p) => ({ x: Number(p.x), y: Number(p.y) }));
      const minLen = d.type === 'polygon' ? 3 : 2;
      if (pts.length >= minLen) {
        details.push({ type: d.type, style, points: pts });
      }
    }
  });

  // Compute bounding box of vertices so shape sits comfortably centered & well-proportioned inside [-8, 8]
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  verts.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  const width = Math.max(0.5, maxX - minX);
  const height = Math.max(0.5, maxY - minY);
  const maxSpan = Math.max(width, height);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  // Only rescale/recenter if shape is noticeably tiny, oversized, or far off-center
  let scale = 1;
  if (maxSpan > 16.5) scale = 14.5 / maxSpan;
  else if (maxSpan < 7.5) scale = 11.5 / maxSpan;

  const shiftX = Math.abs(cx) > 2.2 || scale !== 1 ? -cx : 0;
  const shiftY = Math.abs(cy) > 2.2 || scale !== 1 ? -cy : 0;

  const mapPt = (p, snapToHalf = true) => {
    const nx = (p.x + shiftX) * scale;
    const ny = (p.y + shiftY) * scale;
    const clampedX = Math.max(-9, Math.min(9, nx));
    const clampedY = Math.max(-9, Math.min(9, ny));
    return snapToHalf
      ? { x: snapHalf(clampedX), y: snapHalf(clampedY) }
      : { x: Math.round(clampedX * 10) / 10, y: Math.round(clampedY * 10) / 10 };
  };

  let normalizedVerts = verts.map((p) => mapPt(p, true));
  normalizedVerts = normalizedVerts.filter(
    (p, i, arr) => i === 0 || p.x !== arr[i - 1].x || p.y !== arr[i - 1].y
  );
  if (
    normalizedVerts.length > 2 &&
    normalizedVerts[0].x === normalizedVerts[normalizedVerts.length - 1].x &&
    normalizedVerts[0].y === normalizedVerts[normalizedVerts.length - 1].y
  ) {
    normalizedVerts.pop();
  }
  if (normalizedVerts.length < 3) return null;

  const normalizedDetails = details.map((d) => {
    if (d.type === 'circle') {
      const center = mapPt({ x: d.cx, y: d.cy }, false);
      return {
        ...d,
        cx: center.x,
        cy: center.y,
        r: Math.max(0.2, Math.min(4.5, Math.round(d.r * scale * 20) / 20)),
      };
    }
    return {
      ...d,
      points: d.points.map((p) => mapPt(p, false)),
    };
  });

  return {
    name: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : fallbackName,
    smooth: Boolean(raw?.smooth),
    vertices: normalizedVerts,
    details: normalizedDetails,
  };
}

// Corner-aware Catmull-Rom closed spline passing EXACTLY through every vertex (100% isometry-invariant!)
export function buildSmoothClosedSvgPath(svgPoints) {
  const n = svgPoints.length;
  if (n === 0) return '';
  if (n < 3) return `M ${svgPoints.map((p) => `${p.x},${p.y}`).join(' L ')} Z`;

  // Compute local corner sharpness at each vertex so pointed tips (ears, wings, tail tips) stay crisp!
  const tensionAt = svgPoints.map((curr, i) => {
    const prev = svgPoints[(i - 1 + n) % n];
    const next = svgPoints[(i + 1) % n];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    // cosAngle = -1 means straight line (180°), +1 means razor spike (0°)
    const cosAngle = (v1x * v2x + v1y * v2y) / (l1 * l2);
    if (cosAngle > 0.35) return 0.02; // sharp pointed tip (< 70°)
    if (cosAngle > 0.05) return 0.08; // semi-crisp corner (~70°-87°)
    return 0.19; // silky organic curve!
  });

  let d = `M ${svgPoints[0].x.toFixed(2)},${svgPoints[0].y.toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = svgPoints[(i - 1 + n) % n];
    const p1 = svgPoints[i];
    const p2 = svgPoints[(i + 1) % n];
    const p3 = svgPoints[(i + 2) % n];
    const t1 = tensionAt[i];
    const t2 = tensionAt[(i + 1) % n];

    const c1x = p1.x + (p2.x - p0.x) * t1;
    const c1y = p1.y + (p2.y - p0.y) * t1;
    const c2x = p2.x - (p3.x - p1.x) * t2;
    const c2y = p2.y - (p3.y - p1.y) * t2;

    d += ` C ${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

// Smart outward vertex normal offset so A, B, C... labels NEVER collide with shape fill or adjacent edges!
export function getOutwardLabelOffset(svgPoints, idx, distance = 15) {
  const n = svgPoints.length;
  if (n < 2) return { dx: 10, dy: -10 };
  const prev = svgPoints[(idx - 1 + n) % n];
  const curr = svgPoints[idx];
  const next = svgPoints[(idx + 1) % n];

  // Centroid fallback vector (always points generally outward on star-like silhouettes)
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i++) {
    cx += svgPoints[i].x;
    cy += svgPoints[i].y;
  }
  cx /= n;
  cy /= n;

  // Bisector of the two edges meeting at curr
  const e1x = prev.x - curr.x;
  const e1y = prev.y - curr.y;
  const l1 = Math.hypot(e1x, e1y) || 1;
  const e2x = next.x - curr.x;
  const e2y = next.y - curr.y;
  const l2 = Math.hypot(e2x, e2y) || 1;

  // Outward guess: opposite of inward edge bisector
  let ox = -(e1x / l1 + e2x / l2);
  let oy = -(e1y / l1 + e2y / l2);
  const oLen = Math.hypot(ox, oy);

  const rx = curr.x - cx;
  const ry = curr.y - cy;
  const rLen = Math.hypot(rx, ry) || 1;

  if (oLen < 0.15) {
    // Collinear edge: use perpendicular aligned away from centroid
    const px = -(e2y / l2);
    const py = e2x / l2;
    const sign = px * rx + py * ry >= 0 ? 1 : -1;
    ox = px * sign;
    oy = py * sign;
  } else {
    ox /= oLen;
    oy /= oLen;
    // On concave corners, blend gently toward radial outward direction if pointing strongly inward
    if (ox * (rx / rLen) + oy * (ry / rLen) < -0.35) {
      ox = rx / rLen;
      oy = ry / rLen;
    }
  }

  return { dx: ox * distance, dy: oy * distance };
}

export function getCuratedShapeById(id, lang = 'ms') {
  const found = CURATED_LIBRARY.find((s) => s.id === id);
  if (!found) return null;
  return {
    name: lang === 'en' ? found.nameEn : found.nameMs,
    smooth: found.smooth,
    vertices: found.vertices.map((p) => ({ ...p })),
    details: found.details.map((d) =>
      d.points ? { ...d, points: d.points.map((p) => ({ ...p })) } : { ...d }
    ),
  };
}

export function getLocalFallbackShape(text, lang = 'ms') {
  const prompt = text.toLowerCase().trim();
  const match = CURATED_LIBRARY.find((shape) =>
    shape.keys.some((key) => prompt.includes(key))
  );
  if (match) {
    return getCuratedShapeById(match.id, lang);
  }

  const sides = Math.min(8, Math.max(3, (prompt.length % 6) + 3));
  const radius = prompt.includes('besar') || prompt.includes('large') ? 7.5 : 6;
  return {
    name: text.trim(),
    smooth: false,
    vertices: buildRegularPolygon(sides, radius, Math.PI / 2),
    details: [],
  };
}

// =====================================================================
// GEMINI 4 INTERACTIONS API SHAPE GENERATOR (Structured JSON Output)
// =====================================================================

function extractInteractionText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      const txt = step.content
        .filter((c) => c?.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text)
        .join('')
        .trim();
      if (txt) return txt;
    }
  }
  // Compatibility check for outputs array
  if (Array.isArray(data?.outputs)) {
    const txt = data.outputs
      .filter((o) => o?.type === 'text' && typeof o.text === 'string')
      .map((o) => o.text)
      .join('')
      .trim();
    if (txt) return txt;
  }
  return '';
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function generateShapeWithGeminiAI(userPrompt, lang = 'ms') {
  const cleanedPrompt = String(userPrompt || '').trim();
  if (!cleanedPrompt) {
    throw new Error(lang === 'en' ? 'Please enter a shape name.' : 'Sila masukkan nama bentuk.');
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error(lang === 'en' ? 'API key is not configured.' : 'API Key belum dikonfigurasi dalam .env.local');
  }

  const inputPrompt = `Design a beautiful, iconic, instantly recognizable Cartesian plane shape for: "${cleanedPrompt}".
Language for "name": ${lang === 'en' ? 'English' : 'Bahasa Melayu'}.
Think carefully about accurate proportions, clean symmetry (if symmetric), crisp non-self-intersecting outer silhouette vertices, and charming interior details (wheels, windows, eyes, fins, stripes, doors, etc.) so students immediately recognize "${cleanedPrompt}" with delight!
Return ONLY valid JSON matching the requested schema (no markdown fences or extra prose).`;

  let lastErr = '';

  for (const spec of GEMINI_SHAPE_MODELS) {
    const payload = {
      model: spec.model,
      store: false,
      system_instruction: SYSTEM_INSTRUCTION,
      input: inputPrompt,
    };
    if (spec.thinkingLevel) {
      payload.generation_config = { thinking_level: spec.thinkingLevel };
    }
    if (spec.useSchema) {
      payload.response_format = {
        type: 'text',
        mime_type: 'application/json',
        schema: SHAPE_RESPONSE_SCHEMA,
      };
    }

    for (const endpoint of GEMINI_INTERACTIONS_ENDPOINTS) {
      let movedToNextModel = false;
      // Retry once on transient HTTP 503 / 500 high-demand spikes before advancing to next model
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 22000);
          let res;
          try {
            res = await fetch(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
              },
              body: JSON.stringify(payload),
              signal: controller.signal,
            });
          } finally {
            clearTimeout(timeoutId);
          }

          if (res.ok) {
            const data = await res.json();
            const rawText = extractInteractionText(data);
            if (!rawText) {
              lastErr = `${spec.model}: empty response`;
              movedToNextModel = true;
              break;
            }
            const stripped = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
            const jsonMatch = stripped.match(/\{[\s\S]*\}/);
            const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : stripped);
            const cleanShape = sanitizeAndNormalizeShape(parsed, cleanedPrompt);
            if (cleanShape && cleanShape.vertices.length >= 3) {
              return { shape: cleanShape, usedModel: spec.model };
            }
            lastErr = `${spec.model}: invalid geometry returned`;
            movedToNextModel = true;
            break;
          }

          const errBody = await res.text().catch(() => '');
          lastErr = `${spec.model} HTTP ${res.status}`;
          console.warn(`Shape Studio AI (${spec.model} @ ${endpoint}) HTTP ${res.status}:`, errBody);

          if ((res.status === 503 || res.status === 500 || res.status === 502 || res.status === 504) && attempt === 0) {
            await sleep(650);
            continue;
          }
          // Try v1beta only if v1 returned 404; otherwise advance directly to next model
          if (res.status !== 404) {
            movedToNextModel = true;
          }
          break;
        } catch (err) {
          lastErr = err?.name === 'AbortError' ? `${spec.model}: timeout` : (err?.message || 'Network error');
          console.warn(`Shape Studio AI (${spec.model}) error:`, err);
          movedToNextModel = true;
          break;
        }
      }
      if (movedToNextModel) break;
    }
  }

  throw new Error(lastErr || (lang === 'en' ? 'All Gemini models failed.' : 'Semua model Gemini tidak memberi respon.'));
}
