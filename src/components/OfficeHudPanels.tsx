'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  SiHtml5,
  SiCss3,
  SiPython,
  SiReact,
  SiNextdotjs,
  SiNodedotjs,
  SiDjango,
  SiElectron,
  SiMongodb,
  SiMysql,
  SiPostgresql,
  SiFirebase,
  SiLangchain,
  SiGit,
} from 'react-icons/si';

interface OfficeHudPanelsProps {
  officeName: string;
  ready?: boolean;
}

interface SkillEntry {
  name: string;
  level: number;
  total?: number;
  cols?: number;
  color: string;
  icon: ReactNode;
}

interface OfficeProfile {
  comp: string;
  role: string;
  time: string;
  languages: SkillEntry[];
  frameworks: SkillEntry[];
  tools: SkillEntry[];
  impact: { label: string; value: string }[];
}

const MAIN_ICON_CLS =
  'h-[34px] w-[34px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] sm:h-[38px] sm:w-[38px]';
const COMPACT_ICON_CLS =
  'h-[28px] w-[28px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] sm:h-[31px] sm:w-[31px]';

const JS_ICON = (
  <span className="inline-flex h-[34px] w-[34px] items-end justify-end rounded-[1px] bg-[#f0d043] pr-[3px] pb-[2px] font-sans text-[16px] font-black leading-none text-[#16151c] shadow-[0_2px_4px_rgba(0,0,0,0.55)] sm:h-[38px] sm:w-[38px] sm:text-[17px]">
    JS
  </span>
);

const LANG_PYTHON: SkillEntry = {
  name: 'Python',
  level: 8,
  total: 10,
  cols: 5,
  color: '#ecd05a',
  icon: <SiPython className={`${MAIN_ICON_CLS} text-[#4b8bbe]`} aria-hidden="true" />,
};

const BASE_LANGUAGES: SkillEntry[] = [
  {
    name: 'JavaScript',
    level: 7,
    total: 7,
    cols: 5,
    color: '#ecd05a',
    icon: JS_ICON,
  },
  {
    name: 'HTML5',
    level: 8,
    total: 10,
    cols: 5,
    color: '#de7c6c',
    icon: <SiHtml5 className={`${MAIN_ICON_CLS} text-[#e8633b]`} aria-hidden="true" />,
  },
  {
    name: 'CSS3',
    level: 8,
    total: 10,
    cols: 5,
    color: '#6dc4f2',
    icon: <SiCss3 className={`${MAIN_ICON_CLS} text-[#3fa4eb]`} aria-hidden="true" />,
  },
];

const FW_REACT: SkillEntry = {
  name: 'React',
  level: 8,
  total: 10,
  cols: 5,
  color: '#6cd6f5',
  icon: <SiReact className={`${MAIN_ICON_CLS} text-[#61dafb]`} aria-hidden="true" />,
};

const FW_NODE: SkillEntry = {
  name: 'Node.js',
  level: 7,
  total: 10,
  cols: 5,
  color: '#7cc973',
  icon: <SiNodedotjs className={`${MAIN_ICON_CLS} text-[#7bc96f]`} aria-hidden="true" />,
};

const FW_NEXT: SkillEntry = {
  name: 'Next.js',
  level: 8,
  total: 10,
  cols: 5,
  color: '#7ac7f5',
  icon: <SiNextdotjs className={`${MAIN_ICON_CLS} text-[#f0f6ff]`} aria-hidden="true" />,
};

const FW_DJANGO: SkillEntry = {
  name: 'Django',
  level: 8,
  total: 10,
  cols: 5,
  color: '#6ec49c',
  icon: <SiDjango className={`${MAIN_ICON_CLS} text-[#44b78b]`} aria-hidden="true" />,
};

const BASE_FRAMEWORKS: SkillEntry[] = [FW_REACT, FW_NODE, FW_NEXT];

const TOOL_ELECTRON: SkillEntry = {
  name: 'Electron.js',
  level: 5,
  total: 6,
  cols: 3,
  color: '#7fe7ff',
  icon: <SiElectron className={`${COMPACT_ICON_CLS} text-[#7fe7ff]`} aria-hidden="true" />,
};

const TOOL_POSTGRES: SkillEntry = {
  name: 'PostgreSQL',
  level: 5,
  total: 6,
  cols: 3,
  color: '#6ec3f0',
  icon: <SiPostgresql className={`${COMPACT_ICON_CLS} text-[#6ea8d6]`} aria-hidden="true" />,
};

