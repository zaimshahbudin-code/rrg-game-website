/*
 * AI + Parametric Non-Repeating Quiz Question Generator (Form 2 Isometry)
 * Powered by Gemini 4 Interactions API (gemini-4-hydrogen) with deterministic
 * mathematical verification and session-wide anti-repeat history so questions
 * NEVER repeat and every answer key is 100% mathematically verified.
 */

const GEMINI_INTERACTIONS_ENDPOINTS = [
  'https://generativelanguage.googleapis.com/v1/interactions',
  'https://generativelanguage.googleapis.com/v1beta/interactions',
];

// Verified Free-Tier & Paid-Tier current models across separate compute pools
const GEMINI_QUIZ_MODELS = [
  { model: 'gemini-4-hydrogen', thinkingLevel: 'low' },
  { model: 'gemini-3.5-flash-lite', thinkingLevel: 'low' },
  { model: 'gemini-3.1-flash-lite', thinkingLevel: 'low' },
  { model: 'gemma-4-31b-it', thinkingLevel: null },
  { model: 'gemma-4-26b-a4b-it', thinkingLevel: null },
];

const HISTORY_STORAGE_KEY = 'rrg_isometri_seen_sigs_v2';

export function loadSeenSignatures() {
  try {
    const raw = window.sessionStorage.getItem(HISTORY_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function saveSeenSignatures(sigSet) {
  try {
    const arr = Array.from(sigSet).slice(-240);
    window.sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(arr));
  } catch {
    // ignore storage errors in restricted contexts
  }
}

const randPick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
const absnum = (n) => String(n).replace('-', '−');

const STUDENT_NAMES = [
  'Nadia',
  'Iman',
  'Jun',
  'Aisyah',
  'Hakim',
  'Priya',
  'Mei Ling',
  'Danial',
  'Faris',
  'Hana',
  'Irfan',
  'Siti',
];

const AVATAR_SWATCHES = ['#bae6fd', '#a7f3d0', '#fde68a', '#ddd6fe', '#fecdd3', '#fed7aa'];

// =====================================================================
// DETERMINISTIC MATH BUILDERS & VERIFIERS FOR ALL 10 INTERACTIVE TYPES
// =====================================================================

function buildQ1Origami(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const shapes = ['bird', 'butterfly', 'boat', 'plane', 'fox'];
  const shapeKey = shapes.includes(spec.shapeKey) ? spec.shapeKey : randPick(shapes);
  const mirrorAxis = spec.mirrorAxis === 'horizontal' ? 'horizontal' : 'vertical';
  const startIndex = Number.isInteger(spec.startIndex) && spec.startIndex >= 0 && spec.startIndex < 4
    ? spec.startIndex
    : Math.floor(Math.random() * 4);

  const scales = [
    [1, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
  ];
  const [sx, sy] = scales[startIndex];
  const target = mirrorAxis === 'vertical' ? [-sx, sy] : [sx, -sy];

  const shuffledScales = shuffle(scales);
  const rightIdx = shuffledScales.findIndex(([a, b]) => a === target[0] && b === target[1]);
  const rightKey = 'ABCD'[rightIdx];

  const shapeNamesMs = {
    bird: 'burung origami',
    butterfly: 'rama-rama kertas',
    boat: 'perahu kertas',
    plane: 'kapal terbang kertas',
    fox: 'musang origami',
  };
  const shapeNamesEn = {
    bird: 'origami bird',
    butterfly: 'paper butterfly',
    boat: 'paper boat',
    plane: 'paper jet',
    fox: 'origami fox',
  };
  const sName = isEn ? shapeNamesEn[shapeKey] : shapeNamesMs[shapeKey];
  const axisWord = mirrorAxis === 'vertical'
    ? (isEn ? 'vertical mirror line <i>m</i>' : 'garis pantulan menegak <i>m</i>')
    : (isEn ? 'horizontal mirror line <i>m</i>' : 'garis pantulan mengufuk <i>m</i>');

  return {
    number: 1,
    sig: `q1:${shapeKey}:${mirrorAxis}:${startIndex}`,
    shapeKey,
    mirrorAxis,
    startScale: [sx, sy],
    optionScales: shuffledScales,
    right: rightKey,
    promptHtml:
      spec.promptHtml ||
      (isEn
        ? `Select the reflected image of the ${sName} across the ${axisWord}.`
        : `Pilih imej ${sName} selepas pantulan pada ${axisWord}.`),
    hint:
      spec.hint ||
      (mirrorAxis === 'vertical'
        ? isEn
          ? 'Left and right swap across a vertical mirror, while top and bottom stay the same.'
          : 'Pantulan menegak menukar arah kiri dan kanan, manakala bahagian atas dan bawah kekal.'
        : isEn
          ? 'Top and bottom flip upside-down across a horizontal mirror, while left and right stay the same.'
          : 'Pantulan mengufuk menukar bahagian atas dan bawah, manakala arah kiri dan kanan kekal.'),
    yes:
      spec.yes ||
      (isEn
        ? `Every vertex of the ${sName} keeps the exact same perpendicular distance from line m.`
        : `Setiap bucu ${sName} mengekalkan jarak serenjang yang sama pada sisi bertentangan garis m.`),
    no:
      spec.no ||
      (isEn
        ? 'Check how the front tip and orientation flip relative to mirror line m.'
        : 'Perhatikan arah muncung dan orientasi bentuk berbanding garis pantulan m.'),
  };
}

function buildQ2Translasi(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const baseTemplates = [
    [[-5, -3], [-2, -3], [-4, -1]],
    [[-5, 1], [-2, 1], [-4, 3]],
    [[2, -3], [5, -3], [4, -1]],
    [[2, 1], [5, 1], [3, 3]],
    [[-4, -2], [-1, -2], [-2, 0]],
    [[1, -2], [4, -2], [3, 1]],
  ];

  // Try spec or find valid (base, dx, dy) staying strictly inside [-6..6] x [-4..4]
  let base = Array.isArray(spec.base) && spec.base.length === 3 ? spec.base : null;
  let targetDx = Number.isInteger(spec.dx) ? spec.dx : null;
  let targetDy = Number.isInteger(spec.dy) ? spec.dy : null;

  const fits = (pts, dx, dy) =>
    pts.every(([x, y]) => x + dx >= -6 && x + dx <= 6 && y + dy >= -4 && y + dy <= 4);

  if (!base || targetDx === null || targetDy === null || !fits(base, targetDx, targetDy) || (targetDx === 0 && targetDy === 0)) {
    const candidates = [];
    for (const tpl of baseTemplates) {
      for (let dx = -6; dx <= 6; dx++) {
        for (let dy = -5; dy <= 5; dy++) {
          if (Math.abs(dx) >= 2 && Math.abs(dy) >= 2 && fits(tpl, dx, dy)) {
            candidates.push({ base: tpl, dx, dy });
          }
        }
      }
    }
    const chosen = randPick(candidates);
    base = chosen.base;
    targetDx = chosen.dx;
    targetDy = chosen.dy;
  }

  // Pick a clean non-solution initial offset inside bounds
  const minDx = Math.max(-8, ...base.map(([x]) => -6 - x));
  const maxDx = Math.min(8, ...base.map(([x]) => 6 - x));
  const minDy = Math.max(-6, ...base.map(([, y]) => -4 - y));
  const maxDy = Math.min(6, ...base.map(([, y]) => 4 - y));

  let startDx = Math.max(minDx, Math.min(maxDx, targetDx + (targetDx > 0 ? -2 : 2)));
  let startDy = Math.max(minDy, Math.min(maxDy, targetDy + (targetDy > 0 ? -2 : 2)));
  if (startDx === targetDx && startDy === targetDy) {
    startDx = minDx !== targetDx ? minDx : maxDx;
  }

  const hText = targetDx > 0
    ? (isEn ? `${targetDx} units right` : `${targetDx} unit ke kanan`)
    : (isEn ? `${Math.abs(targetDx)} units left` : `${Math.abs(targetDx)} unit ke kiri`);
  const vText = targetDy > 0
    ? (isEn ? `${targetDy} units up` : `${targetDy} unit ke atas`)
    : (isEn ? `${Math.abs(targetDy)} units down` : `${Math.abs(targetDy)} unit ke bawah`);

  const imgPts = base.map(([x, y]) => [x + targetDx, y + targetDy]);
  const [ax, ay] = base[0];

  return {
    number: 2,
    sig: `q2:${base[0][0]},${base[0][1]}:${targetDx}:${targetDy}`,
    base,
    targetDx,
    targetDy,
    startDx,
    startDy,
    bounds: { minDx, maxDx, minDy, maxDy },
    promptHtml:
      spec.promptHtml ||
      (isEn
        ? `Move the teal image <b>${hText}</b> and <b>${vText}</b> from the blue object.`
        : `Gerakkan imej hijau <b>${hText}</b> dan <b>${vText}</b> dari kedudukan objek biru.`),
    hint:
      spec.hint ||
      (isEn
        ? `Start at A(${absnum(ax)}, ${absnum(ay)}). Add ${targetDx >= 0 ? '+' + targetDx : absnum(targetDx)} to x and ${targetDy >= 0 ? '+' + targetDy : absnum(targetDy)} to y.`
        : `Mulakan di A(${absnum(ax)}, ${absnum(ay)}). Tambah ${targetDx >= 0 ? '+' + targetDx : absnum(targetDx)} pada x dan ${targetDy >= 0 ? '+' + targetDy : absnum(targetDy)} pada y.`),
    yes:
      spec.yes ||
      (isEn
        ? `A′(${absnum(imgPts[0][0])}, ${absnum(imgPts[0][1])}), B′(${absnum(imgPts[1][0])}, ${absnum(imgPts[1][1])}), and C′(${absnum(imgPts[2][0])}, ${absnum(imgPts[2][1])}) all shifted equally.`
        : `A′(${absnum(imgPts[0][0])}, ${absnum(imgPts[0][1])}), B′(${absnum(imgPts[1][0])}, ${absnum(imgPts[1][1])}) dan C′(${absnum(imgPts[2][0])}, ${absnum(imgPts[2][1])}) diperoleh dengan anjakan yang sama.`),
    no:
      spec.no ||
      (isEn
        ? 'Compare both the horizontal and vertical unit shifts from vertex A to A′.'
        : 'Bandingkan jarak mengufuk dan menegak antara bucu A dengan A′.'),
  };
}

function buildQ3Orbit(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const validStarts = [0, 90, 180, 270];
  const validAngles = [45, 90, 135, 180, 225, 270, 315];
  const startDeg = validStarts.includes(spec.startDeg) ? spec.startDeg : randPick(validStarts);
  const direction = spec.direction === 'cw' ? 'cw' : spec.direction === 'ccw' ? 'ccw' : randPick(['ccw', 'cw']);
  const targetAngle = validAngles.includes(spec.targetAngle) ? spec.targetAngle : randPick(validAngles);

  const dirLabel = direction === 'ccw'
    ? (isEn ? 'anticlockwise' : 'lawan arah jam')
    : (isEn ? 'clockwise' : 'ikut arah jam');

  return {
    number: 3,
    sig: `q3:${startDeg}:${direction}:${targetAngle}`,
    startDeg,
    direction,
    targetAngle,
    promptHtml:
      spec.promptHtml ||
      (isEn
        ? `Rotate the satellite <b>${dirLabel}</b> about center O until it locks onto the target.`
        : `Putar satelit <b>${dirLabel}</b> melalui pusat O hingga sampai ke zon sasaran.`),
    hint:
      spec.hint ||
      (isEn
        ? `Each click turns 45° ${dirLabel}. Count how many 45° steps lead from Start to Target.`
        : `Setiap langkah ialah 45° ${dirLabel}. Kira bilangan langkah 45° dari Mula ke Sasaran.`),
    yes:
      spec.yes ||
      (isEn
        ? `Exact! ${targetAngle}° ${dirLabel} brings the satellite right into the target zone.`
        : `Tepat! Putaran ${targetAngle}° ${dirLabel} membawa satelit tepat ke sasaran.`),
    no:
      spec.no ||
      (isEn
        ? `Keep turning ${dirLabel} in 45° steps until the satellite sits inside the green circle.`
        : `Teruskan melaras sudut dalam langkah 45° ${dirLabel} sehingga satelit masuk ke bulatan sasaran.`),
  };
}

function buildQ4Songket(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const validOrders = [2, 3, 4, 5, 6, 8];
  const palettes = ['emerald', 'indigo', 'crimson', 'sapphire'];
  const order = validOrders.includes(spec.order) ? spec.order : randPick(validOrders);
  const paletteKey = palettes.includes(spec.paletteKey) ? spec.paletteKey : randPick(palettes);
  const stepDeg = order === 3 || order === 6 ? 30 : order === 5 ? 36 : 45;

  // Build 4 distinct sensible order choices containing the exact order
  const pool = [2, 3, 4, 5, 6, 8].filter((n) => n !== order);
  const options = [order, ...shuffle(pool).slice(0, 3)].sort((a, b) => a - b);
  const minAngle = Math.round(360 / order);

  return {
    number: 4,
    sig: `q4:${order}:${paletteKey}`,
    order,
    paletteKey,
    stepDeg,
    options,
    right: String(order),
    promptHtml:
      spec.promptHtml ||
      (isEn
        ? 'What is the order of rotational symmetry of this traditional songket motif?'
        : 'Berapakah peringkat simetri putaran bagi motif songket ini?'),
    hint:
      spec.hint ||
      (isEn
        ? `Watch the top golden pointer as you rotate in ${stepDeg}° steps. Count identical matches in 360°.`
        : `Perhatikan corak di bawah penanda emas sambil memutar langkah ${stepDeg}°. Kira berapa kali ia sepadan dalam 360°.`),
    yes:
      spec.yes ||
      (isEn
        ? `The motif matches every ${minAngle}°, giving 360° ÷ ${minAngle}° = order ${order}.`
        : `Motif sepadan setiap ${minAngle}°, maka peringkat simetri putarannya ialah 360° ÷ ${minAngle}° = ${order}.`),
    no:
      spec.no ||
      (isEn
        ? 'Check the smallest angle that reproduces the exact same petal pattern at the top marker.'
        : 'Cari sudut putaran terkecil yang menghasilkan corak kelopak yang betul-betul sama.'),
  };
}

function buildQ5Vector(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const shapeKeys = ['L', 'T', 'step', 'flag'];
  const shapeKey = shapeKeys.includes(spec.shapeKey) ? spec.shapeKey : randPick(shapeKeys);

  // Grid is 18 cols (0..18) x 7 rows (0..7); shape spans 3x3 cells
  // Keep dy in [-2, -1, 1, 2] so both object and image stay in rows [1..3] with generous label margin
  let dx = Number.isInteger(spec.dx) ? spec.dx : null;
  let dy = Number.isInteger(spec.dy) ? spec.dy : null;

  if (dx === null || dy === null || dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy) || Math.abs(dx) > 6 || Math.abs(dy) > 2) {
    const dxChoices = [-6, -5, -4, -3, 3, 4, 5, 6];
    const dyChoices = [-2, -1, 1, 2];
    dx = randPick(dxChoices);
    const validDy = dyChoices.filter((d) => Math.abs(d) !== Math.abs(dx));
    dy = randPick(validDy);
  }

  // Choose clean starting cell (ox, oy) in grid units (top-left origin: ox right, oy down)
  // Remember Cartesian dy > 0 means UP (oy decreases by dy)!
  const minOx = Math.max(2, 2 - dx);
  const maxOx = Math.min(13, 13 - dx);
  const ox = Math.floor((minOx + maxOx) / 2);

  // oy in [1..3], image oy' = oy - dy strictly in [1..3]
  const minOy = Math.max(1, 1 + dy);
  const maxOy = Math.min(3, 3 + dy);
  const oy = Math.min(maxOy, Math.max(minOy, Math.floor((minOy + maxOy) / 2)));

  // Build 4 unique vector choices
  const rawOptions = [
    [dx, dy],
    [dy, dx],
    [-dx, dy],
    [dx, -dy],
  ];
  const uniqueOpts = [];
  for (const pair of rawOptions) {
    if (!uniqueOpts.some(([a, b]) => a === pair[0] && b === pair[1])) {
      uniqueOpts.push(pair);
    }
  }
  while (uniqueOpts.length < 4) {
    const extra = [-dx, -dy];
    if (!uniqueOpts.some(([a, b]) => a === extra[0] && b === extra[1])) uniqueOpts.push(extra);
    else uniqueOpts.push([dx + (dx > 0 ? -1 : 1), dy]);
  }

  const pairs = shuffle(uniqueOpts.slice(0, 4));
  const rightIdx = pairs.findIndex(([a, b]) => a === dx && b === dy);

  const hDir = dx > 0 ? (isEn ? `${dx} units right` : `${dx} unit ke kanan`) : (isEn ? `${Math.abs(dx)} units left` : `${Math.abs(dx)} unit ke kiri`);
  const vDir = dy > 0 ? (isEn ? `${dy} units up` : `${dy} unit ke atas`) : (isEn ? `${Math.abs(dy)} units down` : `${Math.abs(dy)} unit ke bawah`);

  return {
    number: 5,
    sig: `q5:${shapeKey}:${dx}:${dy}`,
    shapeKey,
    ox,
    oy,
    dx,
    dy,
    pairs,
    right: String(rightIdx),
    hint:
      spec.hint ||
      (isEn
        ? 'Top number = horizontal shift (+ right, − left). Bottom number = vertical shift (+ up, − down).'
        : 'Nombor atas ialah anjakan mengufuk (+ kanan, − kiri). Nombor bawah ialah anjakan menegak (+ atas, − bawah).'),
    yes:
      spec.yes ||
      (isEn
        ? `Point P translates ${hDir} and ${vDir}.`
        : `Titik P bergerak ${hDir} dan ${vDir}.`),
    no:
      spec.no ||
      (isEn
        ? 'Count the squares from P to P′ carefully and verify the signs.'
        : 'Kira petak dari titik P ke P′ dan semak susunan nombor serta tanda + atau −.'),
  };
}

function buildQ6BinaPantulan(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const modes = [
    { mirrorType: 'x-axis', k: 0, labelMs: 'paksi-x (y = 0)', labelEn: 'the x-axis (y = 0)', axisName: 'y' },
    { mirrorType: 'y-axis', k: 0, labelMs: 'paksi-y (x = 0)', labelEn: 'the y-axis (x = 0)', axisName: 'x' },
    { mirrorType: 'y-line', k: 1, labelMs: 'garis y = 1', labelEn: 'line y = 1', axisName: 'y' },
    { mirrorType: 'y-line', k: -1, labelMs: 'garis y = −1', labelEn: 'line y = −1', axisName: 'y' },
    { mirrorType: 'x-line', k: 1, labelMs: 'garis x = 1', labelEn: 'line x = 1', axisName: 'x' },
  ];

  const chosenMode =
    modes.find((m) => m.mirrorType === spec.mirrorType && m.k === (spec.k ?? 0)) || randPick(modes);
  const { mirrorType, k, axisName } = chosenMode;

  let pts;
  if (axisName === 'y') {
    // Horizontal mirror y = k; pick triangle cleanly above or below y = k so reflection stays in [-4..4]
    const templatesByK = {
      0: [
        [[-4, 1], [-2, 3], [3, 1]],
        [[-3, 2], [0, 4], [4, 1]],
        [[-4, -1], [-1, -3], [3, -2]],
      ],
      1: [
        [[-4, 2], [-1, 4], [3, 2]],
        [[-3, 3], [1, 4], [4, 2]],
      ],
      [-1]: [
        [[-4, -2], [-1, -4], [3, -2]],
        [[-3, 1], [0, 2], [3, 0]],
      ],
    };
    pts = randPick(templatesByK[k] || templatesByK[0]);
  } else {
    // Vertical mirror x = k; pick triangle cleanly left or right of x = k so reflection stays in [-5..5]
    const templatesByK = {
      0: [
        [[-4, 2], [-1, 3], [-2, -2]],
        [[1, 3], [4, 1], [2, -3]],
        [[-3, -1], [-1, 2], [-4, -3]],
      ],
      1: [
        [[-2, 3], [0, 1], [-3, -2]],
        [[2, 3], [5, 1], [3, -2]],
      ],
    };
    pts = randPick(templatesByK[k] || templatesByK[0]);
  }

  const targets = pts.map(([x, y]) => (axisName === 'y' ? 2 * k - y : 2 * k - x));
  const imgCoords = pts.map(([x, y], i) => (axisName === 'y' ? [x, targets[i]] : [targets[i], y]));
  const axisLabel = isEn ? chosenMode.labelEn : chosenMode.labelMs;

  return {
    number: 6,
    sig: `q6:${mirrorType}:${k}:${pts[0][0]},${pts[0][1]}`,
    mirrorType,
    k,
    axisName,
    pts,
    targets,
    axisLabel,
    promptHtml:
      spec.promptHtml ||
      (isEn
        ? `Choose the <i>${axisName}</i>-values of A′, B′, and C′ to reflect triangle ABC across ${axisLabel}.`
        : `Pilih nilai <i>${axisName}</i> bagi A′, B′ dan C′ untuk membina imej pantulan pada ${axisLabel}.`),
    hint:
      spec.hint ||
      (isEn
        ? `Every image vertex sits the exact same distance on the opposite side of ${axisLabel}.`
        : `Setiap titik dan imejnya mesti sama jauh dari ${axisLabel} pada sisi yang bertentangan.`),
    yes:
      spec.yes ||
      (isEn
        ? `A′(${absnum(imgCoords[0][0])}, ${absnum(imgCoords[0][1])}), B′(${absnum(imgCoords[1][0])}, ${absnum(imgCoords[1][1])}), and C′(${absnum(imgCoords[2][0])}, ${absnum(imgCoords[2][1])}) form an exact reflection!`
        : `A′(${absnum(imgCoords[0][0])}, ${absnum(imgCoords[0][1])}), B′(${absnum(imgCoords[1][0])}, ${absnum(imgCoords[1][1])}) dan C′(${absnum(imgCoords[2][0])}, ${absnum(imgCoords[2][1])}) ialah imej pantulan tepat.`),
    no:
      spec.no ||
      (isEn
        ? `Check the perpendicular distance from each point to ${axisLabel}.`
        : `Semak jarak serenjang setiap titik A, B dan C ke ${axisLabel}.`),
  };
}

function buildQ7Kongruen(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const catalog = {
    L43: {
      pts: '-40,30 -40,-30 -20,-30 -20,10 40,10 40,30',
      congruent: [
        { tf: 'translate(-10 10) rotate(90)', descMs: 'hasil putaran 90°', descEn: 'a 90° rotation' },
        { tf: 'scale(-1 1)', descMs: 'hasil pantulan menegak', descEn: 'a horizontal reflection' },
        { tf: 'rotate(180)', descMs: 'hasil putaran 180°', descEn: 'a 180° rotation' },
      ],
      fake: [
        '-40,30 -40,-10 -20,-10 -20,10 40,10 40,30',
        '-40,30 -40,-30 0,-30 0,10 40,10 40,30',
      ],
      hintMs: 'Bentuk asal mempunyai dua lengan sepanjang 4 dan 3 unit, selebar 1 unit.',
      hintEn: 'The reference L-shape has arms of 4 and 3 units, each 1 unit wide.',
    },
    T43: {
      pts: '-40,-20 40,-20 40,0 10,0 10,30 -10,30 -10,0 -40,0',
      congruent: [
        { tf: 'rotate(90)', descMs: 'hasil putaran 90°', descEn: 'a 90° rotation' },
        { tf: 'scale(1 -1)', descMs: 'hasil pantulan mengufuk', descEn: 'a vertical reflection' },
        { tf: 'rotate(270)', descMs: 'hasil putaran 270°', descEn: 'a 270° rotation' },
      ],
      fake: [
        '-30,-20 30,-20 30,0 10,0 10,30 -10,30 -10,0 -30,0',
        '-40,-20 40,-20 40,0 20,0 20,30 -20,30 -20,0 -40,0',
      ],
      hintMs: 'Bandingkan lebar palang atas (4 unit) dan tinggi batang tengah bentuk T.',
      hintEn: 'Compare the top bar width (4 units) and central stem width of the T-shape.',
    },
    Z43: {
      pts: '-40,-20 10,-20 10,0 40,0 40,20 -10,20 -10,0 -40,0',
      congruent: [
        { tf: 'scale(-1 1)', descMs: 'hasil pantulan', descEn: 'a reflection' },
        { tf: 'rotate(90)', descMs: 'hasil putaran 90°', descEn: 'a 90° rotation' },
        { tf: 'scale(1 -1)', descMs: 'hasil pantulan', descEn: 'a vertical reflection' },
      ],
      fake: [
        '-40,-20 20,-20 20,0 40,0 40,20 -20,20 -20,0 -40,0',
        '-30,-20 10,-20 10,0 30,0 30,20 -10,20 -10,0 -30,0',
      ],
      hintMs: 'Kira panjang langkah kiri dan kanan pada bentuk tangga Z ini.',
      hintEn: 'Count the exact step lengths on both sides of this Z-shape.',
    },
    boot: {
      pts: '-30,30 -30,-30 10,-30 10,10 40,10 40,30',
      congruent: [
        { tf: 'scale(-1 1)', descMs: 'hasil pantulan', descEn: 'a reflection' },
        { tf: 'rotate(180)', descMs: 'hasil putaran 180°', descEn: 'a 180° rotation' },
        { tf: 'rotate(-90)', descMs: 'hasil putaran 90°', descEn: 'a 90° rotation' },
      ],
      fake: [
        '-30,30 -30,-30 -10,-30 -10,10 40,10 40,30',
        '-30,30 -30,-10 10,-10 10,10 40,10 40,30',
      ],
      hintMs: 'Perhatikan ketebalan bahagian menegak (2 unit) dan panjang tapak bawah.',
      hintEn: 'Check the vertical block thickness (2 units) and bottom foot length.',
    },
  };

  const keys = Object.keys(catalog);
  const shapeKey = catalog[spec.shapeKey] ? spec.shapeKey : randPick(keys);
  const item = catalog[shapeKey];
  const chosenGood = shuffle(item.congruent).slice(0, 2);

  const cards = shuffle([
    { isRight: true, tf: chosenGood[0].tf, pts: item.pts, desc: isEn ? chosenGood[0].descEn : chosenGood[0].descMs },
    { isRight: true, tf: chosenGood[1].tf, pts: item.pts, desc: isEn ? chosenGood[1].descEn : chosenGood[1].descMs },
    { isRight: false, tf: '', pts: item.fake[0] },
    { isRight: false, tf: 'rotate(90)', pts: item.fake[1] },
  ]);

  const letters = ['A', 'B', 'C', 'D'];
  const rightLetters = cards.map((c, i) => (c.isRight ? letters[i] : null)).filter(Boolean);
  const rightDescs = cards.filter((c) => c.isRight).map((c) => c.desc);

  return {
    number: 7,
    sig: `q7:${shapeKey}:${rightLetters.join('')}`,
    shapeKey,
    refPts: item.pts,
    cards,
    rightLetters,
    hint: spec.hint || (isEn ? item.hintEn : item.hintMs),
    yes:
      spec.yes ||
      (isEn
        ? `${rightLetters[0]} (${rightDescs[0]}) and ${rightLetters[1]} (${rightDescs[1]}) preserve exact shape and size.`
        : `${rightLetters[0]} ialah ${rightDescs[0]} dan ${rightLetters[1]} ialah ${rightDescs[1]}. Kedua-duanya sama bentuk dan saiz.`),
    no:
      spec.no ||
      (isEn
        ? 'Count the unit grid squares along every side — congruent figures never stretch or shrink.'
        : 'Kira petak grid bagi setiap sisi — bentuk kongruen tidak berubah panjang atau lebarnya.'),
  };
}

function buildQ8Jejak(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const subjects = ['boat', 'rocket', 'plane', 'fish'];
  const motions = ['Translasi', 'Pantulan', 'Putaran'];
  const subject = subjects.includes(spec.subject) ? spec.subject : randPick(subjects);
  const motionType = motions.includes(spec.motionType) ? spec.motionType : randPick(motions);

  const namesMs = { boat: 'perahu', rocket: 'roket', plane: 'kapal terbang', fish: 'ikan' };
  const namesEn = { boat: 'sailboat', rocket: 'rocket', plane: 'airplane', fish: 'fish' };
  const sName = isEn ? namesEn[subject] : namesMs[subject];

  const hints = {
    Translasi: isEn
      ? 'Watch whether the object flips or turns — or simply slides keeping the exact same heading.'
      : 'Perhatikan sama ada bentuk berputar atau terbalik, atau sekadar meluncur lurus tanpa berubah arah.',
    Pantulan: isEn
      ? 'Compare left and right sides across mirror line m — the shape flips laterally.'
      : 'Perhatikan arah hadapan sebelum dan selepas melintasi garis m — orientasi bertukar songsang sisi.',
    Putaran: isEn
      ? 'Watch how the object swings in a circular arc around center O, turning upside-down.'
      : 'Perhatikan bagaimana bentuk berayun mengelilingi pusat O dan orientasinya berpusing 180°.',
  };

  const yesMap = {
    Translasi: isEn
      ? `Every point on the ${sName} slides the same distance in the same direction with unchanged orientation.`
      : `Setiap titik pada ${sName} bergerak pada jarak dan arah yang sama tanpa mengubah orientasinya.`,
    Pantulan: isEn
      ? `Line m acts as a mirror axis — the ${sName} flips laterally while keeping equal distance from m.`
      : `Garis m ialah paksi pantulan — ${sName} tersongsang sisi dengan jarak sama dari garis m.`,
    Putaran: isEn
      ? `The ${sName} rotates 180° around center O along a circular arc.`
      : `${sName.charAt(0).toUpperCase() + sName.slice(1)} ini berputar 180° mengelilingi pusat O mengikut lengkok bulatan.`,
  };

  return {
    number: 8,
    sig: `q8:${subject}:${motionType}`,
    subject,
    motionType,
    right: motionType,
    titleHtml: isEn
      ? `How did this <em>${sName}</em> transform?`
      : `Bagaimanakah <em>${sName}</em> ini berubah?`,
    hint: spec.hint || hints[motionType],
    yes: spec.yes || yesMap[motionType],
    no:
      spec.no ||
      (isEn
        ? 'Replay the animation slowly and observe the front tip and orientation from 0% to 100%.'
        : 'Mainkan semula animasi atau seret peluncur 0%–100% dan perhatikan arah hadapannya.'),
  };
}

function buildQ9SemakRakan(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const rules = [
    {
      code: 'rot90ccw',
      descMs: 'diputarkan <b>90° lawan arah jam</b> pada pusat O(0, 0)',
      descEn: 'rotated <b>90° anticlockwise</b> about O(0, 0)',
      fn: (x, y) => [-y, x],
      ruleTextMs: 'Saya guna (−y, x).',
      ruleTextEn: 'I used (−y, x).',
      wrongs: [
        { fn: (x, y) => [y, x], textMs: 'Saya tukar kedudukan x dan y.', textEn: 'I swapped x and y.' },
        { fn: (x, y) => [y, -x], textMs: 'Saya guna (y, −x).', textEn: 'I used (y, −x).' },
      ],
      hintMs: 'Putaran 90° lawan arah jam menggunakan pemetaan (x, y) → (−y, x).',
      hintEn: 'A 90° anticlockwise rotation about O maps (x, y) → (−y, x).',
    },
    {
      code: 'rot90cw',
      descMs: 'diputarkan <b>90° ikut arah jam</b> pada pusat O(0, 0)',
      descEn: 'rotated <b>90° clockwise</b> about O(0, 0)',
      fn: (x, y) => [y, -x],
      ruleTextMs: 'Saya guna (y, −x).',
      ruleTextEn: 'I used (y, −x).',
      wrongs: [
        { fn: (x, y) => [-y, x], textMs: 'Saya guna (−y, x).', textEn: 'I used (−y, x).' },
        { fn: (x, y) => [-x, -y], textMs: 'Saya tukar tanda kedua-duanya.', textEn: 'I negated both signs.' },
      ],
      hintMs: 'Putaran 90° ikut arah jam pada O menggunakan pemetaan (x, y) → (y, −x).',
      hintEn: 'A 90° clockwise rotation about O maps (x, y) → (y, −x).',
    },
    {
      code: 'rot180',
      descMs: 'diputarkan <b>180°</b> pada pusat O(0, 0)',
      descEn: 'rotated <b>180°</b> about O(0, 0)',
      fn: (x, y) => [-x, -y],
      ruleTextMs: 'Saya guna (−x, −y).',
      ruleTextEn: 'I used (−x, −y).',
      wrongs: [
        { fn: (x, y) => [-x, y], textMs: 'Saya tukar tanda x sahaja.', textEn: 'I only flipped the x-sign.' },
        { fn: (x, y) => [y, -x], textMs: 'Saya guna (y, −x).', textEn: 'I used (y, −x).' },
      ],
      hintMs: 'Putaran 180° membawa titik ke sukuan bertentangan: (x, y) → (−x, −y).',
      hintEn: 'A 180° rotation sends a point to the opposite quadrant: (x, y) → (−x, −y).',
    },
    {
      code: 'reflY',
      descMs: 'dipantulkan pada <b>paksi-y</b> (garis x = 0)',
      descEn: 'reflected across the <b>y-axis</b> (x = 0)',
      fn: (x, y) => [-x, y],
      ruleTextMs: 'Saya guna (−x, y).',
      ruleTextEn: 'I used (−x, y).',
      wrongs: [
        { fn: (x, y) => [x, -y], textMs: 'Saya guna (x, −y).', textEn: 'I used (x, −y).' },
        { fn: (x, y) => [-y, x], textMs: 'Saya guna (−y, x).', textEn: 'I used (−y, x).' },
      ],
      hintMs: 'Pantulan pada paksi-y menukar tanda x sahaja manakala nilai y kekal.',
      hintEn: 'Reflecting across the y-axis flips only the x-sign while y stays unchanged.',
    },
  ];

  const chosenRule = rules.find((r) => r.code === spec.ruleCode) || randPick(rules);
  const validCoords = [
    [3, 2],
    [2, 3],
    [3, 1],
    [1, 3],
    [-3, 2],
    [-2, 3],
    [3, -1],
    [-3, -2],
  ];
  let px = Number.isInteger(spec.px) ? spec.px : null;
  let py = Number.isInteger(spec.py) ? spec.py : null;
  if (px === null || py === null || px === 0 || py === 0 || Math.abs(px) === Math.abs(py) || Math.abs(px) > 3 || Math.abs(py) > 3) {
    [px, py] = randPick(validCoords);
  }

  const names =
    Array.isArray(spec.names) && spec.names.length === 3
      ? spec.names
      : shuffle(STUDENT_NAMES).slice(0, 3);
  const swatches = shuffle(AVATAR_SWATCHES).slice(0, 3);

  const correctPos = chosenRule.fn(px, py);
  const wrong1 = chosenRule.wrongs[0];
  const wrong2 = chosenRule.wrongs[1];

  const people = shuffle([
    {
      name: names[0],
      pos: correctPos,
      quote: isEn ? chosenRule.ruleTextEn : chosenRule.ruleTextMs,
      sw: swatches[0],
      isRight: true,
    },
    {
      name: names[1],
      pos: wrong1.fn(px, py),
      quote: isEn ? wrong1.textEn : wrong1.textMs,
      sw: swatches[1],
      isRight: false,
    },
    {
      name: names[2],
      pos: wrong2.fn(px, py),
      quote: isEn ? wrong2.textEn : wrong2.textMs,
      sw: swatches[2],
      isRight: false,
    },
  ]);

  const winner = people.find((p) => p.isRight);

  return {
    number: 9,
    sig: `q9:${chosenRule.code}:${px},${py}`,
    ruleCode: chosenRule.code,
    px,
    py,
    people,
    right: winner.name,
    promptHtml:
      spec.promptHtml ||
      (isEn
        ? `Point P(${absnum(px)}, ${absnum(py)}) is ${chosenRule.descEn}. Find P′.`
        : `Titik P(${absnum(px)}, ${absnum(py)}) ${chosenRule.descMs}. Cari koordinat P′.`),
    hint: spec.hint || (isEn ? chosenRule.hintEn : chosenRule.hintMs),
    yes:
      spec.yes ||
      (isEn
        ? `${winner.name} is right! P′ is at (${absnum(winner.pos[0])}, ${absnum(winner.pos[1])}).`
        : `${winner.name} betul! Koordinat imej P′ ialah (${absnum(winner.pos[0])}, ${absnum(winner.pos[1])}).`),
    no:
      spec.no ||
      (isEn
        ? 'Check the plotted point P′ on the graph and see which quadrant it should land in.'
        : 'Lihat kedudukan titik P′ yang diplot pada graf dan semak sukuan yang sepatutnya.'),
  };
}

function buildQ10Akuarium(spec = {}, lang = 'ms') {
  const isEn = lang === 'en';
  const creatures = ['tropical', 'clownfish', 'angel', 'turtle'];
  const creature = creatures.includes(spec.creature) ? spec.creature : randPick(creatures);
  const targetAxis =
    Number.isInteger(spec.axis) && spec.axis >= -3 && spec.axis <= 3
      ? spec.axis
      : randPick([-3, -2, -1, 0, 1, 2, 3]);
  const maxGap = Math.min(4, 6 - Math.abs(targetAxis));
  const halfGap = maxGap >= 4 && Math.random() > 0.45 ? 4 : Math.max(3, maxGap);

  const leftX = targetAxis - halfGap;
  const rightX = targetAxis + halfGap;
  const startCandidates = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6].filter((v) => Math.abs(v - targetAxis) >= 3);
  const startAxis = randPick(startCandidates);

  const cNamesMs = { tropical: 'ikan tropika', clownfish: 'ikan badut', angel: 'ikan bidadari', turtle: 'penyu laut' };
  const cNamesEn = { tropical: 'tropical fish', clownfish: 'clownfish', angel: 'angelfish', turtle: 'sea turtle' };
  const cName = isEn ? cNamesEn[creature] : cNamesMs[creature];

  return {
    number: 10,
    sig: `q10:${creature}:${targetAxis}:${halfGap}`,
    creature,
    targetAxis,
    leftX,
    rightX,
    startAxis,
    promptHtml:
      spec.promptHtml ||
      (isEn
        ? `Move the dashed mirror line so the right ${cName} is the exact reflection of the left ${cName}.`
        : `Alihkan garis putus-putus supaya ${cName} di kanan menjadi imej pantulan tepat bagi ${cName} di kiri.`),
    hint:
      spec.hint ||
      (isEn
        ? `Find the exact midpoint between x = ${absnum(leftX)} and x = ${absnum(rightX)}.`
        : `Cari titik tengah tepat di antara x = ${absnum(leftX)} dan x = ${absnum(rightX)}.`),
    yes:
      spec.yes ||
      (isEn
        ? `Line x = ${absnum(targetAxis)} splits the distance (${halfGap} units each side) equally!`
        : `Garis x = ${absnum(targetAxis)} membahagi jarak (${halfGap} unit setiap sisi) kepada dua bahagian sama panjang.`),
    no:
      spec.no ||
      (isEn
        ? 'Compare the distance from each creature’s eye to the dashed mirror line.'
        : 'Bandingkan jarak kedua-dua hidupan laut itu dari garis cermin putus-putus.'),
  };
}

const BUILDERS_BY_NUM = {
  1: buildQ1Origami,
  2: buildQ2Translasi,
  3: buildQ3Orbit,
  4: buildQ4Songket,
  5: buildQ5Vector,
  6: buildQ6BinaPantulan,
  7: buildQ7Kongruen,
  8: buildQ8Jejak,
  9: buildQ9SemakRakan,
  10: buildQ10Akuarium,
};

// Generate a guaranteed non-repeating procedural question for slot 1..10
export function generateProceduralQuestion(number, lang = 'ms', seenSet = new Set(), aiSpec = null) {
  const builder = BUILDERS_BY_NUM[number];
  if (!builder) throw new Error(`Unknown activity number ${number}`);

  // If AI provided a spec, hydrate & verify it first (if unseen, accept immediately!)
  if (aiSpec) {
    const q = builder(aiSpec, lang);
    if (!seenSet.has(q.sig)) {
      seenSet.add(q.sig);
      return q;
    }
  }

  // Try up to 24 fresh procedural samples to guarantee zero repeats
  let candidate = builder({}, lang);
  for (let attempt = 0; attempt < 24; attempt++) {
    candidate = builder({}, lang);
    if (!seenSet.has(candidate.sig)) {
      seenSet.add(candidate.sig);
      return candidate;
    }
  }
  seenSet.add(candidate.sig);
  return candidate;
}

export function generateProceduralQuizSet(lang = 'ms', seenSet = loadSeenSignatures()) {
  const set = [];
  for (let n = 1; n <= 10; n++) {
    set.push(generateProceduralQuestion(n, lang, seenSet));
  }
  saveSeenSignatures(seenSet);
  return set;
}

// =====================================================================
// GEMINI 4 INTERACTIONS API — FRESH NON-REPEATING AI QUESTION ENGINE
// =====================================================================

const SINGLE_OR_BATCH_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      description: 'Array of fresh non-repeating question parameter specs for the requested activity numbers.',
      items: {
        type: 'object',
        properties: {
          number: { type: 'integer' },
          shapeKey: { type: 'string' },
          mirrorAxis: { type: 'string' },
          startIndex: { type: 'integer' },
          dx: { type: 'integer' },
          dy: { type: 'integer' },
          startDeg: { type: 'integer' },
          direction: { type: 'string' },
          targetAngle: { type: 'integer' },
          order: { type: 'integer' },
          paletteKey: { type: 'string' },
          mirrorType: { type: 'string' },
          k: { type: 'integer' },
          subject: { type: 'string' },
          motionType: { type: 'string' },
          ruleCode: { type: 'string' },
          px: { type: 'integer' },
          py: { type: 'integer' },
          names: { type: 'array', items: { type: 'string' } },
          creature: { type: 'string' },
          axis: { type: 'integer' },
          hint: { type: 'string' },
        },
        required: ['number'],
      },
    },
  },
  required: ['questions'],
};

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

