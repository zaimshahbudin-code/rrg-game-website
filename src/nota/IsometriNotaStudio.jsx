import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FlipHorizontal,
  Layers,
  LayoutGrid,
  Move,
  Pause,
  Play,
  RefreshCw,
  RotateCw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import './isometriNota.css';

const CHAPTERS = [
  {
    id: '11.1',
    code: '11.1',
    shortMs: 'Pengenalan',
    shortEn: 'Intro',
    titleMs: 'Pengenalan Transformasi',
    titleEn: 'Introduction to Transformations',
    subtitleMs: 'Objek, Imej, Kekongruenan & Keserupaan',
    subtitleEn: 'Object, Image, Congruence & Similarity',
    icon: Layers,
  },
  {
    id: '11.2',
    code: '11.2',
    shortMs: 'Translasi',
    shortEn: 'Translation',
    titleMs: 'Translasi & Vektor',
    titleEn: 'Geometric Translation',
    subtitleMs: 'Anjakan seragam mengikut vektor lajur',
    subtitleEn: 'Uniform sliding by a column vector',
    icon: Move,
  },
  {
    id: '11.3',
    code: '11.3',
    shortMs: 'Pantulan',
    shortEn: 'Reflection',
    titleMs: 'Pantulan & Paksi Cermin',
    titleEn: 'Reflection & Mirror Axis',
    subtitleMs: 'Jarak serenjang sama & songsang sisi',
    subtitleEn: 'Equal perpendicular distance & lateral inversion',
    icon: FlipHorizontal,
  },
  {
    id: '11.4',
    code: '11.4',
    shortMs: 'Putaran',
    shortEn: 'Rotation',
    titleMs: 'Putaran & Sudut',
    titleEn: 'Rotation & Angles',
    subtitleMs: 'Pusat, sudut dan arah ikut atau lawan jam',
    subtitleEn: 'Center, angle, and clockwise / anticlockwise direction',
    icon: RotateCw,
  },
  {
    id: '11.5',
    code: '11.5',
    shortMs: 'Isometri',
    shortEn: 'Isometry',
    titleMs: 'Isometri & Rumusan Bab',
    titleEn: 'Isometry & Formula Summary',
    subtitleMs: 'Mengekalkan jarak, sudut & bentuk',
    subtitleEn: 'Preserving distance, angles & shape',
    icon: ShieldCheck,
  },
  {
    id: '11.6',
    code: '11.6',
    shortMs: 'Simetri Putaran',
    shortEn: 'Rotational Sym.',
    titleMs: 'Simetri Putaran',
    titleEn: 'Rotational Symmetry',
    subtitleMs: 'Peringkat simetri dalam satu pusingan 360°',
    subtitleEn: 'Order of rotational symmetry within 360°',
    icon: Compass,
  },
];

const fmtSigned = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
const fmtNum = (n) => String(n).replace('-', '−');

const VectorBadge = ({ a, b }) => (
  <span className="nota-vector-paren align-middle mx-1">
    <span className="flex flex-col items-center text-xs sm:text-sm leading-tight px-0.5">
      <span>{fmtNum(a)}</span>
      <span>{fmtNum(b)}</span>
    </span>
  </span>
);