const TOOL_MONGO: SkillEntry = {
  name: 'MongoDB',
  level: 5,
  total: 5,
  cols: 3,
  color: '#6cc478',
  icon: <SiMongodb className={`${COMPACT_ICON_CLS} text-[#58b868]`} aria-hidden="true" />,
};

const TOOL_MYSQL: SkillEntry = {
  name: 'MySQL',
  level: 5,
  total: 6,
  cols: 3,
  color: '#6ec3f0',
  icon: <SiMysql className={`${COMPACT_ICON_CLS} text-[#66b8e8]`} aria-hidden="true" />,
};

const TOOL_FIREBASE: SkillEntry = {
  name: 'Firebase',
  level: 4,
  total: 6,
  cols: 3,
  color: '#f2bd49',
  icon: <SiFirebase className={`${COMPACT_ICON_CLS} text-[#ffca28]`} aria-hidden="true" />,
};

const TOOL_LANGCHAIN: SkillEntry = {
  name: 'LangChain',
  level: 5,
  total: 6,
  cols: 3,
  color: '#5fe3cf',
  icon: <SiLangchain className={`${COMPACT_ICON_CLS} text-[#5eead4]`} aria-hidden="true" />,
};

const TOOL_GIT: SkillEntry = {
  name: 'Git',
  level: 6,
  total: 10,
  cols: 5,
  color: '#e06c55',
  icon: <SiGit className={`${COMPACT_ICON_CLS} text-[#f05032]`} aria-hidden="true" />,
};