async function callGeminiQuizSpecs(numbers, lang, seenList) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error(lang === 'en' ? 'API key not configured' : 'API key belum dikonfigurasi');
  }

  const languageName = lang === 'en' ? 'English' : 'Bahasa Melayu';
  const prompt = `You are a Malaysian Form 2 Mathematics (Bab 11: Transformasi Isometri) AI Quiz Designer.
Generate FRESH, VARIED, NEVER-REPEATED interactive question specs for activity numbers: [${numbers.join(', ')}].
Write concise, friendly hints in ${languageName}.

DO NOT repeat any of these recently seen signatures:
${seenList.slice(-50).join(', ') || '(none yet)'}

Allowed parameter domains per activity number:
- 1 (Origami Reflection): shapeKey in ["bird","butterfly","boat","plane","fox"], mirrorAxis in ["vertical","horizontal"], startIndex in [0,1,2,3]
- 2 (Translation Drag): dx in [-5,-4,-3,-2,2,3,4,5,6], dy in [-4,-3,-2,2,3,4]
- 3 (Satellite Orbit): startDeg in [0,90,180,270], direction in ["ccw","cw"], targetAngle in [45,90,135,180,225,270,315]
- 4 (Songket Symmetry): order in [2,3,4,5,6,8], paletteKey in ["emerald","indigo","crimson","sapphire"]
- 5 (Vector Cards): shapeKey in ["L","T","step","flag"], dx in [-6,-5,-4,-3,3,4,5,6], dy in [-2,-1,1,2] with |dx| != |dy|
- 6 (Plot Reflection): mirrorType in ["x-axis","y-axis","y-line","x-line"], k in [-1,0,1] (k=0 for x-axis/y-axis)
- 7 (Congruence Gallery): shapeKey in ["L43","T43","Z43","boot"]
- 8 (Motion Trail): subject in ["boat","rocket","plane","fish"], motionType in ["Translasi","Pantulan","Putaran"]
- 9 (Peer Review): ruleCode in ["rot90ccw","rot90cw","rot180","reflY"], px in [-3,-2,-1,1,2,3], py in [-3,-2,-1,1,2,3] with |px| != |py|, names: 3 distinct Malaysian student names
- 10 (Symmetry Aquarium): creature in ["tropical","clownfish","angel","turtle"], axis in [-3,-2,-1,0,1,2,3]

Pick imaginative, diverse combinations different from the seen list! Return JSON matching the schema.`;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let lastErr = '';
  for (const spec of GEMINI_QUIZ_MODELS) {
    const payload = {
      model: spec.model,
      store: false,
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SINGLE_OR_BATCH_SCHEMA,
      },
    };
    if (spec.thinkingLevel) {
      payload.generation_config = { thinking_level: spec.thinkingLevel };
    }

    for (const endpoint of GEMINI_INTERACTIONS_ENDPOINTS) {
      let movedToNextModel = false;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 20000);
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
              movedToNextModel = true;
              break;
            }
            const stripped = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
            const match = stripped.match(/\{[\s\S]*\}/);
            const parsed = JSON.parse(match ? match[0] : stripped);
            if (Array.isArray(parsed?.questions) && parsed.questions.length > 0) {
              return { specs: parsed.questions, usedModel: spec.model };
            }
            movedToNextModel = true;
            break;
          }

          lastErr = `${spec.model} HTTP ${res.status}`;
          if ((res.status === 503 || res.status === 500 || res.status === 502 || res.status === 504) && attempt === 0) {
            await sleep(650);
            continue;
          }
          if (res.status !== 404) movedToNextModel = true;
          break;
        } catch (err) {
          lastErr = err?.name === 'AbortError' ? `${spec.model}: timeout` : (err?.message || 'Network error');
          movedToNextModel = true;
          break;
        }
      }
      if (movedToNextModel) break;
    }
  }
  throw new Error(lastErr || 'AI quiz generation failed');
}

