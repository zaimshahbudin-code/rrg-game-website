import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, getDocs, collection, updateDoc, query, where, orderBy, limit } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, saveQuizScore, saveGameRecord, subscribeToAuth } from './firebase';
import AdminDashboard from './AdminDashboard';
import RRGTabletopBoard from './rrg3d/RRGTabletopBoard';
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  BookOpen, CheckCircle, Maximize, MousePointerClick, Activity,
  Move, FlipHorizontal, RotateCw, CheckCircle2, XCircle, Trophy,
  ArrowRight, RefreshCw, HelpCircle, Calculator, Infinity as InfinityIcon,
  Shapes, Wand2, AlertCircle, Triangle, Square, Trash2, ChevronDown,
  PlayCircle, Loader2, Grid, ZoomIn, ZoomOut, Home, TrendingUp, Info, Languages,
  LogIn, ShieldCheck, UserRound, KeyRound, LogOut
} from 'lucide-react';

const TUTORIAL_STEP_IDLE_CLASS = 'bg-slate-100 text-slate-700 hover:bg-slate-200';
const TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS = 'bg-gradient-to-r from-sky-600 via-cyan-500 to-emerald-500 text-white font-bold shadow-md';

const VectorCol = ({ x, y, className = "", color = "text-purple-700", bg = "bg-purple-50", border = "border-purple-200", showPlus = false }) => {
  const formatVal = (v) => {
    if (typeof v === 'number') {
      return showPlus && v > 0 ? `+${v}` : `${v}`;
    }
    return v;
  };
  return (
    <span className={`inline-flex items-center align-middle font-mono px-2 py-0.5 rounded-lg border shadow-sm ${bg} ${border} ${className}`}>
      <span className="text-xl sm:text-2xl font-light leading-none text-slate-400 select-none -mr-0.5" style={{ transform: 'scaleY(1.35)' }}>(</span>
      <span className={`flex flex-col items-center justify-center text-center font-bold px-1 ${color}`}>
        <span className="text-xs sm:text-sm leading-tight">{formatVal(x)}</span>
        <span className="text-xs sm:text-sm leading-tight">{formatVal(y)}</span>
      </span>
      <span className="text-xl sm:text-2xl font-light leading-none text-slate-400 select-none -ml-0.5" style={{ transform: 'scaleY(1.35)' }}>)</span>
    </span>
  );
};

const NOTE_LAYOUT_THEMES = {
  ocean: {
    key: 'ocean',
    label: { en: 'Ocean', ms: 'Laut' },
    swatch: 'from-sky-500 to-cyan-400',
    buttonIdle: 'border-sky-100 bg-white text-slate-700 hover:border-sky-200 hover:bg-sky-50',
    buttonActive: 'border-sky-300 bg-sky-50 text-sky-800 shadow-sm',
    sectionRule: 'border-sky-100',
    sectionBadge: 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-sm',
    matrixChip: 'border-sky-300 bg-gradient-to-b from-white to-sky-100 text-sky-900',
    infoPanel: 'bg-gradient-to-r from-sky-50 to-cyan-50',
    infoTitle: 'text-sky-900',
    infoText: 'text-sky-800',
    animationCard: 'bg-gradient-to-br from-white via-sky-50 to-cyan-100 border-sky-200',
    animationLabel: 'text-sky-600',
    stepperWrap: 'bg-gradient-to-br from-white via-sky-50 to-cyan-50 border-sky-100',
    stepperTitle: 'text-sky-800',
    stepActive: TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS,
    svg: {
      primary: '#2563eb',
      primarySoft: 'rgba(37, 99, 235, 0.28)',
      primaryDark: '#1d4ed8',
      secondary: '#0ea5e9',
      secondaryDark: '#0369a1',
      accent: '#f59e0b',
      accentDark: '#d97706',
      danger: '#ef4444',
      dangerDark: '#b91c1c',
      mirror: '#0891b2',
      mirrorDark: '#0f766e',
      light: '#e0f2fe',
      contrast: '#0f172a',
    },
  },
  mint: {
    key: 'mint',
    label: { en: 'Mint', ms: 'Pudina' },
    swatch: 'from-emerald-500 to-teal-400',
    buttonIdle: 'border-emerald-100 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50',
    buttonActive: 'border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm',
    sectionRule: 'border-emerald-100',
    sectionBadge: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm',
    matrixChip: 'border-emerald-300 bg-gradient-to-b from-white to-emerald-100 text-emerald-900',
    infoPanel: 'bg-gradient-to-r from-emerald-50 to-teal-50',
    infoTitle: 'text-emerald-900',
    infoText: 'text-emerald-800',
    animationCard: 'bg-gradient-to-br from-white via-emerald-50 to-teal-100 border-emerald-200',
    animationLabel: 'text-emerald-600',
    stepperWrap: 'bg-gradient-to-br from-white via-emerald-50 to-teal-50 border-emerald-100',
    stepperTitle: 'text-emerald-800',
    stepActive: TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS,
    svg: {
      primary: '#059669',
      primarySoft: 'rgba(5, 150, 105, 0.28)',
      primaryDark: '#047857',
      secondary: '#14b8a6',
      secondaryDark: '#0f766e',
      accent: '#f59e0b',
      accentDark: '#d97706',
      danger: '#ef4444',
      dangerDark: '#b91c1c',
      mirror: '#10b981',
      mirrorDark: '#047857',
      light: '#ccfbf1',
      contrast: '#052e2b',
    },
  },
  sunset: {
    key: 'sunset',
    label: { en: 'Sunset', ms: 'Senja' },
    swatch: 'from-orange-500 to-rose-400',
    buttonIdle: 'border-orange-100 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50',
    buttonActive: 'border-orange-300 bg-orange-50 text-orange-800 shadow-sm',
    sectionRule: 'border-orange-100',
    sectionBadge: 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-sm',
    matrixChip: 'border-orange-300 bg-gradient-to-b from-white to-orange-100 text-orange-900',
    infoPanel: 'bg-gradient-to-r from-orange-50 to-rose-50',
    infoTitle: 'text-orange-900',
    infoText: 'text-orange-800',
    animationCard: 'bg-gradient-to-br from-white via-orange-50 to-rose-100 border-orange-200',
    animationLabel: 'text-orange-600',
    stepperWrap: 'bg-gradient-to-br from-white via-orange-50 to-rose-50 border-orange-100',
    stepperTitle: 'text-orange-800',
    stepActive: TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS,
    svg: {
      primary: '#f97316',
      primarySoft: 'rgba(249, 115, 22, 0.28)',
      primaryDark: '#c2410c',
      secondary: '#fb7185',
      secondaryDark: '#e11d48',
      accent: '#facc15',
      accentDark: '#ca8a04',
      danger: '#e11d48',
      dangerDark: '#be123c',
      mirror: '#fb7185',
      mirrorDark: '#be123c',
      light: '#ffedd5',
      contrast: '#431407',
    },
  },
  royal: {
    key: 'royal',
    label: { en: 'Royal', ms: 'Diraja' },
    swatch: 'from-violet-500 to-indigo-500',
    buttonIdle: 'border-violet-100 bg-white text-slate-700 hover:border-violet-200 hover:bg-violet-50',
    buttonActive: 'border-violet-300 bg-violet-50 text-violet-800 shadow-sm',
    sectionRule: 'border-violet-100',
    sectionBadge: 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-sm',
    matrixChip: 'border-violet-300 bg-gradient-to-b from-white to-violet-100 text-violet-900',
    infoPanel: 'bg-gradient-to-r from-violet-50 to-indigo-50',
    infoTitle: 'text-violet-900',
    infoText: 'text-violet-800',
    animationCard: 'bg-gradient-to-br from-white via-violet-50 to-indigo-100 border-violet-200',
    animationLabel: 'text-violet-600',
    stepperWrap: 'bg-gradient-to-br from-white via-violet-50 to-indigo-50 border-violet-100',
    stepperTitle: 'text-violet-800',
    stepActive: TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS,
    svg: {
      primary: '#7c3aed',
      primarySoft: 'rgba(124, 58, 237, 0.28)',
      primaryDark: '#5b21b6',
      secondary: '#6366f1',
      secondaryDark: '#4338ca',
      accent: '#f59e0b',
      accentDark: '#d97706',
      danger: '#ef4444',
      dangerDark: '#b91c1c',
      mirror: '#8b5cf6',
      mirrorDark: '#6d28d9',
      light: '#ede9fe',
      contrast: '#312e81',
    },
  },
};

const DEFAULT_NOTE_LAYOUT_THEME = NOTE_LAYOUT_THEMES.ocean;

// =====================================================================
// 1. KOMPONEN NOTA & STEPPER (SEKSYEN 1)
// =====================================================================