function getOfficeProfile(officeName: string): OfficeProfile {
  const upper = officeName.toUpperCase();
  if (upper.includes('SKYSHINE')) {
    return {
      comp: 'SKYSHINE TECHNOLOGIES',
      role: 'FULL-STACK & AI DEV',
      time: '2 MONTHS',
      languages: BASE_LANGUAGES,
      frameworks: BASE_FRAMEWORKS,
      tools: [TOOL_MONGO, TOOL_LANGCHAIN, TOOL_FIREBASE, TOOL_GIT],
      impact: [
        {
          label: 'AGENT BUILDER:',
          value: 'BUILT CUSTOMIZABLE AGENT BUILDER & ORCHESTRATOR',
        },
        {
          label: 'INTEGRATION:',
          value: 'EMBEDDABLE AI AGENTS FOR WEB & MOBILE APPS',
        },
        {
          label: 'REAL-TIME AI:',
          value: 'MERN + WEBSOCKET MEMORY PIPELINES (+45% ACCURACY)',
        },
      ],
    };
  }
  if (upper.includes('MAINTONIA')) {
    return {
      comp: 'MAINTONIA',
      role: 'FULL-STACK & AI DEV',
      time: '3 MONTHS',
      languages: [BASE_LANGUAGES[0], LANG_PYTHON, BASE_LANGUAGES[1]],
      frameworks: [FW_REACT, FW_DJANGO, FW_NEXT],
      tools: [TOOL_POSTGRES, TOOL_LANGCHAIN, TOOL_MONGO, TOOL_GIT],
      impact: [
        {
          label: 'BACKEND APIS:',
          value: 'ARCHITECTED CONCURRENT DJANGO & POSTGRESQL APIS',
        },
        {
          label: 'RAG PIPELINE:',
          value: 'BUILT LANGCHAIN SEMANTIC SEARCH & VECTORDB FLOWS',
        },
        {
          label: 'OPTIMIZATION:',
          value: 'UNSLOTH-TUNED LLMS (-30% SYSTEM LATENCY)',
        },
      ],
    };
  }
  if (upper.includes('OMNIVERSE')) {
    return {
      comp: 'RUDRA-OMNIVERSE',
      role: 'FULL-STACK & AI DEV',
      time: '2 MONTHS',
      languages: BASE_LANGUAGES,
      frameworks: BASE_FRAMEWORKS,
      tools: [TOOL_ELECTRON, TOOL_LANGCHAIN, TOOL_MONGO, TOOL_GIT],
      impact: [
        {
          label: 'CODE EXTENSION:',
          value: 'BUILT VS CODE AI ASSISTANT (500+ INSTALLS)',
        },
        {
          label: 'AGENT BUILDER:',
          value: 'LANGCHAIN ORCHESTRATION, OCR & SKETCH-TO-CODE',
        },
        {
          label: 'DEV IMPACT:',
          value: 'ELEMENT SCANNER & REFACTORING (-60% UI TIME)',
        },
      ],
    };
  }
  if (upper.includes('RUDRANEX')) {
    return {
      comp: 'RUDRANEX',
      role: 'FULL-STACK & AI DEV',
      time: '8+ MONTHS',
      languages: BASE_LANGUAGES,
      frameworks: BASE_FRAMEWORKS,
      tools: [TOOL_ELECTRON, TOOL_LANGCHAIN, TOOL_MONGO, TOOL_GIT],
      impact: [
        {
          label: 'AGENT STUDIO:',
          value: 'DESKTOP AGENT ORCHESTRATOR & AI WEB/APP BUILDER',
        },
        {
          label: 'E-LEARNING:',
          value: 'AI PLATFORM FOR TEACHERS & STUDENTS (10K+ SESSIONS)',
        },
        {
          label: 'TECH & SCALE:',
          value: 'NEXT.JS, ELECTRON, UNSLOTH & CI/CD (99.9% UPTIME)',
        },
      ],
    };
  }
  if (upper.includes('CENTENNIAL')) {
    return {
      comp: 'CENTENNIAL INFOTECH',
      role: 'MERN STACK DEVELOPER',
      time: '5 MONTHS',
      languages: BASE_LANGUAGES,
      frameworks: BASE_FRAMEWORKS,
      tools: [TOOL_MYSQL, TOOL_MONGO, TOOL_FIREBASE, TOOL_GIT],
      impact: [
        {
          label: 'SHOPPING WEB:',
          value: 'BUILT MERN E-COMMERCE PLATFORM & PAYMENT GATEWAYS',
        },
        {
          label: 'ERP & TRACKER:',
          value: 'DEVELOPED COMPANY ATTENDANCE & INTERNAL ERP SYSTEM',
        },
        {
          label: 'OPTIMIZATION:',
          value: 'TUNED BACKEND QUERIES (+25% SPEED, +40% DAU)',
        },
      ],
    };
  }
  return {
    comp: upper || 'CORE PLATFORM',
    role: 'FULL-STACK & AI DEV',
    time: '3+ MONTHS',
    languages: BASE_LANGUAGES,
    frameworks: BASE_FRAMEWORKS,
    tools: [TOOL_MONGO, TOOL_MYSQL, TOOL_LANGCHAIN, TOOL_GIT],
    impact: [
      { label: 'FEATURES SHIPPED:', value: '5+' },
      { label: 'USER ENGAGEMENT:', value: '+40%' },
      { label: 'AI ACCURACY BOOST:', value: '+45%' },
    ],
  };
}

/** Measures an element's unscaled CSS layout box so SVG 45-degree diagonal chamfers stay razor-sharp at every scale. */
function useElementSize<T extends HTMLElement>(fallbackW: number, fallbackH: number) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: fallbackW, h: fallbackH });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 10 && h > 10) {
        setSize({ w: Math.round(w), h: Math.round(h) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, ...size };
}

/** Computes a uniform scale factor from the 1920x1080 @ 150% (1280x650) reference viewport. */
function useHudScale() {
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const update = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 640) {
        setScale(null);
        return;
      }
      const next = Math.min(vw / 1280, vh / 620) * 1.08;
      setScale(Math.max(0.55, Math.min(1.65, next)));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return scale;
}

/** Crisp 1px-bordered pixel meter blocks matching reference (no neon glow, crisp filled + hollow cells). */
function PixelMeter({
  level,
  total = 10,
  cols = 5,
  color,
  compact = false,
}: {
  level: number;
  total?: number;
  cols?: number;
  color: string;
  compact?: boolean;
}) {
  return (
    <div
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      className={`grid ${
        compact
          ? 'gap-[2px] sm:gap-[2px]'
          : 'gap-[2px] sm:gap-[2.3px]'
      }`}
      aria-label={`Proficiency ${level} out of ${total}`}
    >
      {Array.from({ length: total }, (_, idx) => {
        const filled = idx < level;
        return (
          <span
            key={idx}
            style={{
              backgroundColor: filled ? color : 'rgba(14, 17, 36, 0.45)',
              borderColor: filled ? 'rgba(15, 16, 30, 0.78)' : 'rgba(158, 195, 232, 0.48)',
              boxShadow: filled ? 'inset 0 1px 0 rgba(255,255,255,0.28)' : 'none',
            }}
            className={
              compact
                ? 'block h-[6px] w-[6px] border sm:h-[6.5px] sm:w-[6.5px]'
                : 'block h-[7px] w-[7px] border sm:h-[7.5px] sm:w-[7.5px]'
            }
          />
        );
      })}
    </div>
  );
}

