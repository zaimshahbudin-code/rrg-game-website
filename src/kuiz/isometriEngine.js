/*
 * Isometri Quiz Studio Engine v2 — Parametric + AI-Driven + Unified Fixed-Frame Layout
 * All 10 Form 2 Isometry challenges share one cohesive visual shell, identical desktop stage height,
 * uniform left-stage / right-controls layout on split activities, smooth transitions, and full
 * parametric rendering powered by Gemini 4 AI + deterministic math verification.
 *
 * Lucide Icons License Notice (ISC / MIT):
 * Copyright (c) 2026 Lucide Icons and Contributors / Copyright (c) 2013-present Cole Bemis
 */

import { generateProceduralQuestion } from './aiQuestionGenerator';

export const QUIZ_ACTIVITIES = [
  {
    number: 1,
    slug: '01-pantulan-origami',
    variant: 'paper',
    titleMs: 'Pantulan Origami',
    titleEn: 'Origami Reflection',
    shortMs: 'Origami',
    shortEn: 'Origami',
    topicMs: 'Pantulan',
    topicEn: 'Reflection',
  },
  {
    number: 2,
    slug: '02-papan-translasi',
    variant: 'drag',
    titleMs: 'Papan Translasi',
    titleEn: 'Translation Board',
    shortMs: 'Translasi',
    shortEn: 'Translate',
    topicMs: 'Translasi',
    topicEn: 'Translation',
  },
  {
    number: 3,
    slug: '03-orbit-satelit',
    variant: 'space',
    titleMs: 'Orbit Satelit',
    titleEn: 'Satellite Orbit',
    shortMs: 'Satelit',
    shortEn: 'Orbit',
    topicMs: 'Putaran',
    topicEn: 'Rotation',
  },
  {
    number: 4,
    slug: '04-motif-songket',
    variant: 'weave',
    titleMs: 'Motif Songket',
    titleEn: 'Songket Motif',
    shortMs: 'Songket',
    shortEn: 'Songket',
    topicMs: 'Simetri Putaran',
    topicEn: 'Rotational Symmetry',
  },
  {
    number: 5,
    slug: '05-kad-vektor',
    variant: 'vector',
    titleMs: 'Kad Vektor',
    titleEn: 'Vector Cards',
    shortMs: 'Vektor',
    shortEn: 'Vector',
    topicMs: 'Vektor Translasi',
    topicEn: 'Translation Vector',
  },
  {
    number: 6,
    slug: '06-bina-pantulan',
    variant: 'plot',
    titleMs: 'Bina Pantulan',
    titleEn: 'Plot Reflection',
    shortMs: 'Plot',
    shortEn: 'Plot',
    topicMs: 'Pantulan',
    topicEn: 'Reflection',
  },
  {
    number: 7,
    slug: '07-galeri-kongruen',
    variant: 'gallery',
    titleMs: 'Galeri Kongruen',
    titleEn: 'Congruence Gallery',
    shortMs: 'Kongruen',
    shortEn: 'Congruent',
    topicMs: 'Kekongruenan',
    topicEn: 'Congruence',
  },
  {
    number: 8,
    slug: '08-jejak-gerakan',
    variant: 'movie',
    titleMs: 'Jejak Gerakan',
    titleEn: 'Motion Trail',
    shortMs: 'Jejak',
    shortEn: 'Motion',
    topicMs: 'Kenal Pasti',
    topicEn: 'Identify',
  },
  {
    number: 9,
    slug: '09-semak-rakan',
    variant: 'review',
    titleMs: 'Semak Rakan',
    titleEn: 'Peer Review',
    shortMs: 'Rakan',
    shortEn: 'Review',
    topicMs: 'Koordinat Imej',
    topicEn: 'Image Coordinates',
  },
  {
    number: 10,
    slug: '10-akuarium-simetri',
    variant: 'sea',
    titleMs: 'Akuarium Simetri',
    titleEn: 'Symmetry Aquarium',
    shortMs: 'Akuarium',
    shortEn: 'Aquarium',
    topicMs: 'Paksi Pantulan',
    topicEn: 'Reflection Axis',
  },
];

const IKON_SVG = {
  lightbulb:
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>',
  sparkles:
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/></svg>',
  'rotate-ccw':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
  'arrow-right':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  'arrow-left':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>',
  'arrow-up':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>',
  'arrow-down':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>',
  minus:
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>',
  'rotate-cw':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>',
  'move-right':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>',
  'flip-horizontal-2':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 7 5 5-5 5V7"/><path d="m21 7-5 5 5 5V7"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/></svg>',
  play:
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>',
  pause:
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/></svg>',
  'chevron-left':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  'chevron-right':
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
};

// Shared SVG micro-primitives
const poly = (p, f, more = '') => `<polygon points="${p}" fill="${f}" ${more}/>`;
const circ = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const line = (x, y, a, b, s = 'currentColor', w = 1, more = '') =>
  `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${s}" stroke-width="${w}" ${more}/>`;