const TranslasiStepper = ({ lang, theme = DEFAULT_NOTE_LAYOUT_THEME }) => {
  const [step, setStep] = useState(1);
  const palette = theme || DEFAULT_NOTE_LAYOUT_THEME;
  return (
    <div className={`border-2 rounded-xl p-4 md:p-6 mt-6 shadow-inner ${palette.stepperWrap}`}>
      <h3 className={`font-bold mb-4 flex items-center gap-2 ${palette.stepperTitle}`}>
        <MousePointerClick size={18} /> {lang === 'en' ? 'Tutorial: How to Draw the Image After a Translation' : 'Tutorial: Cara Melukis Imej Translasi'}
      </h3>
      <div className="flex flex-col md:flex-row gap-6 items-center">
        <div className="flex-1 space-y-3 w-full">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
            <p className="text-sm font-semibold text-slate-600 mb-3">{lang === 'en' ? 'Click the steps below:' : 'Tekan langkah di bawah:'}</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => setStep(1)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 1 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                1. {lang === 'en' ? 'Choose a reference vertex (Example: Point A).' : 'Pilih satu bucu rujukan (Contoh: Titik A).'}
              </button>
              <button onClick={() => setStep(2)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 2 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                2. {lang === 'en' ? 'Move along the x-axis (e.g., 4 units to the right).' : 'Gerak paksi-x (contoh: ke kanan 4 petak).'}
              </button>
              <button onClick={() => setStep(3)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 3 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                3. {lang === 'en' ? "Move along the y-axis (e.g., 3 units down). Mark A'." : "Gerak paksi-y (contoh: ke bawah 3 petak). Tandakan A'."}
              </button>
              <button onClick={() => setStep(4)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 4 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                4. {lang === 'en' ? 'Repeat for the other vertices and complete the image.' : 'Ulang langkah untuk bucu lain & lengkapkan imej.'}
              </button>
            </div>
          </div>
        </div>

        <div className="w-[250px] h-[250px] shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex items-center justify-center">
          <svg width="250" height="250" viewBox="0 0 100 100">
            <pattern id="gridT" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.5"/>
            </pattern>
            <rect width="100" height="100" fill="url(#gridT)" />
            <circle cx="20" cy="40" r="2" fill={palette.svg.primaryDark} />
            <text x="13" y="38" fontSize="6" fill={palette.svg.primaryDark} fontWeight="bold">A</text>
            <polygon points="20,40 40,40 20,60" fill={palette.svg.primarySoft} stroke={palette.svg.primaryDark} strokeWidth="1" />

            {step >= 1 && <circle cx="20" cy="40" r="4" fill="none" stroke={palette.svg.accent} strokeWidth="1.5" className="animate-pulse" />}
            {step >= 2 && (
              <g>
                <path d="M 20 40 L 60 40" fill="none" stroke={palette.svg.secondary} strokeWidth="1.5" strokeDasharray="3,2" markerEnd="url(#arrowH)" />
                <text x="32" y="38" fontSize="4" fill={palette.svg.secondaryDark} fontWeight="bold">{lang === 'en' ? '+4 x-axis' : '+4 paksi-x'}</text>
              </g>
            )}
            {step >= 3 && (
              <g>
                <path d="M 60 40 L 60 70" fill="none" stroke={palette.svg.danger} strokeWidth="1.5" strokeDasharray="3,2" markerEnd="url(#arrowV)" />
                <text x="62" y="55" fontSize="4" fill={palette.svg.dangerDark} fontWeight="bold">{lang === 'en' ? '-3 y-axis' : '-3 paksi-y'}</text>
                <circle cx="60" cy="70" r="2" fill={palette.svg.dangerDark} />
                <text x="63" y="73" fontSize="6" fill={palette.svg.dangerDark} fontWeight="bold">A'</text>
              </g>
            )}
            {step >= 4 && (
              <g>
                <polygon points="60,70 80,70 60,90" fill="rgba(239, 68, 68, 0.28)" stroke={palette.svg.dangerDark} strokeWidth="1" strokeDasharray="2,1" />
                <path d="M 40 40 L 80 70" fill="none" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
                <path d="M 20 60 L 60 90" fill="none" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
              </g>
            )}

            <defs>
              <marker id="arrowH" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><polygon points="0,0 4,2 0,4" fill={palette.svg.secondary} /></marker>
              <marker id="arrowV" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><polygon points="0,0 4,2 0,4" fill={palette.svg.danger} /></marker>
            </defs>
          </svg>
        </div>
      </div>
    </div>
  );
};

const PantulanStepper = ({ lang, theme = DEFAULT_NOTE_LAYOUT_THEME }) => {
  const [step, setStep] = useState(1);
  const palette = theme || DEFAULT_NOTE_LAYOUT_THEME;
  return (
    <div className={`border-2 rounded-xl p-4 md:p-6 mt-6 shadow-inner ${palette.stepperWrap}`}>
      <h3 className={`font-bold mb-4 flex items-center gap-2 ${palette.stepperTitle}`}>
        <MousePointerClick size={18} /> {lang === 'en' ? 'Tutorial: How to Draw the Image After a Reflection' : 'Tutorial: Cara Melukis Imej Pantulan'}
      </h3>
      <div className="flex flex-col md:flex-row gap-6 items-center">
        <div className="flex-1 space-y-3 w-full">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
            <p className="text-sm font-semibold text-slate-600 mb-3">{lang === 'en' ? 'Click the steps below:' : 'Tekan langkah di bawah:'}</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => setStep(1)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 1 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                1. {lang === 'en' ? 'Identify the reflection axis (Mirror Line).' : 'Kenal pasti paksi pantulan (Garis Cermin).'}
              </button>
              <button onClick={() => setStep(2)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 2 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                2. {lang === 'en' ? 'Draw a perpendicular line from vertex (A) to the mirror.' : 'Lukis garis serenjang dari bucu (A) ke cermin.'}
              </button>
              <button onClick={() => setStep(3)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 3 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                3. {lang === 'en' ? "Measure the same distance to the other side. Mark (A')." : "Ukur jarak yang sama ke sebelah sana. Tandakan (A')."}
              </button>
              <button onClick={() => setStep(4)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 4 ? palette.stepActive : TUTORIAL_STEP_IDLE_CLASS}`}>
                4. {lang === 'en' ? 'Repeat for other points and draw the final shape.' : 'Ulang untuk titik lain dan lukis bentuk akhir.'}
              </button>
            </div>
          </div>
        </div>

        <div className="w-[250px] h-[250px] shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex items-center justify-center">
          <svg width="250" height="250" viewBox="0 0 100 100">
            <pattern id="gridP" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.5"/>
            </pattern>
            <rect width="100" height="100" fill="url(#gridP)" />

            <polygon points="20,30 40,30 20,60" fill={palette.svg.primarySoft} stroke={palette.svg.primaryDark} strokeWidth="1" />
            <circle cx="40" cy="30" r="2" fill={palette.svg.primaryDark} />
            <text x="35" y="27" fontSize="6" fill={palette.svg.primaryDark} fontWeight="bold">A</text>

            {step >= 1 && (
              <g>
                <line x1="60" y1="10" x2="60" y2="90" stroke={palette.svg.accent} strokeWidth="2" strokeDasharray="4,2" />
                <text x="62" y="15" fontSize="4" fill={palette.svg.accentDark} fontWeight="bold">{lang === 'en' ? 'Mirror' : 'Cermin'}</text>
              </g>
            )}
            {step >= 2 && (
              <g>
                <line x1="40" y1="30" x2="60" y2="30" stroke={palette.svg.secondary} strokeWidth="1.5" strokeDasharray="2,2" />
                <text x="43" y="27" fontSize="4" fill={palette.svg.secondaryDark} fontWeight="bold">{lang === 'en' ? '2 units' : '2 unit'}</text>
                <rect x="58" y="30" width="2" height="2" fill="none" stroke={palette.svg.secondaryDark} strokeWidth="0.5" />
              </g>
            )}
            {step >= 3 && (
              <g>
                <line x1="60" y1="30" x2="80" y2="30" stroke={palette.svg.danger} strokeWidth="1.5" strokeDasharray="2,2" />
                <text x="65" y="27" fontSize="4" fill={palette.svg.danger} fontWeight="bold">{lang === 'en' ? '2 units' : '2 unit'}</text>
                <circle cx="80" cy="30" r="2" fill={palette.svg.dangerDark} />
                <text x="82" y="27" fontSize="6" fill={palette.svg.dangerDark} fontWeight="bold">A'</text>
              </g>
            )}
            {step >= 4 && (
              <g>
                <polygon points="100,30 80,30 100,60" fill="rgba(239, 68, 68, 0.28)" stroke={palette.svg.dangerDark} strokeWidth="1" strokeDasharray="2,1" />
                <line x1="20" y1="30" x2="100" y2="30" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
                <line x1="20" y1="60" x2="100" y2="60" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

const PutaranStepper = ({ lang }) => {
  const [step, setStep] = useState(1);
  return (
    <div className="bg-slate-50 border-2 border-purple-100 rounded-xl p-4 md:p-6 mt-6 shadow-inner">
      <h3 className="font-bold text-purple-800 mb-4 flex items-center gap-2">
        <MousePointerClick size={18} /> {lang === 'en' ? 'Tutorial: How to Draw the Image After a Rotation (90° Clockwise)' : 'Tutorial: Cara Melukis Imej Putaran (90° Ikut Jam)'}
      </h3>
      <div className="flex flex-col md:flex-row gap-6 items-center">
        <div className="flex-1 space-y-3 w-full">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
            <p className="text-sm font-semibold text-slate-600 mb-3">{lang === 'en' ? 'Click the steps below:' : 'Tekan langkah di bawah:'}</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => setStep(1)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 1 ? TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS : TUTORIAL_STEP_IDLE_CLASS}`}>
                1. {lang === 'en' ? 'Draw a straight line from vertex (A) to the Center of Rotation.' : 'Sambung garis lurus dari bucu (A) ke Pusat Putaran.'}
              </button>
              <button onClick={() => setStep(2)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 2 ? TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS : TUTORIAL_STEP_IDLE_CLASS}`}>
                2. {lang === 'en' ? 'Measure 90° clockwise from that line.' : 'Ukur 90° ikut arah jam dari garisan tersebut.'}
              </button>
              <button onClick={() => setStep(3)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 3 ? TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS : TUTORIAL_STEP_IDLE_CLASS}`}>
                3. {lang === 'en' ? "Transfer the line at the same distance. Mark (A')." : "Pindah garisan pada jarak yang sama. Tandakan (A')."}
              </button>
              <button onClick={() => setStep(4)} className={`text-left px-4 py-2 text-sm rounded-md transition-all ${step === 4 ? TUTORIAL_STEP_ACTIVE_GRADIENT_CLASS : TUTORIAL_STEP_IDLE_CLASS}`}>
                4. {lang === 'en' ? 'Repeat for other points & draw the final image.' : 'Ulang untuk titik lain & lukis imej akhir.'}
              </button>
            </div>
          </div>
        </div>

        <div className="w-[250px] h-[250px] shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex items-center justify-center">
          <svg width="250" height="250" viewBox="0 0 100 100">
            <pattern id="gridR" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.5"/>
            </pattern>
            <rect width="100" height="100" fill="url(#gridR)" />

            <polygon points="20,20 40,20 20,40" fill="rgba(59, 130, 246, 0.4)" stroke="#1e40af" strokeWidth="1.2" />
            <circle cx="40" cy="20" r="2" fill="#1e40af" />
            <text x="42" y="18" fontSize="6" fill="#1e40af" fontWeight="bold">A</text>
            <circle cx="20" cy="20" r="1.5" fill="#1e40af" />
            <text x="13" y="18" fontSize="5" fill="#1e40af" fontWeight="bold">B</text>
            <circle cx="20" cy="40" r="1.5" fill="#1e40af" />
            <text x="13" y="44" fontSize="5" fill="#1e40af" fontWeight="bold">C</text>

            {step >= 1 && (
              <g>
                <circle cx="40" cy="60" r="3" fill="#000" />
                <text x="43" y="66" fontSize="4.5" fontWeight="bold">{lang === 'en' ? 'Center' : 'Pusat'}</text>
                <line x1="40" y1="20" x2="40" y2="60" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="3,2" />
              </g>
            )}
            {step >= 2 && (
              <g>
                <path d="M 40 30 A 30 30 0 0 1 70 60" fill="none" stroke="#8b5cf6" strokeWidth="1.8" markerEnd="url(#arrowArc)" />
                <text x="50" y="45" fontSize="4.5" fill="#7c3aed" fontWeight="bold">90°</text>
                <rect x="40" y="55" width="5" height="5" fill="none" stroke="#8b5cf6" strokeWidth="0.8" />
              </g>
            )}
            {step >= 3 && (
              <g>
                <line x1="40" y1="60" x2="80" y2="60" stroke="#ef4444" strokeWidth="1.8" strokeDasharray="3,2" />
                <circle cx="80" cy="60" r="2.5" fill="#b91c1c" />
                <text x="83" y="65" fontSize="6" fill="#b91c1c" fontWeight="bold">A'</text>
              </g>
            )}
            {step >= 4 && (
              <g>
                {/* Garisan panduan putaran 90° tepat untuk bucu B(20,20) ke B'(80,40) */}
                <line x1="20" y1="20" x2="40" y2="60" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2,2" />
                <line x1="40" y1="60" x2="80" y2="40" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2,2" />

                {/* Imej Segi Tiga Tepat Hasil Putaran 90° Ikut Jam: A'(80,60), B'(80,40), C'(60,40) */}
                <polygon points="80,60 80,40 60,40" fill="rgba(239, 68, 68, 0.4)" stroke="#b91c1c" strokeWidth="1.2" strokeDasharray="2,1" />

                {/* Bucu-bucu Imej */}
                <circle cx="80" cy="40" r="1.5" fill="#b91c1c" />
                <text x="83" y="38" fontSize="5" fill="#b91c1c" fontWeight="bold">B'</text>
                <circle cx="60" cy="40" r="1.5" fill="#b91c1c" />
                <text x="54" y="38" fontSize="5" fill="#b91c1c" fontWeight="bold">C'</text>
              </g>
            )}
            <defs>
              <marker id="arrowArc" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><polygon points="0,0 4,2 0,4" fill="#8b5cf6" /></marker>
            </defs>
          </svg>
        </div>
      </div>
    </div>
  );
};

const SectionNota = ({ lang }) => {
  const [layoutThemeKey, setLayoutThemeKey] = useState('ocean');
  const layoutTheme = NOTE_LAYOUT_THEMES[layoutThemeKey] || DEFAULT_NOTE_LAYOUT_THEME;
  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 lg:space-y-10">
      {/* 11.1 Transformasi */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <h2 className="text-2xl font-bold text-slate-900 border-b-2 border-blue-100 pb-3 mb-6 flex items-center gap-2">
          <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-lg">11.1</span> 
          {lang === 'en' ? 'Introduction to Transformations' : 'Pengenalan Transformasi'}
        </h2>
        <div className="grid xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.95fr)] gap-8 items-start">
          <div className="prose prose-slate max-w-none">
            <p className="text-lg leading-relaxed text-slate-700">
              {lang === 'en' ? (
                <><strong>Transformation</strong> is a movement that changes the position, orientation, or size of an object to produce an image. The original object is called the <strong>Object</strong>, while the resulting shape is called the <strong>Image</strong>.</>
              ) : (
                <><strong>Transformasi</strong> ialah suatu pergerakan yang mengubah kedudukan, orientasi atau saiz suatu objek untuk menghasilkan imej. Objek asal dipanggil <strong>Objek</strong>, manakala bentuk yang terhasil dipanggil <strong>Imej</strong>.</>
              )}
            </p>
            <div className="mt-6 rounded-xl border border-cyan-100 bg-cyan-50/70 p-5">
              <h4 className="font-bold text-cyan-900 mb-2">{lang === 'en' ? 'Quick understanding' : 'Fahami dengan cepat'}</h4>
              <p className="text-sm leading-7 text-cyan-900/80">
                {lang === 'en'
                  ? 'When an object moves, flips, or turns without being redrawn from scratch, we compare the original object with its image. This comparison helps us identify the transformation involved.'
                  : 'Apabila suatu objek digerakkan, dipantulkan atau diputarkan tanpa dilukis semula dari awal, kita membandingkan objek asal dengan imej yang terhasil. Perbandingan ini membantu kita mengenal pasti jenis transformasi yang berlaku.'}
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-1 gap-6">
            <div className="bg-green-50 border border-green-200 p-5 rounded-xl">
              <h4 className="font-bold text-green-800 mb-2">{lang === 'en' ? 'Congruence' : 'Kekongruenan'}</h4>
              <p className="text-sm text-green-700">
                {lang === 'en' ? 'Two figures are congruent if they have the same shape and size, regardless of their position or orientation.' : 'Dua rajah adalah kongruen jika ia mempunyai bentuk dan saiz yang sama, tanpa mengira kedudukan atau orientasinya.'}
              </p>
            </div>
            <div className="bg-orange-50 border border-orange-200 p-5 rounded-xl">
              <h4 className="font-bold text-orange-800 mb-2">{lang === 'en' ? 'Similarity' : 'Keserupaan'}</h4>
              <p className="text-sm text-orange-700">
                {lang === 'en' ? 'Two figures are similar if they have the same shape but different sizes.' : 'Dua rajah adalah serupa jika ia mempunyai bentuk yang sama tetapi saiz yang berbeza.'}
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* 11.2 Translasi */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <h2 className={`text-2xl font-bold text-slate-900 border-b-2 pb-3 mb-6 flex items-center gap-2 ${layoutTheme.sectionRule}`}>
          <span className={`px-3 py-1 rounded-lg text-lg ${layoutTheme.sectionBadge}`}>11.2</span> 
          {lang === 'en' ? 'Geometric Translation' : 'Translasi'}
        </h2>
        
        <div className="flex flex-col md:flex-row gap-8 items-center mb-6">
          <div className="flex-1 space-y-4">
            <p className="text-slate-700 leading-relaxed">
              {lang === 'en' ? (
                <><strong>Geometric translation</strong> moves every point on a plane in the same direction and by the same distance. The object <em>slides</em> without turning, and its size remains the same.</>
              ) : (
                <><strong>Translasi</strong> ialah pemindahan semua titik pada suatu satah mengikut arah dan jarak yang sama. Objek <em>melongsor</em> tanpa dipusingkan dan saiznya kekal.</>
              )}
            </p>
            <div className={`p-4 rounded-lg inline-block ${layoutTheme.infoPanel}`}>
              <h4 className={`font-bold mb-2 ${layoutTheme.infoTitle}`}>{lang === 'en' ? 'Vector of Translation' : 'Vektor Translasi'}</h4>
              <div className={`text-sm mb-2 flex items-center gap-2 ${layoutTheme.infoText}`}>
                {lang === 'en' ? 'Written as' : 'Ditulis dalam bentuk'}
                <span className={`flex flex-col items-center border-l-2 border-r-2 px-1.5 rounded-sm leading-tight ${layoutTheme.matrixChip}`}>
                  <span>a</span><span>b</span>
                </span>
              </div>
              <ul className={`list-disc pl-5 text-sm space-y-1 ${layoutTheme.infoText}`}>
                <li><strong>a:</strong> {lang === 'en' ? 'Right (+) or left (-) along the x-axis.' : 'Kanan (+) atau Kiri (-) paksi-x.'}</li>
                <li><strong>b:</strong> {lang === 'en' ? 'Up (+) or down (-) along the y-axis.' : 'Atas (+) atau Bawah (-) paksi-y.'}</li>
              </ul>
            </div>
          </div>
          
          <div className={`w-64 h-64 shrink-0 rounded-xl border-2 flex flex-col items-center justify-center relative overflow-hidden shadow-inner ${layoutTheme.animationCard}`}>
            <div className={`absolute top-2 left-2 flex items-center gap-1 text-xs font-bold bg-white/70 px-2 py-1 rounded-md ${layoutTheme.animationLabel}`}><Activity size={12}/> {lang === 'en' ? 'Concept Animation' : 'Animasi Konsep'}</div>
            <svg width="200" height="200" viewBox="0 0 100 100">
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M 10 0 L 0 0 0 10" fill="none" stroke="#cbd5e1" strokeWidth="0.5"/></pattern>
              <rect width="100" height="100" fill="url(#grid)" />
              <defs>
                <linearGradient id="gradKereta" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor={layoutTheme.svg.secondary} /><stop offset="100%" stopColor={layoutTheme.svg.primary} /></linearGradient>
                <marker id="arrowRightT" markerWidth="5" markerHeight="5" refX="3" refY="2.5" orient="auto"><polygon points="0,0.5 4,2.5 0,4.5" fill={layoutTheme.svg.accent} /></marker>
                <marker id="arrowUpT" markerWidth="5" markerHeight="5" refX="3" refY="2.5" orient="auto"><polygon points="0,0.5 4,2.5 0,4.5" fill={layoutTheme.svg.secondary} /></marker>
              </defs>

              {/* Garisan Panduan Translasi: Kanan dahulu, kemudian Atas */}
              <path d="M 25 60 L 61 60" fill="none" stroke={layoutTheme.svg.accent} strokeWidth="1.8" strokeDasharray="3,2" markerEnd="url(#arrowRightT)" />
              <path d="M 65 60 L 65 34" fill="none" stroke={layoutTheme.svg.secondary} strokeWidth="1.8" strokeDasharray="3,2" markerEnd="url(#arrowUpT)" />
              <circle cx="65" cy="60" r="1.2" fill={layoutTheme.svg.accent} />
              <path d="M 61 60 L 61 56 L 65 56" fill="none" stroke="#94a3b8" strokeWidth="0.7" />

              {/* Label Langkah Translasi */}
              <text x="44" y="66" fontSize="4.5" fontWeight="bold" fill={layoutTheme.svg.accentDark || '#d97706'} textAnchor="middle">
                {lang === 'en' ? '+4 Right' : '+4 Kanan'}
              </text>
              <text x="68" y="48" fontSize="4.5" fontWeight="bold" fill={layoutTheme.svg.secondaryDark || '#4338ca'} textAnchor="start">
                {lang === 'en' ? '+3 Up' : '+3 Atas'}
              </text>

              {/* Label Objek & Imej */}
              <text x="25" y="41" fontSize="4.5" fontWeight="bold" fill={layoutTheme.svg.primaryDark || '#1e40af'} textAnchor="middle">
                {lang === 'en' ? 'Object' : 'Objek'}
              </text>
              <text x="65" y="11" fontSize="4.5" fontWeight="bold" fill={layoutTheme.svg.dangerDark || '#b91c1c'} textAnchor="middle">
                {lang === 'en' ? 'Image' : 'Imej'}
              </text>

              {/* Siluet Imej Sasaran */}
              <g transform="translate(40, -30)" opacity="0.35">
                <path d="M 15 65 L 15 55 L 20 55 L 25 45 L 35 45 L 40 55 L 45 55 L 45 65 Z" fill={layoutTheme.svg.danger} stroke={layoutTheme.svg.dangerDark} strokeDasharray="2,2"/>
                <circle cx="20" cy="65" r="4" fill={layoutTheme.svg.danger} /><circle cx="40" cy="65" r="4" fill={layoutTheme.svg.danger} />
                <polygon points="25,55 27,48 33,48 35,55" fill={layoutTheme.svg.danger} opacity="0.4" />
              </g>

              {/* Animasi Objek: Bergerak ke Kanan (dx=+40), kemudian Naik ke Atas (dy=-30) */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0 0; 0 0; 40 0; 40 0; 40 -30; 40 -30; 0 0"
                  keyTimes="0; 0.12; 0.40; 0.48; 0.76; 0.88; 1"
                  dur="7.5s"
                  repeatCount="indefinite"
                  calcMode="spline"
                  keySplines="0 0 1 1; 0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1"
                />
                <path d="M 15 65 L 15 55 L 20 55 L 25 45 L 35 45 L 40 55 L 45 55 L 45 65 Z" fill="url(#gradKereta)" stroke={layoutTheme.svg.primaryDark} strokeWidth="1"/>
                <circle cx="20" cy="65" r="4" fill={layoutTheme.svg.contrast} /><circle cx="40" cy="65" r="4" fill={layoutTheme.svg.contrast} />
                <polygon points="25,55 27,48 33,48 35,55" fill={layoutTheme.svg.light} />
              </g>
            </svg>
          </div>
        </div>
        <TranslasiStepper lang={lang} theme={layoutTheme} />
      </section>

      {/* 11.3 Pantulan */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <h2 className={`text-2xl font-bold text-slate-900 border-b-2 pb-3 mb-6 flex items-center gap-2 ${layoutTheme.sectionRule}`}>
          <span className={`px-3 py-1 rounded-lg text-lg ${layoutTheme.sectionBadge}`}>11.3</span> 
          {lang === 'en' ? 'Reflection' : 'Pantulan'}
        </h2>
        
        <div className="flex flex-col md:flex-row-reverse gap-8 items-center mb-6">
          <div className="flex-1 space-y-4">
            <p className="text-slate-700 leading-relaxed">
              {lang === 'en' ? (
                <><strong>Reflection</strong> is a transformation that occurs when an object is flipped across a straight line known as the <strong>Axis of Reflection</strong> (Mirror).</>
              ) : (
                <><strong>Pantulan</strong> ialah penjelmaan yang berlaku apabila suatu objek diterbalikkan pada suatu garisan lurus yang dikenali sebagai <strong>Paksi Pantulan</strong> (Cermin).</>
              )}
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-2">
              <li>{lang === 'en' ? 'The object and image are on opposite sides of the reflection axis.' : 'Objek dan imej berada bertentangan dengan paksi pantulan.'}</li>
              <li>{lang === 'en' ? 'The perpendicular distance from the object to the axis = perpendicular distance from the image to the axis.' : 'Jarak serenjang objek ke paksi = jarak serenjang imej ke paksi.'}</li>
              <li>{lang === 'en' ? 'Same shape/size, but orientation is inverted (laterally inverted).' : 'Bentuk/saiz sama, tetapi orientasinya terbalik (songsang sisi).'}</li>
            </ul>
          </div>
          
          <div className={`w-64 h-64 shrink-0 rounded-xl border-2 flex flex-col items-center justify-center relative overflow-hidden shadow-inner ${layoutTheme.animationCard}`}>
            <div className={`absolute top-2 left-2 flex items-center gap-1 text-xs font-bold bg-white/70 px-2 py-1 rounded-md ${layoutTheme.animationLabel}`}><Activity size={12}/> {lang === 'en' ? 'Concept Animation' : 'Animasi Konsep'}</div>
            <svg width="200" height="200" viewBox="0 0 100 100">
              <rect width="100" height="100" fill="url(#grid)" />
              <line x1="50" y1="0" x2="50" y2="100" stroke={layoutTheme.svg.accent} strokeWidth="2.5" strokeDasharray="4,4" />
              <defs>
                <linearGradient id="gradF" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor={layoutTheme.svg.secondary} /><stop offset="100%" stopColor={layoutTheme.svg.primary} /></linearGradient>
                <marker id="arrowP" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><polygon points="0,0 4,2 0,4" fill={layoutTheme.svg.mirror} /></marker>
              </defs>
              <line x1="40" y1="25" x2="60" y2="25" stroke={layoutTheme.svg.mirror} strokeWidth="1.5" strokeDasharray="3,3" markerEnd="url(#arrowP)" />
              <line x1="30" y1="65" x2="70" y2="65" stroke={layoutTheme.svg.mirror} strokeWidth="1.5" strokeDasharray="3,3" markerEnd="url(#arrowP)" />
              <g transform="translate(100, 0) scale(-1, 1)" opacity="0.3">
                <path d="M 20 20 L 40 20 L 40 30 L 30 30 L 30 40 L 38 40 L 38 50 L 30 50 L 30 80 L 20 80 Z" fill={layoutTheme.svg.danger} stroke={layoutTheme.svg.dangerDark} strokeDasharray="2,2"/>
              </g>
              <g transform="translate(50, 0)">
                <animateTransform attributeName="transform" type="scale" values="1 1; 1 1; -1 1; -1 1; 1 1" keyTimes="0; 0.2; 0.5; 0.7; 1" dur="8s" repeatCount="indefinite" additive="sum" calcMode="spline" keySplines="0 0 1 1; 0.5 0 0.7 1; 0 0 1 1; 0.5 0 0.7 1"/>
                <g transform="translate(-50, 0)">
                  <path d="M 20 20 L 40 20 L 40 30 L 30 30 L 30 40 L 38 40 L 38 50 L 30 50 L 30 80 L 20 80 Z" fill="url(#gradF)" stroke={layoutTheme.svg.primaryDark} strokeWidth="1"/>
                </g>
              </g>
            </svg>
          </div>
        </div>
        <PantulanStepper lang={lang} theme={layoutTheme} />
      </section>

      {/* 11.4 Putaran */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <h2 className="text-2xl font-bold text-slate-900 border-b-2 border-purple-100 pb-3 mb-6 flex items-center gap-2">
          <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-lg text-lg">11.4</span> 
          {lang === 'en' ? 'Rotation' : 'Putaran'}
        </h2>
        
        <div className="flex flex-col md:flex-row gap-8 items-center mb-6">
          <div className="flex-1 space-y-4">
            <p className="text-slate-700 leading-relaxed">
              {lang === 'en' ? (
                <><strong>Rotation</strong> is a transformation where all points are turned around a fixed point, through a certain angle and in a certain direction. The three important elements are: <strong>Center of Rotation</strong>, <strong>Angle of Rotation</strong>, and <strong>Direction of Rotation</strong> (clockwise/anticlockwise).</>
              ) : (
                <><strong>Putaran</strong> ialah transformasi di mana semua titik diputar pada satu titik tetap, sejauh sudut tertentu dan mengikut arah tertentu. Tiga elemen penting ialah: <strong>Pusat Putaran</strong>, <strong>Sudut Putaran</strong>, dan <strong>Arah Putaran</strong> (ikut/lawan jam).</>
              )}
            </p>
          </div>
          
          <div className="w-64 h-64 shrink-0 bg-gradient-to-br from-purple-50 to-fuchsia-100 rounded-xl border-2 border-purple-200 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
            <div className="absolute top-2 left-2 flex items-center gap-1 text-xs font-bold text-purple-600 bg-white/70 px-2 py-1 rounded-md"><Activity size={12}/> {lang === 'en' ? 'Concept Animation' : 'Animasi Konsep'}</div>
            <svg width="200" height="200" viewBox="0 0 100 100">
              <rect width="100" height="100" fill="url(#grid)" />
              <circle cx="50" cy="50" r="3" fill="#000" />
              <defs>
                <linearGradient id="gradPanah" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#c084fc" /><stop offset="100%" stopColor="#9333ea" /></linearGradient>
                <marker id="arrowR" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><polygon points="0,0 4,2 0,4" fill="#8b5cf6" /></marker>
              </defs>
              <path d="M 50,15 A 35 35 0 0 1 85,50" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrowR)"/>
              <g transform="rotate(90 50 50)" opacity="0.3">
                <path d="M 45 40 L 45 15 L 35 15 L 50 0 L 65 15 L 55 15 L 55 40 Z" fill="#ef4444" stroke="#dc2626" strokeDasharray="2,2"/>
              </g>
              <g>
                <animateTransform attributeName="transform" type="rotate" values="0 50 50; 0 50 50; 90 50 50; 90 50 50; 0 50 50" keyTimes="0; 0.2; 0.5; 0.7; 1" dur="8s" repeatCount="indefinite" calcMode="spline" keySplines="0 0 1 1; 0.5 0 0.7 1; 0 0 1 1; 0.5 0 0.7 1"/>
                <path d="M 45 40 L 45 15 L 35 15 L 50 0 L 65 15 L 55 15 L 55 40 Z" fill="url(#gradPanah)" stroke="#4c1d95" strokeWidth="1"/>
              </g>
            </svg>
          </div>
        </div>
        <PutaranStepper lang={lang} />
      </section>

      {/* 11.5 Isometri & 11.6 Simetri Putaran */}
      <div className="grid md:grid-cols-2 gap-8">
        <section className="bg-slate-800 text-white rounded-2xl shadow-lg p-6 md:p-8 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Maximize size={120} />
          </div>
          <div>
            <h2 className="text-xl font-bold border-b-2 border-slate-600 pb-3 mb-4 flex items-center gap-2 relative z-10">
              <span className="bg-slate-700 text-white px-2 py-1 rounded text-sm">11.5</span> {lang === 'en' ? 'Isometry' : 'Isometri'}
            </h2>
            <div className="relative z-10 space-y-4">
              <p className="text-slate-300 text-sm">
                {lang === 'en' ? (
                  <><strong>Isometry</strong> is a transformation that preserves the distance between any two points on the original object (Shape and size do not change).</>
                ) : (
                  <><strong>Isometri</strong> ialah transformasi yang mengekalkan jarak antara sebarang dua titik pada objek asal (Bentuk dan saiz tidak berubah).</>
                )}
              </p>
              <ul className="space-y-2 text-slate-300 text-sm">
                <li className="flex items-center gap-2"><CheckCircle size={14} className="text-green-400"/> {lang === 'en' ? 'Translation = Isometry' : 'Translasi = Isometri'}</li>
                <li className="flex items-center gap-2"><CheckCircle size={14} className="text-green-400"/> {lang === 'en' ? 'Reflection = Isometry' : 'Pantulan = Isometri'}</li>
                <li className="flex items-center gap-2"><CheckCircle size={14} className="text-green-400"/> {lang === 'en' ? 'Rotation = Isometry' : 'Putaran = Isometri'}</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 border-b-2 border-rose-100 pb-3 mb-4 flex items-center gap-2">
              <span className="bg-rose-100 text-rose-700 px-2 py-1 rounded text-sm">11.6</span> {lang === 'en' ? 'Rotational Symmetry' : 'Simetri Putaran'}
            </h2>
            <p className="text-slate-700 text-sm mb-4">
              {lang === 'en' ? 'A shape that looks the same before one complete rotation (360°) has rotational symmetry.' : 'Bentuk yang kelihatan sama sebelum satu putaran lengkap (360°) mempunyai simetri putaran.'}
            </p>
          </div>
          
          <div className="w-full h-48 bg-gradient-to-br from-rose-50 to-pink-100 rounded-xl border-2 border-rose-200 flex flex-col items-center justify-center p-2 relative overflow-hidden">
            <svg width="100" height="100" viewBox="0 0 100 100" className="mb-2">
              <defs>
                <linearGradient id="gk1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#f472b6"/><stop offset="100%" stopColor="#db2777"/></linearGradient>
                <linearGradient id="gk2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#60a5fa"/><stop offset="100%" stopColor="#2563eb"/></linearGradient>
                <linearGradient id="gk3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#34d399"/><stop offset="100%" stopColor="#059669"/></linearGradient>
                <linearGradient id="gk4" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#fbbf24"/><stop offset="100%" stopColor="#d97706"/></linearGradient>
              </defs>
              <g>
                <animateTransform attributeName="transform" type="rotate" values="0 50 50; 0 50 50; 90 50 50; 90 50 50; 180 50 50; 180 50 50; 270 50 50; 270 50 50; 360 50 50; 360 50 50" keyTimes="0; 0.1; 0.25; 0.35; 0.5; 0.6; 0.75; 0.85; 1" dur="8s" repeatCount="indefinite" />
                <path d="M 50 50 Q 80 20 50 5 Q 30 20 50 50 Z" fill="url(#gk1)" />
                <path d="M 50 50 Q 80 80 95 50 Q 80 30 50 50 Z" fill="url(#gk2)" />
                <path d="M 50 50 Q 20 80 50 95 Q 70 80 50 50 Z" fill="url(#gk3)" />
                <path d="M 50 50 Q 20 20 5 50 Q 20 70 50 50 Z" fill="url(#gk4)" />
              </g>
              <circle cx="50" cy="50" r="4" fill="#1e293b" /><circle cx="50" cy="50" r="2" fill="#ffffff" />
            </svg>
            <p className="text-center font-bold text-slate-700 text-xs bg-white/80 px-2 py-1 rounded-full">
              {lang === 'en' ? 'Order 4 Symmetry' : 'Simetri Peringkat 4'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};


// =====================================================================
// 2. KOMPONEN MAKMAL CARTES (SEKSYEN 2)
// =====================================================================

const SVG_W = 800;
const SVG_H = 800;

const SectionMakmal = ({ lang }) => {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(25);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [vertices, setVertices] = useState([
    { x: 2, y: 3 }, { x: 6, y: 3 }, { x: 4, y: 7 }
  ]);
  const [transType, setTransType] = useState('translasi'); 
  const [transParams, setTransParams] = useState({ dx: 4, dy: -5 });
  const [reflParams, setReflParams] = useState({ type: 'x-axis', val: 0 }); 
  const [rotParams, setRotParams] = useState({ cx: 0, cy: 0, angle: 90, dir: 'cw' }); 
  const [isAnimating, setIsAnimating] = useState(false);
  const [progress, setProgress] = useState(1); 
  const [promptText, setPromptText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [systemMessage, setSystemMessage] = useState(null);

  const svgRef = useRef(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const lastPan = useRef({ x: 0, y: 0 });

  const mathToSvgX = useCallback((x) => (SVG_W / 2) + pan.x + (x * zoom), [pan.x, zoom]);
  const mathToSvgY = useCallback((y) => (SVG_H / 2) + pan.y - (y * zoom), [pan.y, zoom]); 
  const svgToMathX = useCallback((svgX) => (svgX - pan.x - (SVG_W / 2)) / zoom, [pan.x, zoom]);
  const svgToMathY = useCallback((svgY) => ((SVG_H / 2) + pan.y - svgY) / zoom, [pan.y, zoom]);

  const visibleBounds = useMemo(() => {
    const minX = Math.floor(svgToMathX(0));
    const maxX = Math.ceil(svgToMathX(SVG_W));
    const minY = Math.floor(svgToMathY(SVG_H));
    const maxY = Math.ceil(svgToMathY(0));
    return { minX, maxX, minY, maxY };
  }, [svgToMathX, svgToMathY]);

  const gridStep = useMemo(() => {
    if (zoom > 40) return 1;
    if (zoom > 15) return 2;
    if (zoom > 5) return 5;
    return 10;
  }, [zoom]);

  const handlePointerDown = (e) => {
    if (isAnimating) return;
    dragStart.current = { x: e.clientX, y: e.clientY };
    lastPan.current = { ...pan };
    setIsDraggingCanvas(true);
    e.target.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDraggingCanvas) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleRatio = SVG_W / rect.width;
    setPan({ x: lastPan.current.x + (dx * scaleRatio), y: lastPan.current.y + (dy * scaleRatio) });
  };

  const handlePointerUp = (e) => {
    if (!isDraggingCanvas) return;
    setIsDraggingCanvas(false);
    e.target.releasePointerCapture(e.pointerId);

    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) {
      const rect = svgRef.current.getBoundingClientRect();
      const scaleX = SVG_W / rect.width;
      const scaleY = SVG_H / rect.height;
      const svgX = (e.clientX - rect.left) * scaleX;
      const svgY = (e.clientY - rect.top) * scaleY;
      const mathX = Math.round(svgToMathX(svgX));
      const mathY = Math.round(svgToMathY(svgY));
      setVertices(prev => [...prev, { x: mathX, y: mathY }]);
      setProgress(1); 
    }
  };

  useEffect(() => {
    const svgElement = svgRef.current;
    const handleWheel = (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom(prev => Math.max(2, Math.min(100, prev * zoomFactor)));
    };
    if (svgElement) svgElement.addEventListener('wheel', handleWheel, { passive: false });
    return () => { if (svgElement) svgElement.removeEventListener('wheel', handleWheel); };
  }, []);

  const zoomIn = () => setZoom(z => Math.min(100, z * 1.2));
  const zoomOut = () => setZoom(z => Math.max(2, z / 1.2));
  const resetView = () => { setPan({x: 0, y: 0}); setZoom(25); };

  const sortPointsClockwise = (points) => {
    if (!points || points.length < 3) return points;
    const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
    const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length;
    return [...points].sort((a, b) => {
      const angleA = Math.atan2(a.y - cy, a.x - cx);
      const angleB = Math.atan2(b.y - cy, b.x - cx);
      return angleA - angleB;
    });
  };

  const getLocalShapeFromPrompt = (text) => {
    const prompt = text.toLowerCase();
    const templates = [
      { keys: ["bintang", "star"], points: [{ x: 0, y: 8 }, { x: 2, y: 2 }, { x: 8, y: 2 }, { x: 3, y: -1 }, { x: 5, y: -7 }, { x: 0, y: -3 }, { x: -5, y: -7 }, { x: -3, y: -1 }, { x: -8, y: 2 }, { x: -2, y: 2 }] },
      { keys: ["rumah", "house"], points: [{ x: -6, y: -5 }, { x: 6, y: -5 }, { x: 6, y: 2 }, { x: 0, y: 8 }, { x: -6, y: 2 }] },
      { keys: ["anak panah", "arrow"], points: [{ x: -8, y: -2 }, { x: 2, y: -2 }, { x: 2, y: -5 }, { x: 8, y: 0 }, { x: 2, y: 5 }, { x: 2, y: 2 }, { x: -8, y: 2 }] },
      { keys: ["segi tiga", "triangle"], points: [{ x: 0, y: 7 }, { x: 7, y: -5 }, { x: -7, y: -5 }] },
      { keys: ["segi empat", "square", "kotak"], points: [{ x: -5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: -5 }, { x: -5, y: -5 }] },
      { keys: ["segi panjang", "rectangle"], points: [{ x: -8, y: 4 }, { x: 8, y: 4 }, { x: 8, y: -4 }, { x: -8, y: -4 }] },
      { keys: ["pentagon", "segi lima"], points: [{ x: 0, y: 8 }, { x: 8, y: 2 }, { x: 5, y: -7 }, { x: -5, y: -7 }, { x: -8, y: 2 }] },
      { keys: ["hexagon", "heksagon", "segi enam"], points: [{ x: -4, y: 7 }, { x: 4, y: 7 }, { x: 8, y: 0 }, { x: 4, y: -7 }, { x: -4, y: -7 }, { x: -8, y: 0 }] },
      { keys: ["layang", "kite"], points: [{ x: 0, y: 8 }, { x: 5, y: 0 }, { x: 0, y: -8 }, { x: -3, y: 0 }] },
      { keys: ["trapezium", "trapezoid"], points: [{ x: -4, y: 5 }, { x: 4, y: 5 }, { x: 8, y: -5 }, { x: -8, y: -5 }] },
      { keys: ["diamond", "berlian", "rombus"], points: [{ x: 0, y: 8 }, { x: 7, y: 0 }, { x: 0, y: -8 }, { x: -7, y: 0 }] },
      { keys: ["perahu", "bot", "boat"], points: [{ x: -7, y: 2 }, { x: 7, y: 2 }, { x: 4, y: -4 }, { x: -4, y: -4 }] },
      { keys: ["bulan", "crescent"], points: [{ x: 0, y: 8 }, { x: 6, y: 4 }, { x: 6, y: -4 }, { x: 0, y: -8 }, { x: 3, y: -4 }, { x: 3, y: 4 }] },
      { keys: ["hati", "heart"], points: [{ x: 0, y: 7 }, { x: 4, y: 9 }, { x: 8, y: 5 }, { x: 0, y: -8 }, { x: -8, y: 5 }, { x: -4, y: 9 }] },
      { keys: ["kereta", "car"], points: [{ x: -7, y: -3 }, { x: -7, y: 0 }, { x: -5, y: 1 }, { x: -3, y: 4 }, { x: 3, y: 4 }, { x: 5, y: 1 }, { x: 7, y: 0 }, { x: 7, y: -3 }] },
      { keys: ["kapal terbang", "terbang", "plane", "airplane"], points: [{ x: 0, y: 7 }, { x: 1, y: 2 }, { x: 7, y: -1 }, { x: 1, y: -2 }, { x: 3, y: -6 }, { x: 1, y: -7 }, { x: 0, y: -6 }, { x: -1, y: -7 }, { x: -3, y: -6 }, { x: -1, y: -2 }, { x: -7, y: -1 }, { x: -1, y: 2 }] },
      { keys: ["roket", "rocket"], points: [{ x: 0, y: 8 }, { x: 2, y: 4 }, { x: 2, y: -3 }, { x: 5, y: -6 }, { x: 2, y: -5 }, { x: 0, y: -7 }, { x: -2, y: -5 }, { x: -5, y: -6 }, { x: -2, y: -3 }, { x: -2, y: 4 }] },
      { keys: ["pokok", "tree"], points: [{ x: 0, y: 8 }, { x: 4, y: 3 }, { x: 2, y: 3 }, { x: 5, y: -1 }, { x: 2, y: -1 }, { x: 2, y: -6 }, { x: -2, y: -6 }, { x: -2, y: -1 }, { x: -5, y: -1 }, { x: -2, y: 3 }, { x: -4, y: 3 }] },
      { keys: ["ikan", "fish"], points: [{ x: -6, y: 0 }, { x: -2, y: 4 }, { x: 4, y: 3 }, { x: 7, y: 5 }, { x: 5, y: 0 }, { x: 7, y: -5 }, { x: 4, y: -3 }, { x: -2, y: -4 }] }
    ];

    const match = templates.find(shape => shape.keys.some(key => prompt.includes(key)));
    if (match) return match.points;

    const sides = Math.min(8, Math.max(3, (prompt.length % 6) + 3));
    const radius = prompt.includes("besar") || prompt.includes("large") ? 8 : 6;
    const points = Array.from({ length: sides }, (_, index) => {
      const angle = Math.PI / 2 + (index * 2 * Math.PI) / sides;
      return { x: Math.round(Math.cos(angle) * radius), y: Math.round(Math.sin(angle) * radius) };
    });
    return sortPointsClockwise(points);
  };

  const generateLocalShapeFromText = async (text) => {
    const cleanedPrompt = text.trim();
    if (!cleanedPrompt) return;
    setIsGenerating(true);
    setSystemMessage(null);

    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey || apiKey === "your_gemini_api_key_here") {
        throw new Error("API Key belum dikonfigurasi dalam .env");
      }

      const prompt = `You are an assistant for a Cartesian plane shape generator for kids. 
The user wants to generate a recognizable 2D shape based on this text: "${cleanedPrompt}".
Output a JSON array of coordinate points {x, y}. 
Rules:
- Coordinates must be integers between -8 and 8 so the shape fits nicely on a 10x10 Cartesian grid.
- Provide between 4 and 16 points tracing the perimeter contour of the shape sequentially in order (clockwise or counter-clockwise) so connecting the dots forms a closed polygon without self-intersecting lines.
- Do not scramble or cross lines.
- Output ONLY a valid JSON array of objects with keys "x" and "y". No markdown formatting, no explanations.
Example: [{"x":-3,"y":-3}, {"x":3,"y":-3}, {"x":0,"y":4}]`;

      const modelsToTry = [
        "gemini-3.6-flash",
        "gemini-3.5-flash",
        "gemini-flash-latest",
        "gemini-2.5-flash-lite",
        "gemini-2.5-pro"
      ];
      let responseText = "";
      let usedModel = "";

      for (const model of modelsToTry) {
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
            method: "POST",
            headers: { 
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }]
            })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.candidates && data.candidates.length > 0) {
              responseText = data.candidates[0].content.parts[0].text.trim();
              usedModel = model;
              break;
            }
          } else {
            const errBody = await res.text().catch(() => "");
            console.warn(`Model ${model} failed with HTTP ${res.status}:`, errBody);
          }
        } catch (err) {
          console.warn(`Model ${model} failed, trying next...`, err);
        }
      }

      if (!responseText) {
        throw new Error("Semua model Gemini API tidak memberi respon.");
      }

      let points;
      try {
        const match = responseText.match(/\[[\s\S]*\]/);
        const jsonStr = match ? match[0] : responseText;
        points = JSON.parse(jsonStr);
      } catch (parseError) {
        console.error("Raw AI Response:", responseText);
        throw new Error("Format JSON dari AI tidak sah.");
      }

      if (!Array.isArray(points)) throw new Error("Format titik tidak sah.");

      const roundedPoints = points
        .filter(p => typeof p.x === 'number' && typeof p.y === 'number' && !isNaN(p.x) && !isNaN(p.y))
        .map(p => ({ x: Math.max(-10, Math.min(10, Math.round(p.x))), y: Math.max(-10, Math.min(10, Math.round(p.y))) }))
        .filter((p, i, arr) => i === 0 || p.x !== arr[i - 1].x || p.y !== arr[i - 1].y);

      if (roundedPoints.length < 3) throw new Error("Titik koordinat tidak mencukupi.");
      
      // Preserve AI sequential contour so non-convex shapes like wings, cars, and stars are drawn accurately
      setVertices(roundedPoints);
      setSystemMessage({
        type: "success",
        text: lang === "en" ? `AI (${usedModel}) successfully generated: ${cleanedPrompt}` : `AI (${usedModel}) berjaya menjana: ${cleanedPrompt}`
      });
    } catch (e) {
      console.warn("AI Generation failed, falling back to local shapes.", e);
      await new Promise(resolve => setTimeout(resolve, 200));
      const points = getLocalShapeFromPrompt(cleanedPrompt);
      setVertices(points);
      setSystemMessage({
        type: "error",
        text: lang === "en" ? `AI unavailable (${e.message || 'Error'}). Used local shape: ${cleanedPrompt}` : `AI tidak dapat dihubungi (${e.message || 'Ralat'}). Bentuk sandaran tempatan: ${cleanedPrompt}`
      });
    } finally {
      setProgress(1);
      setPromptText("");
      resetView();
      setIsGenerating(false);
    }
  };

  const handleGenerateAI = () => generateLocalShapeFromText(promptText);

  const quickShapePrompts = [
    { ms: "bintang", en: "star", labelMs: "Bintang", labelEn: "Star" },
    { ms: "rumah", en: "house", labelMs: "Rumah", labelEn: "House" },
    { ms: "anak panah", en: "arrow", labelMs: "Anak Panah", labelEn: "Arrow" },
    { ms: "hexagon", en: "hexagon", labelMs: "Hexagon", labelEn: "Hexagon" },
    { ms: "layang-layang", en: "kite", labelMs: "Layang", labelEn: "Kite" },
    { ms: "trapezium", en: "trapezoid", labelMs: "Trapezium", labelEn: "Trapezoid" }
  ];

  useEffect(() => {
    if (systemMessage) {
      const timer = setTimeout(() => setSystemMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [systemMessage]);

  const calculateTranslation = (pt, params, prog = 1) => {
    const { dx, dy } = params;
    if (prog >= 1) return { x: pt.x + dx, y: pt.y + dy };
    if (prog <= 0) return { x: pt.x, y: pt.y };
    if (dx === 0 && dy === 0) return { x: pt.x, y: pt.y };

    // Jika hanya satu paksi yang bergerak
    if (dy === 0) {
      const t = Math.max(0, Math.min(1, prog));
      const s = t * t * (3 - 2 * t);
      return { x: pt.x + dx * s, y: pt.y };
    }
    if (dx === 0) {
      const t = Math.max(0, Math.min(1, prog));
      const s = t * t * (3 - 2 * t);
      return { x: pt.x, y: pt.y + dy * s };
    }

    // Kedua-dua dx dan dy wujud:
    // Konsep Translasi Matematik: Gerak mengufuk (paksi-x) dahulu, kemudian gerak menegak (paksi-y)
    if (prog <= 0.46) {
      const t = prog / 0.46;
      const s = t * t * (3 - 2 * t);
      return { x: pt.x + dx * s, y: pt.y };
    } else if (prog <= 0.54) {
      // Henti sejenak di bucu peralihan
      return { x: pt.x + dx, y: pt.y };
    } else {
      const t = (prog - 0.54) / 0.46;
      const s = t * t * (3 - 2 * t);
      return { x: pt.x + dx, y: pt.y + dy * s };
    }
  };
  const calculateReflection = (pt, params, prog = 1) => {
    let targetX = pt.x; let targetY = pt.y;
    if (params.type === 'x-axis') targetY = -pt.y;
    else if (params.type === 'y-axis') targetX = -pt.x;
    else if (params.type === 'y-line') targetY = 2 * params.val - pt.y;
    else if (params.type === 'x-line') targetX = 2 * params.val - pt.x;
    return { x: pt.x + (targetX - pt.x) * prog, y: pt.y + (targetY - pt.y) * prog };
  };
  const calculateRotation = (pt, params, prog = 1) => {
    const { cx, cy, angle, dir } = params;
    let rad = (dir === 'cw' ? -angle : angle) * prog * (Math.PI / 180);
    let tempX = pt.x - cx; let tempY = pt.y - cy;
    return {
      x: (tempX * Math.cos(rad) - tempY * Math.sin(rad)) + cx,
      y: (tempX * Math.sin(rad) + tempY * Math.cos(rad)) + cy
    };
  };

  const currentPoints = useMemo(() => {
    if (vertices.length === 0) return [];
    return vertices.map(pt => {
      if (transType === 'translasi') return calculateTranslation(pt, transParams, progress);
      if (transType === 'pantulan') return calculateReflection(pt, reflParams, progress);
      if (transType === 'putaran') return calculateRotation(pt, rotParams, progress);
      return pt;
    });
  }, [vertices, transType, transParams, reflParams, rotParams, progress]);

  const finalPoints = useMemo(() => {
    if (vertices.length === 0) return [];
    return vertices.map(pt => {
      if (transType === 'translasi') return calculateTranslation(pt, transParams, 1);
      if (transType === 'pantulan') return calculateReflection(pt, reflParams, 1);
      if (transType === 'putaran') return calculateRotation(pt, rotParams, 1);
      return pt;
    });
  }, [vertices, transType, transParams, reflParams, rotParams]);

  const startAnimation = () => {
    if (vertices.length === 0) return;
    setProgress(0);
    setIsAnimating(true); 
  };

  useEffect(() => {
    if (!isAnimating) return;
    let animationFrameId;
    let startTimestamp;
    const isTwoAxisTranslation = transType === 'translasi' && transParams.dx !== 0 && transParams.dy !== 0;
    const DURATION = isTwoAxisTranslation ? 2400 : 1500;

    const step = (timestamp) => {
      if (startTimestamp === undefined) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      let p = elapsed / DURATION;
      if (p >= 1) {
        p = 1; setProgress(p); setIsAnimating(false);
      } else {
        setProgress(p); animationFrameId = window.requestAnimationFrame(step);
      }
    };
    animationFrameId = window.requestAnimationFrame(step);
    return () => { if (animationFrameId) window.cancelAnimationFrame(animationFrameId); };
  }, [isAnimating, transType, transParams.dx, transParams.dy]);

  const clearVertices = () => { setVertices([]); setProgress(1); };
  const setPresetShape = (shape) => {
    if (shape === 'segitiga') setVertices([{ x: 2, y: 2 }, { x: 7, y: 2 }, { x: 2, y: 6 }]);
    if (shape === 'segiempat') setVertices([{ x: 2, y: 2 }, { x: 6, y: 2 }, { x: 6, y: 5 }, { x: 2, y: 5 }]);
    setProgress(1); resetView();
  };

  const makePolygonPath = (points) => {
    if (!points || points.length === 0) return "";
    const svgPts = points.map(p => `${mathToSvgX(p.x)},${mathToSvgY(p.y)}`);
    return `M ${svgPts.join(' L ')} Z`;
  };

  const renderDynamicGrid = () => {
    const lines = [];
    const { minX, maxX, minY, maxY } = visibleBounds;
    const startX = Math.floor(minX / gridStep) * gridStep;
    const startY = Math.floor(minY / gridStep) * gridStep;

    for (let i = startX; i <= maxX; i += gridStep) {
      const svgX = mathToSvgX(i);
      const isAxis = i === 0;
      lines.push(
        <g key={`x-${i}`}>
          <line x1={svgX} y1="0" x2={svgX} y2={SVG_H} stroke={isAxis ? "#334155" : "#f1f5f9"} strokeWidth={isAxis ? "2" : "1"} />
          {!isAxis && <text x={svgX} y={mathToSvgY(0) + 15} fontSize="10" textAnchor="middle" fill="#94a3b8" fontWeight="500">{i}</text>}
        </g>
      );
    }
    for (let i = startY; i <= maxY; i += gridStep) {
      const svgY = mathToSvgY(i);
      const isAxis = i === 0;
      lines.push(
        <g key={`y-${i}`}>
          <line x1="0" y1={svgY} x2={SVG_W} y2={svgY} stroke={isAxis ? "#334155" : "#f1f5f9"} strokeWidth={isAxis ? "2" : "1"} />
          {!isAxis && <text x={mathToSvgX(0) - 15} y={svgY + 4} fontSize="10" textAnchor="middle" fill="#94a3b8" fontWeight="500">{i}</text>}
        </g>
      );
    }
    lines.push(<text key="zero" x={mathToSvgX(0) - 12} y={mathToSvgY(0) + 16} fontSize="12" fontWeight="bold" fill="#334155">0</text>);
    return lines;
  };

  const renderVisualAids = () => {
    let aids = [];
    if (transType === 'pantulan') {
      if (progress < 1) return null; 
      let axisLine = null;
      if (reflParams.type === 'x-axis') axisLine = <line x1="0" y1={mathToSvgY(0)} x2={SVG_W} y2={mathToSvgY(0)} stroke="#16a34a" strokeWidth="3" strokeDasharray="6,6" key="axis" />;
      else if (reflParams.type === 'y-axis') axisLine = <line x1={mathToSvgX(0)} y1="0" x2={mathToSvgX(0)} y2={SVG_H} stroke="#16a34a" strokeWidth="3" strokeDasharray="6,6" key="axis" />;
      else if (reflParams.type === 'x-line') axisLine = <line x1={mathToSvgX(reflParams.val)} y1="0" x2={mathToSvgX(reflParams.val)} y2={SVG_H} stroke="#16a34a" strokeWidth="3" strokeDasharray="6,6" key="axis" />;
      else if (reflParams.type === 'y-line') axisLine = <line x1="0" y1={mathToSvgY(reflParams.val)} x2={SVG_W} y2={mathToSvgY(reflParams.val)} stroke="#16a34a" strokeWidth="3" strokeDasharray="6,6" key="axis" />;
      aids.push(axisLine);

      vertices.forEach((pt, i) => {
        let fPt = finalPoints[i];
        aids.push(<line key={`aid-${i}`} x1={mathToSvgX(pt.x)} y1={mathToSvgY(pt.y)} x2={mathToSvgX(fPt.x)} y2={mathToSvgY(fPt.y)} stroke="rgba(34, 197, 94, 0.3)" strokeWidth="2" strokeDasharray="4,4" />);
      });
    }
    else if (transType === 'translasi') {
      const { dx, dy } = transParams;
      const isTwoAxis = dx !== 0 && dy !== 0;

      if (progress > 0) {
        vertices.forEach((pt, i) => {
          const fPt = finalPoints[i];
          const cPt = currentPoints[i] || pt;
          const isRefVertex = i === 0;

          if (isTwoAxis) {
            const cornerX = pt.x + dx;
            const cornerY = pt.y;

            if (progress === 1) {
              if (!isRefVertex) {
                aids.push(
                  <path
                    key={`step-path-${i}`}
                    d={`M ${mathToSvgX(pt.x)} ${mathToSvgY(pt.y)} L ${mathToSvgX(cornerX)} ${mathToSvgY(cornerY)} L ${mathToSvgX(fPt.x)} ${mathToSvgY(fPt.y)}`}
                    fill="none"
                    stroke="rgba(168, 85, 247, 0.35)"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                  />
                );
              }
              aids.push(
                <line
                  key={`direct-${i}`}
                  x1={mathToSvgX(pt.x)}
                  y1={mathToSvgY(pt.y)}
                  x2={mathToSvgX(fPt.x)}
                  y2={mathToSvgY(fPt.y)}
                  stroke="rgba(168, 85, 247, 0.2)"
                  strokeWidth="1.2"
                  strokeDasharray="3,3"
                />
              );
              aids.push(
                <circle
                  key={`dot-${i}`}
                  cx={mathToSvgX(fPt.x)}
                  cy={mathToSvgY(fPt.y)}
                  r="3.5"
                  fill="#9333ea"
                  stroke="#fff"
                  strokeWidth="1"
                />
              );
            } else if (isAnimating) {
              if (progress <= 0.54) {
                aids.push(
                  <line
                    key={`trail-h-${i}`}
                    x1={mathToSvgX(pt.x)}
                    y1={mathToSvgY(pt.y)}
                    x2={mathToSvgX(cPt.x)}
                    y2={mathToSvgY(pt.y)}
                    stroke="#8b5cf6"
                    strokeWidth={isRefVertex ? "2.5" : "1.5"}
                    strokeDasharray={isRefVertex ? "5,3" : "3,3"}
                    markerEnd={isRefVertex ? "url(#makmalArrowH)" : undefined}
                  />
                );
              } else {
                aids.push(
                  <line
                    key={`trail-h-done-${i}`}
                    x1={mathToSvgX(pt.x)}
                    y1={mathToSvgY(pt.y)}
                    x2={mathToSvgX(cornerX)}
                    y2={mathToSvgY(cornerY)}
                    stroke="#8b5cf6"
                    strokeWidth={isRefVertex ? "2.5" : "1.5"}
                    strokeDasharray={isRefVertex ? "5,3" : "3,3"}
                    markerEnd={isRefVertex ? "url(#makmalArrowH)" : undefined}
                  />
                );
                aids.push(
                  <circle
                    key={`corner-dot-${i}`}
                    cx={mathToSvgX(cornerX)}
                    cy={mathToSvgY(cornerY)}
                    r={isRefVertex ? "3.5" : "2"}
                    fill="#8b5cf6"
                  />
                );
                aids.push(
                  <line
                    key={`trail-v-${i}`}
                    x1={mathToSvgX(cornerX)}
                    y1={mathToSvgY(cornerY)}
                    x2={mathToSvgX(cornerX)}
                    y2={mathToSvgY(cPt.y)}
                    stroke="#db2777"
                    strokeWidth={isRefVertex ? "2.5" : "1.5"}
                    strokeDasharray={isRefVertex ? "5,3" : "3,3"}
                    markerEnd={isRefVertex ? "url(#makmalArrowV)" : undefined}
                  />
                );
              }
            }
          } else {
            if (progress === 1) {
              aids.push(
                <line
                  key={`aid-${i}`}
                  x1={mathToSvgX(pt.x)}
                  y1={mathToSvgY(pt.y)}
                  x2={mathToSvgX(fPt.x)}
                  y2={mathToSvgY(fPt.y)}
                  stroke="rgba(168, 85, 247, 0.4)"
                  strokeWidth="2"
                  strokeDasharray="5,5"
                  markerEnd={isRefVertex ? (dx !== 0 ? "url(#makmalArrowH)" : "url(#makmalArrowV)") : undefined}
                />
              );
              aids.push(
                <circle
                  key={`dot-${i}`}
                  cx={mathToSvgX(fPt.x)}
                  cy={mathToSvgY(fPt.y)}
                  r="3.5"
                  fill="#9333ea"
                  stroke="#fff"
                  strokeWidth="1"
                />
              );
            } else if (isAnimating) {
              aids.push(
                <line
                  key={`trail-${i}`}
                  x1={mathToSvgX(pt.x)}
                  y1={mathToSvgY(pt.y)}
                  x2={mathToSvgX(cPt.x)}
                  y2={mathToSvgY(cPt.y)}
                  stroke={dx !== 0 ? "#8b5cf6" : "#db2777"}
                  strokeWidth={isRefVertex ? "2.5" : "1.5"}
                  strokeDasharray="5,3"
                  markerEnd={isRefVertex ? (dx !== 0 ? "url(#makmalArrowH)" : "url(#makmalArrowV)") : undefined}
                />
              );
            }
          }
        });

        if (progress === 1 && vertices.length > 0) {
          const pt0 = vertices[0];
          const fPt0 = finalPoints[0];

          if (isTwoAxis) {
            const cornerX = pt0.x + dx;
            const cornerY = pt0.y;
            const cornerSvgX = mathToSvgX(cornerX);
            const cornerSvgY = mathToSvgY(cornerY);
            const pt0SvgX = mathToSvgX(pt0.x);
            const pt0SvgY = mathToSvgY(pt0.y);
            const fPt0SvgX = mathToSvgX(fPt0.x);
            const fPt0SvgY = mathToSvgY(fPt0.y);

            aids.push(
              <g key="ref-step-h">
                <line
                  x1={pt0SvgX}
                  y1={pt0SvgY}
                  x2={cornerSvgX}
                  y2={cornerSvgY}
                  stroke="#7c3aed"
                  strokeWidth="2.5"
                  strokeDasharray="5,3"
                  markerEnd="url(#makmalArrowH)"
                />
                <circle cx={cornerSvgX} cy={cornerSvgY} r="4" fill="#7c3aed" />
                <text
                  x={(pt0SvgX + cornerSvgX) / 2}
                  y={pt0SvgY - 10}
                  fontSize="11"
                  fontWeight="bold"
                  fill="#7c3aed"
                  textAnchor="middle"
                  stroke="#ffffff"
                  strokeWidth="3"
                  paintOrder="stroke fill"
                >
                  {`${dx > 0 ? `+${dx}` : dx} (${lang === 'en' ? (dx > 0 ? 'Right' : 'Left') : (dx > 0 ? 'Kanan' : 'Kiri')})`}
                </text>
              </g>
            );

            aids.push(
              <g key="ref-step-v">
                <line
                  x1={cornerSvgX}
                  y1={cornerSvgY}
                  x2={fPt0SvgX}
                  y2={fPt0SvgY}
                  stroke="#db2777"
                  strokeWidth="2.5"
                  strokeDasharray="5,3"
                  markerEnd="url(#makmalArrowV)"
                />
                <text
                  x={cornerSvgX + (dx >= 0 ? 12 : -12)}
                  y={(cornerSvgY + fPt0SvgY) / 2 + 4}
                  fontSize="11"
                  fontWeight="bold"
                  fill="#db2777"
                  textAnchor={dx >= 0 ? "start" : "end"}
                  stroke="#ffffff"
                  strokeWidth="3"
                  paintOrder="stroke fill"
                >
                  {`${dy > 0 ? `+${dy}` : dy} (${lang === 'en' ? (dy > 0 ? 'Up' : 'Down') : (dy > 0 ? 'Atas' : 'Bawah')})`}
                </text>
              </g>
            );
          } else if (dx !== 0) {
            const pt0SvgX = mathToSvgX(pt0.x);
            const pt0SvgY = mathToSvgY(pt0.y);
            const fPt0SvgX = mathToSvgX(fPt0.x);
            aids.push(
              <text
                key="ref-single-h-label"
                x={(pt0SvgX + fPt0SvgX) / 2}
                y={pt0SvgY - 10}
                fontSize="11"
                fontWeight="bold"
                fill="#7c3aed"
                textAnchor="middle"
                stroke="#ffffff"
                strokeWidth="3"
                paintOrder="stroke fill"
              >
                {`${dx > 0 ? `+${dx}` : dx} (${lang === 'en' ? (dx > 0 ? 'Right' : 'Left') : (dx > 0 ? 'Kanan' : 'Kiri')})`}
              </text>
            );
          } else if (dy !== 0) {
            const pt0SvgX = mathToSvgX(pt0.x);
            const pt0SvgY = mathToSvgY(pt0.y);
            const fPt0SvgY = mathToSvgY(fPt0.y);
            aids.push(
              <text
                key="ref-single-v-label"
                x={pt0SvgX + 12}
                y={(pt0SvgY + fPt0SvgY) / 2 + 4}
                fontSize="11"
                fontWeight="bold"
                fill="#db2777"
                textAnchor="start"
                stroke="#ffffff"
                strokeWidth="3"
                paintOrder="stroke fill"
              >
                {`${dy > 0 ? `+${dy}` : dy} (${lang === 'en' ? (dy > 0 ? 'Up' : 'Down') : (dy > 0 ? 'Atas' : 'Bawah')})`}
              </text>
            );
          }
        }
      }
    }
    else if (transType === 'putaran') {
      if (progress < 1) return null;
      aids.push(<circle key="center" cx={mathToSvgX(rotParams.cx)} cy={mathToSvgY(rotParams.cy)} r="5" fill="#ea580c" />);
      aids.push(<text key="ctext" x={mathToSvgX(rotParams.cx) + 8} y={mathToSvgY(rotParams.cy) - 8} fill="#ea580c" fontSize="12" fontWeight="bold">{lang === 'en' ? 'Center' : 'Pusat Putaran'}</text>);
      if (vertices.length > 0) {
        let pt = vertices[0]; let fPt = finalPoints[0];
        aids.push(<line key="rad1" x1={mathToSvgX(rotParams.cx)} y1={mathToSvgY(rotParams.cy)} x2={mathToSvgX(pt.x)} y2={mathToSvgY(pt.y)} stroke="rgba(234, 88, 12, 0.4)" strokeWidth="2" strokeDasharray="5,5" />);
        aids.push(<line key="rad2" x1={mathToSvgX(rotParams.cx)} y1={mathToSvgY(rotParams.cy)} x2={mathToSvgX(fPt.x)} y2={mathToSvgY(fPt.y)} stroke="rgba(234, 88, 12, 0.4)" strokeWidth="2" strokeDasharray="5,5" />);
      }
    }
    return aids;
  };

  const generateExplanation = () => {
    if (vertices.length === 0) return (
      <div className="flex items-center justify-center h-32 text-slate-400 italic">
        <Info className="mr-2 w-5 h-5" /> {lang === 'en' ? 'Please draw or generate a shape on the Cartesian plane first.' : 'Sila lukis atau jana bentuk pada satah Cartes dahulu.'}
      </div>
    );

    let explanation = [];
    let isometriText = lang === 'en' 
      ? "This transformation is an isometry because the shape and size of the image are the same as the object (congruence is preserved)."
      : "Transformasi ini adalah suatu isometri kerana bentuk dan saiz imej adalah sama dengan objek (kekongruenan dikekalkan).";

    if (transType === 'translasi') {
      const hDir = transParams.dx > 0 
        ? (lang === 'en' ? `${transParams.dx} units right (+)` : `${transParams.dx} unit ke kanan (+)`)
        : transParams.dx < 0 
          ? (lang === 'en' ? `${Math.abs(transParams.dx)} units left (-)` : `${Math.abs(transParams.dx)} unit ke kiri (-)`)
          : (lang === 'en' ? `no horizontal movement (0)` : `tiada pergerakan mengufuk (0)`);
      const vDir = transParams.dy > 0 
        ? (lang === 'en' ? `${transParams.dy} units up (+)` : `${transParams.dy} unit ke atas (+)`)
        : transParams.dy < 0 
          ? (lang === 'en' ? `${Math.abs(transParams.dy)} units down (-)` : `${Math.abs(transParams.dy)} unit ke bawah (-)`)
          : (lang === 'en' ? `no vertical movement (0)` : `tiada pergerakan menegak (0)`);

      explanation.push(
        <div key="desc" className="mb-4">
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <span className="text-lg font-bold text-slate-800">
              {lang === 'en' ? 'Translation with vector' : 'Translasi dengan vektor'}
            </span>
            <div className="flex items-center gap-2">
              <VectorCol x={transParams.dx} y={transParams.dy} color="text-purple-700" bg="bg-purple-50" border="border-purple-200" />
              <div className="text-[11px] text-slate-500 font-sans leading-tight border-l pl-2 border-slate-200">
                <span className="block text-purple-700 font-semibold">{lang === 'en' ? 'Top: X-axis movement' : 'Atas: Pergerakan paksi-x'}</span>
                <span className="block text-pink-700 font-semibold">{lang === 'en' ? 'Bottom: Y-axis movement' : 'Bawah: Pergerakan paksi-y'}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs mb-3">
            <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200 text-purple-900 flex items-center gap-2">
              <span className="font-bold bg-purple-200 text-purple-800 px-1.5 py-0.5 rounded text-[11px]">1</span>
              <span><b>{lang === 'en' ? 'Paksi-x (Atas / Mengufuk):' : 'Paksi-x (Atas / Mengufuk):'}</b> {hDir}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-pink-50 border border-pink-200 text-pink-900 flex items-center gap-2">
              <span className="font-bold bg-pink-200 text-pink-800 px-1.5 py-0.5 rounded text-[11px]">2</span>
              <span><b>{lang === 'en' ? 'Paksi-y (Bawah / Menegak):' : 'Paksi-y (Bawah / Menegak):'}</b> {vDir}</span>
            </div>
          </div>
        </div>
      );
      vertices.forEach((pt, i) => {
        let finalPt = finalPoints[i]; let label = String.fromCharCode(65 + i % 26); 
        explanation.push(
          <div key={i} className="flex items-center gap-2 md:gap-3 font-mono text-sm mb-2 bg-slate-50 p-2 rounded border border-slate-100 flex-wrap">
            <span className="text-blue-600 font-bold">{label}({pt.x}, {pt.y})</span>
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-slate-500 text-xs font-sans">
              ({pt.x} {transParams.dx >= 0 ? `+ ${transParams.dx}` : `- ${Math.abs(transParams.dx)}`}, {pt.y} {transParams.dy >= 0 ? `+ ${transParams.dy}` : `- ${Math.abs(transParams.dy)}`})
            </span>
            <ArrowRight className="w-3 h-3 text-slate-300 shrink-0" />
            <span className="text-red-500 font-bold">{label}'({finalPt.x.toFixed(1)}, {finalPt.y.toFixed(1)})</span>
          </div>
        );
      });
    } 
    else if (transType === 'pantulan') {
      let pDesc = '';
      if (lang === 'en') {
        pDesc = reflParams.type === 'x-axis' ? "X-axis (y = 0)" : reflParams.type === 'y-axis' ? "Y-axis (x = 0)" : reflParams.type === 'x-line' ? `Line x = ${reflParams.val}` : `Line y = ${reflParams.val}`;
      } else {
        pDesc = reflParams.type === 'x-axis' ? "Paksi-x (y = 0)" : reflParams.type === 'y-axis' ? "Paksi-y (x = 0)" : reflParams.type === 'x-line' ? `Garis x = ${reflParams.val}` : `Garis y = ${reflParams.val}`;
      }
      explanation.push(<p key="desc" className="text-lg font-bold mb-4 text-slate-800">{lang === 'en' ? 'Reflection on' : 'Pantulan pada'} <span className="text-green-600 bg-green-50 px-2 py-1 rounded">{pDesc}</span></p>);
      vertices.forEach((pt, i) => {
        let finalPt = finalPoints[i]; let label = String.fromCharCode(65 + i % 26);
        explanation.push(
          <div key={i} className="flex items-center gap-3 font-mono text-sm mb-2 bg-slate-50 p-2 rounded border border-slate-100">
            <span className="text-blue-600 font-bold">{label}({pt.x}, {pt.y})</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <span className="text-red-500 font-bold">{label}'({finalPt.x.toFixed(1)}, {finalPt.y.toFixed(1)})</span>
          </div>
        );
      });
    }
    else if (transType === 'putaran') {
      let dirDesc = lang === 'en' 
        ? (rotParams.dir === 'cw' ? "Clockwise" : "Anticlockwise")
        : (rotParams.dir === 'cw' ? "Ikut Jam" : "Lawan Jam");
      explanation.push(<p key="desc" className="text-lg font-bold mb-4 text-slate-800">{lang === 'en' ? 'Rotation' : 'Putaran'} <span className="text-orange-600 bg-orange-50 px-2 py-1 rounded">{rotParams.angle}&deg; {dirDesc}</span> {lang === 'en' ? 'at center' : 'di pusat'} <span className="text-orange-600 bg-orange-50 px-2 py-1 rounded">({rotParams.cx}, {rotParams.cy})</span></p>);
      vertices.forEach((pt, i) => {
        let finalPt = finalPoints[i]; let label = String.fromCharCode(65 + i % 26);
        explanation.push(
          <div key={i} className="flex items-center gap-3 font-mono text-sm mb-2 bg-slate-50 p-2 rounded border border-slate-100">
            <span className="text-blue-600 font-bold">{label}({pt.x}, {pt.y})</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <span className="text-red-500 font-bold">{label}'({finalPt.x.toFixed(1)}, {finalPt.y.toFixed(1)})</span>
          </div>
        );
      });
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 transition-all">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">{lang === 'en' ? 'Coordinate Point Mapping' : 'Pemetaan Titik Koordinat'}</h3>
          <div className="max-h-64 overflow-y-auto pr-2">{explanation}</div>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">{lang === 'en' ? 'Transformation Properties' : 'Sifat Transformasi'}</h3>
          <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex items-start gap-3 text-indigo-900 shadow-sm">
            <Info className="w-6 h-6 text-indigo-500 shrink-0" />
            <p className="text-sm leading-relaxed">{isometriText}</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 flex flex-col gap-6">
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <Shapes className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-800">1. {lang === 'en' ? 'Build Original Object' : 'Bina Objek Asal'}</h2>
          </div>
          
          <div className="shape-studio mb-5 bg-gradient-to-br from-purple-50 to-fuchsia-50 p-4 rounded-xl border border-purple-100 relative overflow-hidden">
            <div className="flex items-start justify-between gap-3 mb-3">
              <label className="text-sm font-bold text-purple-900 flex items-center gap-1.5"><Wand2 className="w-4 h-4"/> {lang === 'en' ? 'Shape Studio' : 'Studio Bentuk'}</label>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${import.meta.env.VITE_GEMINI_API_KEY ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                {import.meta.env.VITE_GEMINI_API_KEY 
                  ? (lang === 'en' ? 'AI Active' : 'AI Aktif') 
                  : (lang === 'en' ? 'Local' : 'Tanpa server')}
              </span>
            </div>
            <div className="flex gap-2 relative z-10">
              <input type="text" value={promptText} onChange={(e) => setPromptText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleGenerateAI()} placeholder={lang === 'en' ? 'Try: star, house, arrow' : 'Cuba: bintang, rumah, anak panah'} className="flex-1 p-2.5 bg-white border border-purple-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-400 focus:border-purple-400 outline-none shadow-sm" />
              <button onClick={handleGenerateAI} disabled={isGenerating || !promptText.trim()} className={`px-4 py-2.5 rounded-lg text-sm font-bold text-white shadow-sm flex items-center justify-center ${isGenerating || !promptText.trim() ? 'bg-purple-300 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 active:scale-95'}`}>
                {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : (lang === 'en' ? 'Create' : 'Jana')}
              </button>
            </div>
            <div className="shape-chip-row mt-3">
              {quickShapePrompts.map((shape) => {
                const prompt = lang === 'en' ? shape.en : shape.ms;
                return (
                  <button key={shape.ms} type="button" onClick={() => generateLocalShapeFromText(prompt)} className="shape-chip">
                    {lang === 'en' ? shape.labelEn : shape.labelMs}
                  </button>
                );
              })}
            </div>
          </div>

          {systemMessage && (
            <div className={`p-3 mb-5 text-sm rounded-lg border flex items-start gap-2 shadow-sm ${systemMessage.type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
              {systemMessage.type === 'error' ? <AlertCircle className="w-4 h-4 mt-0.5 shrink-0"/> : <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0"/>}
              <span className="font-medium">{systemMessage.text}</span>
            </div>
          )}

          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">{lang === 'en' ? 'Preset Shapes' : 'Bentuk Sedia Ada'}</label>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setPresetShape('segitiga')} className="bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 p-2.5 rounded-lg text-sm font-medium text-slate-700 flex justify-center items-center gap-2">
                <Triangle className="w-4 h-4 fill-current"/> {lang === 'en' ? 'Triangle' : 'Segi Tiga'}
              </button>
              <button onClick={() => setPresetShape('segiempat')} className="bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 p-2.5 rounded-lg text-sm font-medium text-slate-700 flex justify-center items-center gap-2">
                <Square className="w-4 h-4 fill-current"/> {lang === 'en' ? 'Quadrilateral' : 'Segi Empat'}
              </button>
            </div>
          </div>
          
          <button onClick={clearVertices} className="mt-4 w-full border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 p-2.5 rounded-lg text-sm font-bold flex justify-center items-center gap-2">
            <Trash2 className="w-4 h-4"/> {lang === 'en' ? 'Clear Grid' : 'Kosongkan Grid'}
          </button>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-5 border-b border-slate-100 pb-4">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <Move className="w-5 h-5"/>
            </div>
            <h2 className="text-lg font-bold text-slate-800">2. {lang === 'en' ? 'Transformation Settings' : 'Tetapan Transformasi'}</h2>
          </div>
          
          <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
            {['translasi', 'pantulan', 'putaran'].map(type => {
              let label = type;
              if (lang === 'en') {
                if (type === 'translasi') label = 'Translation';
                else if (type === 'pantulan') label = 'Reflection';
                else if (type === 'putaran') label = 'Rotation';
              }
              return (
                <button key={type} onClick={() => {setTransType(type); setProgress(1);}} className={`flex-1 py-2 text-sm font-bold rounded-lg capitalize transition-all ${transType === type ? 'bg-white text-indigo-700 shadow' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}>{label}</button>
              )
            })}
          </div>

          <div className="min-h-[140px]">
            {transType === 'translasi' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-200 shadow-sm">
                  <div>
                    <span className="text-xs font-bold text-purple-900 block flex items-center gap-1.5">
                      <Move className="w-3.5 h-3.5 text-purple-600" />
                      {lang === 'en' ? 'Translation Vector' : 'Vektor Translasi'}
                    </span>
                    <span className="text-[11px] text-purple-700 block mt-0.5">
                      {lang === 'en' ? 'Top: X-axis (dx) | Bottom: Y-axis (dy)' : 'Atas: Paksi-x (dx) | Bawah: Paksi-y (dy)'}
                    </span>
                  </div>
                  <VectorCol x={transParams.dx} y={transParams.dy} color="text-purple-700" bg="bg-white" border="border-purple-300" />
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-semibold text-slate-700">{lang === 'en' ? 'X-axis Movement (dx - Top)' : 'Pergerakan Paksi-x (dx - Atas)'}</label>
                    <input type="number" className="w-16 p-1 border rounded text-center text-sm font-bold text-indigo-700" value={transParams.dx} onChange={e => {setTransParams({...transParams, dx: parseInt(e.target.value)||0}); setProgress(1);}} />
                  </div>
                  <input type="range" className="w-full accent-indigo-600" min="-20" max="20" value={transParams.dx} onChange={e => {setTransParams({...transParams, dx: parseInt(e.target.value)}); setProgress(1);}} />
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-semibold text-slate-700">{lang === 'en' ? 'Y-axis Movement (dy - Bottom)' : 'Pergerakan Paksi-y (dy - Bawah)'}</label>
                    <input type="number" className="w-16 p-1 border rounded text-center text-sm font-bold text-indigo-700" value={transParams.dy} onChange={e => {setTransParams({...transParams, dy: parseInt(e.target.value)||0}); setProgress(1);}} />
                  </div>
                  <input type="range" className="w-full accent-indigo-600" min="-20" max="20" value={transParams.dy} onChange={e => {setTransParams({...transParams, dy: parseInt(e.target.value)}); setProgress(1);}} />
                </div>
              </div>
            )}

            {transType === 'pantulan' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">{lang === 'en' ? 'Select Reflection Axis:' : 'Pilih Paksi Pantulan:'}</label>
                  <div className="relative">
                    <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 appearance-none outline-none" value={reflParams.type} onChange={e => {setReflParams({...reflParams, type: e.target.value}); setProgress(1);}}>
                      <option value="x-axis">{lang === 'en' ? 'X-axis (y = 0)' : 'Paksi-x (y = 0)'}</option>
                      <option value="y-axis">{lang === 'en' ? 'Y-axis (x = 0)' : 'Paksi-y (x = 0)'}</option>
                      <option value="x-line">{lang === 'en' ? 'Vertical Line (x = a)' : 'Garis Menegak (x = a)'}</option>
                      <option value="y-line">{lang === 'en' ? 'Horizontal Line (y = b)' : 'Garis Mengufuk (y = b)'}</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-3.5 text-slate-400 w-5 h-5 pointer-events-none"/>
                  </div>
                </div>
                {(reflParams.type === 'x-line' || reflParams.type === 'y-line') && (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-semibold text-slate-700">{lang === 'en' ? 'Axis value' : 'Nilai paksi'} ({reflParams.type === 'x-line' ? 'x' : 'y'})</label>
                      <input type="number" className="w-16 p-1 border rounded text-center text-sm font-bold text-indigo-700" value={reflParams.val} onChange={e => {setReflParams({...reflParams, val: parseInt(e.target.value)||0}); setProgress(1);}} />
                    </div>
                    <input type="range" className="w-full accent-indigo-600" min="-20" max="20" value={reflParams.val} onChange={e => {setReflParams({...reflParams, val: parseInt(e.target.value)}); setProgress(1);}} />
                  </div>
                )}
              </div>
            )}

            {transType === 'putaran' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">{lang === 'en' ? 'Center X' : 'Pusat X'}</label>
                    <input type="number" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-center focus:ring-2 focus:ring-indigo-500 outline-none" value={rotParams.cx} onChange={e => {setRotParams({...rotParams, cx: parseInt(e.target.value)||0}); setProgress(1);}} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">{lang === 'en' ? 'Center Y' : 'Pusat Y'}</label>
                    <input type="number" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-center focus:ring-2 focus:ring-indigo-500 outline-none" value={rotParams.cy} onChange={e => {setRotParams({...rotParams, cy: parseInt(e.target.value)||0}); setProgress(1);}} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">{lang === 'en' ? 'Rotation Angle' : 'Sudut Putaran'}</label>
                  <div className="flex gap-2">
                    {[90, 180, 270].map(deg => (
                      <button key={deg} onClick={() => {setRotParams({...rotParams, angle: deg}); setProgress(1);}} className={`flex-1 py-2 rounded-lg text-sm transition-colors ${rotParams.angle === deg ? 'bg-indigo-100 border-2 border-indigo-500 text-indigo-700 font-bold' : 'bg-slate-50 border-2 border-transparent text-slate-600 hover:bg-slate-100'}`}>{deg}&deg;</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">{lang === 'en' ? 'Rotation Direction' : 'Arah Putaran'}</label>
                  <div className="flex gap-2 bg-slate-50 p-1 rounded-lg">
                    <button onClick={() => {setRotParams({...rotParams, dir: 'cw'}); setProgress(1);}} className={`flex-1 py-2 rounded-md text-xs font-bold transition-all ${rotParams.dir === 'cw' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}>{lang === 'en' ? 'Clockwise' : 'Ikut Jam'}</button>
                    <button onClick={() => {setRotParams({...rotParams, dir: 'ccw'}); setProgress(1);}} className={`flex-1 py-2 rounded-md text-xs font-bold transition-all ${rotParams.dir === 'ccw' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}>{lang === 'en' ? 'Anticlockwise' : 'Lawan Jam'}</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button onClick={startAnimation} disabled={vertices.length === 0 || isAnimating}
            className={`mt-6 w-full py-3.5 rounded-xl font-bold text-white transition-all transform active:scale-95 flex justify-center items-center gap-2 ${vertices.length === 0 ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 shadow-md'}`}>
            {isAnimating ? <Loader2 className="w-5 h-5 animate-spin"/> : <PlayCircle className="w-5 h-5"/>}
            {isAnimating ? (lang === 'en' ? 'Playing...' : 'Sedang Memainkan...') : (lang === 'en' ? 'Play Animation' : 'Mainkan Animasi')}
          </button>
        </div>
      </div>

      <div className="lg:col-span-8 flex flex-col gap-6">
        
        <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-sm border border-slate-200 relative">
          <div className="absolute top-8 left-8 z-10 bg-white/90 backdrop-blur px-3 py-2 rounded-xl border border-slate-200 shadow-sm text-xs text-slate-600 flex flex-col gap-1 pointer-events-none">
            <p className="font-bold text-indigo-600 flex items-center gap-1"><Grid className="w-3 h-3 fill-current"/> {lang === 'en' ? 'Infinite Plane' : 'Satah Infiniti'}</p>
            <p>👆 <b>{lang === 'en' ? 'Click' : 'Klik'}</b> {lang === 'en' ? 'to draw vertex' : 'untuk lakar bucu'}</p>
            <p>✋ <b>{lang === 'en' ? 'Drag' : 'Seret'}</b> {lang === 'en' ? 'to move plane' : 'untuk gerak satah'}</p>
            <p>🖱️ <b>{lang === 'en' ? 'Scroll' : 'Tatal'}</b> {lang === 'en' ? 'to zoom' : 'untuk zum'}</p>
          </div>

          <div className="absolute bottom-8 right-8 z-10 flex flex-col gap-2 bg-white/90 backdrop-blur p-2 rounded-xl border border-slate-200 shadow-sm">
            <button onClick={zoomIn} title={lang === 'en' ? 'Zoom In' : 'Zum Masuk'} className="w-10 h-10 rounded-lg bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 flex justify-center items-center transition"><ZoomIn className="w-5 h-5"/></button>
            <button onClick={zoomOut} title={lang === 'en' ? 'Zoom Out' : 'Zum Keluar'} className="w-10 h-10 rounded-lg bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 flex justify-center items-center transition"><ZoomOut className="w-5 h-5"/></button>
            <div className="w-full h-px bg-slate-200 my-1"></div>
            <button onClick={resetView} title={lang === 'en' ? 'Back to Center' : 'Kembali ke Pusat'} className="w-10 h-10 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white flex justify-center items-center shadow transition"><Home className="w-5 h-5"/></button>
          </div>

          {isGenerating && (
            <div className="absolute inset-0 z-20 bg-white/70 flex flex-col justify-center items-center backdrop-blur-sm rounded-2xl pointer-events-none">
              <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin shadow-lg"></div>
              <p className="mt-4 font-bold text-indigo-800 bg-white px-4 py-1 rounded-full shadow-sm">{lang === 'en' ? 'AI is calculating points...' : 'AI sedang mengira titik...'}</p>
            </div>
          )}

          {isAnimating && transType === 'translasi' && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-all duration-300 max-w-[95%]">
              <div className="flex items-center gap-2.5 bg-slate-900/90 backdrop-blur-md text-white px-4 py-2 rounded-full shadow-lg border border-slate-700 text-xs sm:text-sm font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-ping shrink-0" />
                <VectorCol x={transParams.dx} y={transParams.dy} color="text-white" bg="bg-white/10" border="border-white/20" />
                <span>
                  {transParams.dx !== 0 && transParams.dy !== 0 ? (
                    progress <= 0.54 ? (
                      lang === 'en' 
                        ? `Step 1 (Top / X-axis) ➔ ${transParams.dx > 0 ? `${transParams.dx} units right (+)` : `${Math.abs(transParams.dx)} units left (-)`}`
                        : `Langkah 1 (Atas / Paksi-x) ➔ ${transParams.dx > 0 ? `${transParams.dx} unit ke kanan (+)` : `${Math.abs(transParams.dx)} unit ke kiri (-)`}`
                    ) : (
                      lang === 'en' 
                        ? `Step 2 (Bottom / Y-axis) ➔ ${transParams.dy > 0 ? `${transParams.dy} units up (+)` : `${Math.abs(transParams.dy)} units down (-)`}`
                        : `Langkah 2 (Bawah / Paksi-y) ➔ ${transParams.dy > 0 ? `${transParams.dy} unit ke atas (+)` : `${Math.abs(transParams.dy)} unit ke bawah (-)`}`
                    )
                  ) : transParams.dx !== 0 ? (
                    lang === 'en' 
                      ? `X-axis Movement (Top) ➔ ${transParams.dx > 0 ? `${transParams.dx} units right (+)` : `${Math.abs(transParams.dx)} units left (-)`}`
                      : `Gerak Paksi-x (Atas) ➔ ${transParams.dx > 0 ? `${transParams.dx} unit ke kanan (+)` : `${Math.abs(transParams.dx)} unit ke kiri (-)`}`
                  ) : transParams.dy !== 0 ? (
                    lang === 'en' 
                      ? `Y-axis Movement (Bottom) ➔ ${transParams.dy > 0 ? `${transParams.dy} units up (+)` : `${Math.abs(transParams.dy)} units down (-)`}`
                      : `Gerak Paksi-y (Bawah) ➔ ${transParams.dy > 0 ? `${transParams.dy} unit ke atas (+)` : `${Math.abs(transParams.dy)} unit ke bawah (-)`}`
                  ) : null}
                </span>
              </div>
            </div>
          )}

          <div className="w-full aspect-square md:aspect-video lg:aspect-square flex justify-center overflow-hidden rounded-xl bg-slate-50 border border-slate-200 shadow-inner">
            <svg 
              ref={svgRef}
              width="100%" 
              height="100%" 
              className={`bg-white touch-none ${isDraggingCanvas ? 'cursor-grabbing' : 'cursor-crosshair'}`}
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              preserveAspectRatio="xMidYMid slice"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            >
              <defs>
                <marker id="makmalArrowH" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
                  <polygon points="0,1 5,3 0,5" fill="#7c3aed" />
                </marker>
                <marker id="makmalArrowV" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
                  <polygon points="0,1 5,3 0,5" fill="#db2777" />
                </marker>
              </defs>
              {renderDynamicGrid()}
              {renderVisualAids()}

              {vertices.length > 0 && progress > 0 && (
                <g>
                  <path d={makePolygonPath(currentPoints)} fill={progress === 1 ? "rgba(239, 68, 68, 0.25)" : "rgba(245, 158, 11, 0.4)"} stroke={progress === 1 ? "#ef4444" : "#f59e0b"} strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={progress === 1 ? "6,4" : ""} />
                  {currentPoints.map((pt, i) => (
                    <g key={`img-pt-${i}`}>
                      <circle cx={mathToSvgX(pt.x)} cy={mathToSvgY(pt.y)} r="5" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
                      <text x={mathToSvgX(pt.x) + 8} y={mathToSvgY(pt.y) - 8} fontSize="14" fontWeight="bold" fill="#ef4444" className="drop-shadow-sm">{String.fromCharCode(65 + i % 26)}'</text>
                    </g>
                  ))}
                </g>
              )}

              {vertices.length > 0 && (
                <g>
                  <path d={makePolygonPath(vertices)} fill="rgba(59, 130, 246, 0.3)" stroke="#3b82f6" strokeWidth="2.5" strokeLinejoin="round" />
                  {vertices.map((pt, i) => (
                    <g key={`obj-pt-${i}`}>
                      <circle cx={mathToSvgX(pt.x)} cy={mathToSvgY(pt.y)} r="5" fill="#3b82f6" stroke="#fff" strokeWidth="1.5"/>
                      <text x={mathToSvgX(pt.x) + 8} y={mathToSvgY(pt.y) - 8} fontSize="14" fontWeight="bold" fill="#1d4ed8" className="drop-shadow-sm">{String.fromCharCode(65 + i % 26)}</text>
                    </g>
                  ))}
                </g>
              )}
            </svg>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-5 border-b border-slate-100 pb-4">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600"><TrendingUp className="w-5 h-5"/></div>
            <h2 className="text-lg font-bold text-slate-800">{lang === 'en' ? 'Change Analysis (Solution)' : 'Analisis Perubahan (Penyelesaian)'}</h2>
          </div>
          {generateExplanation()}
        </div>

      </div>
    </div>
  );
};

// =====================================================================
// 3. KOMPONEN KUIZ (SEKSYEN 3)
// =====================================================================

const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Fungsi menjana DATA soalan mentah (String diproses semasa render)
const generateQuestionsData = (num = 10) => {
  const qTypes = ['translasi', 'pantulan', 'putaran'];
  const shapeTemplates = [
    [{x:0,y:0}, {x:2,y:-1}, {x:1,y:2}], 
    [{x:0,y:0}, {x:3,y:0}, {x:0,y:3}], 
    [{x:0,y:0}, {x:2,y:0}, {x:2,y:2}, {x:0,y:2}], 
    [{x:0,y:0}, {x:3,y:0}, {x:2,y:2}, {x:1,y:2}], 
    [{x:0,y:0}, {x:1,y:2}, {x:0,y:4}, {x:-1,y:2}], 
    [{x:0,y:0}, {x:2,y:0}, {x:2,y:1}, {x:1,y:1}, {x:1,y:3}, {x:0,y:3}],
    [{x:0,y:0}, {x:1,y:0}, {x:1,y:3}, {x:2,y:3}, {x:2,y:4}, {x:-1,y:4}, {x:-1,y:3}, {x:0,y:3}],
    [{x:-1,y:0}, {x:1,y:0}, {x:1,y:2}, {x:2,y:0}, {x:3,y:2}, {x:3,y:4}, {x:1,y:4}, {x:1,y:3}, {x:-1,y:3}, {x:-1,y:4}, {x:-3,y:4}, {x:-3,y:2}, {x:-2,y:0}],
    [{x:0,y:2}, {x:1,y:4}, {x:-1,y:4}],
    [{x:0,y:-2}, {x:1,y:-4}, {x:-1,y:-4}],
    [{x:0,y:0}, {x:2,y:1}, {x:1,y:3}, {x:-1,y:3}, {x:-2,y:1}],
    [{x:0,y:0}, {x:2,y:0}, {x:3,y:2}, {x:2,y:4}, {x:0,y:4}, {x:-1,y:2}],
    [{x:-2,y:0}, {x:2,y:0}, {x:3,y:1}, {x:1,y:3}, {x:-1,y:3}, {x:-3,y:1}],
    [{x:0,y:3}, {x:1,y:1}, {x:3,y:1}, {x:1,y:-1}, {x:2,y:-3}, {x:0,y:-1}, {x:-2,y:-3}, {x:-1,y:-1}, {x:-3,y:1}, {x:-1,y:1}],
    [{x:-2,y:0}, {x:2,y:0}, {x:2,y:3}, {x:0,y:5}, {x:-2,y:3}],
    [{x:0,y:0}, {x:1,y:1}, {x:2,y:0}, {x:2,y:2}, {x:0,y:2}],
    [{x:0,y:0}, {x:4,y:0}, {x:4,y:1}, {x:1,y:1}, {x:1,y:4}, {x:0,y:4}],
    [{x:-1,y:0}, {x:1,y:0}, {x:1,y:1}, {x:2,y:1}, {x:2,y:3}, {x:1,y:3}, {x:1,y:4}, {x:-1,y:4}, {x:-1,y:3}, {x:-2,y:3}, {x:-2,y:1}, {x:-1,y:1}],
    [{x:0,y:0}, {x:2,y:0}, {x:1,y:-3}],
    [{x:0,y:0}, {x:2,y:2}, {x:0,y:4}, {x:-2,y:2}],
    [{x:0,y:0}, {x:3,y:1}, {x:4,y:3}, {x:1,y:4}],
    [{x:0,y:0}, {x:4,y:0}, {x:5,y:2}, {x:1,y:2}],
    [{x:-1,y:0}, {x:3,y:0}, {x:3,y:1}, {x:2,y:1}, {x:2,y:4}, {x:0,y:4}, {x:0,y:1}, {x:-1,y:1}],
    [{x:0,y:0}, {x:2,y:0}, {x:2,y:4}, {x:0,y:4}, {x:0,y:2}, {x:-2,y:2}, {x:-2,y:0}],
    [{x:0,y:0}, {x:1,y:-2}, {x:3,y:-2}, {x:4,y:0}, {x:2,y:2}]
  ];

  const questions = [];
  for (let i = 0; i < num; i++) {
    const type = i < 3 ? qTypes[i] : qTypes[getRandomInt(0, 2)];
    let x = getRandomInt(-5, 5);
    let y = getRandomInt(-5, 5);
    if (x === 0 && y === 0) { x = 2; y = 3; }

    const selectedTemplate = shapeTemplates[getRandomInt(0, shapeTemplates.length - 1)];
    const vertices = selectedTemplate.map(v => ({ x: v.x + x, y: v.y + y }));
    const targetVertex = vertices[0];
    const targetX = targetVertex.x;
    const targetY = targetVertex.y;

    let q = { id: i, type, x: targetX, y: targetY };
    let correctStr = "";
    let distractors = [];
    let ptLabel = type === 'translasi' ? 'P' : type === 'pantulan' ? 'K' : 'R';
    q.ptLabel = ptLabel;
    let imageVertices = [];

    if (type === 'translasi') {
      const dx = getRandomInt(-5, 5);
      const dy = getRandomInt(-5, 5);
      correctStr = `(${targetX + dx}, ${targetY + dy})`;
      q.dx = dx; q.dy = dy; q.newX = targetX + dx; q.newY = targetY + dy;
      imageVertices = vertices.map(v => ({x: v.x + dx, y: v.y + dy}));
      q.visualData = { type: 'translasi', pt: {x: targetX, y: targetY}, correct: {x: targetX + dx, y: targetY + dy}, detail: `(${dx}, ${dy})`, vertices, imageVertices, ptLabel };
      distractors = [`(${targetX - dx}, ${targetY - dy})`, `(${targetX + dy}, ${targetY + dx})`, `(${targetX - dy}, ${targetY - dx})`];
    } 
    else if (type === 'pantulan') {
      const axes = ['Paksi-x', 'Paksi-y', 'Garis y=x', 'Garis y=-x'];
      const axis = axes[getRandomInt(0, axes.length - 1)];
      let newX, newY;
      if (axis === 'Paksi-x') { newX = targetX; newY = -targetY; distractors = [`(${-targetX}, ${targetY})`, `(${targetY}, ${targetX})`, `(${-targetY}, ${-targetX})`]; }
      else if (axis === 'Paksi-y') { newX = -targetX; newY = targetY; distractors = [`(${targetX}, ${-targetY})`, `(${targetY}, ${targetX})`, `(${-targetY}, ${-targetX})`]; }
      else if (axis === 'Garis y=x') { newX = targetY; newY = targetX; distractors = [`(${targetX}, ${-targetY})`, `(${-targetX}, ${targetY})`, `(${-targetY}, ${-targetX})`]; }
      else { newX = -targetY; newY = -targetX; distractors = [`(${targetX}, ${-targetY})`, `(${-targetX}, ${targetY})`, `(${targetY}, ${targetX})`]; }
      correctStr = `(${newX}, ${newY})`;
      
      q.axis = axis; q.newX = newX; q.newY = newY;
      
      imageVertices = vertices.map(v => {
        let nx = v.x, ny = v.y;
        if (axis === 'Paksi-x') ny = -ny;
        else if (axis === 'Paksi-y') nx = -nx;
        else if (axis === 'Garis y=x') { nx = v.y; ny = v.x; }
        else if (axis === 'Garis y=-x') { nx = -v.y; ny = -v.x; }
        return {x: nx, y: ny};
      });
      q.visualData = { type: 'pantulan', pt: {x: targetX, y: targetY}, correct: {x: newX, y: newY}, detail: axis, vertices, imageVertices, ptLabel };
    } 
    else { 
      const angles = [
        { labelCode: '90cw', label: '90° ikut arah jam', calc: (v, cx, cy) => ({nx: (v.y - cy) + cx, ny: -(v.x - cx) + cy}) },
        { labelCode: '90ccw', label: '90° lawan arah jam', calc: (v, cx, cy) => ({nx: -(v.y - cy) + cx, ny: (v.x - cx) + cy}) },
        { labelCode: '180', label: '180°', calc: (v, cx, cy) => ({nx: -(v.x - cx) + cx, ny: -(v.y - cy) + cy}) }
      ];
      const angleObj = angles[getRandomInt(0, angles.length - 1)];
      const cx = getRandomInt(-3, 3);
      const cy = getRandomInt(-3, 3);
      
      let {nx, ny} = angleObj.calc({x: targetX, y: targetY}, cx, cy);
      correctStr = `(${nx}, ${ny})`;
      distractors = [`(${-targetX + cx}, ${targetY + cy})`, `(${targetX - cy}, ${-targetY + cx})`, `(${nx + 1}, ${ny + 1})`, `(${nx - 2}, ${ny + 2})`];
      
      q.angleCode = angleObj.labelCode; q.newX = nx; q.newY = ny; q.cx = cx; q.cy = cy;
      
      imageVertices = vertices.map(v => {
        let {nx: vnx, ny: vny} = angleObj.calc({x: v.x, y: v.y}, cx, cy);
        return {x: vnx, y: vny};
      });
      q.visualData = { type: 'putaran', pt: {x: targetX, y: targetY}, correct: {x: nx, y: ny}, detail: angleObj.label, vertices, imageVertices, ptLabel, cx, cy };
    }

    let uniqueD = [...new Set(distractors)].filter(d => d !== correctStr);
    while (uniqueD.length < 3) {
      let rStr = `(${getRandomInt(-10, 10)}, ${getRandomInt(-10, 10)})`;
      if (rStr !== correctStr && !uniqueD.includes(rStr)) uniqueD.push(rStr);
    }
    
    let allOpts = [correctStr, uniqueD[0], uniqueD[1], uniqueD[2]];
    for (let j = allOpts.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [allOpts[j], allOpts[k]] = [allOpts[k], allOpts[j]];
    }
    
    q.pilihan = allOpts;
    q.jawapanBetul = allOpts.indexOf(correctStr);
    q.kategori_ms = type === 'translasi' ? 'Translasi' : type === 'pantulan' ? 'Pantulan' : 'Putaran';
    q.kategori_en = type === 'translasi' ? 'Translation' : type === 'pantulan' ? 'Reflection' : 'Rotation';
    q.iconString = type === 'translasi' ? 'move' : type === 'pantulan' ? 'flip' : 'rotate';
    q.warna = type === 'translasi' ? 'bg-blue-500' : type === 'pantulan' ? 'bg-purple-500' : 'bg-amber-500';
    questions.push(q);
  }
  return questions;
};

const CartesianGrid = ({ visualData, isAnswered, lang }) => {
  if (!visualData) return null;
  const { type, pt, correct, detail, vertices, imageVertices, ptLabel } = visualData;
  const visualPoints = [...(vertices || []), ...(imageVertices || []), pt, correct].filter(Boolean);
  const maxCoordinate = Math.max(
    6,
    ...visualPoints.flatMap((point) => [Math.abs(point.x), Math.abs(point.y)]),
  );
  const GRID_LIMIT = Math.min(14, Math.max(8, Math.ceil(maxCoordinate + 2)));
  const scale = 119 / GRID_LIMIT; 
  const toSvgX = (val) => val * scale;
  const toSvgY = (val) => -val * scale; 

  const gridLines = [];
  const axisNumbers = [];
  const gridMin = -GRID_LIMIT * scale;
  const gridMax = GRID_LIMIT * scale;
  const numberTextProps = {
    fontSize: 8,
    fill: '#0f172a',
    stroke: 'white',
    strokeWidth: 1,
    paintOrder: 'stroke',
    className: 'font-sans font-bold',
  };

  const pointTextProps = {
    fontSize: 9.5,
    stroke: 'white',
    strokeWidth: 1.2,
    paintOrder: 'stroke',
    className: 'font-sans font-black',
  };

  for (let i = -GRID_LIMIT; i <= GRID_LIMIT; i++) {
    const pos = i * scale;
    const isAxis = i === 0;
    gridLines.push(<line key={`v${i}`} x1={pos} y1={gridMin} x2={pos} y2={gridMax} stroke={isAxis ? "#0f172a" : "#e2e8f0"} strokeWidth={isAxis ? 1.6 : 0.5} />);
    gridLines.push(<line key={`h${i}`} x1={gridMin} y1={pos} x2={gridMax} y2={pos} stroke={isAxis ? "#0f172a" : "#e2e8f0"} strokeWidth={isAxis ? 1.6 : 0.5} />);

    // ticks and labels for every integer coordinate (except origin 0 to avoid overlapping)
    if (i !== 0) {
      axisNumbers.push(<line key={`xtick${i}`} x1={pos} y1="-3" x2={pos} y2="3" stroke="#64748b" strokeWidth="0.9" />);
      axisNumbers.push(<line key={`ytick${i}`} x1="-3" y1={-pos} x2="3" y2={-pos} stroke="#64748b" strokeWidth="0.9" />);
      
      // Draw number labels only for even numbers to prevent crowding
      if (i % 2 === 0) {
        axisNumbers.push(<text key={`xlabel${i}`} x={pos} y="12" textAnchor="middle" {...numberTextProps}>{i}</text>);
        axisNumbers.push(<text key={`ylabel${i}`} x="-12" y={-pos + 3} textAnchor="end" {...numberTextProps}>{i}</text>);
      }
    }
  }

  const makePolygonPath = (points) => {
    if (!points || points.length === 0) return "";
    const svgPts = points.map(p => `${toSvgX(p.x)},${toSvgY(p.y)}`);
    return `M ${svgPts.join(' L ')} Z`;
  };

  return (
    <div className="w-full h-full min-h-[500px] lg:min-h-[700px] flex items-center justify-center bg-white rounded-xl border-2 border-slate-200 overflow-hidden relative">
      <svg viewBox="-132 -132 264 264" className="w-full h-auto aspect-square max-w-[560px] lg:max-w-[680px]">
        {gridLines}
        {axisNumbers}
        <text x="6" y="12" textAnchor="start" {...numberTextProps}>0</text>
        <text x="123" y="12" fontSize="8" fill="#334155" className="font-sans font-bold">x</text>
        <text x="6" y="-122" fontSize="8" fill="#334155" className="font-sans font-bold">y</text>
 
        {type === 'pantulan' && (
          <line 
            x1={detail === 'Paksi-y' ? 0 : detail === 'Garis y=x' ? gridMin : detail === 'Garis y=-x' ? gridMin : gridMin}
            y1={detail === 'Paksi-x' ? 0 : detail === 'Garis y=x' ? gridMax : detail === 'Garis y=-x' ? gridMin : gridMin}
            x2={detail === 'Paksi-y' ? 0 : detail === 'Garis y=x' ? gridMax : detail === 'Garis y=-x' ? gridMax : gridMax}
            y2={detail === 'Paksi-x' ? 0 : detail === 'Garis y=x' ? gridMin : detail === 'Garis y=-x' ? gridMax : gridMax}
            stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="4,4" opacity="0.6"
          />
        )}
        {type === 'putaran' && <circle cx="0" cy="0" r="2.5" fill="#f59e0b" opacity="0.8" />}
 
        {/* Poligon Objek */}
        <path d={makePolygonPath(vertices)} fill="rgba(59, 130, 246, 0.3)" stroke="#3b82f6" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx={toSvgX(pt.x)} cy={toSvgY(pt.y)} r="4" fill="#1d4ed8" />
        <text x={toSvgX(pt.x) + 6} y={toSvgY(pt.y) - 6} fill="#1d4ed8" {...pointTextProps}>{ptLabel}({pt.x}, {pt.y})</text>
 
        {isAnswered && (
          <>
            {/* Poligon Imej */}
            <path d={makePolygonPath(imageVertices)} fill="rgba(34, 197, 94, 0.3)" stroke="#22c55e" strokeWidth="1.5" strokeLinejoin="round" strokeDasharray="4,4" />
            <circle cx={toSvgX(correct.x)} cy={toSvgY(correct.y)} r="4" fill="#15803d" className="animate-pulse" />
            <text x={toSvgX(correct.x) + 6} y={toSvgY(correct.y) - 6} fill="#15803d" {...pointTextProps}>{ptLabel}'({correct.x}, {correct.y})</text>
          </>
        )}
      </svg>
      <div className="absolute bottom-2 left-2 bg-white/90 p-1.5 rounded shadow-sm text-[10px] flex gap-2 border border-slate-100">
        <span className="flex items-center gap-1 text-blue-700"><span className="w-2 h-2 rounded-full bg-blue-500"></span> {lang === 'en' ? 'Object' : 'Objek'}</span>
        {isAnswered && <span className="flex items-center gap-1 text-green-700"><span className="w-2 h-2 rounded-full bg-green-500"></span> {lang === 'en' ? 'Image' : 'Imej'}</span>}
      </div>
    </div>
  );
};

const SectionKuiz = ({ lang, sessionUser }) => {
  const [quizData, setQuizData] = useState(() => generateQuestionsData(10));
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [showScore, setShowScore] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  
  const [leaderboard, setLeaderboard] = useState([]);
  const [fetchingLeaderboard, setFetchingLeaderboard] = useState(false);

  useEffect(() => {
    if (showScore) {
      const fetchLeaderboard = async () => {
        setFetchingLeaderboard(true);
        try {
          const q = query(collection(db, 'scores'), orderBy('date', 'desc'), limit(100));
          const querySnapshot = await getDocs(q);
          const allScores = [];
          querySnapshot.forEach((doc) => {
            allScores.push({ id: doc.id, ...doc.data() });
          });
          const kuizScores = allScores
            .filter(s => s.type === 'kuiz')
            .sort((a, b) => b.percentage - a.percentage);

          const uniqueUsers = new Set();
          const topScores = [];
          for (const score of kuizScores) {
            if (!uniqueUsers.has(score.userName)) {
              uniqueUsers.add(score.userName);
              topScores.push(score);
              if (topScores.length === 5) break;
            }
          }
          setLeaderboard(topScores);
        } catch (error) {
          console.error("Error fetching leaderboard:", error);
        }
        setFetchingLeaderboard(false);
      };
      fetchLeaderboard();
    }
  }, [showScore]);

  if (quizData.length === 0) return <div className="flex items-center justify-center min-h-[400px] text-slate-500"><Loader2 className="animate-spin mr-2"/> {lang === 'en' ? 'Generating questions...' : 'Menjana soalan...'}</div>;

  const q = quizData[currentQuestion];
  const IconComponent = q.iconString === 'move' ? Move : q.iconString === 'flip' ? FlipHorizontal : RotateCw;

  const handleAnswerClick = (index) => {
    if (isAnswered) return;
    setSelectedAnswer(index);
    setIsAnswered(true);
    if (index === q.jawapanBetul) setScore(score + 1);
  };

  const handleNextQuestion = async () => {
    const nextQuestion = currentQuestion + 1;
    if (nextQuestion < quizData.length) {
      setCurrentQuestion(nextQuestion);
      setSelectedAnswer(null);
      setIsAnswered(false);
    } else {
      if (sessionUser && sessionUser.role !== 'admin') {
        await saveQuizScore(sessionUser, score, quizData.length);
      }
      setShowScore(true);
    }
  };

  const restartQuiz = () => {
    setQuizData(generateQuestionsData(10));
    setCurrentQuestion(0);
    setScore(0);
    setShowScore(false);
    setSelectedAnswer(null);
    setIsAnswered(false);
    setLeaderboard([]);
  };

  const getQuestionText = () => {
    if (q.type === 'translasi') {
      return (
        <span className="inline-flex items-center gap-2 flex-wrap align-middle">
          <span>
            {lang === 'en'
              ? `The diagram shows a polygon with vertex ${q.ptLabel}(${q.x}, ${q.y}). If this polygon is translated by vector`
              : `Graf menunjukkan sebuah poligon dengan bucu ${q.ptLabel}(${q.x}, ${q.y}). Jika poligon ini melalui translasi vektor`}
          </span>
          <VectorCol x={q.dx} y={q.dy} color="text-indigo-700" bg="bg-indigo-50" border="border-indigo-200" />
          <span>
            {lang === 'en'
              ? `, what are the coordinates of the image vertex ${q.ptLabel}'?`
              : `, apakah koordinat bagi imej bucu ${q.ptLabel}'?`}
          </span>
        </span>
      );
    } else if (q.type === 'pantulan') {
      const axisEn = q.axis === 'Paksi-x' ? 'X-axis' : q.axis === 'Paksi-y' ? 'Y-axis' : q.axis === 'Garis y=x' ? 'Line y=x' : 'Line y=-x';
      return lang === 'en'
        ? `The diagram shows an object with vertex ${q.ptLabel}(${q.x}, ${q.y}). The object is reflected on the ${axisEn}. What are the coordinates of the image vertex ${q.ptLabel}'?`
        : `Graf menunjukkan sebuah objek dengan bucu ${q.ptLabel}(${q.x}, ${q.y}). Objek ini melalui pantulan pada ${q.axis}. Apakah koordinat bagi imej bucu ${q.ptLabel}'?`;
    } else {
      const angleEn = q.angleCode === '90cw' ? '90° clockwise' : q.angleCode === '90ccw' ? '90° anticlockwise' : '180°';
      return lang === 'en'
        ? `The diagram shows an object with vertex ${q.ptLabel}(${q.x}, ${q.y}). The object is rotated ${angleEn} at the center (${q.cx}, ${q.cy}). Find the coordinates of the image vertex ${q.ptLabel}'.`
        : `Graf menunjukkan sebuah objek dengan bucu ${q.ptLabel}(${q.x}, ${q.y}). Objek ini melalui putaran ${q.angleCode === '90cw' ? '90° ikut arah jam' : q.angleCode === '90ccw' ? '90° lawan arah jam' : '180°'} pada pusat (${q.cx}, ${q.cy}). Cari koordinat bagi imej bucu ${q.ptLabel}'.`;
    }
  };

  const getExplanationText = () => {
    if (q.type === 'translasi') {
      return (
        <span className="inline-flex items-center gap-2 flex-wrap align-middle">
          <span>{lang === 'en' ? 'Translation with vector' : 'Translasi dengan vektor'}</span>
          <VectorCol x={q.dx} y={q.dy} color="text-indigo-700" bg="bg-indigo-50" border="border-indigo-200" />
          <span>
            {lang === 'en'
              ? `: Add top (x) and bottom (y) values. x = ${q.x} + (${q.dx}) = ${q.newX}, y = ${q.y} + (${q.dy}) = ${q.newY}.`
              : `: Tambahkan nilai atas (x) dan nilai bawah (y). x = ${q.x} + (${q.dx}) = ${q.newX}, y = ${q.y} + (${q.dy}) = ${q.newY}.`}
          </span>
        </span>
      );
    } else if (q.type === 'pantulan') {
      const axisEn = q.axis === 'Paksi-x' ? 'X-axis' : q.axis === 'Paksi-y' ? 'Y-axis' : q.axis === 'Garis y=x' ? 'Line y=x' : 'Line y=-x';
      return lang === 'en'
        ? `Reflection on ${axisEn} changes coordinates (${q.x}, ${q.y}) to its image at (${q.newX}, ${q.newY}).`
        : `Pantulan pada ${q.axis} menukarkan koordinat (${q.x}, ${q.y}) kepada imej (${q.newX}, ${q.newY}).`;
    } else {
      const angleEn = q.angleCode === '90cw' ? '90° clockwise' : q.angleCode === '90ccw' ? '90° anticlockwise' : '180°';
      return lang === 'en'
        ? `Rotation ${angleEn} at center (${q.cx}, ${q.cy}). The point moves from (${q.x}, ${q.y}) to its image at (${q.newX}, ${q.newY}).`
        : `Putaran ${q.angleCode === '90cw' ? '90° ikut arah jam' : q.angleCode === '90ccw' ? '90° lawan arah jam' : '180°'} pada pusat (${q.cx}, ${q.cy}) mengubah kedudukan dari (${q.x}, ${q.y}) kepada (${q.newX}, ${q.newY}).`;
    }
  };

  if (showScore) {
    const percentage = Math.round((score / quizData.length) * 100);
    let message = "";
    if (lang === 'en') {
      message = percentage === 100 ? "Outstanding! You have mastered the Cartesian Plane!" 
                : percentage >= 60 ? "Congratulations! Your understanding is very good." 
                : "Don't give up! Continuous practice will pay off.";
    } else {
      message = percentage === 100 ? "Luar Biasa! Anda menguasai Satah Cartes!" 
                : percentage >= 60 ? "Tahniah! Pemahaman anda sangat baik." 
                : "Jangan putus asa! Latihan berterusan akan membuahkan hasil.";
    }

    return (
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-slate-200 p-8 text-center animate-in fade-in zoom-in duration-500">
        <div className="flex justify-center mb-6">
          <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center">
            <Trophy className="text-yellow-500 w-12 h-12" />
          </div>
        </div>
        <h2 className="text-3xl font-bold text-slate-800 mb-2">{lang === 'en' ? 'Session Completed!' : 'Sesi Tamat!'}</h2>
        <p className="text-slate-500 mb-6">{message}</p>
        
        <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-200">
          <div className="text-5xl font-extrabold text-blue-600 mb-2">
            {score} <span className="text-2xl text-slate-400">/ {quizData.length}</span>
          </div>
          <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{lang === 'en' ? 'Current Score' : 'Skor Semasa'}</p>
        </div>

        {/* Leaderboard Section */}
        <div className="mb-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="bg-slate-800 text-white p-3 font-semibold text-sm tracking-wide uppercase flex items-center justify-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-400" />
            {lang === 'en' ? 'Top 5 Leaderboard' : 'Papan Pendahulu Teratas (Top 5)'}
          </div>
          <div className="p-0">
            {fetchingLeaderboard ? (
              <div className="p-6 flex justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : leaderboard.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {leaderboard.map((item, index) => (
                  <li key={item.id} className={`flex items-center justify-between p-4 ${index === 0 ? 'bg-yellow-50/50' : index === 1 ? 'bg-slate-50/50' : index === 2 ? 'bg-orange-50/30' : ''}`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${index === 0 ? 'bg-yellow-400 text-white' : index === 1 ? 'bg-slate-300 text-slate-700' : index === 2 ? 'bg-orange-300 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {index + 1}
                      </div>
                      <div className="font-semibold text-slate-700">{item.userName || 'Unknown'}</div>
                    </div>
                    <div className="font-mono font-bold text-blue-600">{item.percentage}%</div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-6 text-sm text-slate-400">{lang === 'en' ? 'No records yet. Be the first!' : 'Belum ada rekod. Jadilah yang pertama!'}</div>
            )}
          </div>
        </div>

        <button onClick={restartQuiz} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-blue-200">
          <RefreshCw className="w-5 h-5" /> {lang === 'en' ? 'Play Again (New Questions)' : 'Main Semula (Soalan Baharu)'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
      <div className={`${q.warna} p-5 md:px-10 text-white flex justify-between items-center transition-colors duration-500`}>
        <div className="flex items-center gap-3">
          <IconComponent className="w-7 h-7 text-white/90" />
          <h2 className="text-2xl md:text-3xl font-bold uppercase tracking-wide">{lang === 'en' ? q.kategori_en : q.kategori_ms}</h2>
        </div>
        <div className="text-sm md:text-base font-medium bg-white/20 px-4 py-1.5 rounded-full backdrop-blur-sm">
          {lang === 'en' ? 'Question' : 'Soalan'} {currentQuestion + 1} / {quizData.length}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(420px,0.75fr)] p-4 md:p-8 gap-8">
        <div className="w-full flex flex-col gap-3">
          <div className="text-base font-semibold text-slate-500 uppercase tracking-wider pl-1">{lang === 'en' ? 'Numbered Coordinate Graph' : 'Graf Koordinat Bernombor'}</div>
          <CartesianGrid visualData={q.visualData} isAnswered={isAnswered} lang={lang} />
          {isAnswered && <div className="text-sm text-center text-slate-500 italic mt-1">{lang === 'en' ? 'Image (green color) appears after you answer.' : 'Imej (warna hijau) muncul selepas anda menjawab.'}</div>}
        </div>

        <div className="w-full flex flex-col">
          <h2 className="text-2xl md:text-3xl font-semibold text-slate-800 mb-8 leading-relaxed">{getQuestionText()}</h2>
          <div className="grid grid-cols-1 gap-4 mb-8">
            {q.pilihan.map((pilihan, index) => {
              let btnStyle = "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700";
              let icon = null;
              if (isAnswered) {
                if (index === q.jawapanBetul) {
                  btnStyle = "bg-green-50 border-green-500 text-green-700 shadow-sm";
                  icon = <CheckCircle2 className="w-5 h-5 text-green-600" />;
                } else if (index === selectedAnswer) {
                  btnStyle = "bg-red-50 border-red-400 text-red-700";
                  icon = <XCircle className="w-5 h-5 text-red-500" />;
                } else {
                  btnStyle = "bg-slate-50 border-slate-200 text-slate-400 opacity-60";
                }
              }
              return (
                <button
                  key={index} onClick={() => handleAnswerClick(index)} disabled={isAnswered}
                  className={`w-full text-left px-6 py-4 rounded-xl border-2 font-mono text-xl font-semibold transition-all duration-200 flex items-center justify-between group ${btnStyle} ${!isAnswered && 'hover:border-blue-400 hover:shadow-md'}`}
                >
                  <span>{pilihan}</span>
                  {icon}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className={`p-4 rounded-xl mb-6 flex-grow animate-in slide-in-from-bottom-2 fade-in ${selectedAnswer === q.jawapanBetul ? 'bg-green-100 text-green-900 border border-green-200' : 'bg-red-50 text-red-900 border border-red-100'}`}>
              <p className="font-bold mb-2 flex items-center gap-2">
                {selectedAnswer === q.jawapanBetul ? <><CheckCircle2 className="w-5 h-5 text-green-600"/> {lang === 'en' ? 'Exactly Right!' : 'Tepat Sekali!'}</> : <><XCircle className="w-5 h-5 text-red-500"/> {lang === 'en' ? 'Incorrect.' : 'Kurang Tepat.'}</>}
              </p>
              <p className="text-sm opacity-90 leading-relaxed font-medium">{getExplanationText()}</p>
            </div>
          )}

          <div className="mt-auto flex justify-end">
            <button
              onClick={handleNextQuestion} disabled={!isAnswered}
              className={`flex items-center gap-2 font-bold py-3 px-6 rounded-xl transition-all duration-200 ${isAnswered ? 'bg-slate-800 hover:bg-slate-900 text-white shadow-lg' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              {currentQuestion === quizData.length - 1 ? (lang === 'en' ? 'See Results' : 'Lihat Keputusan') : (lang === 'en' ? 'Next' : 'Seterusnya')} <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};



// =====================================================================
// 4. GAME RRGs (RUNNING RANGERS GAME: SUPER)
// =====================================================================

const RRG_CARD_IMAGE = (deck, page) => `/assets/rrgs/cards/${deck}-page-${page}.png`;
const makeRrgCard = (deck, page, card) => ({ ...card, deck, page, cardImage: RRG_CARD_IMAGE(deck, page) });

const RRG_DECK_META = {
  red: { deck: 'merah', label: 'Merah', label_en: 'Red', cardName: 'Kad Translasi', cardName_en: 'Translation Card', symbol: '🔴', color: '#ef4444' },
  green: { deck: 'hijau', label: 'Hijau', label_en: 'Green', cardName: 'Kad Pantulan', cardName_en: 'Reflection Card', symbol: '🟢', color: '#16a34a' },
  blue: { deck: 'biru', label: 'Biru', label_en: 'Blue', cardName: 'Kad Putaran', cardName_en: 'Rotation Card', symbol: '🔵', color: '#2563eb' },
  reward: { deck: 'kuning', label: 'Kuning', label_en: 'Yellow', cardName: 'Kad Ganjaran', cardName_en: 'Reward Card', symbol: '🟡', color: '#facc15' },
  penalty: { deck: 'hitam', label: 'Hitam', label_en: 'Black', cardName: 'Kad Denda', cardName_en: 'Penalty Card', symbol: '⚫', color: '#111827' },
};

const RRG_TRANSFORM_CARDS = {
  red: [
    makeRrgCard('merah', 2, { title: 'Translasi (-3, -2)', text: 'Translasi dengan vektor (-3, -2).', type: 'translasi', dx: -3, dy: -2 }),
    makeRrgCard('merah', 4, { title: 'Translasi (2, 2)', text: 'Translasi dengan vektor (2, 2).', type: 'translasi', dx: 2, dy: 2 }),
    makeRrgCard('merah', 6, { title: 'Translasi (0, 4)', text: 'Translasi dengan vektor (0, 4).', type: 'translasi', dx: 0, dy: 4 }),
    makeRrgCard('merah', 8, { title: 'Translasi (5, -6)', text: 'Translasi dengan vektor (5, -6).', type: 'translasi', dx: 5, dy: -6 }),
    makeRrgCard('merah', 10, { title: 'Translasi (-6, 0)', text: 'Translasi dengan vektor (-6, 0).', type: 'translasi', dx: -6, dy: 0 }),
    makeRrgCard('merah', 12, { title: 'Translasi (0, -4)', text: 'Translasi dengan vektor (0, -4).', type: 'translasi', dx: 0, dy: -4 }),
    makeRrgCard('merah', 14, { title: 'Translasi (4, -6)', text: 'Translasi dengan vektor (4, -6).', type: 'translasi', dx: 4, dy: -6 }),
    makeRrgCard('merah', 16, { title: 'Translasi (-7, 0)', text: 'Translasi dengan vektor (-7, 0).', type: 'translasi', dx: -7, dy: 0 }),
    makeRrgCard('merah', 18, { title: 'Translasi (0, -6)', text: 'Translasi dengan vektor (0, -6).', type: 'translasi', dx: 0, dy: -6 }),
    makeRrgCard('merah', 20, { title: 'Translasi (-4, -6)', text: 'Translasi dengan vektor (-4, -6).', type: 'translasi', dx: -4, dy: -6 }),
    makeRrgCard('merah', 22, { title: 'Translasi (6, 5)', text: 'Translasi dengan vektor (6, 5).', type: 'translasi', dx: 6, dy: 5 }),
    makeRrgCard('merah', 24, { title: 'Translasi (0, 8)', text: 'Translasi dengan vektor (0, 8).', type: 'translasi', dx: 0, dy: 8 }),
    makeRrgCard('merah', 26, { title: 'Translasi (1, 3)', text: 'Translasi dengan vektor (1, 3).', type: 'translasi', dx: 1, dy: 3 }),
    makeRrgCard('merah', 28, { title: 'Translasi (-1, -2)', text: 'Translasi dengan vektor (-1, -2).', type: 'translasi', dx: -1, dy: -2 }),
    makeRrgCard('merah', 30, { title: 'Translasi (-8, -1)', text: 'Translasi dengan vektor (-8, -1).', type: 'translasi', dx: -8, dy: -1 }),
    makeRrgCard('merah', 32, { title: 'Translasi (2, -3)', text: 'Translasi dengan vektor (2, -3).', type: 'translasi', dx: 2, dy: -3 }),
    makeRrgCard('merah', 34, { title: 'Translasi (-2, -5)', text: 'Translasi dengan vektor (-2, -5).', type: 'translasi', dx: -2, dy: -5 }),
    makeRrgCard('merah', 36, { title: 'Translasi (-5, 2)', text: 'Translasi dengan vektor (-5, 2).', type: 'translasi', dx: -5, dy: 2 }),
    makeRrgCard('merah', 38, { title: 'Translasi (-4, 1)', text: 'Translasi dengan vektor (-4, 1).', type: 'translasi', dx: -4, dy: 1 }),
    makeRrgCard('merah', 40, { title: 'Translasi (-1, 3)', text: 'Translasi dengan vektor (-1, 3).', type: 'translasi', dx: -1, dy: 3 }),
  ],
  green: [
    makeRrgCard('hijau', 2, { title: 'Pantulan paksi-x', text: 'Pantulan pada paksi-x.', type: 'pantulan', axis: 'x' }),
    makeRrgCard('hijau', 4, { title: 'Pantulan x = 2', text: 'Pantulan pada garis x = 2.', type: 'pantulan', axis: 'xLine', value: 2 }),
    makeRrgCard('hijau', 6, { title: 'Pantulan x = y', text: 'Pantulan pada garis x = y.', type: 'pantulan', axis: 'yx' }),
    makeRrgCard('hijau', 8, { title: 'Pantulan y = -1', text: 'Pantulan pada garis y = -1.', type: 'pantulan', axis: 'yLine', value: -1 }),
    makeRrgCard('hijau', 10, { title: 'Pantulan paksi-y', text: 'Pantulan pada paksi-y.', type: 'pantulan', axis: 'y' }),
    makeRrgCard('hijau', 12, { title: 'Pantulan x = -2', text: 'Pantulan pada garis x = -2.', type: 'pantulan', axis: 'xLine', value: -2 }),
    makeRrgCard('hijau', 14, { title: 'Pantulan y = -3', text: 'Pantulan pada garis y = -3.', type: 'pantulan', axis: 'yLine', value: -3 }),
    makeRrgCard('hijau', 16, { title: 'Pantulan x = 4', text: 'Pantulan pada garis x = 4.', type: 'pantulan', axis: 'xLine', value: 4 }),
    makeRrgCard('hijau', 18, { title: 'Pantulan x = -y', text: 'Pantulan pada garis x = -y.', type: 'pantulan', axis: 'ynx' }),
    makeRrgCard('hijau', 20, { title: 'Pantulan x = 3', text: 'Pantulan pada garis x = 3.', type: 'pantulan', axis: 'xLine', value: 3 }),
    makeRrgCard('hijau', 22, { title: 'Pantulan y = 2', text: 'Pantulan pada garis y = 2.', type: 'pantulan', axis: 'yLine', value: 2 }),
    makeRrgCard('hijau', 24, { title: 'Pantulan y = 4', text: 'Pantulan pada garis y = 4.', type: 'pantulan', axis: 'yLine', value: 4 }),
    makeRrgCard('hijau', 26, { title: 'Pantulan x = -1', text: 'Pantulan pada garis x = -1.', type: 'pantulan', axis: 'xLine', value: -1 }),
    makeRrgCard('hijau', 28, { title: 'Pantulan x = -3', text: 'Pantulan pada garis x = -3.', type: 'pantulan', axis: 'xLine', value: -3 }),
    makeRrgCard('hijau', 30, { title: 'Pantulan x = -4', text: 'Pantulan pada garis x = -4.', type: 'pantulan', axis: 'xLine', value: -4 }),
    makeRrgCard('hijau', 32, { title: 'Pantulan x = 1', text: 'Pantulan pada garis x = 1.', type: 'pantulan', axis: 'xLine', value: 1 }),
    makeRrgCard('hijau', 34, { title: 'Pantulan y = 1', text: 'Pantulan pada garis y = 1.', type: 'pantulan', axis: 'yLine', value: 1 }),
    makeRrgCard('hijau', 36, { title: 'Pantulan y = 3', text: 'Pantulan pada garis y = 3.', type: 'pantulan', axis: 'yLine', value: 3 }),
    makeRrgCard('hijau', 38, { title: 'Pantulan y = -2', text: 'Pantulan pada garis y = -2.', type: 'pantulan', axis: 'yLine', value: -2 }),
    makeRrgCard('hijau', 40, { title: 'Pantulan y = -4', text: 'Pantulan pada garis y = -4.', type: 'pantulan', axis: 'yLine', value: -4 }),
  ],
  blue: [
    makeRrgCard('biru', 2, { title: 'Putaran 90° ikut jam', text: 'Putaran 90° ikut arah jam pada titik (1, 1).', type: 'putaran', angle: 90, dir: 'cw', cx: 1, cy: 1 }),
    makeRrgCard('biru', 4, { title: 'Putaran 90° lawan jam', text: 'Putaran 90° lawan arah jam pada titik (0, 0).', type: 'putaran', angle: 90, dir: 'ccw', cx: 0, cy: 0 }),
    makeRrgCard('biru', 6, { title: 'Putaran 180° ikut jam', text: 'Putaran 180° ikut arah jam pada titik (0, 0).', type: 'putaran', angle: 180, dir: 'cw', cx: 0, cy: 0 }),
    makeRrgCard('biru', 8, { title: 'Putaran 180° ikut jam', text: 'Putaran 180° ikut arah jam pada titik (-1, -1).', type: 'putaran', angle: 180, dir: 'cw', cx: -1, cy: -1 }),
    makeRrgCard('biru', 10, { title: 'Putaran 270° lawan jam', text: 'Putaran 270° lawan arah jam pada titik (2, 1).', type: 'putaran', angle: 270, dir: 'ccw', cx: 2, cy: 1 }),
    makeRrgCard('biru', 12, { title: 'Putaran 90° ikut jam', text: 'Putaran 90° ikut arah jam pada titik (0, 0).', type: 'putaran', angle: 90, dir: 'cw', cx: 0, cy: 0 }),
    makeRrgCard('biru', 14, { title: 'Putaran 270° ikut jam', text: 'Putaran 270° ikut arah jam pada titik (-2, -2).', type: 'putaran', angle: 270, dir: 'cw', cx: -2, cy: -2 }),
    makeRrgCard('biru', 16, { title: 'Putaran 180° lawan jam', text: 'Putaran 180° lawan arah jam pada titik (0, 0).', type: 'putaran', angle: 180, dir: 'ccw', cx: 0, cy: 0 }),
    makeRrgCard('biru', 18, { title: 'Putaran 90° lawan jam', text: 'Putaran 90° lawan arah jam pada titik (0, 3).', type: 'putaran', angle: 90, dir: 'ccw', cx: 0, cy: 3 }),
    makeRrgCard('biru', 20, { title: 'Putaran 180° ikut jam', text: 'Putaran 180° ikut arah jam pada titik (1, -1).', type: 'putaran', angle: 180, dir: 'cw', cx: 1, cy: -1 }),
    makeRrgCard('biru', 22, { title: 'Putaran 270° lawan jam', text: 'Putaran 270° lawan arah jam pada titik (2, 3).', type: 'putaran', angle: 270, dir: 'ccw', cx: 2, cy: 3 }),
    makeRrgCard('biru', 24, { title: 'Putaran 180° ikut jam', text: 'Putaran 180° ikut arah jam pada titik (-2, -3).', type: 'putaran', angle: 180, dir: 'cw', cx: -2, cy: -3 }),
    makeRrgCard('biru', 26, { title: 'Putaran 270° lawan jam', text: 'Putaran 270° lawan arah jam pada titik (0, 0).', type: 'putaran', angle: 270, dir: 'ccw', cx: 0, cy: 0 }),
    makeRrgCard('biru', 28, { title: 'Putaran 270° ikut jam', text: 'Putaran 270° ikut arah jam pada titik (0, 0).', type: 'putaran', angle: 270, dir: 'cw', cx: 0, cy: 0 }),
    makeRrgCard('biru', 30, { title: 'Putaran 180° lawan jam', text: 'Putaran 180° lawan arah jam pada titik (1, 1).', type: 'putaran', angle: 180, dir: 'ccw', cx: 1, cy: 1 }),
    makeRrgCard('biru', 32, { title: 'Putaran 180° lawan jam', text: 'Putaran 180° lawan arah jam pada titik (2, 1).', type: 'putaran', angle: 180, dir: 'ccw', cx: 2, cy: 1 }),
    makeRrgCard('biru', 34, { title: 'Putaran 90° ikut jam', text: 'Putaran 90° ikut arah jam pada titik (2, 1).', type: 'putaran', angle: 90, dir: 'cw', cx: 2, cy: 1 }),
    makeRrgCard('biru', 36, { title: 'Putaran 90° lawan jam', text: 'Putaran 90° lawan arah jam pada titik (-1, 2).', type: 'putaran', angle: 90, dir: 'ccw', cx: -1, cy: 2 }),
    makeRrgCard('biru', 38, { title: 'Putaran 270° ikut jam', text: 'Putaran 270° ikut arah jam pada titik (1, 0).', type: 'putaran', angle: 270, dir: 'cw', cx: 1, cy: 0 }),
    makeRrgCard('biru', 40, { title: 'Putaran 270° lawan jam', text: 'Putaran 270° lawan arah jam pada titik (2, 2).', type: 'putaran', angle: 270, dir: 'ccw', cx: 2, cy: 2 }),
  ],
};

const RRG_REWARD_CARDS = [
  makeRrgCard('kuning', 2, {
    title: 'Ganjaran RM65',
    title_en: 'RM65 Reward',
    text: 'Wang terkumpul anda bertambah sebanyak RM65 kerana berjaya menjual sayuran kepada para nelayan.',
    text_en: 'Your accumulated money increases by RM65 from selling vegetables to fishermen.',
    effect: { score: 65 }
  }),
  makeRrgCard('kuning', 4, {
    title: 'Giliran Tambahan',
    title_en: 'Extra Turn',
    text: 'Hari ini adalah hari ulang tahun kelahiran anda. Anda diberi giliran bermain sekali lagi.',
    text_en: 'Today is your birthday! You are granted an extra turn.',
    effect: { extraTurn: 1 }
  }),
  makeRrgCard('kuning', 6, {
    title: 'Peti Harta Karun',
    title_en: 'Treasure Chest',
    text: 'Anda berjaya menemui peti harta karun. Anda menerima wang ganjaran sebanyak RM300.',
    text_en: 'You discovered a treasure chest. You receive a reward of RM300.',
    effect: { score: 300 }
  }),
  makeRrgCard('kuning', 8, {
    title: 'Sekarung Syiling Emas',
    title_en: 'Sack of Gold Coins',
    text: 'Anda berjaya menemui sekarung syiling emas. Anda menerima wang ganjaran sebanyak RM200.',
    text_en: 'You found a sack of gold coins. You receive a reward of RM200.',
    effect: { score: 200 }
  }),
  makeRrgCard('kuning', 10, {
    title: 'Bantu Baca Peta',
    title_en: 'Map Reading Assistance',
    text: 'Anda menerima RM10 daripada setiap pemain lain kerana membantu mereka membaca peta.',
    text_en: 'You receive RM10 from each other player for helping them read the map.',
    effect: { transferFromAll: 10 }
  }),
  makeRrgCard('kuning', 12, {
    title: 'Upah Gerai Tasik',
    title_en: 'Lakeside Stall Wages',
    text: 'Anda menerima RM80 sebagai upah mempromosi gerai jualan di tasik.',
    text_en: 'You receive RM80 wages for promoting sales stalls at the lake.',
    effect: { score: 80 }
  }),
  makeRrgCard('kuning', 14, {
    title: 'Wang Sagu Hati',
    title_en: 'Consolation Reward',
    text: 'Anda menerima wang sagu hati sebanyak RM20 daripada setiap pemain lain.',
    text_en: 'You receive a consolation sum of RM20 from each other player.',
    effect: { transferFromAll: 20 }
  }),
  makeRrgCard('kuning', 16, {
    title: 'Bekukan Semua Pemain',
    title_en: 'Freeze All Players',
    text: 'Anda berpeluang membekukan satu giliran semua pemain lain.',
    text_en: 'You get to freeze one turn of all other players.',
    effect: { freezeOthers: 1 }
  }),
  makeRrgCard('kuning', 18, {
    title: 'Jumpa Kuda Hilang',
    title_en: 'Found Lost Horse',
    text: 'Anda menerima RM100 daripada pemilik ladang kuda kerana berjaya menjumpai seekor kuda yang hilang.',
    text_en: 'You receive RM100 from the horse ranch owner for finding a lost horse.',
    effect: { score: 100 }
  }),
  makeRrgCard('kuning', 20, {
    title: 'Menyiram Sayur',
    title_en: 'Watering Vegetables',
    text: 'Anda menerima RM50 daripada pemilik kebun sayur kerana membantu menyiram sayur.',
    text_en: 'You receive RM50 from the vegetable farm owner for helping to water vegetables.',
    effect: { score: 50 }
  }),
  makeRrgCard('kuning', 22, {
    title: 'Memerah Susu Lembu',
    title_en: 'Milking Cows',
    text: 'Anda menerima RM50 daripada pemilik ladang lembu kerana membantu memerah susu lembu.',
    text_en: 'You receive RM50 from the cattle ranch owner for helping to milk cows.',
    effect: { score: 50 }
  }),
  makeRrgCard('kuning', 24, {
    title: 'Selamatkan Kanak-kanak',
    title_en: 'Rescue Children',
    text: 'Anda menerima RM100 daripada Ketua Bomba Pulau Idaman sebagai ganjaran menyelamatkan dua orang kanak-kanak.',
    text_en: 'You receive RM100 from the Dream Island Fire Chief for rescuing two children.',
    effect: { score: 100 }
  }),
  makeRrgCard('kuning', 26, {
    title: 'Jumpa Artifak',
    title_en: 'Found Ancient Artifact',
    text: 'Anda menerima RM150 daripada Ketua Polis Pulau Idaman sebagai ganjaran menjumpai artifak berharga.',
    text_en: 'You receive RM150 from the Dream Island Police Chief for discovering a valuable artifact.',
    effect: { score: 150 }
  }),
  makeRrgCard('kuning', 28, {
    title: 'Bersihkan Air Terjun',
    title_en: 'Clean Waterfall',
    text: 'Anda menerima RM100 kerana membantu membersihkan kawasan rekreasi air terjun.',
    text_en: 'You receive RM100 for helping clean up the waterfall recreation area.',
    effect: { score: 100 }
  }),
  makeRrgCard('kuning', 30, {
    title: 'Jumpa Anak Hilang',
    title_en: 'Found Lost Child',
    text: 'Anda menerima RM100 daripada pelancong asing kerana menjumpai anaknya yang hilang.',
    text_en: 'You receive RM100 from a tourist for finding their lost child.',
    effect: { score: 100 }
  }),
  makeRrgCard('kuning', 32, {
    title: 'Jual Kelapa Laut',
    title_en: 'Sea Coconut Sales',
    text: 'Hasil jualan kelapa laut, anda menerima RM55.',
    text_en: 'From selling sea coconuts, you earn RM55.',
    effect: { score: 55 }
  }),
  makeRrgCard('kuning', 34, {
    title: 'Bekukan Seorang Pemain',
    title_en: 'Freeze a Player',
    text: 'Anda berpeluang membekukan giliran bermain seorang pemain lain yang anda pilih.',
    text_en: 'You get to freeze the turn of the next player.',
    effect: { freezeNext: 1 }
  }),
  makeRrgCard('kuning', 36, {
    title: 'Kad Ganjaran Lagi',
    title_en: 'Bonus Reward Card',
    text: 'Sebagai penghargaan sukarelawan bomba, anda berpeluang mendapatkan satu lagi kad ganjaran.',
    text_en: 'As a volunteer appreciation bonus, you draw another reward card.',
    effect: { drawRewardAgain: true }
  }),
  makeRrgCard('kuning', 38, {
    title: 'Dibantu Pemain Sebelum',
    title_en: 'Helped by Previous Player',
    text: 'Anda menerima RM15 daripada pemain sebelum anda kerana anda telah membantunya ketika tercedera.',
    text_en: 'You receive RM15 from the player before you for aiding them when injured.',
    effect: { transferFromPrevious: 15 }
  }),
  makeRrgCard('kuning', 40, {
    title: 'Selamatkan Rakan',
    title_en: 'Rescue a Friend',
    text: 'Anda menerima wang ganjaran sebanyak RM100 daripada Ketua Bomba Pulau Idaman.',
    text_en: 'You receive a reward of RM100 from the Dream Island Fire Chief.',
    effect: { score: 100 }
  }),
];

const RRG_PENALTY_CARDS = [
  makeRrgCard('hitam', 2, {
    title: 'Beri Wang Kepada Pemain Lain',
    title_en: 'Give Money to Other Players',
    text: 'Beri RM20 daripada wang terkumpul anda kepada setiap pemain lain.',
    text_en: 'Pay RM20 from your accumulated money to each other player.',
    effect: { payAll: 20 }
  }),
  makeRrgCard('hitam', 4, {
    title: 'Telefon Jatuh Ke Tasik',
    title_en: 'Phone Dropped into Lake',
    text: 'Telefon pintar anda terjatuh ke dalam tasik. Anda hilang satu giliran bermain yang berikutnya.',
    text_en: 'Your smartphone fell into the lake. You lose your next turn.',
    effect: { skipSelf: 1 }
  }),
  makeRrgCard('hitam', 6, {
    title: 'Kompaun Sampah',
    title_en: 'Littering Fine',
    text: 'Wang terkumpul anda dikurangkan sebanyak RM50 untuk membayar kompaun.',
    text_en: 'Your money is reduced by RM50 to pay a littering fine.',
    effect: { score: -50 }
  }),
  makeRrgCard('hitam', 8, {
    title: 'Beg Dilarikan Monyet',
    title_en: 'Bag Snatched by Monkey',
    text: 'Monyet di hutan melarikan beg anda. Anda kehilangan RM70.',
    text_en: 'A forest monkey snatched your bag. You lose RM70.',
    effect: { score: -70 }
  }),
  makeRrgCard('hitam', 10, {
    title: 'Sewa Kuda',
    title_en: 'Horse Rental',
    text: 'Wang terkumpul anda dikurangkan sebanyak RM60 kerana membayar kos sewaan kuda.',
    text_en: 'Your money is reduced by RM60 to pay horse rental costs.',
    effect: { score: -60 }
  }),
  makeRrgCard('hitam', 12, {
    title: 'Wang Dicuri',
    title_en: 'Stolen Money',
    text: 'Wang terkumpul anda telah dicuri sebanyak RM40.',
    text_en: 'RM40 of your accumulated money has been stolen.',
    effect: { score: -40 }
  }),
  makeRrgCard('hitam', 14, {
    title: 'Kos Rawatan',
    title_en: 'Medical Treatment',
    text: 'Anda tercedera. Wang terkumpul anda dikurangkan sebanyak RM65 untuk kos rawatan.',
    text_en: 'You got injured. Your money is reduced by RM65 for treatment costs.',
    effect: { score: -65 }
  }),
  makeRrgCard('hitam', 16, {
    title: 'Tertinggal Kunci',
    title_en: 'Keys Left Behind',
    text: 'Anda tertinggal kunci di rumah asap. Anda hilang satu giliran berikutnya.',
    text_en: 'You left your keys behind. You lose your next turn.',
    effect: { skipSelf: 1 }
  }),
  makeRrgCard('hitam', 18, {
    title: 'Beli Rumput Lembu',
    title_en: 'Buy Cattle Feed',
    text: 'Wang terkumpul anda dikurangkan sebanyak RM45 untuk membeli rumput.',
    text_en: 'Your money is reduced by RM45 to purchase cattle feed.',
    effect: { score: -45 }
  }),
  makeRrgCard('hitam', 20, {
    title: 'Wang Tercicir',
    title_en: 'Lost Money',
    text: 'Wang terkumpul anda telah tercicir sebanyak RM80.',
    text_en: 'You dropped and lost RM80 from your pocket.',
    effect: { score: -80 }
  }),
  makeRrgCard('hitam', 22, {
    title: 'Denda Pulau Idaman',
    title_en: 'Dream Island Fine',
    text: 'Anda melanggar peraturan Pulau Idaman. Wang dikurangkan RM70 untuk membayar denda.',
    text_en: 'You violated island regulations. Money reduced by RM70 to pay the fine.',
    effect: { score: -70 }
  }),
  makeRrgCard('hitam', 24, {
    title: 'Tertidur',
    title_en: 'Fell Asleep',
    text: 'Anda tertidur. Anda hilang dua giliran bermain yang seterusnya.',
    text_en: 'You overslept. You lose your next two turns.',
    effect: { skipSelf: 2 }
  }),
  makeRrgCard('hitam', 26, {
    title: 'Beli Air',
    title_en: 'Buy Water',
    text: 'Anda terhidrat. Wang terkumpul dikurangkan sebanyak RM10 untuk membeli air.',
    text_en: 'You are dehydrated. Money reduced by RM10 to buy bottled water.',
    effect: { score: -10 }
  }),
  makeRrgCard('hitam', 28, {
    title: 'Kembali Ke Mula',
    title_en: 'Return to Start',
    text: 'Anda tertinggal kad pengenalan di Bukit Kristal. Sila kembali ke tempat mula bermain.',
    text_en: 'You left your ID card at Crystal Hill. Return to the starting point.',
    effect: { resetStart: true }
  }),
  makeRrgCard('hitam', 30, {
    title: 'Sesat Jalan',
    title_en: 'Lost the Way',
    text: 'Anda sesat jalan kerana tersalah membaca peta. Anda hilang dua giliran bermain.',
    text_en: 'You got lost after misreading the map. You lose two turns.',
    effect: { skipSelf: 2 }
  }),
  makeRrgCard('hitam', 32, {
    title: 'Putaran 360°',
    title_en: '360° Rotation',
    text: 'Putarkan token anda 360° lawan arah jam pada titik (0, 0).',
    text_en: 'Rotate your token 360° anticlockwise about the point (0, 0).',
    effect: { rotate360: true }
  }),
  makeRrgCard('hitam', 34, {
    title: 'Sewa Kayak',
    title_en: 'Kayak Rental',
    text: 'Wang terkumpul anda dikurangkan sebanyak RM55 kerana membayar kos sewaan kayak.',
    text_en: 'Your money is reduced by RM55 to pay kayak rental fees.',
    effect: { score: -55 }
  }),
  makeRrgCard('hitam', 36, {
    title: 'Beli Makanan',
    title_en: 'Buy Food',
    text: 'Kurangkan RM60 daripada wang terkumpul anda untuk membeli pizza dan ayam goreng.',
    text_en: 'Deduct RM60 from your money to buy pizza and fried chicken.',
    effect: { score: -60 }
  }),
  makeRrgCard('hitam', 38, {
    title: 'Selenggara Lampu',
    title_en: 'Lantern Maintenance',
    text: 'Wang terkumpul anda dikurangkan sebanyak RM30 kerana membayar kos penyelenggaraan lampu.',
    text_en: 'Your money is reduced by RM30 for lantern maintenance fees.',
    effect: { score: -30 }
  }),
  makeRrgCard('hitam', 40, {
    title: 'Sakit Perut',
    title_en: 'Stomach Ache',
    text: 'Anda hilang satu giliran yang berikutnya kerana perlu ke tandas.',
    text_en: 'You lose your next turn because you need to rush to the restroom.',
    effect: { skipSelf: 1 }
  }),
];

const RRG_ITEMS = [
  // 4 Money
  { x: 2, y: 6, kind: 'money', label: 'RM', label_en: 'RM', amount: 50 }, { x: -2, y: -8, kind: 'money', label: 'RM', label_en: 'RM', amount: 50 },
  { x: 8, y: -4, kind: 'money', label: 'RM', label_en: 'RM', amount: 50 }, { x: -6, y: -2, kind: 'money', label: 'RM', label_en: 'RM', amount: 50 },
  // 4 Diamond
  { x: 6, y: 8, kind: 'diamond', label: 'Berlian', label_en: 'Diamond', amount: 100 }, { x: -8, y: -4, kind: 'diamond', label: 'Berlian', label_en: 'Diamond', amount: 100 },
  { x: 10, y: 4, kind: 'diamond', label: 'Berlian', label_en: 'Diamond', amount: 100 }, { x: -4, y: 10, kind: 'diamond', label: 'Berlian', label_en: 'Diamond', amount: 100 },
  // 4 Chest
  { x: 8, y: 8, kind: 'chest', label: 'Peti emas', label_en: 'Gold Chest', amount: 200 }, { x: -8, y: 6, kind: 'chest', label: 'Peti emas', label_en: 'Gold Chest', amount: 200 },
  { x: 10, y: -10, kind: 'chest', label: 'Peti emas', label_en: 'Gold Chest', amount: 200 }, { x: -10, y: -8, kind: 'chest', label: 'Peti emas', label_en: 'Gold Chest', amount: 200 },
  // 8 Reward
  { x: 0, y: 10, kind: 'reward', label: 'Mentol', label_en: 'Bulb' }, { x: 10, y: 0, kind: 'reward', label: 'Mentol', label_en: 'Bulb' },
  { x: 0, y: -10, kind: 'reward', label: 'Mentol', label_en: 'Bulb' }, { x: -10, y: 0, kind: 'reward', label: 'Mentol', label_en: 'Bulb' },
  { x: 4, y: -2, kind: 'reward', label: 'Mentol', label_en: 'Bulb' }, { x: -2, y: 4, kind: 'reward', label: 'Mentol', label_en: 'Bulb' },
  { x: 7, y: 5, kind: 'reward', label: 'Mentol', label_en: 'Bulb' }, { x: -7, y: -5, kind: 'reward', label: 'Mentol', label_en: 'Bulb' },
  // 8 Penalty (Bom)
  { x: 4, y: 4, kind: 'penalty', label: 'Bom', label_en: 'Bomb' }, { x: -4, y: -6, kind: 'penalty', label: 'Bom', label_en: 'Bomb' },
  { x: 6, y: -6, kind: 'penalty', label: 'Bom', label_en: 'Bomb' }, { x: -6, y: 4, kind: 'penalty', label: 'Bom', label_en: 'Bomb' },
  { x: 0, y: 8, kind: 'penalty', label: 'Bom', label_en: 'Bomb' }, { x: 0, y: -8, kind: 'penalty', label: 'Bom', label_en: 'Bomb' },
  { x: 8, y: 0, kind: 'penalty', label: 'Bom', label_en: 'Bomb' }, { x: -8, y: 0, kind: 'penalty', label: 'Bom', label_en: 'Bomb' },
];

const RRG_COLORS = [
  { bg: '#ef4444', ring: '#fecaca', name: 'Merah' },
  { bg: '#2563eb', ring: '#bfdbfe', name: 'Biru' },
  { bg: '#16a34a', ring: '#bbf7d0', name: 'Hijau' },
  { bg: '#f59e0b', ring: '#fde68a', name: 'Kuning' },
  { bg: '#9333ea', ring: '#e9d5ff', name: 'Ungu' },
  { bg: '#0f766e', ring: '#99f6e4', name: 'Teal' },
];

const RRG_PLAYER_SHAPES = [
  { name: 'Rumah Pentagon', points: [[-0.56, 0.48], [0.56, 0.48], [0.56, -0.38], [0, -0.92], [-0.56, -0.38]] },
  { name: 'Menara Condong', points: [[-0.56, 0.56], [0.1, 0.56], [0.1, -0.08], [0.68, -0.58], [0.68, -0.88], [-0.56, -0.88]] },
  { name: 'Blok Takuk', points: [[-0.56, 0.56], [0.2, 0.56], [0.2, 0.08], [0.62, 0.08], [0.62, -0.56], [-0.56, -0.56]] },
  { name: 'Anak Panah', points: [[-0.56, 0.56], [0.18, 0.56], [0.18, 0.08], [0.72, 0.08], [0.44, -0.3], [0.18, -0.56], [-0.56, -0.56]] },
  { name: 'Menara Segitiga', points: [[-0.45, 0.62], [0.46, 0.62], [0.46, -0.18], [-0.45, -0.92]] },
  { name: 'Tangga L', points: [[-0.62, 0.52], [0.14, 0.52], [0.52, 0.15], [0.52, -0.28], [0.1, -0.58], [-0.62, -0.58]] },
];

const RRG_PLAYER_OFFSETS = [
  { x: -0.2, y: -0.16 },
  { x: 0, y: -0.2 },
  { x: 0.2, y: -0.16 },
  { x: -0.2, y: 0.16 },
  { x: 0, y: 0.2 },
  { x: 0.2, y: 0.16 },
];

const RRG_SHAPE_VERTICES = [
  {
    name: 'Rumah Pentagon',
    name_en: 'Pentagon House',
    labels: ['A', 'B', 'C', 'D', 'E'],
    relative: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 2 },
      { dx: 1, dy: 3 },
      { dx: 2, dy: 2 },
      { dx: 2, dy: 0 },
    ],
  },
  {
    name: 'Sayap Condong',
    name_en: 'Slanted Wing',
    labels: ['A', 'B', 'C', 'D', 'E'],
    relative: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 2 },
      { dx: 2, dy: 2 },
      { dx: 1, dy: 1 },
      { dx: 1, dy: 0 },
    ],
  },
  {
    name: 'Blok Takuk',
    name_en: 'Notched Block',
    labels: ['A', 'B', 'C', 'D', 'E', 'F'],
    relative: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 3 },
      { dx: 2, dy: 3 },
      { dx: 2, dy: 2 },
      { dx: 1, dy: 2 },
      { dx: 1, dy: 0 },
    ],
  },
  {
    name: 'Anak Panah',
    name_en: 'Side Arrow',
    labels: ['A', 'B', 'C', 'D', 'E', 'F'],
    relative: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 2 },
      { dx: 1, dy: 2 },
      { dx: 2, dy: 1 },
      { dx: 1, dy: 1 },
      { dx: 1, dy: 0 },
    ],
  },
  {
    name: 'Menara Serong',
    name_en: 'Slanted Tower',
    labels: ['A', 'B', 'C', 'D'],
    relative: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 3 },
      { dx: 1, dy: 2 },
      { dx: 1, dy: 0 },
    ],
  },
  {
    name: 'Tangga Serong',
    name_en: 'Chamfered Step',
    labels: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    relative: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
      { dx: 1, dy: 2 },
      { dx: 2, dy: 2 },
      { dx: 2, dy: 1 },
      { dx: 1, dy: 0 },
    ],
  },
];

const getPlayerDisplayName = (player, lang = 'ms') => {
  if (!player) return '';
  const name = player.name || '';
  if (lang === 'en') {
    if (name.startsWith('Pemain ')) return name.replace('Pemain ', 'Player ');
  } else {
    if (name.startsWith('Player ')) return name.replace('Player ', 'Pemain ');
  }
  return name;
};

const DEFAULT_RRG_ORIENT = [1, 0, 0, 1];

const isValidRrgOrient = (o) =>
  Array.isArray(o) &&
  o.length === 4 &&
  o.every((n) => n === -1 || n === 0 || n === 1) &&
  Math.abs(o[0] * o[3] - o[1] * o[2]) === 1;

const getRrgCardLinearMatrix = (card) => {
  if (!card) return DEFAULT_RRG_ORIENT;
  if (card.type === 'pantulan') {
    if (card.axis === 'x' || card.axis === 'yLine') return [1, 0, 0, -1];
    if (card.axis === 'y' || card.axis === 'xLine') return [-1, 0, 0, 1];
    if (card.axis === 'yx') return [0, 1, 1, 0];
    if (card.axis === 'ynx') return [0, -1, -1, 0];
  }
  if (card.type === 'putaran') {
    const quarterTurns = ((Math.round((card.angle || 0) / 90) % 4) + 4) % 4;
    const turns = card.dir === 'ccw' ? (4 - quarterTurns) % 4 : quarterTurns;
    if (turns === 1) return [0, 1, -1, 0];
    if (turns === 2) return [-1, 0, 0, -1];
    if (turns === 3) return [0, -1, 1, 0];
  }
  return DEFAULT_RRG_ORIENT;
};

const applyCardToRrgOrient = (orient, card) => {
  const [oa, ob, oc, od] = isValidRrgOrient(orient) ? orient : DEFAULT_RRG_ORIENT;
  const [ma, mb, mc, md] = getRrgCardLinearMatrix(card);
  return [
    ma * oa + mb * oc,
    ma * ob + mb * od,
    mc * oa + md * oc,
    mc * ob + md * od,
  ];
};

const getPlayerObjectPolygon = (player, index = 0, lang = 'ms') => {
  if (!player) return null;
  const shapeDef = RRG_SHAPE_VERTICES[index % RRG_SHAPE_VERTICES.length];
  const [oa, ob, oc, od] = isValidRrgOrient(player.orient) ? player.orient : DEFAULT_RRG_ORIENT;
  const vertices = shapeDef.relative.map((rel, i) => ({
    label: shapeDef.labels[i],
    x: player.x + oa * rel.dx + ob * rel.dy,
    y: player.y + oc * rel.dx + od * rel.dy,
  }));
  const name = lang === 'en' ? (shapeDef.name_en || shapeDef.name) : shapeDef.name;
  return { name, vertices };
};

const getTransformedPolygon = (polygon, card, lang = 'ms') => {
  if (!polygon || !card) return null;
  const transformedVertices = polygon.vertices.map((v) => {
    const raw = getRrgRawTransformPoint({ x: v.x, y: v.y }, card);
    return {
      label: `${v.label}'`,
      x: clampBoard(raw.x),
      y: clampBoard(raw.y),
    };
  });
  const suffix = lang === 'en' ? 'Image' : 'Imej';
  return { name: `${polygon.name} (${suffix})`, vertices: transformedVertices };
};

const getSelectedPreviewPolygon = (polygon, selected, card) => {
  if (!polygon?.vertices?.length || !selected) return null;
  const anchor = polygon.vertices[0];
  const rawAnchor = card ? getRrgRawTransformPoint({ x: anchor.x, y: anchor.y }, card) : anchor;
  const vertices = polygon.vertices.map((v) => {
    const rawV = card ? getRrgRawTransformPoint({ x: v.x, y: v.y }, card) : v;
    return {
      label: `${v.label}'`,
      x: selected.x + (rawV.x - rawAnchor.x),
      y: selected.y + (rawV.y - rawAnchor.y),
    };
  });
  return { vertices };
};

const HINT_COST = 30;
const WRONG_COST = 20;
const RRG_ACTION_ZONE_RADIUS = 2.25;
const RRG_GRID_MIN = -15;
const RRG_GRID_MAX = 15;
const clampBoard = (value) => Math.max(RRG_GRID_MIN, Math.min(RRG_GRID_MAX, Math.round(value)));
const randomFrom = (items) => items[Math.floor(Math.random() * items.length)];

const getRrgRawTransformPoint = (point, card) => {
  if (!card) return { x: point.x, y: point.y };
  if (card.type === 'translasi') return { x: point.x + card.dx, y: point.y + card.dy };
  if (card.type === 'pantulan') {
    if (card.axis === 'x') return { x: point.x, y: -point.y };
    if (card.axis === 'y') return { x: -point.x, y: point.y };
    if (card.axis === 'yx') return { x: point.y, y: point.x };
    if (card.axis === 'ynx') return { x: -point.y, y: -point.x };
    if (card.axis === 'xLine') return { x: (2 * card.value) - point.x, y: point.y };
    if (card.axis === 'yLine') return { x: point.x, y: (2 * card.value) - point.y };
  }
  if (card.type === 'putaran') {
    const quarterTurns = Math.round((card.angle || 0) / 90) % 4;
    const turns = card.dir === 'ccw' ? (4 - quarterTurns) % 4 : quarterTurns;
    let x = point.x - card.cx;
    let y = point.y - card.cy;
    for (let i = 0; i < turns; i++) [x, y] = [y, -x];
    return { x: x + card.cx, y: y + card.cy };
  }
  return { x: point.x, y: point.y };
};

const transformRrgPoint = (point, card) => {
  if (!card) return point;
  const raw = getRrgRawTransformPoint(point, card);
  return { x: clampBoard(raw.x), y: clampBoard(raw.y) };
};

const getRrgReflectionLineLabel = (card, lang = 'ms') => {
  if (lang === 'en') {
    return ({
      x: 'x-axis',
      y: 'y-axis',
      yx: 'line y = x',
      ynx: 'line y = -x',
      xLine: `line x = ${card?.value}`,
      yLine: `line y = ${card?.value}`,
    }[card?.axis] || 'reflection line');
  }
  return ({
    x: 'paksi-x',
    y: 'paksi-y',
    yx: 'garis y = x',
    ynx: 'garis y = -x',
    xLine: `garis x = ${card?.value}`,
    yLine: `garis y = ${card?.value}`,
  }[card?.axis] || 'garis pantulan');
};

const getRrgCardTitle = (card, lang = 'ms') => {
  if (!card) return '';
  if (lang === 'en') {
    if (card.title_en) return card.title_en;
    if (card.type === 'translasi') return `Translation (${card.dx}, ${card.dy})`;
    if (card.type === 'pantulan') return `Reflection ${getRrgReflectionLineLabel(card, 'en')}`;
    if (card.type === 'putaran') {
      const dir = card.dir === 'cw' ? 'clockwise' : 'anticlockwise';
      return `Rotation ${card.angle}° ${dir}`;
    }
  }
  return card.title || '';
};

const getRrgCardText = (card, lang = 'ms') => {
  if (!card) return '';
  if (lang === 'en') {
    if (card.text_en) return card.text_en;
    if (card.type === 'translasi') return `Translation by vector (${card.dx}, ${card.dy}).`;
    if (card.type === 'pantulan') {
      const axisName = getRrgReflectionLineLabel(card, 'en');
      if (card.axis === 'x' || card.axis === 'y') return `Reflection across the ${axisName}.`;
      return `Reflection in ${axisName}.`;
    }
    if (card.type === 'putaran') {
      const dir = card.dir === 'cw' ? 'clockwise' : 'anticlockwise';
      return `Rotation of ${card.angle}° ${dir} about point (${card.cx}, ${card.cy}).`;
    }
  }
  return card.text || '';
};

const getRrgReflectionGuideSegment = (card) => {
  if (!card || card.type !== 'pantulan') return null;
  if (card.axis === 'x') return { from: { x: RRG_GRID_MIN, y: 0 }, to: { x: RRG_GRID_MAX, y: 0 } };
  if (card.axis === 'y') return { from: { x: 0, y: RRG_GRID_MIN }, to: { x: 0, y: RRG_GRID_MAX } };
  if (card.axis === 'xLine') return { from: { x: card.value, y: RRG_GRID_MIN }, to: { x: card.value, y: RRG_GRID_MAX } };
  if (card.axis === 'yLine') return { from: { x: RRG_GRID_MIN, y: card.value }, to: { x: RRG_GRID_MAX, y: card.value } };
  if (card.axis === 'yx') return { from: { x: RRG_GRID_MIN, y: RRG_GRID_MIN }, to: { x: RRG_GRID_MAX, y: RRG_GRID_MAX } };
  if (card.axis === 'ynx') return { from: { x: RRG_GRID_MIN, y: RRG_GRID_MAX }, to: { x: RRG_GRID_MAX, y: RRG_GRID_MIN } };
  return null;
};

const getRrgReflectionFoot = (point, card) => {
  if (!card || card.type !== 'pantulan') return null;
  if (card.axis === 'x') return { x: point.x, y: 0 };
  if (card.axis === 'y') return { x: 0, y: point.y };
  if (card.axis === 'xLine') return { x: card.value, y: point.y };
  if (card.axis === 'yLine') return { x: point.x, y: card.value };
  if (card.axis === 'yx') {
    const value = (point.x + point.y) / 2;
    return { x: value, y: value };
  }
  if (card.axis === 'ynx') {
    const value = (point.x - point.y) / 2;
    return { x: value, y: -value };
  }
  return null;
};

const getRrgRotationSignedRadians = (card) => {
  if (!card || card.type !== 'putaran') return 0;
  const degrees = card.dir === 'cw' ? -(card.angle || 0) : (card.angle || 0);
  return (degrees * Math.PI) / 180;
};

const getRrgPositiveRadians = (radians) => ((radians % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

const getRrgGuessSignedRadians = (from, destination, card) => {
  if (!card || card.type !== 'putaran') return 0;
  const startAngle = Math.atan2(from.y - card.cy, from.x - card.cx);
  const endAngle = Math.atan2(destination.y - card.cy, destination.x - card.cx);
  return card.dir === 'cw'
    ? -getRrgPositiveRadians(startAngle - endAngle)
    : getRrgPositiveRadians(endAngle - startAngle);
};

const getRrgMovementMessage = (player, card, destination, lang = 'ms') => {
  const pName = getPlayerDisplayName(player, lang);
  if (lang === 'en') {
    if (!card) return `${pName} moves to (${destination.x}, ${destination.y})...`;
    if (card.type === 'translasi') {
      return `${pName} moves by vector (${card.dx}, ${card.dy}) to (${destination.x}, ${destination.y})...`;
    }
    if (card.type === 'pantulan') {
      return `${pName} reflects across ${getRrgReflectionLineLabel(card, 'en')} to (${destination.x}, ${destination.y})...`;
    }
    const dir = card.dir === 'cw' ? 'clockwise' : 'anticlockwise';
    return `${pName} rotates ${card.angle}° ${dir} about (${card.cx}, ${card.cy}) to (${destination.x}, ${destination.y})...`;
  }
  if (!card) return `${pName} bergerak ke (${destination.x}, ${destination.y})...`;
  if (card.type === 'translasi') {
    return `${pName} bergerak ikut vektor (${card.dx}, ${card.dy}) ke (${destination.x}, ${destination.y})...`;
  }
  if (card.type === 'pantulan') {
    return `${pName} dipantulkan pada ${getRrgReflectionLineLabel(card)} ke (${destination.x}, ${destination.y})...`;
  }
  const dir = card.dir === 'cw' ? 'ikut jam' : 'lawan jam';
  return `${pName} berputar ${card.angle}° ${dir} pada (${card.cx}, ${card.cy}) ke (${destination.x}, ${destination.y})...`;
};

const isRrgActionZoneItem = (item) => item.kind === 'reward' || item.kind === 'penalty';
const getRrgItemRadius = (item) => isRrgActionZoneItem(item) ? (item.radius ?? RRG_ACTION_ZONE_RADIUS) : 0;
const getRrgItemAt = (point) => {
  const exactItem = RRG_ITEMS.find(item => item.x === point.x && item.y === point.y);
  if (exactItem) return exactItem;
  return RRG_ITEMS
    .filter(isRrgActionZoneItem)
    .map(item => ({ item, distance: Math.hypot(point.x - item.x, point.y - item.y) }))
    .filter(({ item, distance }) => distance <= getRrgItemRadius(item))
    .sort((a, b) => a.distance - b.distance)[0]?.item || null;
};
const isRrgSafeZone = (point) => Math.abs(point.x) >= 15 || Math.abs(point.y) >= 15;

const playRrgSound = (kind) => {
  if (typeof window === 'undefined') return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  if (kind === 'coin') {
    [880, 1175, 1568].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.07);
      osc.connect(gain);
      osc.start(ctx.currentTime + index * 0.07);
      osc.stop(ctx.currentTime + index * 0.07 + 0.12);
    });
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.42);
  } else if (kind === 'boom') {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.55);
    osc.connect(gain);
    osc.start();
    osc.stop(ctx.currentTime + 0.58);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.58);
  } else {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'correct' ? 740 : 180, ctx.currentTime);
    osc.connect(gain);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
  }
};

const getRrgHint = (player, card, level, lang = 'ms') => {
  if (!card) return '';
  if (lang === 'en') {
    if (card.type === 'translasi') {
      return level === 1
        ? `Add ${card.dx} to x and ${card.dy} to y. Calculate from (${player.x}, ${player.y}).`
        : `The final x coordinate is ${clampBoard(player.x + card.dx)}. Find y on your own.`;
    }
    if (card.type === 'pantulan') {
      const axisText = {
        x: 'x-axis: x stays the same, y sign changes',
        y: 'y-axis: y stays the same, x sign changes',
        yx: 'line y = x: x and y swap places',
        ynx: 'line y = -x: swap x and y, then flip both signs',
        xLine: `line x = ${card.value}: distance left/right from the line must be equal`,
        yLine: `line y = ${card.value}: distance above/below the line must be equal`,
      }[card.axis];
      return level === 1 ? `Use ${axisText}.` : `One final coordinate is x = ${transformRrgPoint(player, card).x}. Find y on your own.`;
    }
    const dir = card.dir === 'cw' ? 'clockwise' : 'anticlockwise';
    return level === 1
      ? `Shift point so centre of rotation (${card.cx}, ${card.cy}) is reference, rotate ${card.angle}° ${dir}, then shift back.`
      : `After rotation, the final x is ${transformRrgPoint(player, card).x}. Find y on your own.`;
  }
  if (card.type === 'translasi') {
    return level === 1
      ? `Tambah x dengan ${card.dx} dan tambah y dengan ${card.dy}. Kira dari (${player.x}, ${player.y}).`
      : `Koordinat x akhir ialah ${clampBoard(player.x + card.dx)}. Cari y sendiri.`;
  }
  if (card.type === 'pantulan') {
    const axisText = {
      x: 'paksi-x: x kekal, tanda y bertukar',
      y: 'paksi-y: y kekal, tanda x bertukar',
      yx: 'garis y = x: x dan y bertukar tempat',
      ynx: 'garis y = -x: tukar tempat x dan y, kemudian tukar tanda kedua-duanya',
      xLine: `garis x = ${card.value}: jarak kiri/kanan daripada garis mesti sama`,
      yLine: `garis y = ${card.value}: jarak atas/bawah daripada garis mesti sama`,
    }[card.axis];
    return level === 1 ? `Gunakan ${axisText}.` : `Satu koordinat akhir ialah ${transformRrgPoint(player, card).x} untuk x. Cari y sendiri.`;
  }
  const dir = card.dir === 'cw' ? 'ikut jam' : 'lawan jam';
  return level === 1
    ? `Alih titik supaya pusat putaran (${card.cx}, ${card.cy}) menjadi rujukan, putar ${card.angle} darjah ${dir}, kemudian alih semula.`
    : `Selepas putaran, x akhir ialah ${transformRrgPoint(player, card).x}. Cari y sendiri.`;
};

const SectionRRGs = () => {
  const [playerCount, setPlayerCount] = useState(4);
  const [players, setPlayers] = useState(() => Array.from({ length: 4 }, (_, i) => ({
    id: i + 1,
    name: `Pemain ${i + 1}`,
    x: 0,
    y: 0,
    score: 100,
    skipTurns: 0,
    extraTurns: 0,
    finished: false,
    finishOrder: null,
  })));
  const [current, setCurrent] = useState(0);
  const [card, setCard] = useState(null);
  const [dice, setDice] = useState(null);
  const [message, setMessage] = useState('Lambung dadu untuk mengambil Kad Transformasi.');
  const [history, setHistory] = useState(['Misi bermula di Bukit Kristal. Semua pemain menerima RM100.']);
  const [finishCount, setFinishCount] = useState(0);
  const [answerInput, setAnswerInput] = useState({ x: '', y: '' });
  const [hintLevel, setHintLevel] = useState(0);
  const [effects, setEffects] = useState([]);

  const activePlayer = players[current];
  const chosenPoint = answerInput.x !== '' && answerInput.y !== ''
    ? { x: clampBoard(Number(answerInput.x)), y: clampBoard(Number(answerInput.y)) }
    : null;

  const addEffect = (type, point) => {
    const effect = { id: `${Date.now()}-${Math.random()}`, type, x: point.x, y: point.y };
    setEffects(prev => [...prev, effect]);
    window.setTimeout(() => setEffects(prev => prev.filter(item => item.id !== effect.id)), 950);
  };

  const resetGame = (count = playerCount) => {
    setPlayerCount(count);
    setPlayers(Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: `Pemain ${i + 1}`,
      x: 0,
      y: 0,
      score: 100,
      finished: false,
      finishOrder: null,
    })));
    setCurrent(0);
    setCard(null);
    setDice(null);
    setFinishCount(0);
    setAnswerInput({ x: '', y: '' });
    setHintLevel(0);
    setEffects([]);
    setMessage('Lambung dadu untuk mengambil Kad Transformasi.');
    setHistory(['Misi bermula di Bukit Kristal. Semua pemain menerima RM100.']);
  };

  const nextActiveIndex = (fromIndex, list = players) => {
    for (let step = 1; step <= list.length; step++) {
      const next = (fromIndex + step) % list.length;
      if (!list[next].finished) return next;
    }
    return fromIndex;
  };

  const rollDice = () => {
    if (!activePlayer || activePlayer.finished) return;
    const rolled = randomFrom([
      { key: 'red', label: 'Merah', cardName: 'Kad Translasi' },
      { key: 'green', label: 'Hijau', cardName: 'Kad Pantulan' },
      { key: 'blue', label: 'Biru', cardName: 'Kad Putaran' },
    ]);
    const nextCard = randomFrom(RRG_TRANSFORM_CARDS[rolled.key]);
    setDice(rolled);
    setCard(nextCard);
    setHintLevel(0);
    setAnswerInput({ x: '', y: '' });
    setMessage(`${activePlayer.name} mendapat warna ${rolled.label}. Pilih koordinat destinasi token.`);
  };

  const buyHint = () => {
    if (!card || !activePlayer || activePlayer.score < HINT_COST) return;
    const nextHintLevel = Math.min(2, hintLevel + 1);
    setHintLevel(nextHintLevel);
    setPlayers(prev => prev.map((player, index) => index === current ? { ...player, score: player.score - HINT_COST } : player));
    setHistory(prev => [`${activePlayer.name} membeli hint (-RM${HINT_COST}).`, ...prev].slice(0, 8));
    setMessage(getRrgHint(activePlayer, card, nextHintLevel));
    playRrgSound('correct');
  };

  const endTurn = (log, updated = players) => {
    setHistory(prev => [log, ...prev].slice(0, 8));
    setCard(null);
    setDice(null);
    setAnswerInput({ x: '', y: '' });
    setHintLevel(0);
    setCurrent(nextActiveIndex(current, updated));
  };

  const resolveCorrectMove = (destination) => {
    const item = getRrgItemAt(destination);
    let log = `${activePlayer.name}: (${activePlayer.x}, ${activePlayer.y}) -> (${destination.x}, ${destination.y}) melalui jawapan sendiri.`;
    let scoreDelta = 0;
    let cardNote = '';
    let effectType = 'correct';

    if (item?.kind === 'money' || item?.kind === 'diamond' || item?.kind === 'chest') {
      scoreDelta += item.amount;
      cardNote = `${item.label}: +RM${item.amount}`;
      effectType = 'coin';
    }
    if (item?.kind === 'reward') {
      const reward = randomFrom(RRG_REWARD_CARDS);
      scoreDelta += reward.amount;
      cardNote = `${reward.title}: ${reward.text}`;
      effectType = 'coin';
    }
    if (item?.kind === 'penalty') {
      const penalty = randomFrom(RRG_PENALTY_CARDS);
      scoreDelta += penalty.amount;
      cardNote = `${penalty.title}: ${penalty.text}`;
      effectType = 'boom';
    }

    let nextFinishCount = finishCount;
    const updated = players.map((player, index) => {
      if (index !== current) return player;
      const reachedSafe = isRrgSafeZone(destination);
      let bonus = 0;
      let finishOrder = player.finishOrder;
      if (reachedSafe && !player.finished) {
        nextFinishCount += 1;
        finishOrder = nextFinishCount;
        bonus = finishOrder === 1 ? 1000 : finishOrder === 2 ? 700 : finishOrder === 3 ? 400 : 0;
      }
      if (bonus) log += ` Bonus Zon Selamat: +RM${bonus}.`;
      return {
        ...player,
        x: destination.x,
        y: destination.y,
        orient: applyCardToRrgOrient(player.orient, card),
        score: player.score + scoreDelta + bonus,
        finished: reachedSafe || player.finished,
        finishOrder,
      };
    });

    if (cardNote) log += ` ${cardNote}.`;
    setPlayers(updated);
    setFinishCount(nextFinishCount);
    setMessage(cardNote || 'Jawapan betul. Tiada gambar khas pada grid ini.');
    addEffect(effectType, destination);
    playRrgSound(effectType);
    endTurn(log, updated);
  };

  const submitAnswer = () => {
    if (!card || !activePlayer || activePlayer.finished || !chosenPoint) return;
    const correct = transformRrgPoint(activePlayer, card);
    const isCorrect = chosenPoint.x === correct.x && chosenPoint.y === correct.y;
    if (!isCorrect) {
      const updated = players.map((player, index) => index === current ? { ...player, score: player.score - WRONG_COST } : player);
      setPlayers(updated);
      setMessage(`Jawapan belum tepat. ${activePlayer.name} kehilangan RM${WRONG_COST} dan giliran tamat.`);
      playRrgSound('wrong');
      endTurn(`${activePlayer.name} memilih (${chosenPoint.x}, ${chosenPoint.y}) tetapi jawapan tidak tepat. Denda RM${WRONG_COST}.`, updated);
      return;
    }
    resolveCorrectMove(correct);
  };

  const handleBoardClick = (event) => {
    if (!card || gameOver) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 32 - 16;
    const y = 16 - ((event.clientY - rect.top) / rect.height) * 32;
    setAnswerInput({ x: String(clampBoard(x)), y: String(clampBoard(y)) });
  };

  const leaderBoard = [...players].sort((a, b) => b.score - a.score);
  const gameOver = players.filter(p => p.finished).length >= Math.min(3, players.length);

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-blue-600 tracking-wide uppercase">Running Rangers Game: Super</p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-1">Misi Keluar dari Bukit Kristal</h2>
            <p className="text-slate-600 mt-2 max-w-3xl">Pemain mesti kira sendiri koordinat destinasi. Klik grid atau taip jawapan, gunakan hint berbayar jika perlu, kemudian semak.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[2, 3, 4, 5, 6].map(count => (
              <button key={count} onClick={() => resetGame(count)} className={`px-3 py-2 rounded-lg text-sm font-bold border ${playerCount === count ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>{count} pemain</button>
            ))}
            <button onClick={() => resetGame()} className="px-3 py-2 rounded-lg text-sm font-bold bg-slate-900 text-white flex items-center gap-2"><RefreshCw className="w-4 h-4"/> Reset</button>
          </div>
        </div>
      </section>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="relative bg-cyan-100 overflow-auto">
            <svg onClick={handleBoardClick} viewBox="-16 -16 32 32" className={`w-full min-w-[760px] block ${card ? 'cursor-crosshair' : ''}`} role="img" aria-label="Papan permainan RRGs berdasarkan fail PDF">
              <defs>
                <linearGradient id="rrgWave" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.16" />
                  <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.12" />
                </linearGradient>
              </defs>
              <image href="/rrgs-board.png" x="-16" y="-16" width="32" height="32" preserveAspectRatio="none" />
              <g className="rrg-water-layer" pointerEvents="none">
                <path d="M -16 -16 H 16 V -13 C 9 -14 5 -13 -1 -14 C -8 -15 -12 -14 -16 -13 Z" fill="url(#rrgWave)" />
                <path d="M -16 12 C -11 13 -9 14 -4 13 C 2 12 5 13 10 12 C 13 11 15 12 16 13 V 16 H -16 Z" fill="url(#rrgWave)" />
                <path d="M -16 -16 V 16 H -13 C -14 9 -13 2 -14 -3 C -15 -9 -14 -13 -13 -16 Z" fill="url(#rrgWave)" />
                <path d="M 13 -16 C 14 -10 13 -5 14 0 C 15 6 14 10 13 16 H 16 V -16 Z" fill="url(#rrgWave)" />
              </g>
              <rect x="-3" y="-3" width="6" height="6" fill="rgba(239,68,68,0.22)" stroke="rgba(185,28,28,0.7)" strokeWidth="0.08" rx="0.2" pointerEvents="none" />
              <text x="0" y="0.45" textAnchor="middle" fontSize="0.72" fontWeight="800" fill="#111827" pointerEvents="none">START</text>
              {chosenPoint && (
                <g pointerEvents="none">
                  <circle cx={chosenPoint.x} cy={-chosenPoint.y} r="0.45" fill="rgba(255,255,255,0.82)" stroke="#0f172a" strokeWidth="0.09" strokeDasharray="0.12 0.1" />
                  <text x={chosenPoint.x} y={-chosenPoint.y - 0.62} textAnchor="middle" fontSize="0.42" fontWeight="800" fill="#0f172a">pilihan</text>
                </g>
              )}
              {effects.map(effect => effect.type === 'boom' ? (
                <g key={effect.id} className="rrg-explosion" transform={`translate(${effect.x} ${-effect.y})`} pointerEvents="none">
                  <circle r="0.25" fill="#f97316" />
                  <circle r="0.62" fill="none" stroke="#facc15" strokeWidth="0.12" />
                  <path d="M0,-1.05 L0.22,-0.38 L0.9,-0.72 L0.45,-0.1 L1.1,0.15 L0.36,0.26 L0.62,0.95 L0,0.48 L-0.62,0.95 L-0.36,0.26 L-1.1,0.15 L-0.45,-0.1 L-0.9,-0.72 L-0.22,-0.38 Z" fill="#ef4444" opacity="0.86" />
                </g>
              ) : (
                <g key={effect.id} className="rrg-coin-pop" transform={`translate(${effect.x} ${-effect.y})`} pointerEvents="none">
                  <circle r="0.55" fill="#facc15" stroke="#a16207" strokeWidth="0.08" />
                  <text y="0.15" textAnchor="middle" fontSize="0.46" fontWeight="900" fill="#78350f">RM</text>
                </g>
              ))}
              {players.map((player, index) => {
                const color = RRG_COLORS[index % RRG_COLORS.length];
                const poly = getPlayerObjectPolygon(player, index);
                if (!poly) return null;
                const pointsString = poly.vertices.map(v => `${v.x},${-v.y}`).join(' ');
                return (
                  <g key={player.id} className="rrg-token" pointerEvents="none">
                    <polygon points={pointsString} fill={color.bg} fillOpacity="0.4" stroke={color.bg} strokeWidth="0.12" />
                    {poly.vertices.map(v => (
                      <g key={v.label}>
                        <circle cx={v.x} cy={-v.y} r="0.22" fill={color.bg} stroke="white" strokeWidth="0.06" />
                        <text x={v.x} y={-v.y - 0.28} textAnchor="middle" fontSize="0.32" fontWeight="900" fill="#0f172a">{v.label}</text>
                      </g>
                    ))}
                  </g>
                );
              })}
              {(() => {
                if (hintLevel < 2 && !gameOver) return null;
                const activePoly = getPlayerObjectPolygon(activePlayer, current);
                const targetPoly = getTransformedPolygon(activePoly, card);
                if (!targetPoly) return null;
                const targetPointsString = targetPoly.vertices.map(v => `${v.x},${-v.y}`).join(' ');
                return (
                  <g pointerEvents="none">
                    <polygon points={targetPointsString} fill="rgba(37,99,235,0.18)" stroke="#2563eb" strokeWidth="0.1" strokeDasharray="0.15 0.1" />
                    {targetPoly.vertices.map(v => (
                      <g key={v.label}>
                        <circle cx={v.x} cy={-v.y} r="0.2" fill="#2563eb" stroke="white" strokeWidth="0.05" />
                        <text x={v.x} y={-v.y - 0.28} textAnchor="middle" fontSize="0.3" fontWeight="900" fill="#1d4ed8">{v.label}</text>
                      </g>
                    ))}
                  </g>
                );
              })()}
            </svg>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Giliran Semasa</p>
                <h3 className="text-xl font-extrabold text-slate-900">{activePlayer?.name}</h3>
              </div>
              <div className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-black text-lg" style={{ background: RRG_COLORS[current]?.bg }}>{activePlayer?.id}</div>
            </div>
            <p className="mt-3 text-sm text-slate-600">Kedudukan: <b>({activePlayer?.x}, {activePlayer?.y})</b> | Wang: <b>RM{activePlayer?.score}</b></p>
            
            {(() => {
              const activePoly = getPlayerObjectPolygon(activePlayer, current);
              const targetPoly = getTransformedPolygon(activePoly, card);
              if (!activePoly) return null;
              return (
                <div className="mt-4 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
                  <p className="text-xs font-extrabold text-blue-900 uppercase tracking-wide">Bentuk 2D & Koordinat Bucu (Silibus Tkt 2)</p>
                  <p className="text-xs font-bold text-blue-700 mt-1">Bentuk Objek: <b>{activePoly.name}</b></p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {activePoly.vertices.map(v => (
                      <span key={v.label} className="px-2 py-1 rounded bg-white text-blue-900 text-xs font-mono font-bold border border-blue-100 shadow-sm">
                        {v.label}({v.x}, {v.y})
                      </span>
                    ))}
                  </div>

                  {hintLevel >= 2 && targetPoly && (
                    <div className="mt-3 pt-3 border-t border-blue-200/80">
                      <p className="text-xs font-extrabold text-blue-900 uppercase tracking-wide">Pemetaan Bucu Imej Hasil Transformasi (Hint):</p>
                      <div className="space-y-1 mt-2">
                        {activePoly.vertices.map((v, i) => {
                          const tv = targetPoly.vertices[i];
                          return (
                            <div key={v.label} className="flex items-center justify-between text-xs font-mono font-bold bg-white/90 px-2 py-1 rounded border border-blue-100">
                              <span className="text-slate-700">{v.label}({v.x}, {v.y})</span>
                              <span className="text-blue-600 font-sans">➔</span>
                              <span className="text-blue-800">{tv.label}({tv.x}, {tv.y})</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {card && hintLevel < 2 && (
                    <div className="mt-3 pt-3 border-t border-blue-200/80 text-xs text-blue-900 font-medium">
                      {chosenPoint ? (
                        <p className="text-emerald-700 font-bold">
                          📍 Pilihan anda: ({chosenPoint.x}, {chosenPoint.y}). Tekan butang Semak.
                        </p>
                      ) : (
                        <p className="text-blue-800">
                          👆 Kira koordinat bucu A' mengikut kad di atas, kemudian klik pada satah atau masukkan nilai x & y.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 min-h-[130px]">
              <p className="text-sm font-bold text-slate-800">{dice ? `Dadu: ${dice.label}` : 'Dadu belum dilambung'}</p>
              <p className="mt-2 text-sm text-slate-600">{card ? `${card.title}: ${card.text}` : message}</p>
              {hintLevel > 0 && <p className="mt-2 text-sm font-bold text-blue-700">Hint {hintLevel}: {getRrgHint(activePlayer, card, hintLevel)}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <label className="text-xs font-bold text-slate-500 uppercase">Jawapan x
                <input type="number" min="-15" max="15" value={answerInput.x} onChange={e => setAnswerInput(prev => ({ ...prev, x: e.target.value }))} className="mt-1 w-full p-3 rounded-lg border border-slate-200 text-center text-lg font-black" />
              </label>
              <label className="text-xs font-bold text-slate-500 uppercase">Jawapan y
                <input type="number" min="-15" max="15" value={answerInput.y} onChange={e => setAnswerInput(prev => ({ ...prev, y: e.target.value }))} className="mt-1 w-full p-3 rounded-lg border border-slate-200 text-center text-lg font-black" />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4">
              <button onClick={rollDice} disabled={!!card || activePlayer?.finished || gameOver} className="py-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold flex items-center justify-center gap-2"><PlayCircle className="w-5 h-5"/> Dadu</button>
              <button onClick={buyHint} disabled={!card || hintLevel >= 2 || activePlayer?.score < HINT_COST || gameOver} className="py-3 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold">Hint RM{HINT_COST}</button>
              <button onClick={submitAnswer} disabled={!card || !chosenPoint || gameOver} className="py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold">Semak</button>
            </div>
            <p className="mt-3 text-xs text-slate-500">Tip: klik terus pada board untuk mengisi koordinat pilihan pemain.</p>
            {gameOver && <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold flex gap-2"><AlertCircle className="w-5 h-5 shrink-0"/> Tiga pemain telah tiba di Zon Selamat. Pemenang ikut jumlah wang tertinggi.</div>}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-extrabold text-slate-900 mb-3 flex items-center gap-2"><Trophy className="w-5 h-5 text-amber-500"/> Skor Pemain</h3>
            <div className="space-y-2">
              {leaderBoard.map((player) => (
                <div key={player.id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg text-white text-sm font-black flex items-center justify-center" style={{ background: RRG_COLORS[player.id - 1].bg }}>{player.id}</span>
                    <span className="font-bold text-slate-800">{player.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-slate-900">RM{player.score}</p>
                    {player.finished && <p className="text-xs text-emerald-700 font-bold">Selamat #{player.finishOrder}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-extrabold text-slate-900 mb-3">Log Permainan</h3>
            <div className="space-y-2 max-h-56 overflow-auto pr-1">
              {history.map((entry, index) => <p key={index} className="text-sm text-slate-600 border-b border-slate-100 pb-2 last:border-b-0">{entry}</p>)}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

const RRGCardVisual = ({ card, lang = 'ms', className = '', isThumbnail = false, onClick }) => {
  if (!card || typeof card !== 'object') return null;
  const isEn = lang === 'en';
  const title = getRrgCardTitle(card, lang);
  const cardImgSrc = card.cardImage || (card.deck && card.page ? RRG_CARD_IMAGE(card.deck, card.page) : '');

  if (!isEn) {
    if (!cardImgSrc) return null;
    return (
      <img
        className={className}
        src={cardImgSrc}
        alt={title}
        onClick={onClick}
      />
    );
  }

  return (
    <div
      className={`rrg-card-visual ${isThumbnail ? 'rrg-card-visual-thumb' : ''} ${className}`}
      title={title}
      onClick={onClick}
    >
      {cardImgSrc && (
        <img
          src={cardImgSrc}
          alt={title}
          className="rrg-card-visual-bg"
        />
      )}
      <div className="rrg-card-visual-overlay">
        {card.type === 'translasi' && (
          <div className="rrg-card-content">
            <span className="rrg-card-type-label text-red-600 font-black">Translation</span>
            <div className="rrg-card-vector">
              <span className="rrg-vector-paren">(</span>
              <div className="rrg-vector-vals text-red-700 font-bold">
                <span>{card.dx > 0 ? `+${card.dx}` : card.dx}</span>
                <span>{card.dy > 0 ? `+${card.dy}` : card.dy}</span>
              </div>
              <span className="rrg-vector-paren">)</span>
            </div>
          </div>
        )}

        {card.type === 'pantulan' && (
          <div className="rrg-card-content">
            <span className="rrg-card-type-label text-green-700 font-black">Reflection</span>
            <span className="rrg-card-sublabel text-slate-500 italic">across</span>
            <span className="rrg-card-highlight text-slate-900 font-mono font-bold">
              {getRrgReflectionLineLabel(card, 'en')}
            </span>
          </div>
        )}

        {card.type === 'putaran' && (
          <div className="rrg-card-content">
            <span className="rrg-card-type-label text-blue-600 font-black">
              Rotation {card.angle}°
            </span>
            <span className="rrg-card-sublabel text-slate-800 font-bold">
              {card.dir === 'cw' ? 'clockwise' : 'anticlockwise'}
            </span>
            <span className="rrg-card-highlight text-slate-600 font-mono text-[9px] sm:text-[10px]">
              about point ({card.cx}, {card.cy})
            </span>
          </div>
        )}

        {card.deck === 'kuning' && (
          <div className="rrg-card-content">
            <span className="rrg-card-type-label text-amber-600 font-black">
              ⭐ {card.title_en || 'Reward'}
            </span>
            <p className="rrg-card-desc text-slate-800 font-semibold">
              {card.text_en || card.text}
            </p>
          </div>
        )}

        {card.deck === 'hitam' && (
          <div className="rrg-card-content">
            <span className="rrg-card-type-label text-slate-900 font-black">
              ⚠️ {card.title_en || 'Penalty'}
            </span>
            <p className="rrg-card-desc text-slate-800 font-semibold">
              {card.text_en || card.text}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

class RRGErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("RRGErrorBoundary caught an error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      const isEn = this.props.lang === 'en';
      return (
        <div className="p-8 text-center bg-white rounded-2xl shadow-xl border border-red-200 max-w-lg mx-auto my-12">
          <div className="text-4xl mb-3">🏝️⚠️</div>
          <h2 className="text-xl font-black text-slate-800 mb-2">
            {isEn ? 'Game Encountered an Issue' : 'Ralat Permainan Dikesan'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {isEn
              ? 'An unexpected error occurred while loading the game canvas. You can reset current game data to resume playing.'
              : 'Terdapat ralat semasa memuatkan kanvas permainan. Anda boleh menetapkan semula sesi permainan untuk bermain seperti biasa.'}
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => {
                try {
                  const saveKey = `rrg_save_${this.props.sessionUser?.uid || 'guest'}`;
                  localStorage.removeItem(saveKey);
                  localStorage.removeItem('rrg_save');
                } catch (_) {}
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow transition text-sm flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              {isEn ? 'Reset & Reload Game' : 'Set Semula & Muat Semula Permainan'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const RRGCanvasGame = ({ lang = 'ms', sessionUser }) => {
  const [resetTrigger, setResetTrigger] = useState(0);
  const [zoomedCard, setZoomedCard] = useState(null);
  const [viewMode, setViewMode] = useState('3d');
  const [dragMode, setDragMode] = useState('orbit');
  const boardRef = useRef(null);
  const miniMapRef = useRef(null);
  const gameRef = useRef(null);
  const langRef = useRef(lang);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const [playerCount, setPlayerCount] = useState(6);
  const [panelMode, setPanelMode] = useState('auto'); // 'auto' | 'open' | 'min'
  const isTouchDevice = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const [hud, setHud] = useState({
    currentPlayer: 0,
    players: [],
    dice: null,
    card: null,
    selected: null,
    hintLevel: 0,
    message: lang === 'en' ? 'Roll color dice to draw Transformation Card.' : 'Roll dadu warna untuk ambil Kad Transformasi.',
    popup: null,
    drawCard: null,
    lastActionCard: null,
    solutionPreview: null,
    gameOver: false,
  });

  const makePlayers = useCallback((count = playerCount) => Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: lang === 'en' ? `Player ${index + 1}` : `Pemain ${index + 1}`,
    x: 0,
    y: 0,
    drawX: 0,
    drawY: 0,
    orient: [...DEFAULT_RRG_ORIENT],
    score: 100,
    skipTurns: 0,
    extraTurns: 0,
    finished: false,
    finishOrder: null,
    color: RRG_COLORS[index].bg,
    ring: RRG_COLORS[index].ring,
    trail: [],
    motion: null,
    motionLift: 0,
    motionTilt: 0,
    motionStretch: 0,
    motionTransformRotation: 0,
    landingPulseAt: 0,
  })), [playerCount, lang]);

  const syncHud = useCallback((game, popup = game?.popup || null) => {
    if (!game) return;
    setHud({
      currentPlayer: game.currentPlayer,
      players: (game.players || []).map((player) => ({ ...player })),
      dice: game.dice,
      card: game.card,
      selected: game.selected,
      hintLevel: game.hintLevel,
      message: game.message,
      popup,
      drawCard: game.drawCard,
      lastActionCard: game.lastActionCard,
      solutionPreview: game.solutionPreview,
      gameOver: game.gameOver,
      animating: !!game.animating,
      diceRolling: !!game.diceRolling,
    });

    // Auto-Save Logic
    const saveKey = `rrg_save_${sessionUser?.uid || 'guest'}`;
    if (game.gameOver) {
      localStorage.removeItem(saveKey);
    } else if (!game.animating && !game.diceRolling) {
      try {
        const saveData = {
          currentPlayer: game.currentPlayer,
          players: (game.players || []).map(p => ({
            id: p.id, name: p.name, x: p.x, y: p.y, orient: isValidRrgOrient(p.orient) ? p.orient : [...DEFAULT_RRG_ORIENT], score: p.score, skipTurns: p.skipTurns, extraTurns: p.extraTurns, finished: p.finished, finishOrder: p.finishOrder, color: p.color, ring: p.ring
          })),
          dice: game.dice,
          card: game.card,
          selected: game.selected,
          hintLevel: game.hintLevel,
          finishCount: game.finishCount,
          message: game.message,
          drawCard: game.drawCard,
          lastActionCard: game.lastActionCard,
          solutionPreview: game.solutionPreview
        };
        localStorage.setItem(saveKey, JSON.stringify(saveData));
      } catch (e) {
        console.warn("Failed to auto-save game", e);
      }
    }
  }, [sessionUser?.uid]);

  // Synchronize language changes with in-progress game state
  useEffect(() => {
    const game = gameRef.current;
    if (!game || !game.players || !game.players.length) return;

    // Update players
    game.players.forEach((p, idx) => {
      p.name = lang === 'en' ? `Player ${idx + 1}` : `Pemain ${idx + 1}`;
    });

    if (game.card) {
      const p = game.players[game.currentPlayer] || game.players[0];
      const pName = getPlayerDisplayName(p, lang);
      const dLabel = lang === 'en' ? (game.dice?.label_en || game.dice?.label) : game.dice?.label;
      const cTitle = getRrgCardTitle(game.card, lang);
      game.message = lang === 'en'
        ? `${pName} got ${dLabel}: ${cTitle}. Click destination coordinate on grid.`
        : `${pName} mendapat ${game.dice?.label || ''}: ${cTitle}. Klik koordinat destinasi pada grid.`;
    } else if (!game.gameOver) {
      if (!game.message || game.message.includes('Bukit Kristal') || game.message.includes('Crystal Hill') || game.message.includes('Roll dadu') || game.message.includes('Roll color') || game.message.includes('Misi bermula') || game.message.includes('Mission begins')) {
        game.message = lang === 'en'
          ? 'Roll color dice to draw Transformation Card.'
          : 'Roll dadu warna untuk ambil Kad Transformasi.';
      }
    }

    syncHud(game);
  }, [lang, syncHud]);

  // Save game record when game is over
  useEffect(() => {
    if (hud.gameOver && sessionUser && sessionUser.role !== 'admin') {
      // Find winner (highest score)
      const sortedPlayers = [...hud.players].sort((a, b) => b.score - a.score);
      const winner = sortedPlayers[0];
      if (winner) {
        saveGameRecord(sessionUser, getPlayerDisplayName(winner, lang), winner.score, hud.players.length);
      }
    }
  }, [hud.gameOver, sessionUser, hud.players, lang]);

  const nextActiveIndex = (game, fromIndex) => {
    for (let step = 1; step <= game.players.length * 2; step++) {
      const next = (fromIndex + step) % game.players.length;
      const candidate = game.players[next];
      if (candidate.finished) continue;
      if (candidate.skipTurns > 0) {
        candidate.skipTurns -= 1;
        const cName = getPlayerDisplayName(candidate, lang);
        game.message = lang === 'en'
          ? `${cName} is frozen/skips turn. Remaining skips: ${candidate.skipTurns}.`
          : `${cName} dibekukan/terlepas giliran. Baki skip: ${candidate.skipTurns}.`;
        continue;
      }
      return next;
    }
    return fromIndex;
  };

  const showPopup = useCallback((emoji, title, text) => {
    const game = gameRef.current;
    if (!game) return;
    window.clearTimeout(game.popupTimer);
    game.popup = { emoji, title, text };
    syncHud(game, game.popup);
    game.popupTimer = window.setTimeout(() => {
      game.popup = null;
      syncHud(game, null);
    }, 1700);
  }, [syncHud]);

  const showCardDraw = useCallback((deckKey, card) => {
    const game = gameRef.current;
    if (!game || !card) return;
    window.clearTimeout(game.drawCardTimer);
    game.drawCard = { deckKey, card, token: `${deckKey}-${card.page}-${Date.now()}` };
    syncHud(game);
    game.drawCardTimer = window.setTimeout(() => {
      game.drawCard = null;
      syncHud(game);
    }, 1650);
  }, [syncHud]);

  const centerOnPlayer = useCallback((game, player, instant = false) => {
    if (!player) return;
    if (instant) {
      boardRef.current?.fitBoard(true);
    } else if (player.x !== 0 || player.y !== 0) {
      boardRef.current?.focusPlayer(player, false);
    }
  }, []);

  const centerOnPoints = useCallback((game, points, instant = false) => {
    const visiblePoints = (points || []).filter(point => point && Number.isFinite(point.x) && Number.isFinite(point.y));
    if (!visiblePoints.length) return;
    boardRef.current?.focusPoints(visiblePoints, instant);
  }, []);

  const handleZoomIn = useCallback(() => {
    boardRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    boardRef.current?.zoomOut();
  }, []);

  const handleCenterPlayer = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    const player = game.players[game.currentPlayer] || game.players[0];
    if (player) boardRef.current?.focusPlayer(player, false);
  }, []);

  const handleFitIsland = useCallback(() => {
    boardRef.current?.fitBoard(false);
  }, []);

  const handleRotateBoard = useCallback(() => {
    if (viewMode === '2d') {
      setViewMode('3d');
      return;
    }
    boardRef.current?.rotateBoard(Math.PI / 4);
  }, [viewMode]);

  const handleToggleViewMode = useCallback(() => {
    setViewMode(prev => (prev === '3d' ? '2d' : '3d'));
  }, []);

  const handleToggleDragMode = useCallback(() => {
    setDragMode(prev => (prev === 'orbit' ? 'pan' : 'orbit'));
  }, []);

  const handleSelectCoord = useCallback((coord) => {
    const game = gameRef.current;
    if (!game || !coord || !game.card || game.gameOver || game.animating) return;
    game.selected = { x: clampBoard(coord.x), y: clampBoard(coord.y) };
    game.message = langRef.current === 'en'
      ? `Selected coordinate: (${game.selected.x}, ${game.selected.y}). Press Check Answer.`
      : `Pilihan koordinat: (${game.selected.x}, ${game.selected.y}). Tekan Semak Jawapan.`;
    syncHud(game);
  }, [syncHud]);

  const kickCamera = useCallback((game, strength = 12, duration = 380) => {
    if (!game) return;
    game.cameraKick = { startedAt: performance.now(), strength, duration };
  }, []);

  const buildTravelPath = useCallback((from, to) => {
    const path = [];
    let x = from.x;
    let y = from.y;
    const dx = Math.abs(to.x - x);
    const dy = Math.abs(to.y - y);
    const sx = x < to.x ? 1 : x > to.x ? -1 : 0;
    const sy = y < to.y ? 1 : y > to.y ? -1 : 0;
    let err = dx - dy;

    while (x !== to.x || y !== to.y) {
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
      path.push({ x, y });
    }

    return path.length ? path : [{ x: to.x, y: to.y }];
  }, []);

  const buildAxisTravelPath = useCallback((from, to) => {
    const path = [];
    let x = from.x;
    let y = from.y;
    while (x !== to.x) {
      x += x < to.x ? 1 : -1;
      path.push({ x, y });
    }
    while (y !== to.y) {
      y += y < to.y ? 1 : -1;
      path.push({ x, y });
    }
    return path.length ? path : [{ x: to.x, y: to.y }];
  }, []);

  const getSegmentDuration = useCallback((from, to, totalSegments) => {
    const diagonal = from.x !== to.x && from.y !== to.y;
    const cadenceDrop = Math.min(90, Math.max(0, totalSegments - 4) * 10);
    return Math.max(680, (diagonal ? 980 : 860) - cadenceDrop);
  }, []);

  const getTransformMotionDuration = useCallback((from, destination, card) => {
    const distance = Math.hypot(destination.x - from.x, destination.y - from.y);
    if (card?.type === 'putaran') return Math.min(5200, Math.max(2400, Math.abs(card.angle || 0) * 13 + distance * 170));
    if (card?.type === 'pantulan') return Math.min(4400, Math.max(2200, distance * 310));
    return Math.min(4000, Math.max(2100, distance * 280));
  }, []);

  const getAxisSegmentDuration = useCallback((from, destination) => {
    const distance = Math.hypot(destination.x - from.x, destination.y - from.y);
    return Math.min(1100, Math.max(780, distance * 860));
  }, []);

  const animatePlayerMove = useCallback((game, player, destination, card = null, options = {}) => new Promise((resolve) => {
    const from = { x: player.x, y: player.y };
    const isInPlaceTransform =
      from.x === destination.x &&
      from.y === destination.y &&
      (card?.type === 'pantulan' || card?.type === 'putaran');
    if (from.x === destination.x && from.y === destination.y && !isInPlaceTransform) {
      player.landingPulseAt = performance.now();
      resolve();
      return;
    }
    const startedAt = performance.now();
    const done = () => {
      player.landingPulseAt = performance.now();
      kickCamera(game, 11, 340);
      resolve();
    };
    if (card?.type === 'translasi' || card?.type === 'pantulan' || card?.type === 'putaran') {
      const fromPixel = game.gridToPixel(from.x, from.y);
      const toPixel = game.gridToPixel(destination.x, destination.y);
      if (card.type === 'translasi') {
        const xStep = { x: destination.x, y: from.y };
        const path = buildAxisTravelPath(from, destination);
        const firstTarget = path[0] || destination;
        const firstPixel = game.gridToPixel(firstTarget.x, firstTarget.y);
        player.motion = {
          path,
          segmentIndex: 0,
          card,
          axisStep: true,
          from,
          to: firstTarget,
          destination,
          rawDestination: getRrgRawTransformPoint(from, card),
          previewOnly: !!options.previewOnly,
          returnTo: options.previewOnly ? from : null,
          segmentStartedAt: startedAt,
          segmentDuration: getAxisSegmentDuration(from, firstTarget),
          diagonal: false,
          pixelVector: { x: firstPixel.px - fromPixel.px, y: firstPixel.py - fromPixel.py },
          onDone: done,
        };
        player.motionTilt = 0;
        player.motionStretch = 0;
        player.motionTransformRotation = 0;
        game.animating = true;
        const pName = getPlayerDisplayName(player, lang);
        game.message = options.previewOnly
          ? (lang === 'en'
            ? `${pName} testing choice (${destination.x}, ${destination.y}) grid by grid...`
            : `${pName} menguji pilihan (${destination.x}, ${destination.y}) satu petak demi satu petak...`)
          : (lang === 'en'
            ? `${pName} moving by vector (${card.dx}, ${card.dy}) grid by grid...`
            : `${pName} bergerak ikut vektor (${card.dx}, ${card.dy}) satu petak demi satu petak...`);
        centerOnPoints(game, [from, xStep, destination]);
        syncHud(game);
        return;
      }
      const motion = {
        mode: card.type === 'putaran' ? 'rotation' : 'direct',
        card,
        from,
        to: destination,
        destination,
        rawDestination: getRrgRawTransformPoint(from, card),
        previewOnly: !!options.previewOnly,
        returnTo: options.previewOnly ? from : null,
        startedAt,
        duration: isInPlaceTransform ? 1550 : getTransformMotionDuration(from, destination, card),
        pixelVector: { x: toPixel.px - fromPixel.px, y: toPixel.py - fromPixel.py },
        onDone: done,
      };
      if (card.type === 'putaran') {
        motion.center = { x: card.cx, y: card.cy };
        motion.startAngle = Math.atan2(from.y - card.cy, from.x - card.cx);
        motion.signedAngle = options.previewOnly
          ? getRrgGuessSignedRadians(from, destination, card)
          : getRrgRotationSignedRadians(card);
        motion.radius = Math.hypot(from.x - card.cx, from.y - card.cy);
      }
      player.motion = motion;
      player.motionTilt = 0;
      player.motionStretch = 0;
      player.motionTransformRotation = 0;
      game.animating = true;
      const pName = getPlayerDisplayName(player, lang);
      game.message = options.previewOnly
        ? (lang === 'en'
          ? `${pName} testing choice (${destination.x}, ${destination.y})...`
          : `${pName} menguji pilihan (${destination.x}, ${destination.y})...`)
        : getRrgMovementMessage(player, card, destination, lang);
      centerOnPoints(game, [
        from,
        destination,
        card.type === 'putaran' ? { x: card.cx, y: card.cy } : null,
        card.type === 'pantulan' ? getRrgReflectionFoot(from, card) : null,
      ]);
      syncHud(game);
      return;
    }
    const path = buildTravelPath(from, destination);
    const firstTarget = path[0];
    const fromPixel = game.gridToPixel(from.x, from.y);
    const toPixel = game.gridToPixel(firstTarget.x, firstTarget.y);
    player.motion = {
      path,
      segmentIndex: 0,
      from,
      to: firstTarget,
      destination,
      segmentStartedAt: performance.now(),
      segmentDuration: getSegmentDuration(from, firstTarget, path.length),
      diagonal: from.x !== firstTarget.x && from.y !== firstTarget.y,
      pixelVector: { x: toPixel.px - fromPixel.px, y: toPixel.py - fromPixel.py },
      onDone: done,
    };
    player.motionTilt = 0;
    player.motionStretch = 0;
    player.motionTransformRotation = 0;
    game.animating = true;
    game.message = getRrgMovementMessage(player, card, destination, lang);
    centerOnPoints(game, [from, destination]);
    syncHud(game);
  }), [buildAxisTravelPath, buildTravelPath, getAxisSegmentDuration, getSegmentDuration, getTransformMotionDuration, kickCamera, lang, syncHud]);

  const endTurn = useCallback((game, message) => {
    const endingPlayer = game.players[game.currentPlayer];
    game.card = null;
    game.dice = null;
    game.selected = null;
    game.hintLevel = 0;
    game.message = message || (lang === 'en' ? 'Next turn.' : 'Giliran seterusnya.');
    if (!game.gameOver && endingPlayer?.extraTurns > 0 && !endingPlayer.finished) {
      endingPlayer.extraTurns -= 1;
      const pName = getPlayerDisplayName(endingPlayer, lang);
      game.message += lang === 'en' ? ` ${pName} receives an extra turn.` : ` ${pName} mendapat giliran tambahan.`;
      centerOnPlayer(game, endingPlayer);
      syncHud(game);
      return;
    }
    game.currentPlayer = nextActiveIndex(game, game.currentPlayer);
    centerOnPlayer(game, game.players[game.currentPlayer]);
    setPanelMode('auto');
    syncHud(game);
  }, [lang, syncHud]);

  const rollDice = useCallback(() => {
    const game = gameRef.current;
    if (!game || game.card || game.gameOver) return;
    const player = game.players[game.currentPlayer];
    if (player.finished || game.animating) return;
    setPanelMode('auto');

    const rolls = [
      { key: 'red', ...RRG_DECK_META.red },
      { key: 'green', ...RRG_DECK_META.green },
      { key: 'blue', ...RRG_DECK_META.blue },
    ];

    game.animating = true;
    game.diceRolling = true;
    game.solutionPreview = null;
    window.clearTimeout(game.rollTimer);
    const cadence = [55, 55, 60, 65, 72, 80, 92, 105, 122, 142, 165, 192, 224, 260];
    const runRoll = (index = 0) => {
      game.dice = randomFrom(rolls);
      syncHud(game);
      if (index >= cadence.length - 1) {
        game.dice = randomFrom(rolls);
        game.card = randomFrom(RRG_TRANSFORM_CARDS[game.dice.key]);
        game.selected = null;
        game.hintLevel = 0;
        game.animating = false;
        game.diceRolling = false;
        game.rollTimer = null;
        const pName = getPlayerDisplayName(player, lang);
        const dLabel = lang === 'en' ? (game.dice.label_en || game.dice.label) : game.dice.label;
        const dCardName = lang === 'en' ? (game.dice.cardName_en || game.dice.cardName) : game.dice.cardName;
        const cTitle = getRrgCardTitle(game.card, lang);
        const cText = getRrgCardText(game.card, lang);
        game.message = lang === 'en'
          ? `${pName} got ${dLabel}: ${cTitle}. Click destination coordinate on grid.`
          : `${pName} mendapat ${game.dice.label}: ${game.card.title}. Klik koordinat destinasi pada grid.`;
        showCardDraw(game.dice.deck, game.card);
        showPopup(game.dice.symbol, dCardName, cText);
        syncHud(game);
        return;
      }
      game.rollTimer = window.setTimeout(() => runRoll(index + 1), cadence[index]);
    };

    runRoll();
  }, [lang, showCardDraw, showPopup, syncHud]);

  const buyHint = useCallback(() => {
    const game = gameRef.current;
    if (!game || !game.card || game.gameOver) return;
    const player = game.players[game.currentPlayer];
    if (player.score < HINT_COST || game.hintLevel >= 2) return;
    player.score -= HINT_COST;
    game.hintLevel += 1;
    game.message = getRrgHint(player, game.card, game.hintLevel, lang);
    playRrgSound('correct');
    showPopup('💡', `Hint ${game.hintLevel} (-RM${HINT_COST})`, game.message);
    syncHud(game);
  }, [lang, showPopup, syncHud]);

  const resetGame = useCallback((requestedCount = playerCount) => {
    const game = gameRef.current;
    if (!game) return;
    const nextCount = Number.isFinite(requestedCount) ? Math.max(2, Math.min(6, requestedCount)) : playerCount;
    setPlayerCount(nextCount);
    game.players = makePlayers(nextCount);
    game.currentPlayer = 0;
    game.dice = null;
    game.card = null;
    game.selected = null;
    game.hintLevel = 0;
    game.finishCount = 0;
    game.gameOver = false;
    game.drawCard = null;
    game.lastActionCard = null;
    game.solutionPreview = null;
    game.effects = [];
    game.diceRolling = false;
    game.cameraKick = null;
    window.clearTimeout(game.rollTimer);
    game.rollTimer = null;
    window.clearTimeout(game.drawCardTimer);
    game.message = lang === 'en'
      ? 'Mission begins at Crystal Hill. All players receive RM100.'
      : 'Misi bermula di Bukit Kristal. Semua pemain menerima RM100.';
    centerOnPlayer(game, game.players[0], true);
    showPopup('☢️', lang === 'en' ? 'Mission Begins' : 'Misi Bermula', lang === 'en' ? 'Escape Crystal Hill towards the Safe Zone.' : 'Selamatkan diri dari Bukit Kristal menuju Zon Selamat.');
    syncHud(game);
  }, [lang, makePlayers, playerCount, showPopup, syncHud]);

  const updatePlayerCount = useCallback((event) => {
    const count = Number(event.target.value);
    if (!Number.isFinite(count)) return;
    resetGame(count);
  }, [resetGame]);

  const findPreviousPlayer = useCallback((game) => {
    for (let step = 1; step < game.players.length; step++) {
      const index = (game.currentPlayer - step + game.players.length) % game.players.length;
      if (!game.players[index].finished) return game.players[index];
    }
    return null;
  }, []);

  const findNextTargetPlayer = useCallback((game) => {
    for (let step = 1; step < game.players.length; step++) {
      const index = (game.currentPlayer + step) % game.players.length;
      if (!game.players[index].finished) return game.players[index];
    }
    return null;
  }, []);

  const applyActionCard = useCallback((game, player, actionCard, depth = 0) => {
    const pName = getPlayerDisplayName(player, lang);
    const applyCard = (card, currentDepth) => {
      const effect = card.effect || {};
      const cardText = lang === 'en' ? (card.text_en || card.text) : card.text;
      const notes = [cardText];
      if (effect.score) {
        player.score += effect.score;
        notes.push(`${effect.score > 0 ? '+' : ''}RM${effect.score}.`);
      }
      if (effect.transferFromAll) {
        let total = 0;
        game.players.forEach((other) => {
          if (other.id !== player.id && !other.finished) {
            other.score -= effect.transferFromAll;
            total += effect.transferFromAll;
          }
        });
        player.score += total;
        notes.push(lang === 'en' ? `${pName} receives RM${total} from other players.` : `${pName} menerima RM${total} daripada pemain lain.`);
      }
      if (effect.payAll) {
        let total = 0;
        game.players.forEach((other) => {
          if (other.id !== player.id && !other.finished) {
            other.score -= effect.payAll;
            total += effect.payAll;
          }
        });
        player.score += total;
        notes.push(lang === 'en' ? `${pName} pays RM${total} to other players.` : `${pName} membayar RM${total} kepada pemain lain.`);
      }
      if (effect.transferFromPrevious) {
        const previous = findPreviousPlayer(game);
        if (previous) {
          const prevName = getPlayerDisplayName(previous, lang);
          previous.score -= effect.transferFromPrevious;
          player.score += effect.transferFromPrevious;
          notes.push(lang === 'en' ? `${prevName} gives RM${effect.transferFromPrevious}.` : `${prevName} memberi RM${effect.transferFromPrevious}.`);
        }
      }
      if (effect.freezeOthers) {
        game.players.forEach((other) => {
          if (other.id !== player.id && !other.finished) other.skipTurns += effect.freezeOthers;
        });
        notes.push(lang === 'en' ? 'All other players lose one turn.' : 'Semua pemain lain hilang satu giliran.');
      }
      if (effect.freezeNext) {
        const target = findNextTargetPlayer(game);
        if (target) {
          const targetName = getPlayerDisplayName(target, lang);
          target.skipTurns += effect.freezeNext;
          notes.push(lang === 'en' ? `${targetName} is frozen for one turn.` : `${targetName} dibekukan satu giliran.`);
        }
      }
      if (effect.extraTurn) {
        player.extraTurns += effect.extraTurn;
        notes.push(lang === 'en' ? `${pName} receives ${effect.extraTurn} extra turn(s).` : `${pName} mendapat ${effect.extraTurn} giliran tambahan.`);
      }
      if (effect.skipSelf) {
        player.skipTurns += effect.skipSelf;
        notes.push(lang === 'en' ? `${pName} will lose ${effect.skipSelf} turn(s).` : `${pName} akan hilang ${effect.skipSelf} giliran.`);
      }
      if (effect.resetStart) {
        player.trail.push({ x: player.x, y: player.y, time: performance.now() });
        player.x = 0;
        player.y = 0;
        notes.push(lang === 'en' ? `${pName} returns to Crystal Hill (0, 0).` : `${pName} kembali ke Bukit Kristal (0, 0).`);
      }
      if (effect.rotate360) {
        game.effects.push({ type: 'correct', x: player.x, y: player.y, startedAt: performance.now() });
        notes.push(lang === 'en' ? 'Token rotated 360° and remains at the same coordinates.' : 'Token diputar 360° dan kekal pada koordinat yang sama.');
      }
      if (effect.drawRewardAgain && currentDepth < 1) {
        const nextReward = randomFrom(RRG_REWARD_CARDS.filter(card => !card.effect?.drawRewardAgain));
        showCardDraw(nextReward.deck, nextReward);
        game.lastActionCard = nextReward;
        const prefix = lang === 'en' ? 'Additional reward card: ' : 'Kad ganjaran tambahan: ';
        notes.push(`${prefix}${applyCard(nextReward, currentDepth + 1)}`);
      }
      return notes.join(' ');
    };

    return applyCard(actionCard, depth);
  }, [findNextTargetPlayer, findPreviousPlayer, lang, showCardDraw]);

  const resolveItem = useCallback((game, player, destination) => {
    const item = getRrgItemAt(destination);
    let effectType = 'correct';
    let note = lang === 'en' ? 'No item on this grid intersection.' : 'Tiada item pada persilangan grid ini.';
    if (item?.kind === 'money' || item?.kind === 'diamond' || item?.kind === 'chest') {
      player.score += item.amount;
      effectType = 'coin';
      const itemLabel = lang === 'en' ? (item.label_en || item.label) : item.label;
      note = `${itemLabel}: +RM${item.amount}`;
    }
    if (item?.kind === 'reward') {
      const reward = randomFrom(RRG_REWARD_CARDS);
      showCardDraw(reward.deck, reward);
      game.lastActionCard = reward;
      effectType = 'coin';
      const rTitle = getRrgCardTitle(reward, lang);
      note = `${rTitle}: ${applyActionCard(game, player, reward)}`;
    }
    if (item?.kind === 'penalty') {
      const penalty = randomFrom(RRG_PENALTY_CARDS);
      showCardDraw(penalty.deck, penalty);
      game.lastActionCard = penalty;
      effectType = 'boom';
      const pTitle = getRrgCardTitle(penalty, lang);
      note = `${pTitle}: ${applyActionCard(game, player, penalty)}`;
    }

    if (isRrgSafeZone(destination) && !player.finished) {
      game.finishCount += 1;
      player.finished = true;
      player.finishOrder = game.finishCount;
      const bonus = player.finishOrder === 1 ? 1000 : player.finishOrder === 2 ? 700 : player.finishOrder === 3 ? 400 : 0;
      if (bonus) {
        player.score += bonus;
        note += lang === 'en' ? ` Safe Zone Bonus: +RM${bonus}` : ` Bonus Zon Selamat: +RM${bonus}`;
      }
      if (game.finishCount >= Math.min(3, game.players.length)) game.gameOver = true;
    }

    game.effects.push({ type: effectType, x: destination.x, y: destination.y, startedAt: performance.now() });
    playRrgSound(effectType);
    return { effectType, note };
  }, [applyActionCard, lang, showCardDraw]);

  const submitAnswer = useCallback(async () => {
    const game = gameRef.current;
    if (!game || !game.card || !game.selected || game.gameOver || game.animating) return;
    const player = game.players[game.currentPlayer];
    const pName = getPlayerDisplayName(player, lang);
    const correct = transformRrgPoint(player, game.card);
    const selected = game.selected;
    if (selected.x !== correct.x || selected.y !== correct.y) {
      game.message = lang === 'en'
        ? `${pName} testing choice (${selected.x}, ${selected.y})...`
        : `${pName} menguji pilihan (${selected.x}, ${selected.y})...`;
      syncHud(game);
      await animatePlayerMove(game, player, selected, game.card, { previewOnly: true });
      player.score -= WRONG_COST;
      game.effects.push({ type: 'wrong', x: selected.x, y: selected.y, startedAt: performance.now() });
      kickCamera(game, 8, 260);
      playRrgSound('wrong');
      showPopup('❌', lang === 'en' ? 'Incorrect Answer' : 'Jawapan belum tepat', lang === 'en' ? `${pName} lost RM${WRONG_COST}. Turn ended.` : `${pName} kehilangan RM${WRONG_COST}. Giliran tamat.`);
      game.animating = false;
      endTurn(game, lang === 'en' ? `${pName} chose (${selected.x}, ${selected.y}) but it was incorrect.` : `${pName} memilih (${selected.x}, ${selected.y}) tetapi tidak tepat.`);
      return;
    }

    const destination = { ...correct };
    game.solutionPreview = null;
    player.trail.push({ x: player.x, y: player.y, time: performance.now() });
    await animatePlayerMove(game, player, destination, game.card);
    game.selected = null;
    const { note, effectType } = resolveItem(game, player, destination);
    const emoji = effectType === 'boom' ? '💣' : effectType === 'coin' ? '💰' : '✅';
    showPopup(emoji, lang === 'en' ? 'Correct Answer!' : 'Jawapan Tepat!', note);
    syncHud(game);
    await new Promise((resolve) => window.setTimeout(resolve, 280));
    game.animating = false;
    endTurn(game, lang === 'en' ? `${pName} successfully moved to (${destination.x}, ${destination.y}). ${note}` : `${pName} berjaya bergerak ke (${destination.x}, ${destination.y}). ${note}`);
  }, [animatePlayerMove, endTurn, kickCamera, lang, resolveItem, showPopup, syncHud]);

  useEffect(() => {
    const CELL = 75;
    const gridToPixel = (gx, gy) => ({
      px: (gx - RRG_GRID_MIN) * CELL + CELL / 2,
      py: (RRG_GRID_MAX - gy) * CELL + CELL / 2,
    });

    let savedState = null;
    try {
      const saveKey = `rrg_save_${sessionUser?.uid || 'guest'}`;
      const saved = localStorage.getItem(saveKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.players) && parsed.players.length > 0) {
          const validPlayers = parsed.players.every(
            (p) => p && typeof p.x === 'number' && Number.isFinite(p.x) && typeof p.y === 'number' && Number.isFinite(p.y)
          );
          if (validPlayers) {
            savedState = parsed;
          } else {
            localStorage.removeItem(saveKey);
          }
        }
      }
    } catch (e) {
      console.warn("Failed to load saved game", e);
    }

    const activeLang = langRef.current;
    const initialPlayers = (savedState && Array.isArray(savedState.players) && savedState.players.length > 0)
      ? savedState.players.map((p) => ({
          ...p,
          x: Number.isFinite(p.x) ? p.x : 0,
          y: Number.isFinite(p.y) ? p.y : 0,
          orient: isValidRrgOrient(p.orient) ? p.orient : [...DEFAULT_RRG_ORIENT],
          trail: [],
          motion: null,
          motionLift: 0,
          motionTilt: 0,
          motionStretch: 0,
          motionTransformRotation: 0,
          landingPulseAt: 0,
          drawX: Number.isFinite(p.x) ? p.x : 0,
          drawY: Number.isFinite(p.y) ? p.y : 0,
        }))
      : makePlayers();

    if (savedState?.players?.length && savedState.players.length !== playerCount) {
      setPlayerCount(savedState.players.length);
    }

    const game = {
      gridToPixel,
      currentPlayer: savedState ? (savedState.currentPlayer ?? 0) : 0,
      dice: savedState ? savedState.dice : null,
      card: savedState ? savedState.card : null,
      selected: savedState ? savedState.selected : null,
      hintLevel: savedState ? savedState.hintLevel : 0,
      finishCount: savedState ? savedState.finishCount : 0,
      gameOver: false,
      animating: false,
      message: savedState
        ? savedState.message
        : (activeLang === 'en'
            ? 'Mission begins at Crystal Hill. All players receive RM100.'
            : 'Misi bermula di Bukit Kristal. Semua pemain menerima RM100.'),
      players: initialPlayers,
      drawCard: savedState ? savedState.drawCard : null,
      lastActionCard: savedState ? savedState.lastActionCard : null,
      solutionPreview: savedState ? savedState.solutionPreview : null,
      effects: [],
      cameraKick: null,
      hoverCoord: null,
      diceRolling: false,
      rollTimer: null,
      time: 0,
    };

    gameRef.current = game;
    syncHud(game);

    return () => {
      window.clearTimeout(game.popupTimer);
      window.clearTimeout(game.drawCardTimer);
      window.clearTimeout(game.rollTimer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetTrigger, sessionUser?.uid]);

  const boardHelpers = useMemo(() => ({
    clampBoard,
    getPlayerDisplayName,
    getPlayerObjectPolygon,
    getTransformedPolygon,
    applyCardToRrgOrient,
    getRrgRawTransformPoint,
    getRrgReflectionGuideSegment,
    getRrgReflectionFoot,
    getRrgReflectionLineLabel,
    getRrgRotationSignedRadians,
    getRrgGuessSignedRadians,
    transformRrgPoint,
    getAxisSegmentDuration,
    getSegmentDuration,
  }), [getAxisSegmentDuration, getSegmentDuration]);

  const handleRestartGame = () => {
    const confirmText = lang === 'en'
      ? "Are you sure you want to restart the game? All ongoing game data will be cleared."
      : "Adakah anda pasti mahu memulakan semula permainan? Semua data yang belum tamat akan dipadam.";
    if (window.confirm(confirmText)) {
      const saveKey = `rrg_save_${sessionUser?.uid || 'guest'}`;
      localStorage.removeItem(saveKey);
      localStorage.removeItem('rrg_save');
      setResetTrigger(prev => prev + 1);
    }
  };

  const activePlayer = hud.players[hud.currentPlayer];
  const activePlayerDisplayName = getPlayerDisplayName(activePlayer, lang);
  const diceLabel = hud.diceRolling
    ? (lang === 'en' ? `${hud.dice?.symbol || '🎲'} Choosing color...` : `${hud.dice?.symbol || '🎲'} Memilih warna...`)
    : hud.dice
    ? `${hud.dice.symbol} ${lang === 'en' ? (hud.dice.label_en || hud.dice.label) : hud.dice.label}`
    : (lang === 'en' ? 'Not rolled' : 'Belum roll');

  return (
    <div className="rrg-game-wrapper w-full">
      <div className="rrg-canvas-game rrg-tabletop-theme">
      <RRGTabletopBoard
        ref={boardRef}
        gameRef={gameRef}
        miniMapRef={miniMapRef}
        lang={lang}
        items={RRG_ITEMS}
        viewMode={viewMode}
        dragMode={dragMode}
        resetTrigger={resetTrigger}
        helpers={boardHelpers}
        onSelectCoord={handleSelectCoord}
        onKeyboardSubmit={submitAnswer}
      />
      <div className="rrg-game-hud">
        <div className="rrg-hud-left">
          <div className="rrg-title-bar">🏝️ RRG — {lang === 'en' ? 'DREAM ISLAND' : 'PULAU IDAMAN'}</div>
          <button onClick={handleRestartGame} className="rrg-restart-btn">
            <RefreshCw className="w-3 h-3" /> {lang === 'en' ? 'Restart' : 'Mula Semula'}
          </button>
        </div>
        <div className="rrg-hud-right">
          <div className="rrg-hud-panel"><span>{lang === 'en' ? 'Current Turn' : 'Giliran Semasa'}</span><b>{activePlayerDisplayName || (lang === 'en' ? 'Player 1' : 'Pemain 1')}</b></div>
          <label className="rrg-hud-panel rrg-player-hud-control">
            <span>{lang === 'en' ? 'Players' : 'Bil. Pemain'}</span>
            <select value={playerCount} onChange={updatePlayerCount} disabled={hud.animating} aria-label={lang === 'en' ? 'Number of players' : 'Bilangan pemain'}>
              {[2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count} {lang === 'en' ? 'Players' : 'Pemain'}</option>)}
            </select>
          </label>
          <div className="rrg-hud-panel"><span>{lang === 'en' ? 'Cash' : 'Wang'}</span><b>RM{activePlayer?.score ?? 0}</b></div>
          <div className="rrg-hud-panel"><span>{lang === 'en' ? 'Position' : 'Posisi'}</span><b>({activePlayer?.x ?? 0}, {activePlayer?.y ?? 0})</b></div>
        </div>
      </div>
      <div className={`rrg-turn-indicator ${hud.animating ? 'animating' : ''}`}>
        {hud.players.map((player, index) => <span key={player.id} className={`rrg-turn-dot ${hud.currentPlayer === index ? 'active' : ''}`} style={{ background: player.finished ? '#22c55e' : player.color, color: player.color }} />)}
        <b>{hud.gameOver ? (lang === 'en' ? 'Game Over' : 'Game tamat') : `${activePlayerDisplayName || (lang === 'en' ? 'Player' : 'Pemain')} ${lang === 'en' ? 'is playing' : 'sedang bermain'}`}</b>
      </div>
      <div className="rrg-zoom-toolbar" aria-label={lang === 'en' ? 'Tabletop Camera Controls' : 'Kawalan Kamera Papan'}>
        <button
          type="button"
          className={viewMode === '3d' ? 'active-mode' : ''}
          onClick={handleToggleViewMode}
          title={viewMode === '3d'
            ? (lang === 'en' ? 'Switch to 2D Top-Down Grid' : 'Tukar ke Paparan Atas 2D')
            : (lang === 'en' ? 'Switch to 3D Tabletop View' : 'Tukar ke Paparan Meja 3D')}
        >
          <span className="rrg-tool-text">{viewMode === '3d' ? '3D' : '2D'}</span>
        </button>
        {viewMode === '3d' && (
          <button
            type="button"
            className={dragMode === 'pan' ? 'active-mode' : ''}
            onClick={handleToggleDragMode}
            title={dragMode === 'orbit'
              ? (lang === 'en' ? 'Drag mode: Orbit 3D (Click to switch to Pan)' : 'Mod seret: Putar 3D (Klik untuk tukar Gerak)')
              : (lang === 'en' ? 'Drag mode: Pan Board (Click to switch to Orbit)' : 'Mod seret: Gerak Papan (Klik untuk tukar Putar)')}
          >
            {dragMode === 'orbit' ? '🔄' : '✋'}
          </button>
        )}
        <button
          type="button"
          onClick={handleRotateBoard}
          title={lang === 'en' ? 'Rotate Tabletop 45°' : 'Putar Papan 45°'}
        >
          ↻
        </button>
        <span className="rrg-toolbar-divider" />
        <button type="button" onClick={handleZoomIn} title={lang === 'en' ? 'Zoom In' : 'Zum Masuk'}>➕</button>
        <button type="button" onClick={handleZoomOut} title={lang === 'en' ? 'Zoom Out' : 'Zum Keluar'}>➖</button>
        <button type="button" onClick={handleCenterPlayer} title={lang === 'en' ? 'Focus Current Player' : 'Fokus Pemain Semasa'}>🎯</button>
        <button type="button" onClick={handleFitIsland} title={lang === 'en' ? 'Reset Tabletop Board View' : 'Lihat Seluruh Papan Meja'}>🏝️</button>
      </div>

      {/* Pill Misi Ringkas untuk Mobile (Tidak mengganggu layar pulau) */}
      <div className="rrg-mobile-mission-pill lg:hidden">
        {hud.card ? (
          <button
            type="button"
            onClick={() => {
              document.getElementById('rrg-mobile-details-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 px-3 py-1 bg-slate-900/90 border border-blue-400/50 rounded-full text-xs text-white shadow-lg backdrop-blur-sm active:scale-95 transition"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-extrabold text-amber-300">{getRrgCardTitle(hud.card, lang)}</span>
            <span className="text-[10px] text-blue-200 underline font-semibold ml-1">{lang === 'en' ? 'View Card ▼' : 'Lihat Kad ▼'}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900/80 border border-white/10 rounded-full text-xs text-slate-300 backdrop-blur-sm">
            <span>🎲</span>
            <span>{lang === 'en' ? 'Roll color dice to draw card' : 'Roll dadu warna untuk cabut kad'}</span>
          </div>
        )}
      </div>

      {(() => {
        const hasMission = !!(hud.card || hud.diceRolling);
        const isExpanded = panelMode === 'open' || (panelMode === 'auto' && hasMission);
        const isMinimized = panelMode === 'min';
        const activePoly = getPlayerObjectPolygon(activePlayer, hud.currentPlayer, lang);
        const targetPoly = getTransformedPolygon(activePoly, hud.card, lang);
        const previewPoly = hud.selected && hud.card ? getSelectedPreviewPolygon(activePoly, hud.selected, hud.card) : null;
        const deckTone = hud.card?.type === 'translasi'
          ? 'tone-red'
          : hud.card?.type === 'pantulan'
          ? 'tone-green'
          : hud.card?.type === 'putaran'
          ? 'tone-blue'
          : 'tone-gold';

        return (
          <div className={`rrg-card-panel rrg-glass-hud hidden lg:block ${isExpanded ? 'is-expanded' : isMinimized ? 'is-min' : 'is-compact'}`}>
            {/* Compact Header Bar */}
            <div className="rrg-gh-header">
              <div className="rrg-gh-header-left">
                <span
                  className="rrg-gh-player-dot"
                  style={{ background: activePlayer?.finished ? '#22c55e' : (activePlayer?.color || '#ef4444') }}
                />
                {hasMission ? (
                  <span className={`rrg-gh-pill ${deckTone} ${hud.diceRolling ? 'rolling' : ''}`}>
                    {hud.diceRolling
                      ? (lang === 'en' ? '🎲 Rolling...' : '🎲 Memilih...')
                      : (hud.card ? getRrgCardTitle(hud.card, lang) : diceLabel)}
                  </span>
                ) : (
                  <span className="rrg-gh-pill tone-idle">
                    🎲 {lang === 'en' ? 'Ready to Roll' : 'Sedia Roll'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPanelMode(isExpanded ? 'min' : 'open')}
                className="rrg-gh-toggle"
                title={isExpanded ? (lang === 'en' ? 'Minimize panel' : 'Kecilkan panel') : (lang === 'en' ? 'Expand details' : 'Buka perincian')}
              >
                {isExpanded ? (lang === 'en' ? 'Hide ▲' : 'Tutup ▲') : (lang === 'en' ? 'Info ▼' : 'Buka ▼')}
              </button>
            </div>

            {/* Auto-Compact Standby View (idle between turns — keeps 3D board wide open!) */}
            {!isExpanded && !isMinimized && activePoly && (
              <div className="rrg-gh-compact-body">
                <div className="rrg-gh-shape-row">
                  <span className="rrg-gh-shape-tag">⬜ {activePoly.name}</span>
                  <div className="rrg-gh-chip-row">
                    {activePoly.vertices.map((v) => (
                      <span key={v.label} className="rrg-gh-chip">{v.label}({v.x},{v.y})</span>
                    ))}
                  </div>
                </div>
                {hud.lastActionCard && (
                  <button
                    type="button"
                    className="rrg-gh-last-pill"
                    onClick={() => setZoomedCard(hud.lastActionCard)}
                  >
                    <span>🃏 {lang === 'en' ? 'Last card:' : 'Kad akhir:'} <b>{getRrgCardTitle(hud.lastActionCard, lang)}</b></span>
                    <span className="rrg-gh-last-arrow">↗</span>
                  </button>
                )}
              </div>
            )}

            {/* Expanded Active Mission View (or manually expanded details) */}
            {isExpanded && (
              <div className="rrg-gh-expanded-body">
                {hud.card ? (
                  <div className="rrg-gh-mission-row">
                    <div
                      className="rrg-gh-mini-card"
                      onClick={() => setZoomedCard(hud.card)}
                      title={lang === 'en' ? 'Click card to enlarge' : 'Klik kad untuk besarkan'}
                    >
                      <RRGCardVisual card={hud.card} lang={lang} className="rrg-gh-card-img" />
                      <span className="rrg-gh-zoom-badge">🔍</span>
                    </div>
                    <div className="rrg-gh-mission-copy">
                      <div className="rrg-gh-mission-title">{getRrgCardTitle(hud.card, lang)}</div>
                      <p className="rrg-gh-mission-desc">{getRrgCardText(hud.card, lang)}</p>
                    </div>
                  </div>
                ) : (
                  <div className="rrg-gh-idle-note">
                    <div className="rrg-gh-mission-title">
                      {hud.diceRolling
                        ? (lang === 'en' ? 'Choosing transformation...' : 'Memilih kad transformasi...')
                        : (lang === 'en' ? 'Roll color dice to start turn' : 'Tekan Roll Warna untuk mula')}
                    </div>
                    {hud.message && !hud.diceRolling && (
                      <p className="rrg-gh-mission-desc">{hud.message}</p>
                    )}
                  </div>
                )}

                {activePoly && (
                  <div className="rrg-gh-coords-box">
                    <div className="rrg-gh-coords-head">
                      <span>⬜ {lang === 'en' ? 'Object' : 'Objek'}: <b>{activePoly.name}</b></span>
                    </div>
                    <div className="rrg-gh-chip-row">
                      {activePoly.vertices.map((v) => (
                        <span key={v.label} className="rrg-gh-chip">{v.label}({v.x},{v.y})</span>
                      ))}
                    </div>

                    {!hud.solutionPreview && previewPoly && (
                      <div className="rrg-gh-sub-section">
                        <div className="rrg-gh-coords-head is-blue">
                          <span>🟦 {lang === 'en' ? 'Image Preview' : 'Imej Biru'}</span>
                          <span className="rrg-gh-ready-tag">✓ {lang === 'en' ? 'Press Check' : 'Tekan Semak'}</span>
                        </div>
                        <div className="rrg-gh-chip-row">
                          {previewPoly.vertices.map((v) => (
                            <span key={v.label} className="rrg-gh-chip is-blue">{v.label}({v.x},{v.y})</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {!hud.solutionPreview && hud.card && !hud.selected && (
                      <div className="rrg-gh-guide-line">
                        👆 {lang === 'en' ? "Click grid to place blue Image A'" : "Klik grid untuk letakkan Imej biru A'"}
                      </div>
                    )}

                    {hud.solutionPreview && targetPoly && (
                      <div className="rrg-gh-sub-section">
                        <div className="rrg-gh-coords-head is-gold">
                          <span>✨ {lang === 'en' ? 'Solution Mapping' : 'Penyelesaian Imej'}</span>
                        </div>
                        <div className="rrg-gh-solution-list">
                          {activePoly.vertices.map((v, i) => {
                            const tv = targetPoly.vertices[i];
                            return (
                              <div key={v.label} className="rrg-gh-sol-row">
                                <span>{v.label}({v.x},{v.y})</span>
                                <span className="rrg-gh-sol-arrow">➔</span>
                                <b>{tv.label}({tv.x},{tv.y})</b>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {hud.hintLevel > 0 && (
                  <div className="rrg-gh-hint-bar">💡 Hint {hud.hintLevel}: {hud.message}</div>
                )}

                {!hud.card && hud.lastActionCard && (
                  <button
                    type="button"
                    className="rrg-gh-last-pill"
                    onClick={() => setZoomedCard(hud.lastActionCard)}
                  >
                    <span>🃏 {lang === 'en' ? 'Last card:' : 'Kad akhir:'} <b>{getRrgCardTitle(hud.lastActionCard, lang)}</b></span>
                    <span className="rrg-gh-last-arrow">↗</span>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })()}
      <div className="rrg-deck-rack hidden lg:flex" aria-label={lang === 'en' ? 'RRGs Card Decks' : 'Deck kad RRGs'}>
        {[
          { deck: 'merah', label: lang === 'en' ? 'Translation' : 'Translasi' },
          { deck: 'hijau', label: lang === 'en' ? 'Reflection' : 'Pantulan' },
          { deck: 'biru', label: lang === 'en' ? 'Rotation' : 'Putaran' },
          { deck: 'kuning', label: lang === 'en' ? 'Reward' : 'Ganjaran' },
          { deck: 'hitam', label: lang === 'en' ? 'Penalty' : 'Denda' },
        ].map(item => (
          <div key={item.deck} className={`rrg-deck-stack rrg-deck-${item.deck}`}>
            <img src={RRG_CARD_IMAGE(item.deck, 1)} alt={`Deck ${item.label}`} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
      {hud.drawCard && (
        <div key={hud.drawCard.token} className={`rrg-card-flight rrg-deck-${hud.drawCard.deckKey}`}>
          <RRGCardVisual card={hud.drawCard.card} lang={lang} />
        </div>
      )}
      <div className="rrg-dice-panel rrg-transform-actions">
        <button type="button" className={hud.diceRolling ? 'roll-active' : ''} onClick={rollDice} disabled={!!hud.card || hud.gameOver || hud.animating}>🎲 {lang === 'en' ? 'Roll Color' : 'Roll Warna'}</button>
        <button type="button" onClick={buyHint} disabled={!hud.card || hud.hintLevel >= 2 || hud.gameOver || hud.animating || (activePlayer?.score ?? 0) < HINT_COST}>💡 Hint RM{HINT_COST}</button>
        <button type="button" onClick={submitAnswer} disabled={!hud.card || !hud.selected || hud.gameOver || hud.animating}>✅ {lang === 'en' ? 'Check' : 'Semak'}</button>
        <button type="button" onClick={() => resetGame()} disabled={hud.animating}>↻ Reset</button>
      </div>
      <div className="rrg-minimap"><canvas ref={miniMapRef} width="140" height="140" /></div>
      <div className="rrg-controls-hint">
        {isTouchDevice ? (
          <>
            <span><kbd>👆 Sentuh</kbd> {lang === 'en' ? 'Select coord' : 'Pilih koordinat'}</span>
            <span><kbd>🔄 Seret</kbd> {lang === 'en' ? 'Orbit / Pan 3D' : 'Putar / Gerak 3D'}</span>
            <span><kbd>🤏 Cubit</kbd> {lang === 'en' ? 'Pinch zoom' : 'Cubit zum'}</span>
          </>
        ) : (
          <>
            <span><kbd>Click</kbd> {lang === 'en' ? 'Select coord' : 'Pilih koordinat'}</span>
            <span><kbd>Drag</kbd> {dragMode === 'orbit' && viewMode === '3d' ? (lang === 'en' ? 'Orbit 3D' : 'Putar 3D') : (lang === 'en' ? 'Pan' : 'Gerak')}</span>
            <span><kbd>Right-Drag</kbd> {dragMode === 'orbit' && viewMode === '3d' ? (lang === 'en' ? 'Pan' : 'Gerak') : (lang === 'en' ? 'Orbit' : 'Putar')}</span>
            <span><kbd>Scroll</kbd> Zoom</span>
            <span><kbd>WASD</kbd> {lang === 'en' ? 'Nudge' : 'Laras'}</span>
            <span><kbd>Enter</kbd> {lang === 'en' ? 'Check' : 'Semak'}</span>
          </>
        )}
      </div>
      {hud.popup && (
        <div className="rrg-message-popup show">
          <div className="rrg-popup-emoji">{hud.popup.emoji}</div>
          <h3>{hud.popup.title}</h3>
          <p>{hud.popup.text}</p>
        </div>
      )}
      {zoomedCard && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setZoomedCard(null)}>
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-white flex flex-col items-center" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-xl font-bold p-1 rounded-lg bg-slate-800"
              onClick={() => setZoomedCard(null)}
              aria-label="Close"
            >
              ✕
            </button>
            <h3 className="text-lg font-black text-amber-400 mb-3 tracking-wide">
              {getRrgCardTitle(zoomedCard, lang)}
            </h3>
            <div className="w-[180px] my-2">
              <RRGCardVisual card={zoomedCard} lang={lang} className="w-full" />
            </div>
            <div className="mt-4 p-3.5 rounded-xl bg-slate-800/90 border border-slate-700 w-full text-center">
              <p className="text-sm font-semibold text-blue-200 mb-1.5">
                {getRrgCardText(zoomedCard, lang)}
              </p>
              <p className="text-xs text-slate-400">
                {lang === 'en'
                  ? 'Identify the transformation rule and select your target coordinate on the grid.'
                  : 'Kenal pasti peraturan transformasi dan klik koordinat sasaran pada grid.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setZoomedCard(null)}
              className="mt-4 px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 font-bold text-sm text-white shadow-lg transition"
            >
              {lang === 'en' ? 'Got It' : 'Faham'}
            </button>
          </div>
        </div>
      )}
      </div>

      {/* SEKSYEN KAD & MAKLUMAT MOBILE (Boleh skrol ke bawah pada telefon tanpa mengganggu pulau) */}
      <div id="rrg-mobile-details-section" className="lg:hidden mt-3 space-y-3 px-1">
        {/* Bar Navigasi Pantas Mobile */}
        <div className="flex items-center justify-between bg-slate-900/95 text-white px-3.5 py-2.5 rounded-xl border border-slate-700 shadow-md backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <span className="text-base">🎴</span>
            <div>
              <h4 className="text-xs font-black text-amber-300 uppercase tracking-wide leading-tight">
                {lang === 'en' ? 'Mission Card & Game Details' : 'Kad Misi & Maklumat Permainan'}
              </h4>
              <p className="text-[10px] text-slate-400">
                {lang === 'en' ? 'Card details & decks' : 'Maklumat kad transformasi & deck'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-1 text-[11px] font-bold bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg shadow transition"
          >
            <span>▲ {lang === 'en' ? 'Back to Map' : 'Kembali ke Peta'}</span>
          </button>
        </div>

        {/* Kad Transformasi Penuh (Sama seperti paparan desktop) */}
        <div className="bg-slate-900/95 text-white p-4 rounded-xl border border-blue-500/30 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-2.5">
            <div className="text-xs uppercase tracking-wider font-extrabold text-blue-300">
              {lang === 'en' ? 'Transformation Card' : 'Kad Transformasi'}
            </div>
            <div className={`rrg-card-dice ${hud.diceRolling ? 'rolling' : ''}`}>{diceLabel}</div>
          </div>

          <div className="mt-3">
            <h3 className="text-base font-extrabold text-white">
              {hud.card ? getRrgCardTitle(hud.card, lang) : (lang === 'en' ? 'Roll color dice to draw card' : 'Roll dadu warna untuk cabut kad')}
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {hud.card ? getRrgCardText(hud.card, lang) : hud.message}
            </p>

            {hud.card && (
              <div className="mt-3 flex flex-col items-center">
                <RRGCardVisual
                  card={hud.card}
                  lang={lang}
                  className="rrg-current-card-img"
                  onClick={() => setZoomedCard(hud.card)}
                />
                <button
                  type="button"
                  onClick={() => setZoomedCard(hud.card)}
                  className="mt-1 text-xs text-blue-300 hover:text-white underline font-semibold flex items-center gap-1"
                >
                  🔍 {lang === 'en' ? 'Click card to enlarge' : 'Klik kad untuk besarkan'}
                </button>
              </div>
            )}

            {/* Poligon / Penanda 2D */}
            {(() => {
              const activePoly = getPlayerObjectPolygon(activePlayer, hud.currentPlayer, lang);
              const targetPoly = getTransformedPolygon(activePoly, hud.card, lang);
              const previewPoly = hud.selected && hud.card ? getSelectedPreviewPolygon(activePoly, hud.selected, hud.card) : null;
              if (!activePoly) return null;
              return (
                <div className="mt-3 p-3 rounded-lg bg-slate-950/80 border border-blue-400/40 text-xs">
                  <p className="font-extrabold text-blue-300 uppercase tracking-wide text-[11px]">
                    ⬜ {lang === 'en' ? 'Object Piece' : 'Objek (Putih)'}: <span className="text-white font-bold">{activePoly.name}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {activePoly.vertices.map(v => (
                      <span key={v.label} className="px-2 py-1 rounded bg-slate-800 text-blue-200 text-xs font-mono font-bold border border-slate-700">
                        {v.label}({v.x},{v.y})
                      </span>
                    ))}
                  </div>
                  {!hud.solutionPreview && previewPoly && (
                    <div className="mt-2.5 pt-2 border-t border-slate-700/80">
                      <p className="font-extrabold text-sky-300 uppercase tracking-wide text-[11px]">
                        🟦 {lang === 'en' ? 'Image Preview (Blue)' : 'Imej Preview (Biru)'}:
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {previewPoly.vertices.map(v => (
                          <span key={v.label} className="px-2 py-1 rounded bg-blue-950/90 text-sky-200 text-xs font-mono font-bold border border-sky-500/40">
                            {v.label}({v.x},{v.y})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {hud.solutionPreview && targetPoly && (
                    <div className="mt-3 pt-2.5 border-t border-slate-700/80">
                      <p className="font-extrabold text-amber-300 uppercase tracking-wide text-[11px]">
                        {lang === 'en' ? 'Transformed Image (Solution):' : 'Imej Transformasi (Penyelesaian):'}
                      </p>
                      <div className="space-y-1 mt-2 max-h-36 overflow-y-auto pr-1">
                        {activePoly.vertices.map((v, i) => {
                          const tv = targetPoly.vertices[i];
                          return (
                            <div key={v.label} className="flex items-center justify-between font-mono text-xs bg-slate-800/90 px-2 py-1 rounded border border-slate-700">
                              <span className="text-slate-300">{v.label}({v.x},{v.y})</span>
                              <span className="text-amber-400 font-bold">➔</span>
                              <span className="text-blue-300 font-bold">{tv.label}({tv.x},{tv.y})</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {!hud.solutionPreview && hud.card && (
                    <div className="mt-2.5 pt-2 border-t border-slate-700/80 text-xs text-slate-300">
                      {hud.selected ? (
                        <p className="text-emerald-400 font-bold">
                          📍 {lang === 'en' ? 'Target A\' selected at' : 'Sasaran A\' dipilih pada'} ({hud.selected.x}, {hud.selected.y}). {lang === 'en' ? 'Press Check Answer.' : 'Tekan Semak.'}
                        </p>
                      ) : (
                        <p className="text-amber-300/90">
                          👆 {lang === 'en' ? 'Click on Cartesian grid above to place Image A\', then check answer.' : 'Klik pada satah Cartes di atas untuk letakkan Imej A\', kemudian tekan Semak.'}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {!hud.card && hud.lastActionCard && (
              <div className="mt-3 p-2.5 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-between cursor-pointer" onClick={() => setZoomedCard(hud.lastActionCard)}>
                <span className="text-xs text-slate-300">{lang === 'en' ? 'Last item card:' : 'Kad item terakhir:'}</span>
                <RRGCardVisual card={hud.lastActionCard} lang={lang} isThumbnail />
              </div>
            )}
            {hud.selected && <div className="mt-2 text-xs font-bold text-cyan-300 bg-cyan-950/60 p-2 rounded border border-cyan-800">{lang === 'en' ? 'Selection' : 'Pilihan'}: ({hud.selected.x}, {hud.selected.y})</div>}
            {hud.hintLevel > 0 && <div className="mt-2 text-xs font-bold text-amber-300 bg-amber-950/60 p-2 rounded border border-amber-800">Hint {hud.hintLevel}: {hud.message}</div>}
          </div>
        </div>

        {/* Deck Kad RRGs (Dipaparkan cantik secara mendatar) */}
        <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-800 text-white">
          <div className="text-xs font-extrabold uppercase tracking-wide text-slate-300 mb-2.5 flex items-center gap-1.5">
            <span>📚</span> {lang === 'en' ? 'Card Decks' : 'Deck Kad RRGs'}
          </div>
          <div className="grid grid-cols-5 gap-2 overflow-x-auto pb-1">
            {[
              { deck: 'merah', label: lang === 'en' ? 'Translation' : 'Translasi' },
              { deck: 'hijau', label: lang === 'en' ? 'Reflection' : 'Pantulan' },
              { deck: 'biru', label: lang === 'en' ? 'Rotation' : 'Putaran' },
              { deck: 'kuning', label: lang === 'en' ? 'Reward' : 'Ganjaran' },
              { deck: 'hitam', label: lang === 'en' ? 'Penalty' : 'Denda' },
            ].map(item => (
              <div key={item.deck} className={`rrg-deck-stack rrg-deck-${item.deck} flex flex-col items-center text-center`}>
                <img src={RRG_CARD_IMAGE(item.deck, 1)} alt={`Deck ${item.label}`} className="w-12 h-16 object-contain rounded-md shadow-md" />
                <span className="text-[10px] font-bold mt-1 text-slate-200 block truncate w-full">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Panduan Kawalan Skrin Sentuh */}
        <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 text-white text-xs space-y-1.5">
          <p className="font-extrabold text-blue-300 text-xs">🎮 {lang === 'en' ? 'Touch Controls' : 'Kawalan Sentuhan'}:</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-slate-300 text-[11px]">
            <div>👆 <b>{lang === 'en' ? '1 Finger Tap' : '1 Jari Sentuh'}</b>: {lang === 'en' ? 'Select coordinate' : 'Pilih koordinat'}</div>
            <div>✋ <b>{lang === 'en' ? '1 Finger Drag' : '1 Jari Seret'}</b>: {lang === 'en' ? 'Pan island map' : 'Gerak peta pulau'}</div>
            <div>🤏 <b>{lang === 'en' ? '2 Fingers Pinch' : '2 Jari Cubit'}</b>: {lang === 'en' ? 'Zoom in / out' : 'Zum masuk / keluar'}</div>
          </div>
        </div>

        {/* Butang Navigasi Balik ke Atas */}
        <div className="pt-1 pb-4 flex justify-center">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg transition"
          >
            <span>▲ {lang === 'en' ? 'Back to Island Map' : 'Kembali ke Peta Pulau'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const USERS_STORAGE_KEY = 'fyp_math_registered_users';

const readStoredUsers = () => {
  try {
    return JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
};

const saveStoredUsers = (users) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

const normalizeEmail = (email) => email.trim().toLowerCase();

const getFirebaseAuthMessage = (error, lang = 'en') => {
  const code = error?.code || '';
  if (lang === 'en') {
    if (code === 'auth/email-already-in-use') return 'This email is already registered. Please sign in or use another email.';
    if (code === 'auth/invalid-email') return 'Invalid email address format.';
    if (code === 'auth/weak-password') return 'Password is too weak. Please use at least 6 characters.';
    if (code === 'auth/operation-not-allowed') return 'Email/Password sign-in is not enabled in Firebase Authentication.';
    if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') return 'Incorrect email or password.';
    if (code === 'auth/network-request-failed') return 'Network connection failed. Please check your internet connection.';
    if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait a moment before trying again.';
    if (code === 'auth/unauthorized-domain') return 'Domain is not authorized in Firebase Authentication settings.';
    if (code === 'permission-denied') return 'Firestore access denied. Check your Firestore Database security rules.';
    if (code === 'failed-precondition') return 'Firestore Database is not ready. Please initialize database in Firebase Console.';
    if (code === 'unavailable' || code === 'deadline-exceeded') return 'Firestore/Firebase service temporarily unavailable. Please try again.';
    return 'Firebase error: ' + (code || 'unknown') + '. ' + (error?.message || 'Check Authentication and Firestore.');
  }

  if (code === 'auth/email-already-in-use') return 'Emel ini sudah didaftarkan dalam Firebase. Sila login atau guna emel lain.';
  if (code === 'auth/invalid-email') return 'Format emel tidak sah.';
  if (code === 'auth/weak-password') return 'Kata laluan terlalu lemah. Guna sekurang-kurangnya 6 aksara.';
  if (code === 'auth/operation-not-allowed') return 'Email/Password belum di-enable di Firebase Authentication. Enable dan klik Save dahulu.';
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') return 'Emel atau kata laluan tidak betul.';
  if (code === 'auth/network-request-failed') return 'Sambungan internet/Firebase gagal. Cuba semula.';
  if (code === 'auth/too-many-requests') return 'Terlalu banyak percubaan. Tunggu sekejap sebelum cuba lagi.';
  if (code === 'auth/unauthorized-domain') return 'Domain website belum authorized dalam Firebase Authentication settings.';
  if (code === 'permission-denied') return 'Firestore menolak akses. Pergi ke Firebase Console > Firestore Database > Rules, tukar kepada "allow read, write: if true;" dan tekan Publish.';
  if (code === 'failed-precondition') return 'Firestore Database belum siap. Pergi Firestore Database dan klik Create database.';
  if (code === 'unavailable' || code === 'deadline-exceeded') return 'Firestore/Firebase lambat atau tidak dapat dicapai. Cuba semula sebentar lagi.';
  return 'Firebase error: ' + (code || 'unknown') + '. ' + (error?.message || 'Semak Authentication dan Firestore.');
};

const LoginPage = ({ onLogin, lang = 'en', onLangChange }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [loginData, setLoginData] = useState(() => ({ email: localStorage.getItem('rrg_remembered_email') || '', password: '' }));
  const [registerData, setRegisterData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [rememberLogin, setRememberLogin] = useState(() => Boolean(localStorage.getItem('rrg_remembered_email')));
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getDisplayName = (email) => {
    const prefix = email.split('@')[0] || (lang === 'en' ? 'Student' : 'Pelajar');
    return prefix.charAt(0).toUpperCase() + prefix.slice(1);
  };

  const updateRememberedEmail = (email) => {
    if (rememberLogin) localStorage.setItem('rrg_remembered_email', email);
    else localStorage.removeItem('rrg_remembered_email');
  };

  const handleLocalLogin = (email, password) => {
    const users = readStoredUsers();
    const user = users.find((item) => item.email === email && item.password === password);

    if (!user) {
      setError(lang === 'en' ? 'Incorrect email or password. If you do not have an account, please register first.' : 'Emel atau kata laluan tidak betul. Jika belum ada akaun, sila daftar dahulu.');
      return;
    }

    saveStoredUsers(users.map((item) => item.email === email ? { ...item, lastLoginAt: new Date().toISOString() } : item));
    updateRememberedEmail(email);
    onLogin({ name: user.name || getDisplayName(email), email: user.email, role: 'Pelajar', database: 'localStorage' });
  };

  const handleFirebaseLogin = async (email, password) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await credential.user.reload();

    const profileRef = doc(db, 'users', credential.user.uid);
    const profileSnap = await getDoc(profileRef);
    const profile = profileSnap.exists() ? profileSnap.data() : {};
    const name = profile.name || credential.user.displayName || getDisplayName(email);
    
    const isAdminEmail = email.toLowerCase() === 'zaimshahbudin@gmail.com' || email.toLowerCase() === 'ahmadzaim2021@gmail.com' || profile.role === 'admin';
    const role = isAdminEmail ? 'admin' : (profile.role || 'Pelajar');
    // Pengesahan admin & pengesahan emel dinyahaktifkan buat masa ini (semua pengguna boleh terus log masuk)
    const isApproved = true;

    await setDoc(profileRef, {
      name,
      email,
      role,
      isApproved,
      emailVerified: true,
      lastLoginAt: serverTimestamp(),
    }, { merge: true });

    updateRememberedEmail(email);
    onLogin({ uid: credential.user.uid, name, email, role, database: 'firebase' });
  };

  const handleForgotPassword = async () => {
    const email = normalizeEmail(loginData.email);
    if (!email) {
      setError(lang === 'en' ? 'Please enter your email before resetting password.' : 'Masukkan emel dahulu sebelum reset kata laluan.');
      return;
    }
    if (!isFirebaseConfigured) {
      setError(lang === 'en' ? 'Password reset is only available when Firebase is configured.' : 'Reset kata laluan hanya tersedia selepas Firebase aktif.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess(lang === 'en' ? 'Password reset link sent! Please check your email inbox.' : 'Link reset kata laluan sudah dihantar. Sila semak inbox emel anda.');
    } catch (firebaseError) {
      setError(getFirebaseAuthMessage(firebaseError, lang));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    const email = normalizeEmail(loginData.email);
    const password = loginData.password;

    if (!email || !password.trim()) {
      setError(lang === 'en' ? 'Please enter your email and password.' : 'Masukkan emel dan kata laluan dahulu.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      if (isFirebaseConfigured) await handleFirebaseLogin(email, password);
      else handleLocalLogin(email, password);
    } catch (firebaseError) {
      setError(getFirebaseAuthMessage(firebaseError, lang));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLocalRegister = (name, email, password) => {
    const users = readStoredUsers();
    const alreadyExists = users.some((user) => user.email === email);

    if (alreadyExists) {
      setError(lang === 'en' ? 'This email is already registered. Please sign in or use another email.' : 'Emel ini sudah didaftarkan. Sila login atau guna emel lain.');
      return;
    }

    const newUser = {
      id: Date.now(),
      name,
      email,
      password,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };

    saveStoredUsers([...users, newUser]);
    setRegisterData({ name: '', email: '', password: '', confirmPassword: '' });
    setLoginData({ email, password: '' });
    setSuccess(lang === 'en' ? 'Account registered successfully in browser database! Please log in with your credentials.' : 'Akaun berjaya didaftarkan dalam database browser. Sila login dengan emel dan kata laluan tadi.');
    setError('');
    setIsRegister(false);
  };

  const handleFirebaseRegister = async (name, email, password) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    
    const isAdminEmail = email.toLowerCase() === 'zaimshahbudin@gmail.com' || email.toLowerCase() === 'ahmadzaim2021@gmail.com';
    await setDoc(doc(db, 'users', credential.user.uid), {
      name,
      email,
      role: isAdminEmail ? 'admin' : 'Pelajar',
      isApproved: true,
      emailVerified: true,
      createdAt: serverTimestamp(),
      lastLoginAt: null,
    });

    setRegisterData({ name: '', email: '', password: '', confirmPassword: '' });
    setLoginData({ email, password: '' });
    setSuccess(lang === 'en' ? 'Account registered successfully! You can now log in.' : 'Akaun berjaya didaftarkan! Anda boleh terus log masuk sekarang.');
    setError('');
    setIsRegister(false);
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    const name = registerData.name.trim();
    const email = normalizeEmail(registerData.email);
    const password = registerData.password;

    if (!name || !email || !password.trim() || !registerData.confirmPassword.trim()) {
      setError(lang === 'en' ? 'Please complete all registration fields.' : 'Lengkapkan semua maklumat pendaftaran.');
      return;
    }
    if (password.length < 6) {
      setError(lang === 'en' ? 'Password must be at least 6 characters long.' : 'Kata laluan mesti sekurang-kurangnya 6 aksara.');
      return;
    }
    if (password !== registerData.confirmPassword) {
      setError(lang === 'en' ? 'Passwords do not match.' : 'Kata laluan dan pengesahan kata laluan tidak sama.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      if (isFirebaseConfigured) await handleFirebaseRegister(name, email, password);
      else handleLocalRegister(name, email, password);
    } catch (firebaseError) {
      setError(getFirebaseAuthMessage(firebaseError, lang));
    } finally {
      setIsSubmitting(false);
    }
  };

  const showLogin = () => { setIsRegister(false); setError(''); setSuccess(''); };
  const showRegister = () => { setIsRegister(true); setError(''); setSuccess(''); };

  return (
    <div className="auth-page min-h-screen flex items-center justify-center px-5 py-8 relative">
      {/* Floating Language Switcher */}
      <div className="absolute top-5 right-5 z-50 flex items-center bg-slate-900/60 backdrop-blur-md p-1 rounded-full border border-white/20 shadow-xl">
        <button
          type="button"
          onClick={() => onLangChange && onLangChange('en')}
          className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${lang === 'en' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-200 hover:text-white'}`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => onLangChange && onLangChange('ms')}
          className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${lang === 'ms' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-200 hover:text-white'}`}
        >
          BM
        </button>
      </div>

      <video className="auth-bg-video" autoPlay muted loop playsInline aria-hidden="true">
        <source src="/assets/auth/transformasi-bg.mp4" type="video/mp4" />
      </video>
      <div className="auth-bg-wash" aria-hidden="true" />
      <div className={`auth-container ${isRegister ? 'active' : ''}`}>
        <div className="auth-form-box auth-login-box">
          <form onSubmit={handleLogin} className="auth-form">
            <div className="auth-brand">
              <Calculator className="w-6 h-6" />
              <span>{lang === 'en' ? 'Isometric Transformations' : 'Transformasi Isometri'}</span>
              <small className="auth-db-pill">{isFirebaseConfigured ? 'Firebase' : 'Demo DB'}</small>
            </div>
            <h1>{lang === 'en' ? 'Sign In' : 'Log Masuk'}</h1>
            <p className="auth-subtitle">
              {lang === 'en'
                ? 'Sign in to access your notes, quizzes, and RRG missions.'
                : 'Masuk untuk sambung nota, kuiz dan misi RRG anda.'}
            </p>

            <div className="auth-input-group">
              <input
                type="email"
                placeholder={lang === 'en' ? 'Email address' : 'Alamat emel'}
                value={loginData.email}
                onChange={(event) => { setLoginData({ ...loginData, email: event.target.value }); setError(''); }}
                required
              />
            </div>
            <div className="auth-input-group">
              <input
                type="password"
                placeholder={lang === 'en' ? 'Password' : 'Kata laluan'}
                minLength="6"
                value={loginData.password}
                onChange={(event) => { setLoginData({ ...loginData, password: event.target.value }); setError(''); }}
                required
              />
            </div>

            <div className="auth-option-row">
              <label className="auth-remember">
                <input
                  type="checkbox"
                  checked={rememberLogin}
                  onChange={(event) => setRememberLogin(event.target.checked)}
                />
                <span>{lang === 'en' ? 'Remember me' : 'Ingat saya'}</span>
              </label>
              <button type="button" className="auth-link-button" onClick={handleForgotPassword}>
                {lang === 'en' ? 'Forgot password?' : 'Lupa kata laluan?'}
              </button>
            </div>
            {error && !isRegister && <p className="auth-error">{error}</p>}
            {success && !isRegister && <p className="auth-success">{success}</p>}
            <button type="submit" className="auth-primary-button" disabled={isSubmitting}>
              {isSubmitting && !isRegister ? (lang === 'en' ? 'Signing in...' : 'Memproses...') : (lang === 'en' ? 'Sign In' : 'Log Masuk')}
            </button>
            <p className="auth-mobile-switch">
              {lang === 'en' ? "Don't have an account? " : 'Belum ada akaun? '}
              <button type="button" onClick={showRegister}>{lang === 'en' ? 'Register' : 'Daftar'}</button>
            </p>
          </form>
        </div>

        <div className="auth-form-box auth-register-box">
          <form onSubmit={handleRegister} className="auth-form">
            <div className="auth-brand">
              <ShieldCheck className="w-6 h-6" />
              <span>{lang === 'en' ? 'Student Account' : 'Akaun Pelajar'}</span>
              <small className="auth-db-pill">{isFirebaseConfigured ? 'Firebase' : 'Demo DB'}</small>
            </div>
            <h1>{lang === 'en' ? 'Create Account' : 'Daftar Akaun'}</h1>
            <p className="auth-subtitle">
              {lang === 'en'
                ? (isFirebaseConfigured ? 'Create a student account to get started immediately.' : 'Create a demo account in this browser.')
                : (isFirebaseConfigured ? 'Cipta akaun pelajar untuk mula bermain segera.' : 'Cipta akaun demo dalam browser peranti ini.')}
            </p>

            <div className="auth-input-group">
              <input
                type="text"
                placeholder={lang === 'en' ? 'Full name' : 'Nama penuh'}
                value={registerData.name}
                onChange={(event) => { setRegisterData({ ...registerData, name: event.target.value }); setError(''); }}
                required
              />
            </div>
            <div className="auth-input-group">
              <input
                type="email"
                placeholder={lang === 'en' ? 'Email address' : 'Alamat emel'}
                value={registerData.email}
                onChange={(event) => { setRegisterData({ ...registerData, email: event.target.value }); setError(''); }}
                required
              />
            </div>
            <div className="auth-input-group">
              <input
                type="password"
                placeholder={lang === 'en' ? 'Password (min. 6 characters)' : 'Kata laluan (min. 6 aksara)'}
                minLength="6"
                value={registerData.password}
                onChange={(event) => { setRegisterData({ ...registerData, password: event.target.value }); setError(''); }}
                required
              />
            </div>
            <div className="auth-input-group">
              <input
                type="password"
                placeholder={lang === 'en' ? 'Confirm password' : 'Sahkan kata laluan'}
                minLength="6"
                value={registerData.confirmPassword}
                onChange={(event) => { setRegisterData({ ...registerData, confirmPassword: event.target.value }); setError(''); }}
                required
              />
            </div>

            {error && isRegister && <p className="auth-error">{error}</p>}
            <button type="submit" className="auth-primary-button" disabled={isSubmitting}>
              {isSubmitting && isRegister ? (lang === 'en' ? 'Creating account...' : 'Mendaftar...') : (lang === 'en' ? 'Create Account' : 'Daftar')}
            </button>

            <div className="auth-divider"><span>{lang === 'en' ? 'or register with' : 'atau daftar dengan'}</span></div>
            <div className="auth-social-row" aria-label="Social register options">
              <span aria-hidden="true">f</span>
              <span aria-hidden="true">G</span>
              <span aria-hidden="true">in</span>
            </div>

            <p className="auth-mobile-switch">
              {lang === 'en' ? 'Already have an account? ' : 'Dah ada akaun? '}
              <button type="button" onClick={showLogin}>{lang === 'en' ? 'Sign In' : 'Log Masuk'}</button>
            </p>
          </form>
        </div>

        <div className="auth-overlay">
          <video className="auth-overlay-video" autoPlay muted loop playsInline aria-hidden="true">
            <source src="/assets/auth/transformasi-bg.mp4" type="video/mp4" />
          </video>
          <div className="auth-overlay-content">
            <div className="auth-overlay-icon">
              {isRegister ? <LogIn className="w-7 h-7" /> : <UserRound className="w-7 h-7" />}
            </div>
            <h2>{isRegister ? (lang === 'en' ? 'Welcome Back!' : 'Selamat Kembali!') : (lang === 'en' ? 'Start Your Journey Now' : 'Mulakan Pengembaraan Anda')}</h2>
            <p>
              {isRegister
                ? (lang === 'en' ? 'Sign in to resume your math adventure and game missions.' : 'Log masuk semula untuk memulakan permainan dan pengembaraan matematik anda.')
                : (lang === 'en' ? 'Register a student account to master transformations and play the RRG game!' : 'Daftar akaun pelajar untuk menerokai transformasi isometri dan bermain game RRG!')}
            </p>
            <button type="button" className="auth-ghost-button" onClick={isRegister ? showLogin : showRegister}>
              {isRegister ? (lang === 'en' ? 'Sign In' : 'Log Masuk Sekarang') : (lang === 'en' ? 'Register Now' : 'Daftar Sekarang')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// KOMPONEN UTAMA (PENYATUAN)
// =====================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState('nota');
  const [lang, setLang] = useState(() => localStorage.getItem('rrg_lang') || 'en'); // Default to English ('en') or saved user preference
  const [sessionUser, setSessionUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  const handleLanguageChange = (newLang) => {
    setLang(newLang);
    localStorage.setItem('rrg_lang', newLang);
  };

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setSessionLoading(false);
      return;
    }
    let isMounted = true;
    const fallbackTimer = setTimeout(() => {
      if (isMounted) setSessionLoading(false);
    }, 2500);

    const unsubscribe = subscribeToAuth(async (user) => {
      if (user) {
        try {
          const userRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userRef);
          if (userDoc.exists() && isMounted) {
            setSessionUser({ ...userDoc.data(), uid: user.uid, isApproved: true });
          } else if (isMounted) {
            setSessionUser(null);
          }
        } catch (e) {
          console.error("Error fetching user session:", e);
          if (isMounted) setSessionUser(null);
        }
      } else {
        if (isMounted) setSessionUser(null);
      }
      if (isMounted) setSessionLoading(false);
    });
    return () => {
      isMounted = false;
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setSessionUser(null);
    } catch (e) {
      console.error("Logout error", e);
    }
  };

  if (sessionLoading) {
    return <div className="flex h-screen items-center justify-center bg-slate-50"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;
  }

  if (!sessionUser) {
    return <LoginPage onLogin={setSessionUser} lang={lang} onLangChange={handleLanguageChange} />;
  }

  return (
    <div className={`apple-page bg-slate-50 text-slate-800 font-sans relative scroll-smooth ${activeTab === 'rrgs' ? 'pb-8 lg:pb-0 min-h-screen lg:h-screen lg:overflow-hidden' : 'pb-12 min-h-screen'}`}>
      
      {/* HEADER & NAVIGASI STICKY */}
      <header className="sticky top-0 z-50 bg-blue-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col md:flex-row justify-between items-center gap-2.5 sm:gap-4">
          <div className="flex items-center justify-between w-full md:w-auto">
            <div className="flex items-center gap-2 sm:gap-3">
              <img src="/assets/logo.png" alt="Logo" className="h-9 sm:h-12 w-auto object-contain drop-shadow-lg scale-110 sm:scale-125 ml-1 sm:ml-2 mr-1" />
              <div>
                <h1 className="text-base sm:text-xl font-bold tracking-tight leading-tight">{lang === 'en' ? 'Isometric Transformations' : 'Transformasi Isometri'}</h1>
                <span className="text-blue-200 text-[10px] sm:text-xs tracking-wider uppercase font-semibold block">{lang === 'en' ? 'Form 2 Mathematics - Chapter 11' : 'Matematik Tingkatan 2 - Bab 11'}</span>
              </div>
            </div>
            {/* Butang Dwibahasa & Logout untuk paparan peranti kecil (Mobile) */}
            <div className="md:hidden flex items-center gap-1.5">
              <div className="flex bg-blue-900/40 p-0.5 rounded-full backdrop-blur-sm">
                <button onClick={() => handleLanguageChange('ms')} className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${lang === 'ms' ? 'bg-white text-blue-800 shadow' : 'text-blue-200 hover:bg-blue-800'}`}>BM</button>
                <button onClick={() => handleLanguageChange('en')} className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${lang === 'en' ? 'bg-white text-blue-800 shadow' : 'text-blue-200 hover:bg-blue-800'}`}>EN</button>
              </div>
              <button 
                onClick={handleLogout} 
                title={lang === 'en' ? 'Log Out' : 'Keluar'} 
                className="p-1.5 rounded-full bg-slate-900/80 text-white hover:bg-slate-800 flex items-center justify-center border border-white/20 shadow-sm"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3 w-full md:flex-1 justify-between md:justify-end">
            <nav className={`grid ${sessionUser.role === 'admin' ? 'grid-cols-5' : 'grid-cols-4'} flex-1 min-w-0 gap-1 bg-blue-800/50 p-1 rounded-full backdrop-blur-sm`}>
              <button 
                onClick={() => setActiveTab('nota')}
                className={`w-full justify-center px-1.5 sm:px-3 md:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1 sm:gap-2 whitespace-nowrap ${activeTab === 'nota' ? 'bg-white text-blue-700 shadow-md' : 'text-blue-100 hover:bg-blue-600/50'}`}
              >
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"/> {lang === 'en' ? 'Notes' : 'Nota'}
              </button>
              <button 
                onClick={() => setActiveTab('makmal')}
                className={`w-full justify-center px-1.5 sm:px-3 md:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1 sm:gap-2 whitespace-nowrap ${activeTab === 'makmal' ? 'bg-white text-blue-700 shadow-md' : 'text-blue-100 hover:bg-blue-600/50'}`}
              >
                <InfinityIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"/> {lang === 'en' ? 'Lab' : 'Makmal'}
              </button>
              <button 
                onClick={() => setActiveTab('kuiz')}
                className={`w-full justify-center px-1.5 sm:px-3 md:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1 sm:gap-2 whitespace-nowrap ${activeTab === 'kuiz' ? 'bg-white text-blue-700 shadow-md' : 'text-blue-100 hover:bg-blue-600/50'}`}
              >
                <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"/> {lang === 'en' ? 'Quiz' : 'Kuiz'}
              </button>
              <button 
                onClick={() => setActiveTab('rrgs')}
                className={`w-full justify-center px-1.5 sm:px-3 md:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1 sm:gap-2 whitespace-nowrap ${activeTab === 'rrgs' ? 'bg-white text-blue-700 shadow-md' : 'text-blue-100 hover:bg-blue-600/50'}`}
              >
                <Shapes className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"/> RRGs
              </button>
              {sessionUser.role === 'admin' && (
                <button 
                  onClick={() => setActiveTab('admin')}
                  className={`w-full justify-center px-1.5 sm:px-3 md:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1 sm:gap-2 whitespace-nowrap ${activeTab === 'admin' ? 'bg-amber-100 text-amber-800 shadow-md' : 'text-blue-100 hover:bg-blue-600/50'}`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"/> Admin
                </button>
              )}
            </nav>

            {/* Desktop & Tablet user info & logout */}
            <div className="hidden md:flex items-center gap-2">
              <div className="hidden xl:flex items-center gap-2 text-xs font-bold text-slate-600 bg-white/70 border border-slate-200 px-3 py-2 rounded-lg">
                <UserRound className="w-4 h-4" /> {sessionUser.name}
              </div>
              <button 
                onClick={handleLogout} 
                title={lang === 'en' ? 'Log Out' : 'Keluar'}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-sm"
              >
                <LogOut className="w-4 h-4" /> 
                <span className="hidden lg:inline">{lang === 'en' ? 'Log Out' : 'Keluar'}</span>
              </button>
              {/* Butang Dwibahasa paparan Desktop/Tablet */}
              <div className="flex bg-blue-900/40 p-1 rounded-full backdrop-blur-sm ml-1">
                <button onClick={() => handleLanguageChange('ms')} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${lang === 'ms' ? 'bg-white text-blue-800 shadow' : 'text-blue-200 hover:bg-blue-800'}`}>BM</button>
                <button onClick={() => handleLanguageChange('en')} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${lang === 'en' ? 'bg-white text-blue-800 shadow' : 'text-blue-200 hover:bg-blue-800'}`}>EN</button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* BANNER SEKSYEN */}
      {activeTab !== 'rrgs' && (
        <div className="apple-hero bg-gradient-to-b from-blue-700 to-indigo-800 text-white py-12 px-6 shadow-inner mb-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4 leading-tight">
              {activeTab === 'nota' && (lang === 'en' ? "Comprehensive Notes & Tutorials" : "Nota Komprehensif & Tutorial")}
              {activeTab === 'makmal' && (lang === 'en' ? "Interactive Cartesian Plane Lab" : "Makmal Satah Cartes Interaktif")}
              {activeTab === 'kuiz' && (lang === 'en' ? "Mind Test: Visual Quiz" : "Uji Minda: Kuiz Visual")}
            </h2>
            <p className="text-blue-100 text-lg max-w-2xl mx-auto">
              {activeTab === 'nota' && (lang === 'en' ? "Master translation, reflection, rotation, isometry, and rotational symmetry through clear step-by-step visuals." : "Kuasai translasi, pantulan, putaran, isometri dan simetri putaran melalui visual langkah demi langkah.")}
              {activeTab === 'makmal' && (lang === 'en' ? "Draw shapes, adjust transformation values, and watch every coordinate move on the Cartesian plane." : "Lakar bentuk, ubah nilai transformasi, dan lihat setiap koordinat bergerak pada satah Cartes.")}
              {activeTab === 'kuiz' && (lang === 'en' ? "Practise image coordinates with visual questions that reveal the solution after each answer." : "Latih koordinat imej dengan soalan visual yang menunjukkan penyelesaian selepas setiap jawapan.")}
            </p>
            <div className="apple-hero-metrics" aria-label={lang === 'en' ? 'Learning highlights' : 'Sorotan pembelajaran'}>
              <span>{lang === 'en' ? 'Visual steps' : 'Langkah visual'}</span>
              <span>{lang === 'en' ? 'Live coordinate lab' : 'Makmal koordinat live'}</span>
              <span>{lang === 'en' ? 'Mission game' : 'Game misi'}</span>
            </div>
          </div>
        </div>
      )}

      {/* KANDUNGAN SEKSYEN */}
      <main className={`mx-auto ${activeTab === 'rrgs' ? 'w-full max-w-[1920px] px-2 md:px-4' : 'max-w-7xl px-4 md:px-6'}`}>
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          {activeTab === 'nota' && <SectionNota lang={lang} />}
          {activeTab === 'makmal' && <SectionMakmal lang={lang} />}
          {activeTab === 'kuiz' && <SectionKuiz lang={lang} sessionUser={sessionUser} />}
          {activeTab === 'rrgs' && (
            <RRGErrorBoundary lang={lang} sessionUser={sessionUser}>
              <RRGCanvasGame lang={lang} sessionUser={sessionUser} />
            </RRGErrorBoundary>
          )}
          {activeTab === 'admin' && sessionUser.role === 'admin' && <AdminDashboard />}
        </div>
      </main>

      {activeTab !== 'rrgs' && (
        <footer className="max-w-7xl mx-auto mt-16 text-center text-slate-400 text-sm border-t border-slate-200 pt-8">
          <p>{lang === 'en' ? 'Interactive Form 2 Mathematics Module' : 'Modul Matematik Tingkatan 2 Interaktif'} &copy; 2026</p>
        </footer>
      )}
    </div>
  );
}