// =====================================================================
// 11.1 · INTERACTIVE CONGRUENCE VS SIMILARITY STUDIO
// =====================================================================
const Chapter111 = ({ lang }) => {
  const isEn = lang === 'en';
  const [mode, setMode] = useState('translate'); // 'translate' | 'reflect' | 'dilate'

  // Coordinate helper for 380x236 SVG: origin at (34, 206), 24px per unit
  const sx = (x) => 34 + x * 24;
  const sy = (y) => 206 - y * 24;
  const ptStr = (pts) => pts.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ');

  const objPts = [
    [1, 1],
    [4, 1],
    [1, 5],
  ];

  const configs = {
    translate: {
      labelMs: 'Kongruen · Translasi',
      labelEn: 'Congruent · Translation',
      imgPts: [
        [6, 2],
        [9, 2],
        [6, 6],
      ],
      isCongruent: true,
      sides: ['3', '4', '5'],
      badgeMs: '✓ KONGRUEN — Bentuk & saiz kekal sama',
      badgeEn: '✓ CONGRUENT — Exact same shape & size',
      noteMs: 'Objek dialihkan tanpa ubah saiz. Panjang semua sisi kekal 3, 4 dan 5 unit.',
      noteEn: 'The shape slides cleanly. All side lengths stay 3, 4, and 5 units.',
    },
    reflect: {
      labelMs: 'Kongruen · Pantulan',
      labelEn: 'Congruent · Reflection',
      imgPts: [
        [10, 1],
        [7, 1],
        [10, 5],
      ],
      isCongruent: true,
      sides: ['3', '4', '5'],
      badgeMs: '✓ KONGRUEN — Songsang sisi tetapi saiz sama',
      badgeEn: '✓ CONGRUENT — Flipped orientation, identical size',
      noteMs: 'Walaupun arah menghadap bertukar (songsang sisi), saiz dan bentuk tetap kongruen.',
      noteEn: 'Even though orientation flips laterally, the shape and size remain identical.',
    },
    dilate: {
      labelMs: 'Serupa · Pembesaran ×1.5',
      labelEn: 'Similar · Enlargement ×1.5',
      imgPts: [
        [5.5, 1],
        [10, 1],
        [5.5, 7],
      ],
      isCongruent: false,
      sides: ['4.5', '6.0', '7.5'],
      badgeMs: '≠ BUKAN KONGRUEN — Serupa sahaja (saiz berubah)',
      badgeEn: '≠ NOT CONGRUENT — Similar only (size changed)',
      noteMs: 'Sudut kekal sama, tetapi panjang sisi membesar 1.5 kali ganda (4.5, 6.0, 7.5 unit).',
      noteEn: 'Angles stay the same, but every side scales up 1.5× (4.5, 6.0, 7.5 units).',
    },
  };

  const cur = configs[mode];

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-[1.18fr_1fr] gap-6 items-stretch">
        {/* Left: Interactive Congruence vs Similarity Stage */}
        <div className="nota-canvas-frame p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              {isEn ? 'Interactive Visual Lab' : 'Visual Interaktif'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(configs).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMode(key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    mode === key
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  {isEn ? item.labelEn : item.labelMs}
                </button>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 340 228" className="w-full h-auto max-h-[250px] select-none" role="img" aria-label="Object and Image comparison">
            {/* Subtle grid */}
            <g opacity="0.14" stroke="#334155" strokeWidth="0.8">
              {Array.from({ length: 13 }, (_, i) => (
                <line key={`vx-${i}`} x1={34 + i * 24} y1={14} x2={34 + i * 24} y2={206} />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <line key={`hy-${i}`} x1={34} y1={14 + i * 24} x2={322} y2={14 + i * 24} />
              ))}
            </g>

            {/* Optional mirror axis for reflect mode */}
            {mode === 'reflect' && (
              <g>
                <line x1={sx(5.5)} y1={18} x2={sx(5.5)} y2={204} stroke="#0d9488" strokeWidth="2" strokeDasharray="5 4" />
                <text x={sx(5.5)} y={13} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0d9488">
                  {isEn ? 'Mirror' : 'Cermin'}
                </text>
              </g>
            )}

            {/* Original Object (Blue) */}
            <polygon
              points={ptStr(objPts)}
              fill="rgba(37, 99, 235, 0.2)"
              stroke="#2563eb"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x={sx(1)} y={sy(1) - 10} width="10" height="10" fill="none" stroke="#2563eb" strokeWidth="1.2" />
            <text x={sx(2.5)} y={sy(1) + 15} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d4ed8">
              3 {isEn ? 'u' : 'u'}
            </text>
            <text x={sx(1) - 12} y={sy(3) + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d4ed8">
              4 {isEn ? 'u' : 'u'}
            </text>
            <text x={sx(2.2)} y={sy(5) - 6} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d4ed8">
              {isEn ? 'Object' : 'Objek'}
            </text>

            {/* Image (Teal if congruent, Rose if enlarged/similar) */}
            <polygon
              points={ptStr(cur.imgPts)}
              fill={cur.isCongruent ? 'rgba(13, 148, 136, 0.22)' : 'rgba(244, 63, 94, 0.18)'}
              stroke={cur.isCongruent ? '#0d9488' : '#e11d48'}
              strokeWidth="2.5"
              strokeDasharray="5 3"
              strokeLinejoin="round"
            />
            <text
              x={sx((cur.imgPts[0][0] + cur.imgPts[1][0]) / 2)}
              y={sy(cur.imgPts[0][1]) + 15}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill={cur.isCongruent ? '#0f766e' : '#be123c'}
            >
              {cur.sides[0]} u
            </text>
            <text
              x={mode === 'reflect' ? sx(10) + 15 : sx(cur.imgPts[0][0]) - 15}
              y={sy((cur.imgPts[0][1] + cur.imgPts[2][1]) / 2) + 4}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill={cur.isCongruent ? '#0f766e' : '#be123c'}
            >
              {cur.sides[1]} u
            </text>
            <text
              x={sx(cur.imgPts[2][0] + (mode === 'reflect' ? -1.2 : 1.5))}
              y={sy(cur.imgPts[2][1]) - 5}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill={cur.isCongruent ? '#0f766e' : '#be123c'}
            >
              {isEn ? 'Image' : 'Imej'}
            </text>
          </svg>

          <div
            className={`rounded-xl px-3.5 py-2.5 border text-xs sm:text-sm font-semibold flex flex-col gap-0.5 ${
              cur.isCongruent
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <span className="font-extrabold">{isEn ? cur.badgeEn : cur.badgeMs}</span>
            <span className="text-xs opacity-85">{isEn ? cur.noteEn : cur.noteMs}</span>
          </div>
        </div>

        {/* Right: Structured Concept Cards */}
        <div className="flex flex-col justify-between gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
              11.1 · {isEn ? 'Core Concept' : 'Konsep Utama'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEn ? 'What is a Transformation?' : 'Apakah itu Transformasi?'}
            </h3>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600">
              {isEn ? (
                <>
                  A <strong className="text-slate-900">transformation</strong> moves, flips, rotates, or resizes a shape on a plane. The starting shape is the <strong className="text-blue-700">Object (A)</strong> and the resulting shape is the <strong className="text-teal-700">Image (A′)</strong>.
                </>
              ) : (
                <>
                  <strong className="text-slate-900">Transformasi</strong> ialah pergerakan yang mengubah kedudukan, orientasi atau saiz suatu bentuk. Bentuk asal dipanggil <strong className="text-blue-700">Objek (A)</strong>, manakala bentuk terhasil dipanggil <strong className="text-teal-700">Imej (A′)</strong>.
                </>
              )}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5 flex-1">
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-teal-50/50 p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {isEn ? 'Congruence' : 'Kekongruenan'}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-emerald-900/80">
                {isEn
                  ? 'Exact same shape AND exact same size, even if moved, flipped, or rotated.'
                  : 'Bentuk dan saiz yang betul-betul sama, tanpa mengira kedudukan atau arah menghadap.'}
              </p>
              <div className="text-[11px] font-bold text-emerald-700 bg-white/80 rounded-lg px-2.5 py-1 w-fit border border-emerald-200">
                {isEn ? 'Sides & angles equal' : 'Sisi & sudut sama'}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/90 to-orange-50/50 p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                <Ruler className="w-4 h-4 text-amber-600 shrink-0" />
                {isEn ? 'Similarity' : 'Keserupaan'}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-amber-900/80">
                {isEn
                  ? 'Same shape and equal angles, but the size is scaled bigger or smaller.'
                  : 'Bentuk dan sudut sepadan sama, tetapi saiz menjadi lebih besar atau kecil.'}
              </p>
              <div className="text-[11px] font-bold text-amber-800 bg-white/80 rounded-lg px-2.5 py-1 w-fit border border-amber-200">
                {isEn ? 'Same shape, diff. size' : 'Bentuk sama, saiz beza'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// 11.2 · INTERACTIVE TRANSLATION PLAYGROUND + 4-STEP TUTORIAL
// =====================================================================
const Chapter112 = ({ lang }) => {
  const isEn = lang === 'en';
  const [dx, setDx] = useState(4);
  const [dy, setDy] = useState(2);
  const [animProg, setAnimProg] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [step, setStep] = useState(1);
  const rafRef = useRef(0);

  // Stop animation cleanly on unmount
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const playTranslation = () => {
    cancelAnimationFrame(rafRef.current);
    setIsPlaying(true);
    setAnimProg(0);
    const t0 = performance.now();
    const dur = 1800;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      setAnimProg(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setIsPlaying(false);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  // Piecewise horizontal-then-vertical shift matching Form 2 vector pedagogy
  const getLiveShift = (p) => {
    if (p >= 1) return [dx, dy];
    if (p <= 0.45) {
      const s = p / 0.45;
      return [dx * (s * s * (3 - 2 * s)), 0];
    }
    if (p <= 0.55) return [dx, 0];
    const s = (p - 0.55) / 0.45;
    return [dx, dy * (s * s * (3 - 2 * s))];
  };

  const [curDx, curDy] = getLiveShift(animProg);
  // Cartesian grid x in [-4..6], y in [-3..5] -> viewBox 330x252 (origin at x=126, y=162, 27px/unit)
  const gx = (x) => 126 + x * 27;
  const gy = (y) => 162 - y * 27;
  const base = [
    [-3, -1],
    [-1, -1],
    [-3, 2],
  ];
  const imgLive = base.map(([x, y]) => [x + curDx, y + curDy]);
  const ptStr = (pts) => pts.map(([x, y]) => `${gx(x)},${gy(y)}`).join(' ');

  const stepsData = [
    {
      n: 1,
      ms: 'Pilih satu bucu rujukan pada objek (contoh: Titik A).',
      en: 'Choose one reference vertex on the object (e.g., Point A).',
    },
    {
      n: 2,
      ms: 'Anjakkan secara mengufuk pada paksi-x (+4 petak ke kanan).',
      en: 'Slide horizontally along the x-axis (+4 units right).',
    },
    {
      n: 3,
      ms: 'Anjakkan secara menegak pada paksi-y (−3 petak ke bawah) dan tanda A′.',
      en: 'Slide vertically along the y-axis (−3 units down) and mark A′.',
    },
    {
      n: 4,
      ms: 'Ulang vektor yang sama untuk bucu B dan C, lalu sambung imej A′B′C′.',
      en: 'Repeat the exact same vector for B and C, then connect image A′B′C′.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Interactive Translation Playground */}
      <div className="grid lg:grid-cols-[1.18fr_1fr] gap-6 items-stretch">
        <div className="nota-canvas-frame p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
              <Move className="w-3.5 h-3.5" />
              {isEn ? 'Live Translation Simulator' : 'Simulator Translasi Interaktif'}
            </span>
            <button
              type="button"
              onClick={playTranslation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {isPlaying
                ? isEn ? 'Sliding...' : 'Bergerak...'
                : isEn ? 'Animate Shift' : 'Main Animasi'}
            </button>
          </div>

          <svg viewBox="0 0 330 246" className="w-full h-auto max-h-[258px] select-none" role="img" aria-label="Translation playground">
            <g opacity="0.14" stroke="#334155" strokeWidth="0.75">
              {Array.from({ length: 12 }, (_, i) => (
                <line key={`x-${i}`} x1={18 + i * 27} y1={12} x2={18 + i * 27} y2={234} />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <line key={`y-${i}`} x1={18} y1={12 + i * 27} x2={315} y2={12 + i * 27} />
              ))}
            </g>
            {/* Axes */}
            <line x1="18" y1={gy(0)} x2="314" y2={gy(0)} stroke="#475569" strokeWidth="1.4" />
            <line x1={gx(0)} y1="14" x2={gx(0)} y2="234" stroke="#475569" strokeWidth="1.4" />
            <text x="318" y={gy(0) + 4} fontSize="11" fontStyle="italic" fontFamily="Georgia,serif" fill="#334155">x</text>
            <text x={gx(0) + 7} y="19" fontSize="11" fontStyle="italic" fontFamily="Georgia,serif" fill="#334155">y</text>

            {/* Guide vector path from A(-3,-1) -> (-3+dx, -1) -> (-3+dx, -1+dy) */}
            <line x1={gx(-3)} y1={gy(-1)} x2={gx(-3 + dx)} y2={gy(-1)} stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="5 3" />
            <line x1={gx(-3 + dx)} y1={gy(-1)} x2={gx(-3 + dx)} y2={gy(-1 + dy)} stroke="#0d9488" strokeWidth="2.2" strokeDasharray="5 3" />
            <text x={(gx(-3) + gx(-3 + dx)) / 2} y={gy(-1) + 14} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#b45309">
              {fmtSigned(dx)}
            </text>
            <text x={gx(-3 + dx) + (dx >= 0 ? 15 : -15)} y={(gy(-1) + gy(-1 + dy)) / 2 + 4} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0f766e">
              {fmtSigned(dy)}
            </text>

            {/* Object ABC */}
            <polygon points={ptStr(base)} fill="rgba(37, 99, 235, 0.22)" stroke="#2563eb" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx={gx(-3)} cy={gy(-1)} r="4" fill="#2563eb" stroke="#fff" strokeWidth="1.5" />
            <text x={gx(-3) - 11} y={gy(-1) + 13} fontSize="11" fontWeight="800" fill="#1d4ed8">A</text>

            {/* Live Image A'B'C' */}
            <polygon points={ptStr(imgLive)} fill="rgba(13, 148, 136, 0.28)" stroke="#0d9488" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx={gx(-3 + curDx)} cy={gy(-1 + curDy)} r="4" fill="#0d9488" stroke="#fff" strokeWidth="1.5" />
            <text x={gx(-3 + curDx) + 10} y={gy(-1 + curDy) + 13} fontSize="11" fontWeight="800" fill="#0f766e">A′</text>
          </svg>

          {/* Interactive Vector Controls */}
          <div className="grid sm:grid-cols-2 gap-3 bg-white rounded-xl border border-slate-200 p-3">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-amber-700">{isEn ? 'Horizontal (a)' : 'Mengufuk (a)'}</span>
                <span className="font-mono text-slate-900">{fmtSigned(dx)}</span>
              </div>
              <input
                type="range"
                min="-1"
                max="6"
                step="1"
                value={dx}
                onChange={(e) => {
                  setDx(Number(e.target.value));
                  setAnimProg(1);
                }}
                className="w-full nota-slider"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-teal-700">{isEn ? 'Vertical (b)' : 'Menegak (b)'}</span>
                <span className="font-mono text-slate-900">{fmtSigned(dy)}</span>
              </div>
              <input
                type="range"
                min="-2"
                max="3"
                step="1"
                value={dy}
                onChange={(e) => {
                  setDy(Number(e.target.value));
                  setAnimProg(1);
                }}
                className="w-full nota-slider"
              />
            </div>
          </div>
        </div>

        {/* Right: Concept & Live Formula Card */}
        <div className="flex flex-col justify-between gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
              11.2 · {isEn ? 'Translation Vector' : 'Vektor Translasi'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEn ? 'Sliding Every Point Equally' : 'Pemindahan Seragam Setiap Titik'}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              {isEn
                ? 'Translation slides every point in the exact same direction and distance without turning or flipping.'
                : 'Translasi memindahkan semua titik mengikut arah dan jarak yang sama — objek melongsor tanpa berpusing atau terbalik.'}
            </p>
            <div className="rounded-xl bg-sky-50/80 border border-sky-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-extrabold text-sky-900 uppercase tracking-wider">
                  {isEn ? 'Active Vector' : 'Vektor Aktif'}
                </span>
                <div className="flex items-center gap-1 text-sm font-bold text-slate-800">
                  <span>T =</span>
                  <VectorBadge a={dx} b={dy} />
                </div>
              </div>
              <div className="text-xs sm:text-sm font-mono bg-white rounded-lg px-3 py-2 border border-sky-100 text-slate-700">
                A(−3, −1) + ({fmtNum(dx)}, {fmtNum(dy)}) = <strong className="text-teal-700">A′({fmtNum(-3 + dx)}, {fmtNum(-1 + dy)})</strong>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-sky-900/85 pt-1">
                <div><strong>a &gt; 0</strong> {isEn ? 'Right' : 'Kanan'} · <strong>a &lt; 0</strong> {isEn ? 'Left' : 'Kiri'}</div>
                <div><strong>b &gt; 0</strong> {isEn ? 'Up' : 'Atas'} · <strong>b &lt; 0</strong> {isEn ? 'Down' : 'Bawah'}</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-xs sm:text-sm text-slate-700 space-y-1.5">
            <div className="font-extrabold text-slate-900">
              {isEn ? 'Golden Formula:' : 'Rumus Pantas Koordinat:'}
            </div>
            <div className="font-mono text-sky-800 font-bold text-sm">
              (x′, y′) = (x + a, y + b)
            </div>
            <p className="text-xs text-slate-500">
              {isEn
                ? 'Always count horizontal movement (x) first, then vertical movement (y).'
                : 'Sentiasa kira pergerakan mengufuk (paksi-x) dahulu, diikuti menegak (paksi-y).'}
            </p>
          </div>
        </div>
      </div>

      {/* Upgraded 4-Step Construction Tutorial */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h4 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-sky-600 text-white inline-flex items-center justify-center text-xs font-mono">
              4
            </span>
            {isEn ? 'Step-by-Step: Drawing a Translated Image' : 'Tutorial Langkah demi Langkah: Melukis Imej Translasi'}
          </h4>
          <span className="text-xs font-bold text-sky-700 bg-sky-100 px-2.5 py-1 rounded-full">
            {isEn ? `Step ${step} of 4` : `Langkah ${step} / 4`}
          </span>
        </div>

        <div className="grid md:grid-cols-[1fr_250px] gap-5 items-center">
          <div className="grid gap-2">
            {stepsData.map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n)}
                className={`nota-step-card text-left px-4 py-3 rounded-xl border text-xs sm:text-sm flex items-center gap-3 cursor-pointer ${
                  step === s.n
                    ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white border-transparent shadow-sm font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 font-medium'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    step === s.n ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {s.n}
                </span>
                <span>{isEn ? s.en : s.ms}</span>
              </button>
            ))}
          </div>

          <div className="w-[240px] h-[240px] mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex items-center justify-center">
            <svg width="240" height="240" viewBox="0 0 100 100">
              <defs>
                <pattern id="notaGridT" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
                </pattern>
                <marker id="notaArrH" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto">
                  <polygon points="0,0 4,2 0,4" fill="#0284c7" />
                </marker>
                <marker id="notaArrV" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto">
                  <polygon points="0,0 4,2 0,4" fill="#0d9488" />
                </marker>
              </defs>
              <rect width="100" height="100" fill="url(#notaGridT)" />
              <polygon points="20,40 40,40 20,60" fill="rgba(37,99,235,0.22)" stroke="#1d4ed8" strokeWidth="1.2" />
              <circle cx="20" cy="40" r="2.2" fill="#1d4ed8" />
              <text x="13" y="38" fontSize="6" fill="#1d4ed8" fontWeight="bold">A</text>

              {step >= 1 && <circle cx="20" cy="40" r="4.5" fill="none" stroke="#f59e0b" strokeWidth="1.5" className="animate-pulse" />}
              {step >= 2 && (
                <g>
                  <path d="M 20 40 L 60 40" fill="none" stroke="#0284c7" strokeWidth="1.7" strokeDasharray="3,2" markerEnd="url(#notaArrH)" />
                  <text x="40" y="36" textAnchor="middle" fontSize="4.6" fill="#0369a1" fontWeight="bold">+4 x</text>
                </g>
              )}
              {step >= 3 && (
                <g>
                  <path d="M 60 40 L 60 70" fill="none" stroke="#0d9488" strokeWidth="1.7" strokeDasharray="3,2" markerEnd="url(#notaArrV)" />
                  <text x="69" y="56" textAnchor="middle" fontSize="4.6" fill="#0f766e" fontWeight="bold">−3 y</text>
                  <circle cx="60" cy="70" r="2.3" fill="#0f766e" />
                  <text x="63" y="75" fontSize="6" fill="#0f766e" fontWeight="bold">A′</text>
                </g>
              )}
              {step >= 4 && (
                <g>
                  <polygon points="60,70 80,70 60,90" fill="rgba(13,148,136,0.26)" stroke="#0f766e" strokeWidth="1.2" strokeDasharray="2,1" />
                  <path d="M 40 40 L 80 70" fill="none" stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="2,2" />
                  <path d="M 20 60 L 60 90" fill="none" stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="2,2" />
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// 11.3 · INTERACTIVE MIRROR LAB + 4-STEP TUTORIAL
// =====================================================================
const Chapter113 = ({ lang }) => {
  const isEn = lang === 'en';
  const [axisMode, setAxisMode] = useState('y-axis'); // 'y-axis' | 'x-axis' | 'x-line'
  const [step, setStep] = useState(1);

  // Cartesian x in [-5..5], y in [-4..4] -> viewBox 330x252 (center 165, 126, 27px/unit)
  const gx = (x) => 165 + x * 27;
  const gy = (y) => 126 - y * 27;
  const ptStr = (pts) => pts.map(([x, y]) => `${gx(x)},${gy(y)}`).join(' ');

  const mirrorModes = {
    'y-axis': {
      labelMs: 'Paksi-y (x = 0)',
      labelEn: 'y-axis (x = 0)',
      rule: '(x, y) → (−x, y)',
      obj: [
        [-1, 1],
        [-4, 1],
        [-4, 3],
        [-2, 3],
        [-2, 2],
        [-1, 2],
      ],
      img: [
        [1, 1],
        [4, 1],
        [4, 3],
        [2, 3],
        [2, 2],
        [1, 2],
      ],
      mirrorCoords: [gx(0), 14, gx(0), 238],
      distLine: [[-1, 1], [1, 1]],
      distText: isEn ? '1 u = 1 u' : '1 u = 1 u',
      sampleText: 'A(−1, 1) → A′(1, 1)',
    },
    'x-axis': {
      labelMs: 'Paksi-x (y = 0)',
      labelEn: 'x-axis (y = 0)',
      rule: '(x, y) → (x, −y)',
      obj: [
        [-1, 1],
        [-4, 1],
        [-4, 3],
        [-2, 3],
        [-2, 2],
        [-1, 2],
      ],
      img: [
        [-1, -1],
        [-4, -1],
        [-4, -3],
        [-2, -3],
        [-2, -2],
        [-1, -2],
      ],
      mirrorCoords: [18, gy(0), 312, gy(0)],
      distLine: [[-1, 1], [-1, -1]],
      distText: isEn ? '1 u = 1 u' : '1 u = 1 u',
      sampleText: 'A(−1, 1) → A′(−1, −1)',
    },
    'x-line': {
      labelMs: 'Garis x = 1',
      labelEn: 'Line x = 1',
      rule: '(x, y) → (2 − x, y)',
      obj: [
        [-1, 1],
        [-3, 1],
        [-3, 3],
        [-2, 3],
        [-2, 2],
        [-1, 2],
      ],
      img: [
        [3, 1],
        [5, 1],
        [5, 3],
        [4, 3],
        [4, 2],
        [3, 2],
      ],
      mirrorCoords: [gx(1), 14, gx(1), 238],
      distLine: [[-1, 1], [3, 1]],
      distText: isEn ? '2 u = 2 u' : '2 u = 2 u',
      sampleText: 'A(−1, 1) → A′(3, 1)',
    },
  };

  const cur = mirrorModes[axisMode];

  const stepsData = [
    { n: 1, ms: 'Kenal pasti garis lurus paksi pantulan (Garis Cermin).', en: 'Identify the straight axis of reflection (Mirror Line).' },
    { n: 2, ms: 'Lukis garis serenjang (90°) dari bucu A ke paksi cermin.', en: 'Draw a perpendicular line (90°) from vertex A to the mirror.' },
    { n: 3, ms: 'Ukur jarak yang sama ke sisi bertentangan dan tandakan A′.', en: 'Measure the exact same distance to the opposite side and mark A′.' },
    { n: 4, ms: 'Ulang untuk bucu lain dan sambungkan bentuk imej songsang sisi.', en: 'Repeat for all vertices and complete the laterally inverted image.' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-[1.18fr_1fr] gap-6 items-stretch">
        {/* Left: Interactive Mirror Axis Stage */}
        <div className="nota-canvas-frame p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
              <FlipHorizontal className="w-3.5 h-3.5" />
              {isEn ? 'Interactive Mirror Lab' : 'Makmal Cermin Interaktif'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(mirrorModes).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAxisMode(key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    axisMode === key
                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                  }`}
                >
                  {isEn ? item.labelEn : item.labelMs}
                </button>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 330 252" className="w-full h-auto max-h-[260px] select-none" role="img" aria-label="Reflection mirror lab">
            <g opacity="0.14" stroke="#334155" strokeWidth="0.75">
              {Array.from({ length: 11 }, (_, i) => (
                <line key={`mx-${i}`} x1={30 + i * 27} y1={18} x2={30 + i * 27} y2={234} />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <line key={`my-${i}`} x1={30} y1={18 + i * 27} x2={300} y2={18 + i * 27} />
              ))}
            </g>
            {/* Standard axes */}
            <line x1="22" y1={gy(0)} x2="308" y2={gy(0)} stroke="#94a3b8" strokeWidth="1.2" />
            <line x1={gx(0)} y1="14" x2={gx(0)} y2="238" stroke="#94a3b8" strokeWidth="1.2" />

            {/* Highlighted Mirror Line */}
            <line
              x1={cur.mirrorCoords[0]}
              y1={cur.mirrorCoords[1]}
              x2={cur.mirrorCoords[2]}
              y2={cur.mirrorCoords[3]}
              stroke="#f59e0b"
              strokeWidth="3"
              strokeDasharray="6 4"
            />

            {/* Equal perpendicular distance connector */}
            <line
              x1={gx(cur.distLine[0][0])}
              y1={gy(cur.distLine[0][1])}
              x2={gx(cur.distLine[1][0])}
              y2={gy(cur.distLine[1][1])}
              stroke="#0284c7"
              strokeWidth="1.8"
              strokeDasharray="3 3"
            />
            <text
              x={(gx(cur.distLine[0][0]) + gx(cur.distLine[1][0])) / 2 + (axisMode === 'x-axis' ? 30 : 0)}
              y={(gy(cur.distLine[0][1]) + gy(cur.distLine[1][1])) / 2 + (axisMode === 'x-axis' ? 4 : 15)}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="800"
              fill="#0369a1"
            >
              {cur.distText}
            </text>

            {/* Object */}
            <polygon points={ptStr(cur.obj)} fill="rgba(37,99,235,0.24)" stroke="#2563eb" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx={gx(cur.obj[0][0])} cy={gy(cur.obj[0][1])} r="4" fill="#2563eb" stroke="#fff" strokeWidth="1.5" />
            <text x={gx(cur.obj[0][0]) - 10} y={gy(cur.obj[0][1]) - 6} fontSize="11" fontWeight="800" fill="#1d4ed8">A</text>

            {/* Image */}
            <polygon points={ptStr(cur.img)} fill="rgba(13,148,136,0.26)" stroke="#0d9488" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx={gx(cur.img[0][0])} cy={gy(cur.img[0][1])} r="4" fill="#0d9488" stroke="#fff" strokeWidth="1.5" />
            <text x={gx(cur.img[0][0]) + 10} y={gy(cur.img[0][1]) - 6} fontSize="11" fontWeight="800" fill="#0f766e">A′</text>
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs">
            <span className="font-mono font-extrabold text-teal-800">{cur.rule}</span>
            <span className="font-mono font-bold text-slate-600">{cur.sampleText}</span>
          </div>
        </div>

        {/* Right: Reflection Properties */}
        <div className="flex flex-col justify-between gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
              11.3 · {isEn ? 'Mirror Symmetry' : 'Sifat Pantulan'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEn ? 'Flipping Across a Mirror Line' : 'Membalikkan Bentuk Pada Garis Cermin'}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              {isEn
                ? 'A reflection flips an object across a straight line called the Axis of Reflection — just like looking into a mirror.'
                : 'Pantulan membalikkan objek merentasi satu garis lurus yang dipanggil Paksi Pantulan (Cermin), sama seperti melihat imej di dalam cermin.'}
            </p>
          </div>

          <div className="grid gap-2.5 flex-1">
            {[
              {
                titleMs: 'Sisi Bertentangan',
                titleEn: 'Opposite Sides',
                descMs: 'Objek dan imej sentiasa berada pada sisi bertentangan paksi pantulan.',
                descEn: 'Object and image always lie on opposite sides of the mirror line.',
              },
              {
                titleMs: 'Jarak Serenjang Sama',
                titleEn: 'Equal Perpendicular Distance',
                descMs: 'Jarak 90° dari setiap titik objek ke cermin = jarak imej ke cermin.',
                descEn: '90° distance from every object point to mirror = image distance to mirror.',
              },
              {
                titleMs: 'Songsang Sisi (Orientasi Terbalik)',
                titleEn: 'Laterally Inverted',
                descMs: 'Bentuk dan saiz kekal kongruen, tetapi arah kiri-kanan atau atas-bawah bertukar.',
                descEn: 'Shape and size stay congruent, while left-right or top-bottom reverses.',
              },
            ].map((prop, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-teal-100 text-teal-700 font-extrabold text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <div>
                  <div className="font-extrabold text-slate-800 text-xs sm:text-sm">
                    {isEn ? prop.titleEn : prop.titleMs}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{isEn ? prop.descEn : prop.descMs}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Step Reflection Tutorial */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h4 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-600 text-white inline-flex items-center justify-center text-xs font-mono">
              4
            </span>
            {isEn ? 'Step-by-Step: Drawing a Reflected Image' : 'Tutorial Langkah demi Langkah: Melukis Imej Pantulan'}
          </h4>
          <span className="text-xs font-bold text-teal-700 bg-teal-100 px-2.5 py-1 rounded-full">
            {isEn ? `Step ${step} of 4` : `Langkah ${step} / 4`}
          </span>
        </div>

        <div className="grid md:grid-cols-[1fr_250px] gap-5 items-center">
          <div className="grid gap-2">
            {stepsData.map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n)}
                className={`nota-step-card text-left px-4 py-3 rounded-xl border text-xs sm:text-sm flex items-center gap-3 cursor-pointer ${
                  step === s.n
                    ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white border-transparent shadow-sm font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300 font-medium'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    step === s.n ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {s.n}
                </span>
                <span>{isEn ? s.en : s.ms}</span>
              </button>
            ))}
          </div>

          <div className="w-[240px] h-[240px] mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex items-center justify-center">
            <svg width="240" height="240" viewBox="0 0 100 100">
              <defs>
                <pattern id="notaGridP" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#notaGridP)" />
              <polygon points="20,30 40,30 20,60" fill="rgba(37,99,235,0.22)" stroke="#1d4ed8" strokeWidth="1.2" />
              <circle cx="40" cy="30" r="2.2" fill="#1d4ed8" />
              <text x="34" y="26" fontSize="6" fill="#1d4ed8" fontWeight="bold">A</text>

              {step >= 1 && (
                <g>
                  <line x1="60" y1="8" x2="60" y2="92" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="4,2" />
                  <text x="63" y="15" fontSize="4.5" fill="#b45309" fontWeight="bold">{isEn ? 'Mirror' : 'Cermin'}</text>
                </g>
              )}
              {step >= 2 && (
                <g>
                  <line x1="40" y1="30" x2="60" y2="30" stroke="#0284c7" strokeWidth="1.7" strokeDasharray="2,2" />
                  <text x="50" y="26" textAnchor="middle" fontSize="4.5" fill="#0369a1" fontWeight="bold">2 u</text>
                  <rect x="57" y="30" width="3" height="3" fill="none" stroke="#0369a1" strokeWidth="0.7" />
                </g>
              )}
              {step >= 3 && (
                <g>
                  <line x1="60" y1="30" x2="80" y2="30" stroke="#0d9488" strokeWidth="1.7" strokeDasharray="2,2" />
                  <text x="70" y="26" textAnchor="middle" fontSize="4.5" fill="#0f766e" fontWeight="bold">2 u</text>
                  <circle cx="80" cy="30" r="2.3" fill="#0f766e" />
                  <text x="83" y="27" fontSize="6" fill="#0f766e" fontWeight="bold">A′</text>
                </g>
              )}
              {step >= 4 && (
                <g>
                  <polygon points="100,30 80,30 100,60" fill="rgba(13,148,136,0.26)" stroke="#0f766e" strokeWidth="1.2" strokeDasharray="2,1" />
                  <line x1="20" y1="60" x2="100" y2="60" stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="2,2" />
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// 11.4 · INTERACTIVE ROTATION PLAYGROUND + 4-STEP TUTORIAL
// =====================================================================
const Chapter114 = ({ lang }) => {
  const isEn = lang === 'en';
  const [rotKey, setRotKey] = useState('cw90'); // 'cw90' | 'ccw90' | 'deg180'
  const [step, setStep] = useState(1);

  const gx = (x) => 165 + x * 24;
  const gy = (y) => 126 - y * 24;
  const ptStr = (pts) => pts.map(([x, y]) => `${gx(x)},${gy(y)}`).join(' ');

  const obj = [
    [1, 1],
    [4, 1],
    [1, 3],
  ];

  const rotConfigs = {
    cw90: {
      labelMs: '90° Ikut Jam',
      labelEn: '90° Clockwise',
      rule: '(x, y) → (y, −x)',
      img: obj.map(([x, y]) => [y, -x]),
      arcPath: `M ${gx(4)} ${gy(1)} A ${Math.hypot(4, 1) * 24} ${Math.hypot(4, 1) * 24} 0 0 1 ${gx(1)} ${gy(-4)}`,
      angleTag: '90° CW',
    },
    ccw90: {
      labelMs: '90° Lawan Jam',
      labelEn: '90° Anticlockwise',
      rule: '(x, y) → (−y, x)',
      img: obj.map(([x, y]) => [-y, x]),
      arcPath: `M ${gx(4)} ${gy(1)} A ${Math.hypot(4, 1) * 24} ${Math.hypot(4, 1) * 24} 0 0 0 ${gx(-1)} ${gy(4)}`,
      angleTag: '90° CCW',
    },
    deg180: {
      labelMs: '180°',
      labelEn: '180°',
      rule: '(x, y) → (−x, −y)',
      img: obj.map(([x, y]) => [-x, -y]),
      arcPath: `M ${gx(4)} ${gy(1)} A ${Math.hypot(4, 1) * 24} ${Math.hypot(4, 1) * 24} 0 0 1 ${gx(-4)} ${gy(-1)}`,
      angleTag: '180°',
    },
  };

  const cur = rotConfigs[rotKey];
  const stepsData = [
    { n: 1, ms: 'Sambungkan garis lurus dari bucu A ke Pusat Putaran.', en: 'Draw a straight line from vertex A to the Center of Rotation.' },
    { n: 2, ms: 'Ukur sudut 90° ikut arah jam dari garisan tersebut.', en: 'Measure 90° clockwise from that line.' },
    { n: 3, ms: 'Pindahkan panjang jarak yang sama dan tandakan imej A′.', en: 'Transfer the exact same distance and mark image A′.' },
    { n: 4, ms: 'Ulang langkah bagi bucu B dan C untuk melengkapkan segi tiga A′B′C′.', en: 'Repeat for vertices B and C to complete triangle A′B′C′.' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-[1.18fr_1fr] gap-6 items-stretch">
        {/* Left: Interactive Rotation Compass */}
        <div className="nota-canvas-frame p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full">
              <RotateCw className="w-3.5 h-3.5" />
              {isEn ? 'Center O(0, 0) Rotation Lab' : 'Makmal Putaran Pusat O(0, 0)'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(rotConfigs).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRotKey(key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    rotKey === key
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {isEn ? item.labelEn : item.labelMs}
                </button>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 330 252" className="w-full h-auto max-h-[260px] select-none" role="img" aria-label="Rotation playground">
            <g opacity="0.13" stroke="#334155" strokeWidth="0.75">
              {Array.from({ length: 11 }, (_, i) => (
                <line key={`rx-${i}`} x1={45 + i * 24} y1={6} x2={45 + i * 24} y2={246} />
              ))}
              {Array.from({ length: 11 }, (_, i) => (
                <line key={`ry-${i}`} x1={45} y1={6 + i * 24} x2={285} y2={6 + i * 24} />
              ))}
            </g>
            {/* Axes */}
            <line x1="36" y1={gy(0)} x2="294" y2={gy(0)} stroke="#64748b" strokeWidth="1.4" />
            <line x1={gx(0)} y1="8" x2={gx(0)} y2="244" stroke="#64748b" strokeWidth="1.4" />
            <text x="299" y={gy(0) + 4} fontSize="11" fontStyle="italic" fontFamily="Georgia,serif" fill="#334155">x</text>
            <text x={gx(0) + 8} y="14" fontSize="11" fontStyle="italic" fontFamily="Georgia,serif" fill="#334155">y</text>

            {/* Rotation Arc & Radius lines */}
            <path d={cur.arcPath} fill="none" stroke="#6366f1" strokeWidth="2.2" strokeDasharray="5 4" />
            <line x1={gx(0)} y1={gy(0)} x2={gx(4)} y2={gy(1)} stroke="#2563eb" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.65" />
            <line x1={gx(0)} y1={gy(0)} x2={gx(cur.img[1][0])} y2={gy(cur.img[1][1])} stroke="#0d9488" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.75" />

            {/* Object */}
            <polygon points={ptStr(obj)} fill="rgba(37,99,235,0.22)" stroke="#2563eb" strokeWidth="2.3" strokeLinejoin="round" />
            <text x={gx(4) + 9} y={gy(1) - 4} fontSize="10.5" fontWeight="800" fill="#1d4ed8">B(4,1)</text>

            {/* Image */}
            <polygon points={ptStr(cur.img)} fill="rgba(13,148,136,0.28)" stroke="#0d9488" strokeWidth="2.3" strokeLinejoin="round" />
            <text
              x={gx(cur.img[1][0]) + (cur.img[1][0] >= 0 ? 12 : -18)}
              y={gy(cur.img[1][1]) + (cur.img[1][1] >= 0 ? -7 : 13)}
              fontSize="10.5"
              fontWeight="800"
              fill="#0f766e"
            >
              B′({fmtNum(cur.img[1][0])},{fmtNum(cur.img[1][1])})
            </text>

            {/* Center O */}
            <circle cx={gx(0)} cy={gy(0)} r="4.5" fill="#0f172a" stroke="#fff" strokeWidth="1.6" />
            <text x={gx(0) - 12} y={gy(0) + 15} fontSize="11" fontStyle="italic" fontFamily="Georgia,serif" fontWeight="bold" fill="#0f172a">O</text>
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs">
            <span className="font-mono font-extrabold text-indigo-700">{cur.rule}</span>
            <span className="font-bold text-slate-600">{cur.angleTag} · O(0, 0)</span>
          </div>
        </div>

        {/* Right: 3 Essential Elements of Rotation */}
        <div className="flex flex-col justify-between gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
              11.4 · {isEn ? '3 Required Elements' : '3 Elemen Wajib Putaran'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEn ? 'Turning Around a Fixed Center' : 'Berputar Mengelilingi Satu Pusat Tetap'}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              {isEn
                ? 'To describe a rotation completely in an exam, you MUST state all three elements below:'
                : 'Untuk menghuraikan suatu putaran dengan lengkap dalam peperiksaan, anda MESTI menyatakan ketiga-tiga elemen ini:'}
            </p>
          </div>

          <div className="grid gap-2.5 flex-1">
            {[
              {
                badge: '1',
                titleMs: 'Pusat Putaran',
                titleEn: 'Center of Rotation',
                descMs: 'Titik tetap yang tidak bergerak apabila bentuk berputar, contohnya O(0, 0).',
                descEn: 'The fixed anchor point that stays stationary during the turn, e.g. O(0, 0).',
              },
              {
                badge: '2',
                titleMs: 'Sudut Putaran',
                titleEn: 'Angle of Rotation',
                descMs: 'Besar pusingan dalam darjah — lazimnya 90°, 180°, atau 270°.',
                descEn: 'The size of the turn in degrees — commonly 90°, 180°, or 270°.',
              },
              {
                badge: '3',
                titleMs: 'Arah Putaran',
                titleEn: 'Direction of Rotation',
                descMs: 'Ikut arah jam (CW) atau lawan arah jam (CCW). (Bagi 180°, kedua-duanya sama!)',
                descEn: 'Clockwise (CW) or anticlockwise (CCW). (For 180°, both land identically!)',
              },
            ].map((el) => (
              <div key={el.badge} className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 font-extrabold text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                  {el.badge}
                </span>
                <div>
                  <div className="font-extrabold text-slate-800 text-xs sm:text-sm">
                    {isEn ? el.titleEn : el.titleMs}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{isEn ? el.descEn : el.descMs}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Step Rotation Tutorial */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h4 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white inline-flex items-center justify-center text-xs font-mono">
              4
            </span>
            {isEn ? 'Step-by-Step: Drawing a 90° Clockwise Rotation' : 'Tutorial Langkah demi Langkah: Melukis Putaran 90° Ikut Jam'}
          </h4>
          <span className="text-xs font-bold text-indigo-700 bg-indigo-100 px-2.5 py-1 rounded-full">
            {isEn ? `Step ${step} of 4` : `Langkah ${step} / 4`}
          </span>
        </div>

        <div className="grid md:grid-cols-[1fr_250px] gap-5 items-center">
          <div className="grid gap-2">
            {stepsData.map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n)}
                className={`nota-step-card text-left px-4 py-3 rounded-xl border text-xs sm:text-sm flex items-center gap-3 cursor-pointer ${
                  step === s.n
                    ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white border-transparent shadow-sm font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 font-medium'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    step === s.n ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {s.n}
                </span>
                <span>{isEn ? s.en : s.ms}</span>
              </button>
            ))}
          </div>

          <div className="w-[240px] h-[240px] mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex items-center justify-center">
            <svg width="240" height="240" viewBox="0 0 100 100">
              <defs>
                <pattern id="notaGridR" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
                </pattern>
                <marker id="notaArrArc" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto">
                  <polygon points="0,0 4,2 0,4" fill="#6366f1" />
                </marker>
              </defs>
              <rect width="100" height="100" fill="url(#notaGridR)" />
              <polygon points="20,20 40,20 20,40" fill="rgba(37,99,235,0.26)" stroke="#1d4ed8" strokeWidth="1.2" />
              <circle cx="40" cy="20" r="2.2" fill="#1d4ed8" />
              <text x="43" y="18" fontSize="6" fill="#1d4ed8" fontWeight="bold">A</text>
              <text x="13" y="18" fontSize="5" fill="#1d4ed8" fontWeight="bold">B</text>
              <text x="13" y="44" fontSize="5" fill="#1d4ed8" fontWeight="bold">C</text>

              {step >= 1 && (
                <g>
                  <circle cx="40" cy="60" r="3" fill="#0f172a" />
                  <text x="43" y="67" fontSize="4.5" fontWeight="bold" fill="#0f172a">{isEn ? 'Center' : 'Pusat'}</text>
                  <line x1="40" y1="20" x2="40" y2="60" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="3,2" />
                </g>
              )}
              {step >= 2 && (
                <g>
                  <path d="M 40 30 A 30 30 0 0 1 70 60" fill="none" stroke="#6366f1" strokeWidth="1.8" markerEnd="url(#notaArrArc)" />
                  <text x="53" y="45" fontSize="4.8" fill="#4f46e5" fontWeight="bold">90°</text>
                  <rect x="40" y="55" width="5" height="5" fill="none" stroke="#6366f1" strokeWidth="0.8" />
                </g>
              )}
              {step >= 3 && (
                <g>
                  <line x1="40" y1="60" x2="80" y2="60" stroke="#0d9488" strokeWidth="1.8" strokeDasharray="3,2" />
                  <circle cx="80" cy="60" r="2.5" fill="#0f766e" />
                  <text x="83" y="65" fontSize="6" fill="#0f766e" fontWeight="bold">A′</text>
                </g>
              )}
              {step >= 4 && (
                <g>
                  <line x1="20" y1="20" x2="40" y2="60" stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="2,2" />
                  <line x1="40" y1="60" x2="80" y2="40" stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="2,2" />
                  <polygon points="80,60 80,40 60,40" fill="rgba(13,148,136,0.28)" stroke="#0f766e" strokeWidth="1.2" strokeDasharray="2,1" />
                  <text x="83" y="38" fontSize="5" fill="#0f766e" fontWeight="bold">B′</text>
                  <text x="54" y="38" fontSize="5" fill="#0f766e" fontWeight="bold">C′</text>
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// 11.5 · ISOMETRY INSPECTOR + EXAM QUICK CHEAT SHEET
// =====================================================================
const Chapter115 = ({ lang }) => {
  const isEn = lang === 'en';
  const [testMode, setTestMode] = useState('translasi'); // 'translasi' | 'pantulan' | 'putaran' | 'pembesaran'

  const modes = {
    translasi: {
      labelMs: 'Translasi',
      labelEn: 'Translation',
      isIso: true,
      ab: '5.0',
      abImg: '5.0',
      angle: '90°',
      angleImg: '90°',
      orientMs: 'Kekal sama',
      orientEn: 'Preserved',
      tf: 'translate(132, -16)',
    },
    pantulan: {
      labelMs: 'Pantulan',
      labelEn: 'Reflection',
      isIso: true,
      ab: '5.0',
      abImg: '5.0',
      angle: '90°',
      angleImg: '90°',
      orientMs: 'Songsang sisi',
      orientEn: 'Laterally inverted',
      tf: 'translate(268, 0) scale(-1, 1)',
    },
    putaran: {
      labelMs: 'Putaran 90°',
      labelEn: '90° Rotation',
      isIso: true,
      ab: '5.0',
      abImg: '5.0',
      angle: '90°',
      angleImg: '90°',
      orientMs: 'Berputar 90°',
      orientEn: 'Rotated 90°',
      tf: 'translate(200, 128) rotate(90) translate(-66, -120)',
    },
    pembesaran: {
      labelMs: 'Pembesaran ×1.5',
      labelEn: 'Dilation ×1.5',
      isIso: false,
      ab: '5.0',
      abImg: '7.5',
      angle: '90°',
      angleImg: '90°',
      orientMs: 'Saiz membesar!',
      orientEn: 'Size enlarged!',
      tf: 'translate(148, -32) scale(1.45)',
    },
  };

  const cur = modes[testMode];

  return (
    <div className="space-y-6">
      {/* Dark Showcase Inspector Card */}
      <div className="nota-canvas-dark p-5 sm:p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-300 bg-white/10 border border-white/15 px-3 py-1 rounded-full mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              11.5 · {isEn ? 'Isometry Distance Test' : 'Ujian Jarak Isometri'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {isEn ? 'Which Transformations Are Isometries?' : 'Transformasi Manakah yang Bersifat Isometri?'}
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(modes).map(([k, item]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTestMode(k)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  testMode === k
                    ? item.isIso
                      ? 'bg-emerald-500 text-white border-emerald-400 shadow-md'
                      : 'bg-rose-500 text-white border-rose-400 shadow-md'
                    : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                }`}
              >
                {isEn ? item.labelEn : item.labelMs}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-[1.2fr_1fr] gap-5 items-center">
          <div className="bg-slate-950/45 border border-white/10 rounded-2xl p-3">
            <svg viewBox="0 0 320 170" className="w-full h-auto max-h-[185px] select-none">
              <g opacity="0.16" stroke="#93c5fd" strokeWidth="0.7">
                {Array.from({ length: 16 }, (_, i) => (
                  <line key={`ix-${i}`} x1={i * 22} y1={0} x2={i * 22} y2={170} />
                ))}
                {Array.from({ length: 9 }, (_, i) => (
                  <line key={`iy-${i}`} x1={0} y1={i * 22} x2={320} y2={i * 22} />
                ))}
              </g>
              {testMode === 'pantulan' && (
                <line x1="134" y1="10" x2="134" y2="160" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5 4" />
              )}
              {/* Object */}
              <polygon points="36,136 96,136 36,64" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" strokeWidth="2.4" strokeLinejoin="round" />
              <text x="64" y="152" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#bae6fd">
                {isEn ? 'Object' : 'Objek'}
              </text>

              {/* Transformed Image */}
              <g transform={cur.tf}>
                <polygon
                  points="36,136 96,136 36,64"
                  fill={cur.isIso ? 'rgba(52,211,153,0.28)' : 'rgba(251,113,133,0.28)'}
                  stroke={cur.isIso ? '#34d399' : '#fb7185'}
                  strokeWidth="2.4"
                  strokeDasharray="5 3"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </div>

          <div className="space-y-3">
            <div
              className={`rounded-xl px-4 py-3 border font-extrabold text-sm flex items-center gap-2.5 ${
                cur.isIso
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
              }`}
            >
              {cur.isIso ? <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" /> : <XCircle className="w-5 h-5 text-rose-300 shrink-0" />}
              <span>
                {cur.isIso
                  ? isEn ? 'ISOMETRY — Distance & Size Preserved' : 'ISOMETRI — Jarak & Saiz Kekal Sama'
                  : isEn ? 'NOT ISOMETRY — Size Changes!' : 'BUKAN ISOMETRI — Saiz Berubah!'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white/8 border border-white/12 rounded-xl p-2.5">
                <div className="text-[10.5px] uppercase text-slate-300 font-bold">{isEn ? 'Hypotenuse' : 'Sisi AB'}</div>
                <div className="font-mono text-sm font-extrabold mt-0.5 text-white">
                  {cur.ab} → <span className={cur.isIso ? 'text-emerald-300' : 'text-rose-300'}>{cur.abImg}</span>
                </div>
              </div>
              <div className="bg-white/8 border border-white/12 rounded-xl p-2.5">
                <div className="text-[10.5px] uppercase text-slate-300 font-bold">{isEn ? 'Angle' : 'Sudut'}</div>
                <div className="font-mono text-sm font-extrabold mt-0.5 text-emerald-300">{cur.angle} = {cur.angleImg}</div>
              </div>
              <div className="bg-white/8 border border-white/12 rounded-xl p-2.5">
                <div className="text-[10.5px] uppercase text-slate-300 font-bold">{isEn ? 'Orientation' : 'Orientasi'}</div>
                <div className="text-xs font-bold mt-1 text-sky-200">{isEn ? cur.orientEn : cur.orientMs}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Exam Cheat Sheet Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h4 className="font-extrabold text-slate-800 text-sm sm:text-base">
            {isEn ? 'Chapter 11 Quick Formula Cheat Sheet' : 'Jadual Rumusan Pantas Peperiksaan (Bab 11)'}
          </h4>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            {isEn ? 'All 3 = Congruent' : 'Ketiga-tiga = Kongruen'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500 uppercase text-[11px] font-extrabold tracking-wider">
                <th className="py-3 px-4">{isEn ? 'Isometry' : 'Isometri'}</th>
                <th className="py-3 px-4">{isEn ? 'Coordinate Mapping' : 'Pemetaan Koordinat'}</th>
                <th className="py-3 px-4">{isEn ? 'Key Invariant' : 'Apa Yang Kekal'}</th>
                <th className="py-3 px-4">{isEn ? 'Orientation' : 'Orientasi'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr className="hover:bg-sky-50/40">
                <td className="py-3 px-4 font-extrabold text-sky-700">{isEn ? 'Translation' : 'Translasi'}</td>
                <td className="py-3 px-4 font-mono font-bold">(x, y) → (x + a, y + b)</td>
                <td className="py-3 px-4">{isEn ? 'Shape, size & direction' : 'Bentuk, saiz & arah'}</td>
                <td className="py-3 px-4 font-semibold text-emerald-700">{isEn ? 'Same' : 'Kekal sama'}</td>
              </tr>
              <tr className="hover:bg-teal-50/40">
                <td className="py-3 px-4 font-extrabold text-teal-700">{isEn ? 'Reflection' : 'Pantulan'}</td>
                <td className="py-3 px-4 font-mono font-bold">
                  {isEn ? 'x-axis: (x, −y) · y-axis: (−x, y)' : 'Paksi-x: (x, −y) · Paksi-y: (−x, y)'}
                </td>
                <td className="py-3 px-4">{isEn ? 'Equal dist. to mirror' : 'Jarak serenjang ke cermin'}</td>
                <td className="py-3 px-4 font-semibold text-amber-700">{isEn ? 'Laterally flipped' : 'Songsang sisi'}</td>
              </tr>
              <tr className="hover:bg-indigo-50/40">
                <td className="py-3 px-4 font-extrabold text-indigo-700">{isEn ? 'Rotation' : 'Putaran'}</td>
                <td className="py-3 px-4 font-mono font-bold">
                  90° CW: (y, −x) · 90° CCW: (−y, x) · 180°: (−x, −y)
                </td>
                <td className="py-3 px-4">{isEn ? 'Fixed center & radius' : 'Pusat tetap & jejari'}</td>
                <td className="py-3 px-4 font-semibold text-indigo-700">{isEn ? 'Turned by angle θ' : 'Berputar ikut sudut θ'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// 11.6 · INTERACTIVE ROTATIONAL SYMMETRY SPINNER STUDIO
// =====================================================================
const Chapter116 = ({ lang, onNavigateTab }) => {
  const isEn = lang === 'en';
  const [shapeKey, setShapeKey] = useState('songket');
  const [angle, setAngle] = useState(0);
  const [autoSpin, setAutoSpin] = useState(false);

  const shapes = {
    songket: {
      labelMs: 'Bunga Songket (4)',
      labelEn: 'Songket Blossom (4)',
      order: 4,
      step: 45,
      color: '#0d9488',
    },
    triangle: {
      labelMs: 'Segi Tiga Sama Sisi (3)',
      labelEn: 'Equilateral Triangle (3)',
      order: 3,
      step: 30,
      color: '#0284c7',
    },
    hexagon: {
      labelMs: 'Heksagon Sekata (6)',
      labelEn: 'Regular Hexagon (6)',
      order: 6,
      step: 30,
      color: '#6366f1',
    },
    rect: {
      labelMs: 'Segi Empat Tepat (2)',
      labelEn: 'Rectangle (2)',
      order: 2,
      step: 45,
      color: '#e11d48',
    },
  };

  const cur = shapes[shapeKey];
  const minMatchAngle = 360 / cur.order;
  const isMatch = angle > 0 && angle % minMatchAngle === 0;
  const matchNumber = Math.floor(angle / minMatchAngle);

  useEffect(() => {
    if (!autoSpin) return undefined;
    const id = window.setInterval(() => {
      setAngle((prev) => (prev >= 360 ? cur.step : Math.min(360, prev + cur.step)));
    }, 850);
    return () => window.clearInterval(id);
  }, [autoSpin, cur.step]);

  const renderSymmetryGlyph = (key, isGhost = false) => {
    const fillOp = isGhost ? '0.09' : '0.88';
    const stroke = isGhost ? '#94a3b8' : '#0f172a';
    const dash = isGhost ? '4 4' : undefined;

    if (key === 'triangle') {
      const pts = [0, 120, 240]
        .map((d) => `${(74 * Math.sin((d * Math.PI) / 180)).toFixed(1)},${(-74 * Math.cos((d * Math.PI) / 180)).toFixed(1)}`)
        .join(' ');
      return (
        <g>
          <polygon points={pts} fill={isGhost ? '#cbd5e1' : '#38bdf8'} fillOpacity={fillOp} stroke={stroke} strokeWidth={isGhost ? 1.5 : 2} strokeDasharray={dash} />
          {!isGhost && <circle cx="0" cy="-58" r="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />}
        </g>
      );
    }
    if (key === 'hexagon') {
      const pts = [0, 60, 120, 180, 240, 300]
        .map((d) => `${(70 * Math.sin((d * Math.PI) / 180)).toFixed(1)},${(-70 * Math.cos((d * Math.PI) / 180)).toFixed(1)}`)
        .join(' ');
      return (
        <g>
          <polygon points={pts} fill={isGhost ? '#cbd5e1' : '#818cf8'} fillOpacity={fillOp} stroke={stroke} strokeWidth={isGhost ? 1.5 : 2} strokeDasharray={dash} />
          {!isGhost && <circle cx="0" cy="-55" r="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />}
        </g>
      );
    }
    if (key === 'rect') {
      return (
        <g>
          <rect x="-74" y="-42" width="148" height="84" rx="8" fill={isGhost ? '#cbd5e1' : '#fb7185'} fillOpacity={fillOp} stroke={stroke} strokeWidth={isGhost ? 1.5 : 2} strokeDasharray={dash} />
          {!isGhost && <circle cx="0" cy="-28" r="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />}
        </g>
      );
    }
    // Songket 4-petal blossom
    return (
      <g>
        {[0, 90, 180, 270].map((deg, idx) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <polygon
              points="0,-78 16,-44 0,-14 -16,-44"
              fill={isGhost ? '#cbd5e1' : idx === 0 ? '#f59e0b' : '#14b8a6'}
              fillOpacity={fillOp}
              stroke={stroke}
              strokeWidth={isGhost ? 1.3 : 1.6}
              strokeDasharray={dash}
            />
          </g>
        ))}
        <circle cx="0" cy="0" r="14" fill={isGhost ? '#cbd5e1' : '#0f766e'} stroke="#fff" strokeWidth="2" />
      </g>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-[1.18fr_1fr] gap-6 items-stretch">
        {/* Left: Interactive Spinner Stage */}
        <div className="nota-canvas-dark p-5 flex flex-col items-center justify-between gap-4 text-white">
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300 bg-white/10 border border-white/15 px-3 py-1 rounded-full">
              <Compass className="w-3.5 h-3.5" />
              {isEn ? 'Symmetry Order Tester' : 'Penguji Peringkat Simetri'}
            </span>
            <span
              key={`${angle}-${isMatch}`}
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                isMatch
                  ? 'nota-match-glow bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-white/10 border-white/15 text-slate-300'
              }`}
            >
              {isMatch
                ? isEn ? `✓ MATCH #${matchNumber}!` : `✓ SEPADAN KE-${matchNumber}!`
                : `${angle}° / 360°`}
            </span>
          </div>

          <svg viewBox="-110 -110 220 220" className="w-52 h-52 sm:w-56 sm:h-56 select-none" role="img" aria-label="Rotational symmetry spinner">
            <circle cx="0" cy="0" r="88" fill="none" stroke="#64748b" strokeDasharray="3 5" strokeWidth="1.2" opacity="0.6" />
            {/* Top Golden Pointer */}
            <polygon points="-6,-102 6,-102 0,-91" fill="#fbbf24" />
            {/* Ghost Reference Outline */}
            {renderSymmetryGlyph(shapeKey, true)}
            {/* Spinning Active Shape */}
            <g style={{ transform: `rotate(${angle}deg)`, transition: 'transform 260ms cubic-bezier(0.22,1,0.36,1)' }}>
              {renderSymmetryGlyph(shapeKey, false)}
            </g>
            <circle cx="0" cy="0" r="4" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          </svg>

          {/* Controls */}
          <div className="w-full space-y-2.5 bg-white/8 border border-white/12 rounded-2xl p-3.5">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="360"
                step={cur.step}
                value={angle}
                onChange={(e) => {
                  setAutoSpin(false);
                  setAngle(Number(e.target.value));
                }}
                className="flex-1 nota-slider"
              />
              <span className="font-mono font-extrabold text-sm text-amber-300 w-12 text-right">{angle}°</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAutoSpin(false);
                    setAngle((a) => (a >= 360 ? cur.step : Math.min(360, a + cur.step)));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold cursor-pointer transition"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  +{cur.step}°
                </button>
                <button
                  type="button"
                  onClick={() => setAutoSpin((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer transition"
                >
                  {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {autoSpin ? (isEn ? 'Pause' : 'Jeda') : (isEn ? 'Auto Spin' : 'Auto Putar')}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  setAngle(0);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                0°
              </button>
            </div>
          </div>
        </div>

        {/* Right: Shape Picker + Formula Explanation */}
        <div className="flex flex-col justify-between gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
              11.6 · {isEn ? 'Order of Symmetry' : 'Peringkat Simetri Putaran'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEn ? 'How Many Matches in One Full Turn?' : 'Berapa Kali Sepadan Dalam 360°?'}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              {isEn
                ? 'Choose a shape below, spin it from 0° to 360°, and count how many times it fits right onto its original outline!'
                : 'Pilih satu bentuk di bawah, putarkannya dari 0° hingga 360°, dan kira berapa kali bentuk itu sepadan tepat dengan bayangan asalnya!'}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {Object.entries(shapes).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setAutoSpin(false);
                    setShapeKey(key);
                    setAngle(0);
                  }}
                  className={`px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer ${
                    shapeKey === key
                      ? 'bg-sky-50 border-sky-400 text-sky-900 shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
                  }`}
                >
                  {isEn ? item.labelEn : item.labelMs}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-4 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              {isEn ? 'Live Formula Proof' : 'Pembuktian Formula'}
            </div>
            <div className="font-mono text-base sm:text-lg font-extrabold text-emerald-900">
              360° ÷ {minMatchAngle}° = {isEn ? `Order ${cur.order}` : `Peringkat ${cur.order}`}
            </div>
            <p className="text-xs text-emerald-900/80">
              {isEn
                ? `Matches occur every ${minMatchAngle}° (${Array.from({ length: cur.order }, (_, i) => `${(i + 1) * minMatchAngle}°`).join(', ')}).`
                : `Corak sepadan setiap ${minMatchAngle}° (${Array.from({ length: cur.order }, (_, i) => `${(i + 1) * minMatchAngle}°`).join(', ')}).`}
            </p>
          </div>
        </div>
      </div>

      {/* End-of-Chapter Action Launchpad */}
      {onNavigateTab && (
        <div className="rounded-2xl bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-500 p-5 sm:p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md shadow-sky-100">
          <div className="text-center sm:text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-sky-100">
              {isEn ? 'Ready to apply what you learned?' : 'Sedia mengaplikasikan apa yang dipelajari?'}
            </p>
            <h4 className="text-lg sm:text-xl font-extrabold mt-0.5">
              {isEn ? 'Try the Interactive Lab or AI Quiz Studio!' : 'Terokai Makmal Cartes atau Uji Minda di Kuiz AI!'}
            </h4>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('makmal')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/18 hover:bg-white/28 border border-white/30 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {isEn ? 'Open Cartesian Lab' : 'Buka Makmal'}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('kuiz')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-sky-700 hover:bg-sky-50 text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              {isEn ? 'Start Interactive Quiz' : 'Mula Kuiz Interaktif'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// =====================================================================
// MAIN COHESIVE NOTA STUDIO COMPONENT
// =====================================================================
const IsometriNotaStudio = ({ lang = 'ms', onNavigateTab }) => {
  const isEn = lang === 'en';
  const [activeIdx, setActiveIdx] = useState(0);
  const [viewMode, setViewMode] = useState('focus'); // 'focus' | 'all'
  const [visitedIds, setVisitedIds] = useState(() => new Set(['11.1']));

  const selectChapter = (idx) => {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    setActiveIdx(clamped);
    setVisitedIds((prev) => {
      const id = CHAPTERS[clamped].id;
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleSelectAllMode = () => {
    setViewMode('all');
    setVisitedIds(new Set(CHAPTERS.map((c) => c.id)));
  };

  const currentChapter = CHAPTERS[activeIdx] || CHAPTERS[0];
  const visitedCount = visitedIds.size;

  const renderChapterBody = (id) => {
    switch (id) {
      case '11.1':
        return <Chapter111 lang={lang} />;
      case '11.2':
        return <Chapter112 lang={lang} />;
      case '11.3':
        return <Chapter113 lang={lang} />;
      case '11.4':
        return <Chapter114 lang={lang} />;
      case '11.5':
        return <Chapter115 lang={lang} />;
      case '11.6':
      default:
        return <Chapter116 lang={lang} onNavigateTab={onNavigateTab} />;
    }
  };

  return (
    <div className="iso-nota-studio max-w-6xl mx-auto">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Cohesive Ocean-Teal Studio Header Banner */}
        <div className="bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-500 px-5 py-4 sm:px-7 sm:py-5 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/18 backdrop-blur-sm flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
                {viewMode === 'focus'
                  ? isEn
                    ? `Chapter 11 · Subtopic ${currentChapter.code} (${activeIdx + 1} of ${CHAPTERS.length})`
                    : `Bab 11 · Subtopik ${currentChapter.code} (${activeIdx + 1} daripada ${CHAPTERS.length})`
                  : isEn
                    ? 'Chapter 11 · Complete Visual Study Sheet (11.1 – 11.6)'
                    : 'Bab 11 · Paparan Lengkap Semua Nota (11.1 – 11.6)'}
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold truncate">
                {viewMode === 'focus'
                  ? isEn ? currentChapter.titleEn : currentChapter.titleMs
                  : isEn ? 'Isometric Transformations Overview' : 'Nota Lengkap Transformasi Isometri'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Progress pill */}
            <div className="flex items-center gap-1.5 bg-white/18 backdrop-blur-sm border border-white/25 px-3 py-1.5 rounded-full text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>
                {isEn ? 'Explored' : 'Diterokai'}: {visitedCount}/{CHAPTERS.length}
              </span>
            </div>

            {/* Focus Mode vs All Notes Segmented Control */}
            <div className="inline-flex bg-slate-900/20 p-1 rounded-full border border-white/20 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setViewMode('focus')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  viewMode === 'focus' ? 'bg-white text-sky-700 shadow-xs' : 'text-sky-100 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                {isEn ? 'Focus' : 'Mod Fokus'}
              </button>
              <button
                type="button"
                onClick={handleSelectAllMode}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  viewMode === 'all' ? 'bg-white text-sky-700 shadow-xs' : 'text-sky-100 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                {isEn ? 'All Notes' : 'Semua Nota'}
              </button>
            </div>
          </div>
        </div>

        {/* Subtopic Progress Bar + 6 Interactive Chapter Pills */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50/90 border-b border-slate-200">
          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2.5">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-teal-500 rounded-full transition-all duration-300"
              style={{ width: `${Math.max(12, (visitedCount / CHAPTERS.length) * 100)}%` }}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {CHAPTERS.map((chap, idx) => {
              const Icon = chap.icon;
              const isActive = viewMode === 'focus' && idx === activeIdx;
              const isVisited = visitedIds.has(chap.id);
              return (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => {
                    if (viewMode === 'all') {
                      const target = document.getElementById(`nota-chap-${chap.id}`);
                      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      selectChapter(idx);
                    }
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isActive
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : isVisited
                        ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-90" />
                  <span className="font-mono text-[11px] opacity-85">{chap.code}</span>
                  <span>{isEn ? chap.shortEn : chap.shortMs}</span>
                  {isVisited && !isActive && <span className="text-emerald-600">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content Body */}
        {viewMode === 'focus' ? (
          <div key={currentChapter.id} className="nota-stage-enter p-5 sm:p-7">
            {renderChapterBody(currentChapter.id)}
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {CHAPTERS.map((chap) => {
              const Icon = chap.icon;
              return (
                <section key={chap.id} id={`nota-chap-${chap.id}`} className="p-5 sm:p-7 scroll-mt-24">
                  <div className="flex items-center gap-3 mb-5">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-teal-500 text-white inline-flex items-center justify-center shadow-xs shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
                        {isEn ? `Subtopic ${chap.code}` : `Subtopik ${chap.code}`}
                      </div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                        {isEn ? chap.titleEn : chap.titleMs}
                      </h3>
                    </div>
                  </div>
                  {renderChapterBody(chap.id)}
                </section>
              );
            })}
          </div>
        )}

        {/* Unified Bottom Chapter Navigation Bar (Focus Mode) */}
        {viewMode === 'focus' && (
          <div className="px-4 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => selectChapter(activeIdx - 1)}
              disabled={activeIdx === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-bold disabled:opacity-40 disabled:cursor-default transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{isEn ? 'Previous' : 'Sebelumnya'}</span>
            </button>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span className="hidden md:inline">
                {isEn ? currentChapter.subtitleEn : currentChapter.subtitleMs}
              </span>
              {onNavigateTab && activeIdx >= 1 && activeIdx <= 3 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('makmal')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-extrabold transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isEn ? 'Try in Lab' : 'Cuba di Makmal'}
                </button>
              )}
            </div>

            {activeIdx < CHAPTERS.length - 1 ? (
              <button
                type="button"
                onClick={() => selectChapter(activeIdx + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
              >
                <span className="hidden sm:inline">{isEn ? 'Next Topic' : 'Topik Seterusnya'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigateTab?.('kuiz')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-700 hover:to-teal-600 text-white text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                <span>{isEn ? 'Start Quiz' : 'Mula Kuiz'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default IsometriNotaStudio;