const txt = (x, y, text, size = 15, col = 'currentColor', more = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${col}" ${more}>${text}</text>`;
const group = (tr, body, attr = '') => `<g transform="${tr}" ${attr}>${body}</g>`;
const seq = (n, fun) => Array.from({ length: n }, (_, i) => fun(i)).join('');

// =====================================================================
// PARAMETRIC SVG ARTWORK CATALOGS (100% Asymmetric where needed!)
// =====================================================================

// Q1 · 5 Strongly Asymmetric Origami Artworks (all 4 flip states visually unmistakable)
function getOrigamiArtwork(shapeKey) {
  switch (shapeKey) {
    case 'butterfly':
      // Side-profile resting origami butterfly: tall sweeping wings upper-left, head & curled antennae top-right
      return (
        poly('-12,18 -78,-52 -16,-34 10,8', '#a855f7') +
        poly('-78,-52 -16,-34 -34,-6', '#c084fc') +
        poly('-12,18 -64,-12 -44,32 6,24', '#7e22ce') +
        poly('-64,-12 -44,32 -18,12', '#d8b4fe') +
        poly('-24,14 26,-16 42,6 -2,32', '#f59e0b') +
        poly('-24,14 26,-16 12,14', '#fbbf24') +
        poly('26,-16 58,-28 48,-4 34,2', '#ec4899') +
        poly('26,-16 58,-28 40,-10', '#f472b6') +
        line(52, -24, 72, -46, '#7e22ce', 2.4, 'stroke-linecap="round"') +
        circ(74, -48, 3, '#ec4899') +
        circ(46, -16, 2.2, '#1e1b4b')
      );
    case 'boat':
      // Faceted origami sailboat: high golden sail left, blue jib right, coral flag pointing right, angled bow right
      return (
        poly('-64,14 70,14 44,40 -42,40', '#0284c7') +
        poly('-64,14 4,14 -42,40', '#0369a1') +
        poly('4,14 70,14 44,40', '#38bdf8') +
        poly('-8,-66 -8,8 -62,8', '#f59e0b') +
        poly('-8,-66 -8,8 -28,8', '#fcd34d') +
        poly('0,-44 0,8 48,8', '#e0f2fe') +
        poly('0,-44 0,8 20,8', '#7dd3fc') +
        poly('0,-66 32,-56 0,-47', '#f43f5e')
      );
    case 'plane':
      // Faceted origami jetliner banking right-up: nose top-right, vertical tail fin top-left, crease belly bottom
      return (
        poly('-76,12 80,-34 10,16', '#38bdf8') +
        poly('-76,12 80,-34 -18,-6', '#0ea5e9') +
        poly('-56,2 -72,-48 -24,-8', '#0284c7') +
        poly('-56,2 -72,-48 -42,-10', '#7dd3fc') +
        poly('-18,-6 80,-34 -4,38', '#0369a1') +
        poly('-4,38 10,16 32,26', '#1e40af') +
        poly('10,16 80,-34 42,-2', '#bae6fd')
      );
    case 'fox':
      // Sitting side-profile origami fox: pointed ears & snout top-right, sweeping tail up-left, flat base bottom
      return (
        poly('-74,-22 -48,-46 -22,12 -52,32', '#fb923c') +
        poly('-74,-22 -48,-46 -56,-14', '#fff7ed') +
        poly('-42,36 -18,-10 34,36', '#ea580c') +
        poly('-18,-10 14,14 34,36', '#f97316') +
        poly('-10,-12 28,-54 44,-6 14,14', '#f97316') +
        poly('12,-34 26,-62 36,-32', '#c2410c') +
        poly('28,-54 78,-26 42,-6', '#fb923c') +
        poly('42,-6 78,-26 52,-2', '#ffedd5') +
        circ(76, -26, 3.2, '#1e293b') +
        circ(46, -27, 2.4, '#1e293b')
      );
    case 'bird':
    default:
      return (
        poly('-16,16 -20,-56 15,-16 25,12', '#ffab62') +
        poly('-20,-56 1,-12 -16,16', '#df531e') +
        poly('-90,-6 -22,5 9,18 -26,30', '#fc732f') +
        poly('-90,-6 -26,30 8,31', '#ae381c') +
        poly('-35,9 31,-3 9,41', '#ff9349') +
        poly('-35,9 -6,36 9,41', '#ef551d') +
        poly('-37,13 -65,-63 16,-2', '#ffb270') +
        poly('-65,-63 16,-2 -7,22', '#ff813d') +
        poly('-65,-63 -7,22 -30,10', '#ff9c55') +
        poly('-7,22 16,-2 9,41', '#b8311b') +
        poly('9,41 17,-4 57,-39 42,12', '#eb511a') +
        poly('9,41 57,-39 42,12', '#d23b0e') +
        poly('57,-39 85,-16 49,-22', '#ff9854') +
        poly('49,-22 85,-16 53,-14', '#af3417') +
        circ(59, -27, 2.2, '#682318')
      );
  }
}

// Q4 · 4 Authentic Woven Songket Palettes + Parametric N-Fold Motif Builder
const SONGKET_PALETTES = {
  emerald: {
    bg: '#074440',
    border: '#0b5c56',
    gold: '#e5af51',
    cream: '#ffe1a2',
    main: '#0c6760',
    accent: '#67c0a0',
    jewel: '#e68867',
    deep: '#094442',
  },
  indigo: {
    bg: '#1e1b4b',
    border: '#312e81',
    gold: '#f4c152',
    cream: '#fef3c7',
    main: '#3730a3',
    accent: '#93c5fd',
    jewel: '#f472b6',
    deep: '#1e1b4b',
  },
  crimson: {
    bg: '#4c0d1f',
    border: '#7f1d1d',
    gold: '#f5be4f',
    cream: '#fde68a',
    main: '#881337',
    accent: '#fda4af',
    jewel: '#38bdf8',
    deep: '#3b0716',
  },
  sapphire: {
    bg: '#0c2d48',
    border: '#145374',
    gold: '#f2c14e',
    cream: '#fff1c1',
    main: '#145374',
    accent: '#5eead4',
    jewel: '#fb923c',
    deep: '#082032',
  },
};

function buildSongketMotif(order, paletteKey) {
  const pal = SONGKET_PALETTES[paletteKey] || SONGKET_PALETTES.emerald;
  const diamond = (x, y, r, fill) => poly(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, fill);
  const stepAngle = 360 / order;
  const halfStep = stepAngle / 2;
  const sx = order >= 8 ? 0.56 : order === 6 ? 0.72 : order === 5 ? 0.84 : 1;

  const largePetal = group(
    `scale(${sx} 1)`,
    poly(
      '0,-148 12,-130 12,-120 25,-112 25,-101 38,-91 25,-72 29,-55 0,-32 -29,-55 -25,-72 -38,-91 -25,-101 -25,-112 -12,-120 -12,-130',
      pal.gold
    ) +
      poly('0,-136 10,-114 29,-92 18,-71 21,-60 0,-42 -21,-60 -18,-71 -29,-92 -10,-114', pal.main) +
      diamond(0, -89, 18, pal.cream) +
      diamond(0, -89, 11, pal.jewel) +
      diamond(0, -89, 4.5, pal.deep) +
      diamond(0, -58, 5.5, pal.accent) +
      diamond(0, -120, 4, pal.accent)
  );

  const smallPetal = group(
    `rotate(${halfStep}) scale(${Math.min(1, sx * 0.92)} 1)`,
    poly('0,-106 18,-88 18,-76 27,-66 0,-36 -27,-66 -18,-76 -18,-88', pal.accent) +
      diamond(0, -70, 21, pal.deep) +
      diamond(0, -70, 14, pal.gold) +
      diamond(0, -70, 7, pal.cream) +
      diamond(0, -94, 3.8, pal.deep)
  );

  // Subtle side buds for order <= 4 so classic 2/3/4 motifs look lush
  const sideBeads =
    order <= 4
      ? seq(3, (j) => diamond(42 + j * 9, -106 - j * 9, 3, pal.gold) + diamond(-42 - j * 9, -106 - j * 9, 3, pal.gold))
      : '';

  const innerRing = seq(order, (i) =>
    group(`rotate(${i * stepAngle})`, poly('0,-48 14,-20 0,0 -14,-20', pal.cream) + diamond(0, -25, 7, pal.jewel))
  );

  return (
    seq(order, (i) => group(`rotate(${i * stepAngle})`, largePetal + smallPetal + sideBeads)) +
    innerRing +
    diamond(0, 0, 23, pal.main) +
    diamond(0, 0, 15, pal.gold) +
    diamond(0, 0, 8, pal.cream)
  );
}

// Q5 · 4 Vector Shapes (all anchored at top-left vertex P = (0,0) inside 3x3 cells of 33px)
const VECTOR_SHAPES = {
  L: '0,0 99,0 99,33 33,33 33,99 0,99',
  T: '0,0 99,0 99,33 66,33 66,99 33,99 33,33 0,33',
  step: '0,0 66,0 66,33 99,33 99,66 33,66 33,99 0,99',
  flag: '0,0 99,0 66,33 99,66 33,66 33,99 0,99',
};

// Q8 · 4 Asymmetric Illustrated Subjects for Motion Trail Cinema
function getMotionSubject(subject) {
  switch (subject) {
    case 'rocket':
      return (
        poly('-46,6 -22,-18 28,-18 60,0 28,18 -22,18', '#f8fafc') +
        poly('28,-18 60,0 28,18', '#ef4444') +
        poly('-22,-18 -48,-42 -10,-18', '#f97316') +
        poly('-22,18 -44,32 -12,18', '#38bdf8') +
        poly('-46,-8 -72,0 -46,8', '#facc15') +
        poly('-46,-4 -60,0 -46,4', '#fef08a') +
        circ(10, -2, 8.5, '#0284c7', 'stroke="#93c5fd" stroke-width="2.4"') +
        circ(12, -4, 2.6, '#e0f2fe')
      );
    case 'plane':
      return (
        poly('-56,2 -36,-10 38,-10 64,6 32,14 -44,14', '#e0f2fe') +
        poly('-44,-8 -60,-42 -26,-10', '#0284c7') +
        poly('-44,-8 -60,-42 -42,-12', '#38bdf8') +
        poly('-6,-2 24,-2 8,30 -16,30', '#f97316') +
        poly('28,-10 64,6 32,4', '#38bdf8') +
        circ(22, -1, 3.2, '#0f172a') +
        circ(10, -1, 3.2, '#0f172a') +
        circ(-2, -1, 3.2, '#0f172a')
      );
    case 'fish':
      return (
        poly('-36,0 -66,-26 -58,0 -66,26', '#fb7185') +
        poly('-18,-14 10,-42 30,-16', '#fbbf24') +
        poly('-12,16 4,30 20,18', '#f43f5e') +
        poly('-44,0 2,-26 42,-14 58,0 32,20 0,26', '#38bdf8') +
        poly('-44,0 16,0 0,26', '#0284c7') +
        poly('16,0 42,-14 58,0', '#bae6fd') +
        circ(36, -5, 5, '#0f172a') +
        circ(37.5, -6.5, 1.8, '#ffffff')
      );
    case 'boat':
    default:
      return (
        poly('-56,7 62,7 38,31 -33,31', '#f76750') +
        poly('-56,7 6,7 -33,31', '#d04038') +
        poly('6,7 62,7 38,31', '#ffab62') +
        poly('-5,-64 -5,0 -50,0', '#ffcc77') +
        poly('-5,-64 -5,0 -21,0', '#ffe5a0') +
        poly('1,-42 1,0 40,0', '#e7eaff') +
        poly('1,-42 1,0 18,0', '#93c5e4') +
        poly('1,-64 24,-56 1,-49', '#fd6752')
      );
  }
}

// Q10 · 4 Colorful Geometric Sea Creatures (all facing RIGHT by default)
function getSeaCreature(creature) {
  switch (creature) {
    case 'clownfish':
      return (
        poly('-40,0 -74,-26 -68,0 -74,26', '#fb923c') +
        poly('-20,-16 8,-40 28,-18', '#f97316') +
        poly('-14,16 0,32 18,18', '#ea580c') +
        poly('-48,0 -4,-28 38,-18 58,0 30,22 -4,28', '#ff7b29') +
        poly('-12,-24 2,-26 2,26 -12,24', '#ffffff') +
        poly('16,-22 26,-19 26,20 16,23', '#ffffff') +
        poly('-36,-12 -28,-16 -28,16 -36,12', '#ffffff') +
        circ(38, -4, 5.5, '#11384a') +
        circ(39.5, -5.8, 1.8, '#ffffff')
      );
    case 'angel':
      return (
        poly('-38,0 -74,-22 -64,0 -74,22', '#c084fc') +
        poly('-26,-18 14,-50 24,-12', '#a855f7') +
        poly('-22,18 10,48 22,12', '#7e22ce') +
        poly('-44,0 2,-32 46,-12 58,0 44,14 2,32', '#fef08a') +
        poly('-16,-26 -2,-30 -2,30 -16,26', '#38bdf8') +
        poly('14,-24 24,-20 24,20 14,24', '#0284c7') +
        circ(38, -4, 5.5, '#11384a') +
        circ(39.5, -5.8, 1.8, '#ffffff')
      );
    case 'turtle':
      return (
        poly('-56,2 -72,-6 -66,8', '#34d399') +
        poly('-24,18 -40,36 -16,28', '#10b981') +
        poly('8,16 28,42 2,32', '#34d399') +
        poly('10,-16 32,-38 4,-26', '#10b981') +
        poly('-52,4 -32,-26 8,-28 34,-8 28,18 -24,22', '#059669') +
        poly('-34,-12 -8,-22 14,-10 10,12 -18,14', '#6ee7b7') +
        poly('28,-8 58,-16 66,-2 54,10 26,8', '#34d399') +
        circ(52, -7, 4.5, '#0f172a') +
        circ(53.4, -8.4, 1.5, '#ffffff')
      );
    case 'tropical':
    default:
      return (
        poly('-44,0 -82,-30 -75,0 -82,30', '#ff9475') +
        poly('-44,0 -82,-30 -75,0', '#ffcb76') +
        poly('-24,-17 6,-45 31,-24', '#fb7854') +
        poly('-16,18 -2,36 22,22', '#f06c52') +
        poly('-55,0 0,-32 40,-20 60,0 28,22 0,31', '#ffc65c') +
        poly('-55,0 18,0 0,31', '#ff934f') +
        poly('-55,0 0,-32 18,0', '#ffe18a') +
        poly('0,31 18,0 60,0 28,22', '#ffac5e') +
        poly('18,0 40,-20 60,0', '#ffde98') +
        poly('-28,-11 -4,-4 -3,17', '#ef6949') +
        circ(35, -5, 5.8, '#11384a') +
        circ(36.5, -7, 1.8, '#fff3d7')
      );
  }
}

// Smart outward vertex label offsets for arbitrary triangles so labels never overlap fill
function smartOffsets(coords, scale = 19) {
  const cx = coords.reduce((acc, [x]) => acc + x, 0) / coords.length;
  const cy = coords.reduce((acc, [, y]) => acc + y, 0) / coords.length;
  return coords.map(([x, y]) => {
    const vx = x - cx;
    const vy = -(y - cy); // SVG y points down
    const len = Math.hypot(vx, vy) || 1;
    return [Math.round((vx / len) * scale), Math.round((vy / len) * scale) + 5];
  });
}

// =====================================================================
// MAIN STUDIO ENGINE MOUNT
// =====================================================================

export function mountIsometriQuiz(
  rootEl,
  { lang = 'ms', initialIndex = 0, questions = [], onCheck, onRequestNewQuestion } = {}
) {
  const isEn = lang === 'en';
  const t = (ms, en) => (isEn ? en : ms);
  const slotCleanups = Array(10).fill(null);
  const slotResetters = Array(10).fill(null);
  const activeQuestions = QUIZ_ACTIVITIES.map((act, idx) =>
    questions[idx] || generateProceduralQuestion(act.number, lang)
  );

  rootEl.innerHTML = '';

  const views = QUIZ_ACTIVITIES.map((act, idx) => {
    const sec = document.createElement('section');
    sec.className = act.variant;
    sec.dataset.variant = act.variant;
    sec.dataset.slug = act.slug;
    sec.dataset.number = String(act.number);
    sec.hidden = idx !== initialIndex;
    rootEl.appendChild(sec);
    return sec;
  });

  const $ = (v, q) => v.querySelector(q);
  const all = (v, q) => Array.from(v.querySelectorAll(q));
  const ico = (n) => IKON_SVG[n] || '';
  const tag = (s, c = 'label') => `<span class="${c}">${s}</span>`;
  const fig = (w, h, inside, name, c = '') =>
    `<svg class="board ${c}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name}" viewBox="0 0 ${w} ${h}">${inside}</svg>`;
  const math = `font-family="Georgia,serif" font-style="italic"`;
  const absnum = (n) => String(n).replace('-', '−');
  const plus = (n) => (n > 0 ? '+' + n : absnum(n));
  const tap = (act, label, html, cls = 'bare') =>
    `<button type="button" class="${cls}" aria-label="${label}" data-do="${act}">${html}</button>`;
  const choice = (val, label, html, cls = '') =>
    `<button type="button" class="${cls}" aria-pressed="false" aria-label="${label}" data-value="${val}">${html}</button>`;
  const keyBadge = (i) => `<span class="key">${'ABCD'[i]}</span>`;

  const topBar = (title, sub, num) => {
    const newQBtn = tap(
      'new-ai',
      t('Jana soalan baharu dengan AI', 'Generate a fresh AI question'),
      ico('sparkles') + `<span>${t('Soalan Baru', 'New Q')}</span>`,
      'new-ai-btn'
    );
    const tipBtn = tap(
      'tip',
      t('Lihat petunjuk', 'Show hint'),
      ico('lightbulb') + `<span>${t('Petunjuk', 'Hint')}</span>`,
      'hint-btn'
    );
    return `<header class="topline"><div class="brand row"><span class="q-badge">${String(num).padStart(
      2,
      '0'
    )}</span><span class="brand-title">${title}</span><small>${sub}</small></div><div class="topline-actions">${newQBtn}${tipBtn}</div></header>`;
  };

  const head = (k, title, text) =>
    `<div class="heading">${k ? tag(k) : ''}<h2>${title}</h2>${text ? `<p class="sub">${text}</p>` : ''}</div>`;
  const msgHtml = `<div class="msg" data-status="idle" role="status" aria-live="polite"></div>`;
  const actionsHtml = (label = t('Semak jawapan', 'Check answer')) =>
    `<div class="answer">${tap('reset', t('Mula semula', 'Reset'), ico('rotate-ccw'), 'mini reset-btn')}${tap(
      'check',
      label,
      label + ico('arrow-right'),
      'go'
    )}</div>`;
  const footerBar = (label) => `<footer class="response">${msgHtml}${actionsHtml(label)}</footer>`;
  const legendBar = (a, b) => `<div class="legend"><span><i></i>${a}</span><span><i></i>${b}</span></div>`;
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function point(ev, svg) {
    const p = svg.createSVGPoint();
    p.x = ev.clientX;
    p.y = ev.clientY;
    const ctm = svg.getScreenCTM();
    return ctm ? p.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
  }
  const bounded = (n, a, b) => Math.min(b, Math.max(a, n));

  function motion(v, node, frames, ms = 640) {
    if (!node?.animate || reduced() || v.hidden) return;
    node.getAnimations().forEach((a) => a.cancel());
    node.animate(frames, { duration: ms, easing: 'cubic-bezier(.33,0,.18,1)' });
  }

  function triggerStageEnter(sec) {
    if (!sec || reduced()) return;
    const body = sec.querySelector('.stage-body');
    if (!body) return;
    body.classList.remove('iso-stage-enter');
    // Force reflow cleanly so CSS keyframe replays on every tab switch or AI refresh
    void body.offsetWidth;
    body.classList.add('iso-stage-enter');
  }

  function grid(w, h, g, x0, y0, opacity = 0.13) {
    let s = '';
    for (let x = x0 % g; x <= w; x += g) s += line(x, 0, x, h);
    for (let y = y0 % g; y <= h; y += g) s += line(0, y, w, y);
    return `<g opacity="${opacity}">${s}</g>`;
  }

  function cart(xm, ym, g, step = 1, highlightAxis = null) {
    const w = 2 * (xm + 1) * g;
    const h = 2 * (ym + 1) * g;
    const x = w / 2;
    const y = h / 2;
    const xy = ([a, b]) => [x + a * g, y - b * g];
    let body = grid(w, h, g, x, y, 0.11);
    const xCol = highlightAxis === 'x-axis' ? 'var(--b)' : 'currentColor';
    const yCol = highlightAxis === 'y-axis' ? 'var(--b)' : 'currentColor';
    body +=
      line(9, y, w - 12, y, xCol, highlightAxis === 'x-axis' ? 2.8 : 1.4) +
      line(x, 12, x, h - 9, yCol, highlightAxis === 'y-axis' ? 2.8 : 1.4);
    body +=
      poly(`${w - 17},${y - 4} ${w - 7},${y} ${w - 17},${y + 4}`, xCol) +
      poly(`${x - 4},17 ${x},7 ${x + 4},17`, yCol);
    body += txt(w - 12, y - 11, 'x', 19, xCol, math) + txt(x + 15, 17, 'y', 19, yCol, math);
    body += txt(x - 12, y + 19, 'O', 15, 'currentColor', math);
    for (let i = -xm; i <= xm; i++) if (i && i % step === 0) body += txt(x + i * g, y + 19, absnum(i), 15);
    for (let i = -ym; i <= ym; i++) if (i && i % step === 0) body += txt(x - 16, y - i * g + 5, absnum(i), 15);
    return { w, h, g, x, y, xy, body };
  }

  function polygon(graph, coords, labels, color, offsets, opacity = 0.24) {
    const pts = coords.map(graph.xy);
    return (
      poly(
        pts.map((p) => p.join(',')).join(' '),
        color,
        `fill-opacity="${opacity}" stroke="${color}" stroke-width="3.2" stroke-linejoin="round"`
      ) +
      pts
        .map(
          ([px, py], i) =>
            circ(px, py, 5, color, 'stroke="var(--pane)" stroke-width="1.8"') +
            (labels
              ? txt(
                  px + offsets[i][0],
                  py + offsets[i][1],
                  labels[i],
                  18,
                  color,
                  math + ' font-weight="bold" paint-order="stroke" stroke="var(--pane)" stroke-width="3.2"'
                )
              : '')
        )
        .join('')
    );
  }

  function setupSlot(n, html, cfg) {
    // Dispose any prior listeners/RAFs for this slot
    if (slotCleanups[n]) {
      slotCleanups[n]();
      slotCleanups[n] = null;
    }

    const v = views[n];
    v.innerHTML = `<div class="screen">${html}</div>`;
    const area = $(v, '.msg');
    let sel = null;
    const localCleanups = [];

    const tell = (text, status = 'idle') => {
      area.textContent = text;
      area.dataset.status = status;
    };
    const resetText = () => tell(typeof cfg.idle === 'function' ? cfg.idle() : cfg.idle);
    const pick = (id) => {
      sel = id;
      all(v, '[data-value]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === id)));
      cfg.picked?.(id);
      resetText();
    };
    const doReset = () => {
      cfg.reset?.();
      pick(null);
    };
    slotResetters[n] = doReset;

    const check = () => {
      if (!cfg.check && sel === null) {
        tell(t('Pilih satu jawapan dahulu.', 'Please choose an answer first.'), 'tip');
        return;
      }
      const out = cfg.check ? cfg.check(sel) : sel === cfg.right;
      if (typeof out === 'string') {
        tell(out, 'tip');
        return;
      }
      const prefix = out ? t('Betul! ', 'Correct! ') : t('Cuba lagi. ', 'Try again. ');
      tell(prefix + (out ? cfg.yes : cfg.no), out ? 'ok' : 'no');
      cfg.after?.(out);
      const detail = { id: v.dataset.slug, nombor: n + 1, betul: out };
      v.dispatchEvent(new CustomEvent('isometri:semak', { bubbles: true, detail }));
      onCheck?.(detail);
    };

    const onClick = (ev) => {
      const b = ev.target.closest('button');
      if (!b || b.disabled) return;
      const id = b.dataset.do;
      if (b.dataset.value !== undefined) {
        if (cfg.multi) {
          cfg.multi(b);
          resetText();
        } else {
          pick(b.dataset.value);
        }
        return;
      }
      if (id === 'new-ai') {
        onRequestNewQuestion?.(n + 1);
        return;
      }
      if (id === 'tip') {
        tell(cfg.hint, 'tip');
        cfg.onhint?.();
        return;
      }
      if (id === 'check') {
        check();
        return;
      }
      if (id === 'reset') {
        doReset();
        return;
      }
      cfg.do?.(id);
    };

    v.addEventListener('click', onClick);
    localCleanups.push(() => v.removeEventListener('click', onClick));

    const registerCleanup = (fn) => localCleanups.push(fn);
    slotCleanups[n] = () => {
      localCleanups.forEach((fn) => fn());
    };

    resetText();
    return { v, tell, resetText, pick, registerCleanup };
  }

  // =====================================================================
  // 10 PARAMETRIC ACTIVITY RENDERERS (ALL UNIFIED LAYOUT & HEIGHT!)
  // =====================================================================

  // 01 · PANTULAN ORIGAMI (Split: Left = Visual Stage, Right = Heading + 2×2 Cards)
  function renderQ1(q) {
    const art = getOrigamiArtwork(q.shapeKey);
    const [sx, sy] = q.startScale;
    const isHoriz = q.mirrorAxis === 'horizontal';
    const startTf = `scale(${sx} ${sy})`;
    const optTfs = q.optionScales.map(([a, b]) => `scale(${a} ${b})`);

    const dots = seq(13, (i) => seq(22, (j) => circ(10 + j * 20, 10 + i * 20, 1.1, 'currentColor', 'opacity=".13"')));

    let stageSvg;
    if (isHoriz) {
      stageSvg =
        dots +
        line(24, 140, 416, 140, 'var(--pop)', 2.2, 'stroke-dasharray="6 5"') +
        txt(425, 146, 'm', 20, 'var(--pop)', math) +
        group(`translate(220 74) scale(.76) ${startTf}`, art) +
        group(
          'translate(220 206)',
          circ(0, 0, 32, 'none', 'stroke="var(--pop)" stroke-dasharray="4 5" stroke-width="1.6" opacity=".65"') +
            txt(0, 11, '?', 31, 'var(--pop)', math),
          'data-ghost="1"'
        ) +
        group('translate(220 206) scale(.76)', '', 'data-mirror="1"') +
        txt(56, 78, t('Objek', 'Object'), 15, 'var(--dim)', 'font-weight="700"') +
        txt(56, 210, t('Imej', 'Image'), 15, 'var(--pop)', 'font-weight="700"');
    } else {
      stageSvg =
        dots +
        line(220, 32, 220, 246, 'var(--pop)', 2.2, 'stroke-dasharray="6 5"') +
        txt(220, 22, 'm', 20, 'var(--pop)', math) +
        group(`translate(111 142) scale(.92) ${startTf}`, art) +
        group(
          'translate(329 142)',
          circ(0, -4, 34, 'none', 'stroke="var(--pop)" stroke-dasharray="4 5" stroke-width="1.6" opacity=".65"') +
            txt(0, 7, '?', 32, 'var(--pop)', math),
          'data-ghost="1"'
        ) +
        group('translate(329 142) scale(.92)', '', 'data-mirror="1"') +
        txt(111, 256, t('Objek', 'Object'), 15, 'var(--dim)', 'font-weight="700"') +
        txt(329, 256, t('Imej', 'Image'), 15, 'var(--pop)', 'font-weight="700"');
    }

    const cards = optTfs
      .map((tr, i) =>
        choice(
          'ABCD'[i],
          `${t('Pilihan', 'Choice')} ${'ABCD'[i]}`,
          keyBadge(i) + fig(210, 146, group(`translate(105 75) ${tr} scale(.86)`, art), `Option ${'ABCD'[i]}`),
          'bird'
        )
      )
      .join('');

    const { v } = setupSlot(
      0,
      `${topBar(t('Pantulan Origami', 'Origami Reflection'), t('Pantulan', 'Reflection'), 1)}<article class="stage-body split"><div class="stage-col"><figure class="sheet stage-frame">${fig(
        440,
        274,
        stageSvg,
        t('Objek origami bersebelahan garis pantulan m.', 'Origami object beside mirror line m.')
      )}</figure>${legendBar(t('Objek Asal', 'Original Object'), t('Imej Pantulan', 'Reflected Image'))}</div><div class="panel">${head(
        t('Cabaran 01 · Pantulan', 'Challenge 01 · Reflection'),
        t('Pantulan <em>origami</em>', 'Origami <em>reflection</em>'),
        q.promptHtml
      )}<div class="options">${cards}</div></div></article>${footerBar()}`,
      {
        right: q.right,
        idle: t(
          'Pilih satu kad imej untuk mempratonton pantulannya di sisi cermin m.',
          'Pick an image card to preview its reflection across mirror line m.'
        ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        picked: (id) => {
          $(v, '[data-ghost]').style.display = id ? 'none' : '';
          $(v, '[data-mirror]').innerHTML = id ? group(optTfs['ABCD'.indexOf(id)], art) : '';
        },
        after: (ok) => {
          if (ok) {
            const node = $(v, '[data-mirror]');
            if (isHoriz) {
              motion(v, node, [
                { transform: 'translate(220px,74px) scale(0.76,-0.76)' },
                { transform: 'translate(220px,206px) scale(0.76,0.76)' },
              ]);
            } else {
              motion(v, node, [
                { transform: 'translate(111px,142px) scale(-0.92,0.92)' },
                { transform: 'translate(329px,142px) scale(0.92,0.92)' },
              ]);
            }
          }
        },
      }
    );
  }

  // 02 · PAPAN TRANSLASI (Split: Left = Cartesian Board, Right = Heading + Nudges)
  function renderQ2(q) {
    const g = cart(6, 4, 38, 2);
    const offs = smartOffsets(q.base, 20);
    const triangle = polygon(g, q.base, ['A', 'B', 'C'], 'var(--a)', offs);
    const moving = polygon(g, q.base, ['A′', 'B′', 'C′'], 'var(--b)', offs, 0.34);
    let dx = q.startDx;
    let dy = q.startDy;
    const { minDx, maxDx, minDy, maxDy } = q.bounds;

    const control = (axis, l, ic1, ic2) =>
      `<div class="nudge">${tap(axis + '-', l + ' −', ico(ic1), 'mini')}<div><b data-out="${axis}"></b><small>${l}</small></div>${tap(
        axis + '+',
        l + ' +',
        ico(ic2),
        'mini'
      )}</div>`;

    const { v, resetText } = setupSlot(
      1,
      `${topBar(t('Papan Translasi', 'Translation Board'), t('Translasi', 'Translation'), 2)}<article class="stage-body split"><div class="stage-col"><figure class="diagram">${fig(
        g.w,
        g.h,
        g.body + triangle + group('', moving, 'data-move="true"'),
        t('Segi tiga ABC dan imej yang boleh diseret pada satah Cartes.', 'Triangle ABC and draggable image on Cartesian plane.'),
        'graph'
      )}</figure>${legendBar(t('Objek ABC', 'Object ABC'), t('Imej A′B′C′', 'Image A′B′C′'))}</div><div class="panel">${head(
        t('Cabaran 02 · Translasi', 'Challenge 02 · Translation'),
        t('Alihkan <em>segi tiga</em>', 'Translate the <em>triangle</em>'),
        q.promptHtml
      )}<div class="movebox">${control('x', t('Mengufuk (x)', 'Horizontal (x)'), 'arrow-left', 'arrow-right')}${control(
        'y',
        t('Menegak (y)', 'Vertical (y)'),
        'arrow-down',
        'arrow-up'
      )}</div></div></article>${footerBar(t('Semak kedudukan', 'Check position'))}`,
      {
        idle: () =>
          t(
            `A′ = (${absnum(q.base[0][0] + dx)}, ${absnum(q.base[0][1] + dy)}). Seret imej atau tekan butang anak panah.`,
            `A′ = (${absnum(q.base[0][0] + dx)}, ${absnum(q.base[0][1] + dy)}). Drag the image or use the arrow buttons.`
          ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        check: () => dx === q.targetDx && dy === q.targetDy,
        reset: () => move(q.startDx, q.startDy),
        do: (id) => {
          const d = id[1] === '+' ? 1 : -1;
          move(dx + (id[0] === 'x' ? d : 0), dy + (id[0] === 'y' ? d : 0));
        },
      }
    );

    function move(nx, ny) {
      dx = bounded(nx, minDx, maxDx);
      dy = bounded(ny, minDy, maxDy);
      $(v, '[data-move]').setAttribute('transform', `translate(${g.g * dx} ${-g.g * dy})`);
      for (const [k, val, lo, hi] of [
        ['x', dx, minDx, maxDx],
        ['y', dy, minDy, maxDy],
      ]) {
        $(v, `[data-out="${k}"]`).textContent = plus(val);
        $(v, `[data-do="${k}-"]`).disabled = val === lo;
        $(v, `[data-do="${k}+"]`).disabled = val === hi;
      }
      resetText();
    }

    const svg = $(v, '.graph');
    let start = null;
    svg.onpointerdown = (e) => {
      const p = point(e, svg);
      start = { p, dx, dy };
      svg.setPointerCapture(e.pointerId);
    };
    svg.onpointermove = (e) => {
      if (!start) return;
      const p = point(e, svg);
      move(start.dx + Math.round((p.x - start.p.x) / g.g), start.dy - Math.round((p.y - start.p.y) / g.g));
    };
    svg.onlostpointercapture = svg.onpointercancel = svg.onpointerup = () => {
      start = null;
    };
    move(dx, dy);
  }

  // 03 · ORBIT SATELIT (Split: Left = Cosmos Orbit, Right = Heading + Angle Dial)
  function renderQ3(q) {
    const isCcw = q.direction === 'ccw';
    const sign = isCcw ? -1 : 1;
    const startDeg = q.startDeg;
    const targetSvgDeg = startDeg + sign * q.targetAngle;

    const polar = (deg, r) => [
      Math.round(r * Math.sin((deg * Math.PI) / 180) * 10) / 10,
      Math.round(-r * Math.cos((deg * Math.PI) / 180) * 10) / 10,
    ];

    const [sx, sy] = polar(startDeg, 174);
    const [tx, ty] = polar(targetSvgDeg, 126);
    const [tlx, tly] = polar(targetSvgDeg, 174);

    // Subtle directional guide arc near radius 94 showing CCW or CW
    const arcStart = polar(startDeg, 94);
    const arcEnd = polar(startDeg + sign * 42, 94);
    const dirArc = `<path d="M ${arcStart[0]} ${arcStart[1]} A 94 94 0 0 ${isCcw ? 0 : 1} ${arcEnd[0]} ${arcEnd[1]}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="4 4" opacity=".82"/>${circ(
      arcEnd[0],
      arcEnd[1],
      3.8,
      '#38bdf8'
    )}`;

    const sat =
      seq(2, (j) =>
        group(
          `scale(${j ? 1 : -1} 1)`,
          line(0, 0, 18, 0, '#fbc358', 4) +
            '<rect x="13" y="-10" width="25" height="20" rx="2" fill="#6f9dff" stroke="#b0dfff" stroke-width="1.5"/>' +
            seq(2, (i) => line(21 + i * 9, -10, 21 + i * 9, 10, '#264eaa', 1.5)) +
            line(13, 0, 38, 0, '#264eaa', 1.5)
        )
      ) +
      '<rect x="-10" y="-16" width="20" height="32" rx="4" fill="#f6eabb"/><rect x="-10" y="-8" width="20" height="17" fill="#ff9351"/>' +
      poly('-8,-16 0,-24 8,-16', '#fff4d2') +
      line(0, -21, 0, -28, '#fff4d2', 2) +
      circ(0, -29, 2, '#ff955c') +
      circ(0, 0, 4, '#1d416b');

    const space = seq(96, (i) =>
      circ(
        (i * 137 + 23) % 480,
        (i * i * 29 + i * 13) % 412,
        ((i % 5) + 1) * 0.24,
        '#d5edff',
        `opacity="${0.21 + 0.14 * (i % 5)}"`
      )
    );
    const clipId = `iso-planet-clip-${startDeg}-${q.targetAngle}`;
    const planet =
      circ(0, 0, 56, '#294d80') +
      circ(0, 0, 52, '#83d2f5') +
      `<clipPath id="${clipId}"><circle r="52"/></clipPath><g clip-path="url(#${clipId})"><circle cx="-18" cy="-14" r="62" fill="#4195e8"/>` +
      poly('-52,-49 -19,-54 -6,-39 -17,-23 -11,-13 -27,0 -51,-5 -55,-19', '#64ddbc') +
      poly('12,-50 39,-35 54,-10 28,-5 24,4 4,-13 15,-29', '#6be2c3') +
      poly('-27,4 -3,10 10,26 -8,31 -16,51 -26,28 -38,15', '#6be2c3') +
      '</g>' +
      circ(0, 0, 4, '#fff') +
      txt(13, 6, 'O', 17, 'white', math);

    const disc =
      seq(48, (i) =>
        group(
          `rotate(${i * 7.5})`,
          line(
            0,
            -158,
            0,
            i % 6 === 0 ? -145 : -153,
            '#91afe2',
            i % 6 === 0 ? 2 : 1,
            `opacity="${i % 6 === 0 ? 1 : 0.45}"`
          )
        )
      ) +
      circ(0, 0, 126, 'none', 'stroke="#819cd7" stroke-dasharray="3 6" stroke-width="1.5"') +
      circ(0, 0, 78, 'none', 'stroke="#79abdc" stroke-opacity=".2"') +
      dirArc +
      planet +
      txt(bounded(sx, -198, 198), bounded(sy + 5, -184, 190), t('Mula', 'Start'), 15, '#d0def9', 'font-weight="700"') +
      circ(tx, ty, 31, '#aff57f', 'fill-opacity=".14" stroke="#c0fd96" stroke-width="2" stroke-dasharray="5 5"') +
      txt(
        bounded(tlx, -196, 196),
        bounded(tly + 5, -184, 190),
        t('Sasaran', 'Target'),
        15,
        '#c0fd96',
        'font-weight="700"'
      ) +
      group(`rotate(${startDeg})`, group('translate(0 -126)', sat), 'data-orbit="true"');

    let angle = 0;

    const { v, resetText } = setupSlot(
      2,
      `${topBar(t('Orbit Satelit', 'Satellite Orbit'), t('Putaran', 'Rotation'), 3)}<article class="stage-body split"><div class="stage-col"><div class="cosmos stage-frame">${fig(
        480,
        412,
        space + group('translate(240 206)', disc),
        t('Satelit mengorbit pusat O menuju zon sasaran.', 'Satellite orbiting center O toward the target zone.')
      )}</div></div><div class="panel">${head(
        t('Cabaran 03 · Misi Putaran', 'Challenge 03 · Rotation Mission'),
        t('Capai <em>sasaran</em>', 'Reach the <em>target</em>'),
        q.promptHtml
      )}<div class="stack">${tag(
        isCcw
          ? t('Sudut putaran (Lawan jam)', 'Rotation angle (Anticlockwise)')
          : t('Sudut putaran (Ikut jam)', 'Rotation angle (Clockwise)'),
        'tiny'
      )}<div class="dial">${tap(
        'less',
        t('Kurangkan sudut 45 darjah', 'Decrease angle by 45 degrees'),
        ico('minus') + '45°',
        'turn'
      )}<output class="degrees" aria-live="polite">0°</output>${tap(
        'more',
        t('Tambah sudut 45 darjah', 'Add 45 degrees'),
        ico(isCcw ? 'rotate-ccw' : 'rotate-cw') + '45°',
        'turn'
      )}</div></div></div></article>${footerBar(t('Semak sudut', 'Check angle'))}`,
      {
        idle: t(
          'Setiap langkah bersamaan 45°. Satu pusingan penuh ialah 360°.',
          'Each step is 45°. A full turn is 360°.'
        ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        check: () => angle === q.targetAngle,
        do: (id) => setAngle(angle + (id === 'more' ? 45 : -45)),
        reset: () => setAngle(0),
      }
    );

    function setAngle(a) {
      const prevDeg = startDeg + sign * angle;
      angle = bounded(a, 0, 360);
      const nextDeg = startDeg + sign * angle;
      $(v, '.degrees').textContent = `${angle}°`;
      $(v, '[data-do="less"]').disabled = angle === 0;
      $(v, '[data-do="more"]').disabled = angle === 360;
      const node = $(v, '[data-orbit]');
      node.setAttribute('transform', `rotate(${nextDeg})`);
      motion(v, node, [{ transform: `rotate(${prevDeg}deg)` }, { transform: `rotate(${nextDeg}deg)` }], 280);
      resetText();
    }
    setAngle(0);
  }

  // 04 · MOTIF SONGKET (Split: Left = Loom Stage, Right = Heading + Order Cards)
  function renderQ4(q) {
    const pal = SONGKET_PALETTES[q.paletteKey] || SONGKET_PALETTES.emerald;
    const motif = buildSongketMotif(q.order, q.paletteKey);
    const design = group(
      'translate(180 177)',
      circ(0, 0, 162, 'none', `stroke="${pal.gold}" opacity=".52" stroke-dasharray="2 6"`) +
        poly('-6,-173 6,-173 0,-164', pal.cream) +
        group('', motif, 'data-weave="1"')
    );
    let a = 0;

    const { v } = setupSlot(
      3,
      `${topBar(t('Motif Songket', 'Songket Motif'), t('Simetri Putaran', 'Rotational Symmetry'), 4)}<article class="stage-body split"><div class="stage-col"><div class="loom stage-frame" style="--loom-bg:${pal.bg};--loom-border:${pal.border};--loom-gold:${pal.gold}">${fig(
        360,
        352,
        design,
        t('Motif songket dengan simetri putaran.', 'Traditional songket motif with rotational symmetry.')
      )}<div class="row mid loom-ctrl">${tap(
        'spin',
        t(`Putar motif ${q.stepDeg} darjah`, `Rotate motif ${q.stepDeg} degrees`),
        ico('rotate-cw') + t(`Putar ${q.stepDeg}°`, `Rotate ${q.stepDeg}°`)
      )}<output class="mono" aria-live="polite">0°</output></div></div></div><div class="panel">${head(
        t('Cabaran 04 · Simetri Putaran', 'Challenge 04 · Rotational Symmetry'),
        t('Bunga <em>songket</em>', 'Songket <em>blossom</em>'),
        q.promptHtml
      )}<div class="options">${q.options
        .map((n) => choice(String(n), String(n), `<span class="order-num">${n}</span>`))
        .join('')}</div></div></article>${footerBar()}`,
      {
        right: q.right,
        idle: t(
          'Putar motif dan kira berapa kali ia sepadan dengan corak asal dalam 360°.',
          'Rotate the motif and count how many times it matches its starting orientation in 360°.'
        ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        do: () => rotate(a >= 360 ? q.stepDeg : a + q.stepDeg),
        reset: () => rotate(0),
      }
    );

    function rotate(b) {
      const node = $(v, '[data-weave]');
      const prev = a >= 360 ? 0 : a;
      node.setAttribute('transform', `rotate(${b})`);
      motion(v, node, [{ transform: `rotate(${prev}deg)` }, { transform: `rotate(${b}deg)` }], 420);
      a = b;
      $(v, 'output').textContent = `${a}°`;
    }
  }

  // 05 · KAD VEKTOR (Panoramic: Heading + Grid + 4 Vector Cards)
  function renderQ5(q) {
    const pts = VECTOR_SHAPES[q.shapeKey] || VECTOR_SHAPES.L;
    const cell = 33;
    const px = q.ox * cell;
    const py = q.oy * cell;
    const px2 = (q.ox + q.dx) * cell;
    const py2 = (q.oy - q.dy) * cell; // SVG y-down vs Cartesian dy-up

    const drawShape = (x, y, c, label) =>
      group(
        `translate(${x} ${y})`,
        poly(pts, c, `stroke="${c}" stroke-width="3" fill-opacity=".78" stroke-linejoin="round"`) +
          circ(0, 0, 5.5, c, 'stroke="var(--pane)" stroke-width="2"') +
          txt(-14, -7, label, 20, c, math + ' font-weight="bold"')
      );

    const hMidX = (px + px2) / 2;
    const hLabelY = py - 9;
    const vMidY = (py + py2) / 2 + 6;
    const vLabelX = px2 + (q.dx > 0 ? 22 : -22);

    const pres =
      grid(594, 231, cell, 0, 0, 0.13) +
      drawShape(px, py, 'var(--a)', 'P') +
      drawShape(px2, py2, 'var(--b)', 'P′') +
      `<g data-path="1" opacity="0">${line(px, py, px2, py, 'var(--a)', 2.4, 'stroke-dasharray="6 4"')}${line(
        px2,
        py,
        px2,
        py2,
        'var(--b)',
        2.4,
        'stroke-dasharray="6 4"'
      )}${txt(hMidX, hLabelY, plus(q.dx), 17, 'var(--a)', 'font-weight="bold"')}${txt(
        vLabelX,
        vMidY,
        plus(q.dy),
        17,
        'var(--b)',
        'font-weight="bold"'
      )}</g>`;

    const { v } = setupSlot(
      4,
      `${topBar(t('Kad Vektor', 'Vector Cards'), t('Vektor Translasi', 'Translation Vector'), 5)}<div class="stage-body vbody"><div class="vhead">${head(
        t('Cabaran 05 · Vektor Translasi', 'Challenge 05 · Translation Vector'),
        t('Apakah vektor translasi <em>P ke P′</em>?', 'What is the vector from <em>P to P′</em>?'),
        ''
      )}${legendBar(t('Objek', 'Object'), t('Imej', 'Image'))}</div><figure class="vgraph diagram">${fig(
        594,
        231,
        pres,
        t('Objek dan imej pada grid dengan titik rujukan P dan P′.', 'Object and image on a grid with vertices P and P′.')
      )}</figure><div class="options">${q.pairs
        .map(([vx, vy], i) =>
          choice(
            String(i),
            `Vektor ${vx}, ${vy}`,
            keyBadge(i) + `<span class="pair"><span>${absnum(vx)}<br>${absnum(vy)}</span></span>`
          )
        )
        .join('')}</div></div>${footerBar(t('Semak vektor', 'Check vector'))}`,
      {
        right: q.right,
        idle: t(
          'Setiap petak mewakili 1 unit. Kira anjakan dari P ke P′.',
          'Each grid square represents 1 unit. Count the shift from P to P′.'
        ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        after: (ok) => $(v, '[data-path]').setAttribute('opacity', ok ? '1' : '0'),
        picked: () => $(v, '[data-path]').setAttribute('opacity', '0'),
      }
    );
  }

  // 06 · BINA PANTULAN (Split: Left = Cartesian Plane, Right = Heading + 3 Selects)
  function renderQ6(q) {
    const highlightAxis = q.k === 0 ? q.mirrorType : null;
    const g = cart(5, 4, 37, 1, highlightAxis);
    const ls = ['A', 'B', 'C'];
    let vals = [null, null, null];
    const offs = smartOffsets(q.pts, 18);
    const tri = polygon(g, q.pts, ls, 'var(--a)', offs);

    // Extra mirror line when k != 0 (y = k or x = k)
    let mirrorOverlay = '';
    if (q.k !== 0) {
      if (q.axisName === 'y') {
        const [, my] = g.xy([0, q.k]);
        mirrorOverlay =
          line(12, my, g.w - 12, my, 'var(--b)', 2.6, 'stroke-dasharray="7 5"') +
          txt(g.w - 46, my - 9, `y = ${absnum(q.k)}`, 15, 'var(--b)', math + ' font-weight="bold"');
      } else {
        const [mx] = g.xy([q.k, 0]);
        mirrorOverlay =
          line(mx, 14, mx, g.h - 14, 'var(--b)', 2.6, 'stroke-dasharray="7 5"') +
          txt(mx + 30, 26, `x = ${absnum(q.k)}`, 15, 'var(--b)', math + ' font-weight="bold"');
      }
    }

    const rangeVals = q.axisName === 'y' ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
    const list = q.pts
      .map(([px, py], i) => {
        const fixedLabel = q.axisName === 'y' ? `x = ${absnum(px)}` : `y = ${absnum(py)}`;
        const pickName = q.axisName;
        return `<label class="coord"><b>${ls[i]}′</b>${tag(fixedLabel, 'mono')}<select aria-label="Koordinat ${pickName} bagi ${
          ls[i]
        }′" data-idx="${i}"><option value="">${t(`Pilih ${pickName}`, `Pick ${pickName}`)}</option>${rangeVals
          .map((val) => `<option value="${val}">${pickName} = ${absnum(val)}</option>`)
          .join('')}</select></label>`;
      })
      .join('');

    const { v, resetText } = setupSlot(
      5,
      `${topBar(t('Bina Pantulan', 'Plot Reflection'), t('Satah Cartes', 'Cartesian Plane'), 6)}<article class="stage-body split"><div class="stage-col"><figure class="diagram">${fig(
        g.w,
        g.h,
        g.body + mirrorOverlay + tri + '<g data-plot="true"></g>',
        t('Segi tiga ABC dan garis pantulan pada satah Cartes.', 'Triangle ABC and reflection mirror line on Cartesian plane.')
      )}</figure>${legendBar('ABC', 'A′B′C′')}</div><div class="panel">${head(
        t('Cabaran 06 · Bina Pantulan', 'Challenge 06 · Plot Reflection'),
        t('Lengkapkan <em>imej</em>', 'Complete the <em>image</em>'),
        q.promptHtml
      )}<div class="diagram coord-box">${list}</div></div></article>${footerBar(t('Semak titik', 'Check points'))}`,
      {
        idle: () =>
          t(
            `${vals.filter((x) => x !== null).length} daripada 3 titik telah diplot.`,
            `${vals.filter((x) => x !== null).length} of 3 points plotted.`
          ),
        check: () =>
          vals.includes(null)
            ? t('Lengkapkan ketiga-tiga titik dahulu.', 'Complete all three points first.')
            : vals.every((val, i) => val === q.targets[i]),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        reset: () => {
          vals = [null, null, null];
          all(v, 'select').forEach((s) => {
            s.value = '';
          });
          draw();
        },
      }
    );

    function draw() {
      const coords = q.pts.map(([px, py], i) =>
        q.axisName === 'y' ? g.xy([px, vals[i]]) : g.xy([vals[i], py])
      );
      let svg = vals.includes(null)
        ? ''
        : poly(
            coords.map((p) => p.join(',')).join(' '),
            'var(--b)',
            'fill-opacity=".22" stroke="var(--b)" stroke-width="3"'
          );
      vals.forEach((val, i) => {
        if (val === null) return;
        const [x1, y1] = g.xy(q.pts[i]);
        const [x2, y2] = coords[i];
        svg +=
          line(x1, y1, x2, y2, 'var(--b)', 1.7, 'stroke-dasharray="4 5"') +
          circ(x2, y2, 5.4, 'var(--b)', 'stroke="var(--pane)" stroke-width="1.5"') +
          txt(
            x2 + 15,
            y2 + (val === 0 ? -10 : 6),
            `${ls[i]}′`,
            18,
            'var(--b)',
            math + ' font-weight="bold" paint-order="stroke" stroke="var(--pane)" stroke-width="3"'
          );
      });
      $(v, '[data-plot]').innerHTML = svg;
      resetText();
    }

    all(v, 'select').forEach((s, i) => {
      s.onchange = () => {
        vals[i] = s.value === '' ? null : +s.value;
        draw();
      };
    });
  }

  // 07 · GALERI KONGRUEN (Panoramic: Reference Showpiece + 4 Gallery Cards)
  function renderQ7(q) {
    const colors = ['#e0f2fe', '#ccfbf1', '#e0e7ff', '#fef3c7'];
    const inks = ['#0369a1', '#0f766e', '#4338ca', '#b45309'];
    const names = ['A', 'B', 'C', 'D'];
    const geom = (tr, c, pts) =>
      fig(
        160,
        120,
        grid(160, 120, 20, 0, 10, 0.16) +
          group(`translate(80 60) ${tr}`, poly(pts, c, `stroke-linejoin="round" stroke-width="2" stroke="${c}"`)),
        t('Bentuk poligon pada grid unit', 'Polygon shape on unit grid')
      );

    const opts = q.cards
      .map((card, i) =>
        choice(
          names[i],
          `${t('Bentuk', 'Shape')} ${names[i]}`,
          `<div class="row apart"><span class="sample-letter">${names[i]}</span><span class="box"></span></div><div class="swatch-wrap" style="--sw:${colors[i]}">${geom(
            card.tf,
            inks[i],
            card.pts
          )}</div>`,
          'sampleBtn'
        )
      )
      .join('');
    const pickedSet = new Set();

    const { v } = setupSlot(
      6,
      `${topBar(t('Galeri Kongruen', 'Congruence Gallery'), t('Kekongruenan', 'Congruence'), 7)}<div class="stage-body casework"><div class="showpiece"><div class="sample">${geom(
        '',
        'var(--pop)',
        q.refPts
      )}</div>${head(
        t('Cabaran 07 · Pilih Dua', 'Challenge 07 · Pick Two'),
        t('Yang manakah <em>kongruen</em>?', 'Which two are <em>congruent</em>?'),
        t(
          'Bandingkan setiap bentuk dengan bentuk biru rujukan. Setiap petak mewakili 1 unit.',
          'Compare each card with the blue reference shape. Each grid square equals 1 unit.'
        )
      )}</div><div class="options">${opts}</div></div>${footerBar(t('Semak pilihan', 'Check selection'))}`,
      {
        idle: () => t(`${pickedSet.size} daripada 2 bentuk dipilih.`, `${pickedSet.size} of 2 shapes selected.`),
        multi: (b) => {
          const k = b.dataset.value;
          if (pickedSet.has(k)) {
            pickedSet.delete(k);
          } else if (pickedSet.size < 2) {
            pickedSet.add(k);
          } else {
            const first = pickedSet.values().next().value;
            pickedSet.delete(first);
            $(v, `[data-value="${first}"]`).setAttribute('aria-pressed', 'false');
            pickedSet.add(k);
          }
          b.setAttribute('aria-pressed', String(pickedSet.has(k)));
        },
        check: () =>
          pickedSet.size !== 2
            ? t('Pilih dua bentuk untuk disemak.', 'Choose two shapes to check.')
            : q.rightLetters.every((l) => pickedSet.has(l)),
        yes: q.yes,
        no: q.no,
        hint: q.hint,
        reset: () => pickedSet.clear(),
      }
    );
  }

  // 08 · JEJAK GERAKAN (Panoramic: Cinema Player + 3 Transformation Choices)
  function renderQ8(q) {
    let progress = 1;
    let raf = 0;
    const art = getMotionSubject(q.subject);
    const mode = q.motionType; // 'Translasi' | 'Pantulan' | 'Putaran'

    let trackGuides = '';
    let ghostHtml = '';
    let initialAnimTf = '';
    let objLabelPos = [192, 186];
    let imgLabelPos = [512, 186];

    if (mode === 'Pantulan') {
      trackGuides =
        line(352, 14, 352, 202, '#93c5fd', 1.8, 'stroke-dasharray="5 5"') +
        txt(352, 34, 'm', 25, '#e0f2fe', math + ' stroke="#0f1f38" stroke-width="6" paint-order="stroke"');
      ghostHtml = group('translate(192 108)', art, 'opacity=".36"');
      initialAnimTf = 'translate(512 108) scale(-1 1)';
    } else if (mode === 'Translasi') {
      trackGuides =
        line(192, 108, 512, 108, '#38bdf8', 1.8, 'stroke-dasharray="6 6" opacity=".6"') +
        poly('358,101 372,108 358,115', '#38bdf8', 'opacity=".78"');
      ghostHtml = group('translate(192 108)', art, 'opacity=".36"');
      initialAnimTf = 'translate(512 108)';
    } else {
      // Putaran 180° around center O(352, 118) with radius 68 (fits safely in 704x216!)
      trackGuides =
        '<path d="M 284 118 A 68 68 0 0 1 420 118" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="5 5" opacity=".72"/>' +
        circ(352, 118, 5, '#fbbf24', 'stroke="#0f1f38" stroke-width="2"') +
        txt(352, 142, 'O', 21, '#fde68a', math + ' font-weight="bold"');
      ghostHtml = group('translate(284 118) scale(.68)', art, 'opacity=".36"');
      initialAnimTf = 'translate(352 118) rotate(180) translate(-68 0) scale(.68)';
      objLabelPos = [254, 194];
      imgLabelPos = [450, 194];
    }

    const track =
      grid(704, 216, 32, 0, 12, 0.11) +
      trackGuides +
      ghostHtml +
      group(initialAnimTf, art, 'data-actor="1"') +
      txt(objLabelPos[0], objLabelPos[1], t('Objek', 'Object'), 20, '#cbd5e1', 'font-weight="700"') +
      txt(imgLabelPos[0], imgLabelPos[1], t('Imej', 'Image'), 20, '#cbd5e1', 'font-weight="700"');

    const options = [
      { value: 'Translasi', label: t('Translasi', 'Translation'), icon: 'move-right' },
      { value: 'Pantulan', label: t('Pantulan', 'Reflection'), icon: 'flip-horizontal-2' },
      { value: 'Putaran', label: t('Putaran', 'Rotation'), icon: 'rotate-cw' },
    ];

    const { v, resetText, registerCleanup } = setupSlot(
      7,
      `${topBar(t('Jejak Gerakan', 'Motion Trail'), t('Kenal Pasti Transformasi', 'Identify Transformation'), 8)}<div class="stage-body cinema">${head(
        t('Cabaran 08 · Kenal Pasti', 'Challenge 08 · Identify'),
        q.titleHtml,
        ''
      )}<div class="frame stage-frame">${fig(
        704,
        216,
        track,
        t('Animasi transformasi objek ke imej.', 'Animated transformation from object to image.')
      )}<div class="row transport">${tap('play', t('Mainkan gerakan', 'Play motion'), ico('play'), 'bare mini')}<input type="range" min="0" max="100" value="100" step="1" aria-label="${t(
        'Kedudukan dalam tayangan',
        'Playback position'
      )}"><output class="mono">100%</output></div></div><div class="options">${options
        .map((opt) => choice(opt.value, opt.label, ico(opt.icon) + opt.label))
        .join('')}</div></div>${footerBar()}`,
      {
        right: q.right,
        idle: t(
          'Mainkan animasi atau seret peluncur 0%–100% dan kenal pasti jenis transformasi.',
          'Play the animation or scrub 0%–100% to identify the transformation.'
        ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        reset: () => {
          stop();
          seek(1);
        },
        do: () => {
          if (raf) {
            stop();
            return;
          }
          if (reduced()) {
            seek(progress < 1 ? 1 : 0);
            return;
          }
          if (progress >= 1) seek(0);
          const p0 = progress;
          const start = performance.now();
          function frame(now) {
            seek(bounded(p0 + (now - start) / 2200, 0, 1));
            if (progress < 1) raf = requestAnimationFrame(frame);
            else stop();
          }
          raf = requestAnimationFrame(frame);
          player(true);
        },
      }
    );

    const range = $(v, 'input');
    const play = $(v, '[data-do="play"]');
    const actor = $(v, '[data-actor]');

    function seek(val) {
      progress = val;
      if (mode === 'Pantulan') {
        let sc = Math.cos(val * Math.PI);
        if (Math.abs(sc) < 0.025) sc = sc < 0 ? -0.025 : 0.025;
        actor.setAttribute('transform', `translate(${352 - 160 * sc} 108) scale(${sc} 1)`);
      } else if (mode === 'Translasi') {
        actor.setAttribute('transform', `translate(${192 + 320 * val} 108)`);
      } else {
        actor.setAttribute('transform', `translate(352 118) rotate(${val * 180}) translate(-68 0) scale(.68)`);
      }
      range.value = Math.round(val * 100);
      $(v, 'output').textContent = `${range.value}%`;
    }
    function player(on) {
      play.setAttribute('aria-label', on ? t('Jeda', 'Pause') : t('Mainkan gerakan', 'Play motion'));
      play.innerHTML = ico(on ? 'pause' : 'play');
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      player(false);
    }
    range.oninput = () => {
      stop();
      seek(+range.value / 100);
      resetText();
    };
    v.addEventListener('isometri:sembunyi', stop);
    registerCleanup(() => {
      stop();
      v.removeEventListener('isometri:sembunyi', stop);
    });
  }

  // 09 · SEMAK RAKAN (Split: Left = Cartesian Graph, Right = Heading + 3 Classmates)
  function renderQ9(q) {
    const highlightAxis = q.ruleCode === 'reflY' ? 'y-axis' : null;
    const g = cart(4, 4, 34, 2, highlightAxis);
    const ps = g.xy([q.px, q.py]);
    const labelDy = q.py >= 0 ? -15 : 23;
    const labelDx = q.px >= 0 ? -6 : 8;
    const guide =
      q.ruleCode === 'reflY'
        ? line(g.x, ps[1], ps[0], ps[1], 'var(--a)', 1.8, 'stroke-dasharray="5 4"')
        : line(g.x, g.y, ...ps, 'var(--a)', 2, 'stroke-dasharray="6 4"');
    const pt =
      guide +
      circ(...ps, 11, 'var(--a)', 'fill-opacity=".17"') +
      circ(...ps, 6, 'var(--a)') +
      txt(
        ps[0] + labelDx,
        ps[1] + labelDy,
        `P(${absnum(q.px)}, ${absnum(q.py)})`,
        17,
        'var(--a)',
        math + ' font-weight="bold" paint-order="stroke" stroke="var(--pane)" stroke-width="3"'
      );

    const opts = q.people
      .map((person) => {
        const coordStr = `(${absnum(person.pos[0])}, ${absnum(person.pos[1])})`;
        return choice(
          person.name,
          `${person.name}, P′ ${coordStr}. ${person.quote}`,
          `<span style="--sw:${person.sw}" class="person">${person.name[0]}</span><span class="quote"><strong>${person.name} &nbsp;·&nbsp; P′ ${coordStr}</strong>${person.quote}</span><span class="radio"></span>`,
          'talk'
        );
      })
      .join('');

    const { v } = setupSlot(
      8,
      `${topBar(t('Semak Rakan', 'Peer Review'), t('Koordinat Imej', 'Image Coordinates'), 9)}<article class="stage-body split"><div class="stage-col"><figure class="diagram">${fig(
        g.w,
        g.h,
        g.body + pt + '<g data-show="1"></g>',
        t('Titik P pada satah Cartes bersama titik cadangan rakan.', 'Point P on the Cartesian plane with classmate proposals.')
      )}</figure>${legendBar(t('Titik Objek P', 'Object Point P'), t('Cadangan Imej P′', 'Proposed Image P′'))}</div><div class="panel">${head(
        t('Cabaran 09 · Semak Rakan', 'Challenge 09 · Peer Review'),
        t('Siapa yang <em>betul</em>?', 'Who is <em>correct</em>?'),
        q.promptHtml
      )}<div class="options">${opts}</div></div></article>${footerBar(t('Semak sebab', 'Check reasoning'))}`,
      {
        right: q.right,
        idle: t(
          'Pilih jawapan rakan untuk memplot titik cadangannya pada graf.',
          'Select a classmate’s answer to plot their proposed point on the graph.'
        ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        picked: (id) => {
          const person = q.people.find((p) => p.name === id);
          const node = $(v, '[data-show]');
          if (!person) {
            node.innerHTML = '';
            return;
          }
          const pos = g.xy(person.pos);
          const pGuide =
            q.ruleCode === 'reflY'
              ? line(g.x, pos[1], pos[0], pos[1], 'var(--b)', 2, 'stroke-dasharray="5 4"')
              : line(g.x, g.y, ...pos, 'var(--b)', 2.2, 'stroke-dasharray="6 4"');
          node.innerHTML =
            pGuide +
            circ(...pos, 6.2, 'var(--b)', 'stroke="var(--pane)" stroke-width="1.6"') +
            txt(
              pos[0] + (person.pos[0] >= 0 ? 18 : -18),
              pos[1] - 8,
              'P′',
              19,
              'var(--b)',
              math + ' font-weight="bold" paint-order="stroke" stroke="var(--pane)" stroke-width="3"'
            );
        },
      }
    );
  }

  // 10 · AKUARIUM SIMETRI (Panoramic: Heading + Interactive Aquarium + Slider)
  function renderQ10(q) {
    let axis = q.startAxis;
    const creatureSvg = getSeaCreature(q.creature);
    const halfGap = Math.round((q.rightX - q.leftX) / 2);
    const sc = halfGap <= 3 ? 0.84 : 0.96;
    const leftSvgX = 360 + q.leftX * 40;
    const rightSvgX = 360 + q.rightX * 40;

    const coral = seq(5, (i) =>
      group(`rotate(${i * 22 - 44})`, poly('-4,4 -9,-28 0,-58 8,-24 4,4', i % 2 ? '#2b92a1' : '#197887'))
    );
    const deco =
      seq(22, (i) =>
        circ((i * 137 + 5) % 720, 13 + ((29 * i * i) % 200), 2 + (i % 5), 'none', 'stroke="#baf6ff" stroke-opacity=".24"')
      ) +
      group('translate(31 258)', coral) +
      group('translate(675 256) scale(.82)', coral);

    const water =
      deco +
      seq(
        17,
        (i) =>
          line(40 + 40 * i, 26, 40 + 40 * i, 219, '#e8fbff', 1, 'opacity=".22"') +
          txt(40 + 40 * i, 244, absnum(i - 8), 20, '#e6fcff', i % 2 ? 'class="odd-tick"' : 'class="even-tick"')
      ) +
      line(20, 220, 700, 220, '#91e2ee', 1) +
      txt(708, 242, 'x', 21, '#fff', math) +
      group(`translate(${leftSvgX} 134) scale(${sc})`, creatureSvg) +
      group(`translate(${rightSvgX} 134) scale(${-sc} ${sc})`, creatureSvg) +
      txt(leftSvgX, 68, t('Objek', 'Object'), 20, '#e3f9ff', 'font-weight="700"') +
      txt(rightSvgX, 68, t('Imej', 'Image'), 20, '#e3f9ff', 'font-weight="700"') +
      group(
        `translate(${360 + axis * 40} 0)`,
        line(0, 33, 0, 218, '#d9ffac', 3, 'stroke-dasharray="7 5"') +
          poly('-8,21 8,21 0,33', '#dbffa3') +
          circ(0, 218, 6, '#dcffb2'),
        'data-axis="1"'
      );

    const { v, resetText } = setupSlot(
      9,
      `${topBar(t('Akuarium Simetri', 'Symmetry Aquarium'), t('Paksi Pantulan', 'Reflection Axis'), 10)}<div class="stage-body aquarium">${head(
        t('Cabaran 10 · Paksi Pantulan', 'Challenge 10 · Mirror Line'),
        t('Di manakah <em>garis cermin</em>?', 'Where is the <em>mirror line</em>?'),
        q.promptHtml
      )}<div class="water stage-frame">${fig(
        720,
        262,
        water,
        t('Dua hidupan laut menghadap satu sama lain dengan paksi pantulan menegak.', 'Two mirrored sea creatures with a draggable vertical mirror line.'),
        'rail'
      )}</div><div class="sweep"><output aria-live="polite">x = ${absnum(axis)}</output>${tap(
        'left',
        t('Gerak ke kiri', 'Move left'),
        ico('chevron-left'),
        'mini'
      )}<input type="range" aria-label="${t(
        'Nilai x bagi paksi pantulan',
        'x-value of mirror line'
      )}" min="-7" max="7" value="${axis}" step="1">${tap('right', t('Gerak ke kanan', 'Move right'), ico('chevron-right'), 'mini')}</div></div>${footerBar(
        t('Semak paksi', 'Check axis')
      )}`,
      {
        idle: t(
          'Seret garis cermin pada akuarium atau laraskan peluncur di bawah.',
          'Drag the mirror line directly on the aquarium or adjust the slider below.'
        ),
        hint: q.hint,
        yes: q.yes,
        no: q.no,
        check: () => axis === q.targetAxis,
        reset: () => setAxis(q.startAxis),
        do: (id) => setAxis(axis + (id === 'right' ? 1 : -1)),
      }
    );

    const range = $(v, 'input');
    const rail = $(v, '.rail');
    function setAxis(x) {
      axis = bounded(x, -7, 7);
      range.value = axis;
      $(v, 'output').textContent = `x = ${absnum(axis)}`;
      $(v, '[data-axis]').setAttribute('transform', `translate(${360 + axis * 40} 0)`);
      $(v, '[data-do="left"]').disabled = axis === -7;
      $(v, '[data-do="right"]').disabled = axis === 7;
      resetText();
    }
    range.oninput = () => setAxis(+range.value);
    function drag(e) {
      setAxis(Math.round((point(e, rail).x - 360) / 40));
    }
    rail.onpointerdown = (e) => {
      rail.setPointerCapture(e.pointerId);
      drag(e);
    };
    rail.onpointermove = (e) => {
      if (rail.hasPointerCapture(e.pointerId)) drag(e);
    };
    setAxis(axis);
  }

  const RENDERERS = [
    renderQ1,
    renderQ2,
    renderQ3,
    renderQ4,
    renderQ5,
    renderQ6,
    renderQ7,
    renderQ8,
    renderQ9,
    renderQ10,
  ];

  function renderSlot(idx, q, animate = false) {
    activeQuestions[idx] = q;
    RENDERERS[idx](q);
    if (animate && !views[idx].hidden) {
      triggerStageEnter(views[idx]);
    }
  }

  // Initial mount of all 10 interactive slots
  activeQuestions.forEach((q, idx) => renderSlot(idx, q, false));

  let currentIdx = initialIndex;
  function setActiveIndex(idx) {
    const clamped = Math.max(0, Math.min(views.length - 1, idx));
    const changed = clamped !== currentIdx;
    views.forEach((sec, i) => {
      const wasVisible = !sec.hidden;
      const nowHidden = i !== clamped;
      sec.hidden = nowHidden;
      if (wasVisible && nowHidden) {
        sec.dispatchEvent(new CustomEvent('isometri:sembunyi'));
      }
    });
    currentIdx = clamped;
    if (changed) {
      triggerStageEnter(views[clamped]);
    }
  }

  function updateQuestion(idx, nextQuestion) {
    if (idx < 0 || idx >= RENDERERS.length || !nextQuestion) return;
    renderSlot(idx, nextQuestion, true);
  }

  function replaceAllQuestions(nextQuestions) {
    if (!Array.isArray(nextQuestions)) return;
    for (let i = 0; i < RENDERERS.length; i++) {
      const q = nextQuestions[i] || generateProceduralQuestion(i + 1, lang);
      renderSlot(i, q, i === currentIdx);
    }
  }

  function resetAll() {
    slotResetters.forEach((fn) => fn?.());
  }

  function destroy() {
    views.forEach((sec) => sec.dispatchEvent(new CustomEvent('isometri:sembunyi')));
    slotCleanups.forEach((fn) => fn?.());
    rootEl.innerHTML = '';
  }

  return {
    setActiveIndex,
    updateQuestion,
    replaceAllQuestions,
    resetAll,
    destroy,
    getActiveIndex: () => currentIdx,
  };
}