function SkillCell({ skill, compact = false }: { skill: SkillEntry; compact?: boolean }) {
  return (
    <div className="flex flex-col items-start gap-[5px] sm:gap-[4px]">
      <div className="flex items-center gap-[5px] sm:gap-[5.5px]">
        <div className="flex shrink-0 items-center justify-center">{skill.icon}</div>
        <PixelMeter
          level={skill.level}
          total={skill.total}
          cols={skill.cols}
          color={skill.color}
          compact={compact}
        />
      </div>
      <span
        className={`whitespace-nowrap leading-none tracking-[-0.02em] text-[#eef4ff] ${
          compact
            ? 'text-[7px] sm:text-[7.4px]'
            : 'text-[8px] sm:text-[8.2px]'
        }`}
      >
        {skill.name}
      </span>
    </div>
  );
}

/** Panel 1 Frame: exact 4-layer metallic cyan-lavender bevel frame (22px top-left + 24px bottom-right chamfers). */
function ProfilePanel({ children }: { children: ReactNode }) {
  const uid = useId();
  const { ref, w, h } = useElementSize<HTMLDivElement>(420, 100);
  const tl = 22;
  const br = 24;
  const sm = 3;

  const p = (inset: number) => {
    const i = inset;
    const tlI = Math.max(4, tl - i * 0.45);
    const brI = Math.max(4, br - i * 0.45);
    return `M ${tlI},${i} L ${w - sm - i},${i} L ${w - i},${sm + i} L ${w - i},${h - brI} L ${w - brI},${h - i} L ${sm + i},${h - i} L ${i},${h - sm - i} L ${i},${tlI} Z`;
  };

  const clipPoly = `polygon(${tl}px 0, calc(100% - ${sm}px) 0, 100% ${sm}px, 100% calc(100% - ${br}px), calc(100% - ${br}px) 100%, ${sm}px 100%, 0 calc(100% - ${sm}px), 0 ${tl}px)`;

  return (
    <div ref={ref} className="relative w-full shrink-0">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 backdrop-blur-[3.5px]"
        style={{ clipPath: clipPoly }}
      />
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${w} ${h}`}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        style={{ filter: 'drop-shadow(0 8px 20px rgba(6, 7, 22, 0.72))' }}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#181936" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#111226" stopOpacity="0.70" />
            <stop offset="100%" stopColor="#191632" stopOpacity="0.74" />
          </linearGradient>
          <linearGradient id={`bevel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8cecff" />
            <stop offset="45%" stopColor="#7db8f5" />
            <stop offset="78%" stopColor="#a794ff" />
            <stop offset="100%" stopColor="#c4b5ff" />
          </linearGradient>
        </defs>
        <path d={p(0.75)} fill={`url(#bg-${uid})`} stroke="#0a0b16" strokeWidth="4.5" strokeLinejoin="miter" />
        <path d={p(2)} fill="none" stroke={`url(#bevel-${uid})`} strokeWidth="2.6" strokeLinejoin="miter" />
        <path d={p(4.2)} fill="none" stroke="rgba(10, 12, 26, 0.85)" strokeWidth="1.4" />
        <path d={p(5.5)} fill="none" stroke="rgba(148, 206, 255, 0.24)" strokeWidth="0.9" />
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/** Panel 2 Frame: exact recessed folder-tab bevel (`TECHNOLOGIES &` / `SKILLS`), subtle underline, no scrollbar. */
function SkillsFolderPanel({ children }: { children: ReactNode }) {
  const uid = useId();
  const { ref, w, h } = useElementSize<HTMLDivElement>(460, 345);
  const tabH = Math.round(Math.min(36, Math.max(28, w * 0.075)));
  const splitX = Math.round(w * 0.61);
  const slopeW = Math.round(tabH * 0.78);
  const rCut = Math.round(tabH * 0.8);
  const sm = 3;

  const mainPath = (i: number) =>
    `M ${sm + i},${i} L ${splitX - i * 0.2},${i} L ${splitX + slopeW - i * 0.2},${tabH + i * 0.15} L ${w - sm - i},${tabH + i * 0.15} L ${w - i},${tabH + sm + i} L ${w - i},${h - sm - i} L ${w - sm - i},${h - i} L ${sm + i},${h - i} L ${i},${h - sm - i} L ${i},${sm + i} Z`;

  const rightTabPath = `M ${splitX + 2},4 L ${w - rCut},4 L ${w - 2},${tabH} L ${splitX + slopeW + 1},${tabH} Z`;
  const headerLine = `M 12,${tabH + 1} L ${splitX + slopeW - 6},${tabH + 1}`;
  const clipPoly = `polygon(${sm}px 0, ${splitX}px 0, ${splitX + 4}px 4px, ${w - rCut}px 4px, 100% ${tabH}px, 100% calc(100% - ${sm}px), calc(100% - ${sm}px) 100%, ${sm}px 100%, 0 calc(100% - ${sm}px), 0 ${sm}px)`;

  return (
    <div ref={ref} className="relative flex w-full shrink-0 flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 backdrop-blur-[3.5px]"
        style={{ clipPath: clipPoly }}
      />
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${w} ${h}`}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        style={{ filter: 'drop-shadow(0 12px 24px rgba(6, 7, 22, 0.76))' }}
      >
        <defs>
          <linearGradient id={`bg2-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#181938" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#101126" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#181634" stopOpacity="0.76" />
          </linearGradient>
          <linearGradient id={`tab2-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#262850" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#171834" stopOpacity="0.78" />
          </linearGradient>
          <linearGradient id={`bevel2-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8cecff" />
            <stop offset="45%" stopColor="#7eb6f2" />
            <stop offset="80%" stopColor="#a794ff" />
            <stop offset="100%" stopColor="#c2b2ff" />
          </linearGradient>
        </defs>

        <path d={rightTabPath} fill={`url(#tab2-${uid})`} stroke="#0a0b16" strokeWidth="4" />
        <path d={rightTabPath} fill="none" stroke={`url(#bevel2-${uid})`} strokeWidth="2.2" />

        <path d={mainPath(0.75)} fill={`url(#bg2-${uid})`} stroke="#0a0b16" strokeWidth="4.5" />
        <path d={mainPath(2)} fill="none" stroke={`url(#bevel2-${uid})`} strokeWidth="2.6" />
        <path d={mainPath(4.2)} fill="none" stroke="rgba(10, 12, 26, 0.82)" strokeWidth="1.3" />
        <path d={mainPath(5.4)} fill="none" stroke="rgba(148, 206, 255, 0.2)" strokeWidth="0.85" />

        {/* Subtle, pretty transparent line right underneath TECHNOLOGIES & */}
        <path d={headerLine} fill="none" stroke="rgba(142, 232, 255, 0.22)" strokeWidth="1" />
      </svg>

      {/* Header row aligned directly inside the two folder tabs */}
      <div className="relative z-10 flex shrink-0 items-center" style={{ height: `${tabH}px` }}>
        <div
          className="flex h-full items-center pt-[4px] pl-3.5 sm:pt-[5px] sm:pl-[15px]"
          style={{ width: `${splitX + Math.round(slopeW * 0.28)}px` }}
        >
          <h2 className="whitespace-nowrap text-[14px] uppercase leading-none tracking-[0.01em] text-[#95efff] sm:text-[15.4px]">
            TECHNOLOGIES &amp;
          </h2>
        </div>
        <div className="flex h-full flex-1 items-center justify-center pt-[6px] pr-2 sm:pt-[7px] sm:pr-[11.5px]">
          <span className="whitespace-nowrap text-[13.5px] uppercase leading-none tracking-[0.03em] text-[#a5ccf5] sm:text-[14.6px]">
            SKILLS
          </span>
        </div>
      </div>

      {/* Body content (full symmetrical width without scrollbar) */}
      <div className="relative z-10 flex flex-1 flex-col">{children}</div>
    </div>
  );
}

/** Panel 3 Frame: exact 4-layer metallic cyan-lavender bevel with dramatic long bottom-right diagonal slice! */
function ImpactPanel({ children }: { children: ReactNode }) {
  const uid = useId();
  const { ref, w, h } = useElementSize<HTMLDivElement>(440, 128);
  const br = Math.round(Math.min(58, Math.max(38, h * 0.46)));
  const sm = 3;

  const p = (i: number) => {
    const brI = Math.max(12, br - i * 0.45);
    return `M ${sm + i},${i} L ${w - sm - i},${i} L ${w - i},${sm + i} L ${w - i},${h - brI} L ${w - brI},${h - i} L ${sm + i},${h - i} L ${i},${h - sm - i} L ${i},${sm + i} Z`;
  };

  const clipPoly = `polygon(${sm}px 0, calc(100% - ${sm}px) 0, 100% ${sm}px, 100% calc(100% - ${br}px), calc(100% - ${br}px) 100%, ${sm}px 100%, 0 calc(100% - ${sm}px), 0 ${sm}px)`;

  return (
    <div ref={ref} className="relative w-full">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 backdrop-blur-[3.5px]"
        style={{ clipPath: clipPoly }}
      />
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${w} ${h}`}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        style={{ filter: 'drop-shadow(0 10px 22px rgba(6, 7, 22, 0.74))' }}
      >
        <defs>
          <linearGradient id={`bg3-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#181936" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#111226" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#191632" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id={`bevel3-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8cecff" />
            <stop offset="48%" stopColor="#7eb6f2" />
            <stop offset="80%" stopColor="#a794ff" />
            <stop offset="100%" stopColor="#c4b5ff" />
          </linearGradient>
        </defs>
        <path d={p(0.75)} fill={`url(#bg3-${uid})`} stroke="#0a0b16" strokeWidth="4.5" />
        <path d={p(2)} fill="none" stroke={`url(#bevel3-${uid})`} strokeWidth="2.6" />
        <path d={p(4.2)} fill="none" stroke="rgba(10, 12, 26, 0.85)" strokeWidth="1.4" />
        <path d={p(5.5)} fill="none" stroke="rgba(148, 206, 255, 0.22)" strokeWidth="0.9" />
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export default function OfficeHudPanels({ officeName, ready = true }: OfficeHudPanelsProps) {
  const profile = getOfficeProfile(officeName);
  const hudScale = useHudScale();

  return (
    <aside
      aria-label="Developer profile, skills, and company impact HUD"
      style={
        hudScale !== null
          ? {
              left: `${Math.round(41 * hudScale)}px`,
              transform: hudScale === 1 ? undefined : `scale(${hudScale})`,
              transformOrigin: 'left center',
            }
          : undefined
      }
      className="press-start-2p-regular pointer-events-auto absolute left-3 right-3 top-14 bottom-3 z-40 flex flex-col justify-start gap-2.5 overflow-y-auto pr-0.5 sm:right-auto sm:left-[41px] sm:top-0 sm:bottom-0 sm:w-[467px] sm:justify-center sm:gap-[8px] sm:overflow-visible sm:pr-0"
    >
      {/* 1. TOP PANEL: USER PROFILE */}
      <motion.div
        initial={{ x: -560, opacity: 0 }}
        animate={ready ? { x: 0, opacity: 1 } : { x: -560, opacity: 0 }}
        transition={{ duration: 0.48, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        <ProfilePanel>
          <div className="flex items-center gap-3.5 px-4 py-3 sm:gap-[14px] sm:px-[15px] sm:py-[12px]">
            {/* Chamfered Metallic Bevel Avatar Portrait */}
            <div
              className="relative h-16 w-16 shrink-0 p-[2px] sm:h-[63px] sm:w-[63px]"
              style={{
                clipPath:
                  'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)',
                background: 'linear-gradient(135deg, #8cecff 0%, #a594ff 100%)',
              }}
            >
              <div
                className="flex h-full w-full items-end justify-center overflow-hidden bg-[#464163]/85"
                style={{
                  clipPath:
                    'polygon(10.5px 0, 100% 0, 100% calc(100% - 10.5px), calc(100% - 10.5px) 100%, 0 100%, 0 10.5px)',
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/profile.png"
                  alt="Mayank Mishra pixel avatar"
                  draggable={false}
                  className="pixel-art h-full w-full origin-bottom scale-[1.22] object-contain object-bottom"
                />
              </div>
            </div>

            {/* Company, Role & Duration Meta */}
            <div className="min-w-0 flex-1 space-y-1 text-[8px] uppercase leading-[1.48] tracking-[0.01em] sm:text-[9px]">
              <p className="truncate text-[#f0f6ff]">
                <span className="text-[#8ad8f5]">COMP:</span>{' '}
                <span className="text-white">{profile.comp}</span>
              </p>
              <p className="truncate text-[#f0f6ff]">
                <span className="text-[#8ad8f5]">ROLE:</span>{' '}
                <span className="text-white">{profile.role}</span>
              </p>
              <p className="truncate text-[#f0f6ff]">
                <span className="text-[#8ad8f5]">TIME:</span>{' '}
                <span className="text-white">{profile.time}</span>
              </p>
            </div>
          </div>
        </ProfilePanel>
      </motion.div>

      {/* 2. MIDDLE PANEL: TECHNOLOGIES & SKILLS */}
      <motion.div
        initial={{ x: -560, opacity: 0 }}
        animate={ready ? { x: 0, opacity: 1 } : { x: -560, opacity: 0 }}
        transition={{ duration: 0.5, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
        className="flex shrink-0 flex-col"
      >
        <SkillsFolderPanel>
          <div className="flex flex-1 flex-col justify-between gap-3.5 px-4 pt-3.5 pb-5 sm:gap-[11px] sm:px-[15px] sm:pt-[11px] sm:pb-[18px]">
            {/* LANGUAGES */}
            <div>
              <h3 className="mb-1.5 text-[11px] uppercase tracking-[0.03em] text-[#8fd8f5] sm:mb-[5px] sm:text-[12px]">
                LANGUAGES
              </h3>
              <div className="flex items-start justify-between gap-x-2 sm:gap-x-[6px]">
                {profile.languages.map((skill) => (
                  <SkillCell key={skill.name} skill={skill} />
                ))}
              </div>
            </div>

            {/* FRAMEWORKS */}
            <div>
              <h3 className="mb-1.5 text-[11px] uppercase tracking-[0.03em] text-[#8fd8f5] sm:mb-[5px] sm:text-[12px]">
                FRAMEWORKS
              </h3>
              <div className="flex items-start justify-between gap-x-2 sm:gap-x-[6px]">
                {profile.frameworks.map((skill) => (
                  <SkillCell key={skill.name} skill={skill} />
                ))}
              </div>
            </div>

            {/* TOOLS & INFRA */}
            <div>
              <h3 className="mb-1.5 text-[11px] uppercase tracking-[0.03em] text-[#8fd8f5] sm:mb-[5px] sm:text-[12px]">
                TOOLS &amp; INFRA
              </h3>
              <div className="grid grid-cols-2 gap-x-2 gap-y-2 sm:flex sm:items-start sm:justify-between sm:gap-x-[6px]">
                {profile.tools.map((skill) => (
                  <SkillCell key={skill.name} skill={skill} compact />
                ))}
              </div>
            </div>
          </div>
        </SkillsFolderPanel>
      </motion.div>

      {/* 3. BOTTOM PANEL: COMPANY IMPACT */}
      <motion.div
        initial={{ x: -560, opacity: 0 }}
        animate={ready ? { x: 0, opacity: 1 } : { x: -560, opacity: 0 }}
        transition={{ duration: 0.48, delay: 0.58, ease: [0.16, 1, 0.3, 1] }}
      >
        <ImpactPanel>
          <div className="px-4 py-3 pr-9 sm:px-[15px] sm:py-[11px] sm:pr-12">
            <h2 className="border-b border-[#7eeeff]/45 pb-1.5 text-[11.5px] uppercase tracking-[0.02em] text-[#95efff] sm:pb-[5px] sm:text-[12.3px]">
              COMPANY IMPACT
            </h2>
            <div className="mt-2 space-y-1.5 text-[8px] uppercase leading-[1.55] tracking-[0.01em] sm:mt-[6px] sm:space-y-[4px] sm:text-[8px]">
              {profile.impact.map((item) => (
                <div key={item.label} className="flex items-start gap-2">
                  <span className="shrink-0 text-[#f0f6ff]">{item.label}</span>
                  <span className="min-w-0 flex-1 text-[#84e6ff]">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </ImpactPanel>
      </motion.div>
    </aside>
  );
}