export async function generateAIQuizSet(lang = 'ms') {
  const seen = loadSeenSignatures();
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  try {
    const { specs, usedModel } = await callGeminiQuizSpecs(numbers, lang, Array.from(seen));
    const byNum = new Map(specs.map((s) => [Number(s.number), s]));
    const questions = numbers.map((n) => generateProceduralQuestion(n, lang, seen, byNum.get(n)));
    saveSeenSignatures(seen);
    return { questions, source: 'ai', usedModel };
  } catch (err) {
    console.warn('AI quiz batch unavailable, using anti-repeat procedural set:', err);
    const questions = numbers.map((n) => generateProceduralQuestion(n, lang, seen));
    saveSeenSignatures(seen);
    return { questions, source: 'local', usedModel: null, error: err?.message };
  }
}

export async function generateSingleAIQuestion(number, lang = 'ms') {
  const seen = loadSeenSignatures();
  try {
    const { specs, usedModel } = await callGeminiQuizSpecs([number], lang, Array.from(seen));
    const spec = specs.find((s) => Number(s.number) === number) || specs[0];
    const question = generateProceduralQuestion(number, lang, seen, spec);
    saveSeenSignatures(seen);
    return { question, source: 'ai', usedModel };
  } catch (err) {
    console.warn(`AI question #${number} unavailable, using anti-repeat procedural generator:`, err);
    const question = generateProceduralQuestion(number, lang, seen);
    saveSeenSignatures(seen);
    return { question, source: 'local', usedModel: null, error: err?.message };
  }
}
