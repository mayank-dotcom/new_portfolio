'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import PixelReveal from './PixelReveal';
import {
  Sparkles,
  Database,
} from 'lucide-react';
import {
  SiHtml5,
  SiCss3,
  SiJavascript,
  SiBootstrap,
  SiTailwindcss,
  SiNodedotjs,
  SiExpress,
  SiReact,
  SiNextdotjs,
  SiFirebase,
  SiMongodb,
  SiMysql,
  SiLangchain,
} from 'react-icons/si';

interface HeroSectionProps {
  /** Optional mini character image shown beside "Hello!" */
  miniAvatarSrc?: string;
  /** Optional full-body character image shown along the right edge */
  sideCharacterSrc?: string;
}

const RESUME_SKILLS = [
  { name: 'HTML', Icon: SiHtml5 },
  { name: 'CSS', Icon: SiCss3 },
  { name: 'JavaScript', Icon: SiJavascript },
  { name: 'Bootstrap', Icon: SiBootstrap },
  { name: 'Aceternity', Icon: Sparkles },
  { name: 'Tailwind', Icon: SiTailwindcss },
  { name: 'Node.js', Icon: SiNodedotjs },
  { name: 'Express.js', Icon: SiExpress },
  { name: 'React.js', Icon: SiReact },
  { name: 'Next.js', Icon: SiNextdotjs },
  { name: 'Firebase', Icon: SiFirebase },
  { name: 'MongoDB', Icon: SiMongodb },
  { name: 'VectorDB', Icon: Database },
  { name: 'MySQL', Icon: SiMysql },
  { name: 'LangChain', Icon: SiLangchain },
];

type ContactKind = 'phone' | 'mail' | 'github' | 'linkedin';

const CONTACTS: {
  kind: ContactKind;
  label: string;
  href: string;
  external: boolean;
}[] = [
    {
      kind: 'phone',
      label: '+91 99844 88950',
      href: 'tel:+919984488950',
      external: false,
    },
    {
      kind: 'mail',
      label: 'mayank642work@gmail.com',
      href: 'mailto:mayank642work@gmail.com',
      external: false,
    },
    {
      kind: 'github',
      label: 'mayank-dotcom',
      href: 'https://github.com/mayank-dotcom',
      external: true,
    },
    {
      kind: 'linkedin',
      label: 'Mayank Mishra',
      href: 'https://linkedin.com/in/mayank-mishra-475570328',
      external: true,
    },
  ];

function PixelRetroBadge({ kind }: { kind: ContactKind }) {
  return (
    <span className="relative inline-flex shrink-0">
      {/* 8-bit 3-ray pixel spark burst above badge on hover */}
      <svg
        aria-hidden="true"
        viewBox="0 0 16 7"
        className="pointer-events-none select-none absolute -top-3.5 lg:-top-[clamp(11px,1.09vw,21px)] left-1/2 -translate-x-1/2 w-7 h-3 lg:w-[clamp(22px,2.19vw,42px)] lg:h-[clamp(9px,0.94vw,18px)] pixel-art opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0"
        shapeRendering="crispEdges"
      >
        <g fill="#111111">
          {/* Center vertical ray */}
          <rect x="7" y="0" width="2" height="5" />
          {/* Left diagonal stepped ray */}
          <rect x="2" y="2" width="2" height="2" />
          <rect x="3" y="4" width="2" height="1" />
          <rect x="4" y="5" width="2" height="1" />
          {/* Right diagonal stepped ray */}
          <rect x="12" y="2" width="2" height="2" />
          <rect x="11" y="4" width="2" height="1" />
          <rect x="10" y="5" width="2" height="1" />
        </g>
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="w-8 h-8 lg:w-[clamp(24px,2.5vw,48px)] lg:h-[clamp(24px,2.5vw,48px)] shrink-0 pixel-art transition-transform duration-150 group-hover:-translate-y-0.5"
        shapeRendering="crispEdges"
      >
        {/* White interior (keeps a crisp 1px white gap inside the border on hover) */}
        <rect x="1" y="1" width="14" height="14" fill="#FFFFFF" />

        {/* Inner black fill on hover with 1-unit gap from the outer border */}
        <rect
          x="2"
          y="2"
          width="12"
          height="12"
          fill="#111111"
          className="opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        />

        {/* 8-bit stepped retro notched border */}
        <g fill="#111111">
          <rect x="2" y="0" width="12" height="1" />
          <rect x="2" y="15" width="12" height="1" />
          <rect x="0" y="2" width="1" height="12" />
          <rect x="15" y="2" width="1" height="12" />
          <rect x="1" y="1" width="1" height="1" />
          <rect x="14" y="1" width="1" height="1" />
          <rect x="1" y="14" width="1" height="1" />
          <rect x="14" y="14" width="1" height="1" />
        </g>

        {/* 8-bit pixel icon (black by default, white on hover) */}
        {kind === 'github' ? (
          <>
            {/* Default: black pixel circle + white Octocat */}
            <g className="transition-opacity duration-150 group-hover:opacity-0">
              <rect x="5" y="2" width="6" height="12" fill="#111111" />
              <rect x="3" y="3" width="10" height="10" fill="#111111" />
              <rect x="2" y="5" width="12" height="6" fill="#111111" />
              <rect x="5" y="4" width="1" height="2" fill="#FFFFFF" />
              <rect x="10" y="4" width="1" height="2" fill="#FFFFFF" />
              <rect x="5" y="5" width="6" height="4" fill="#FFFFFF" />
              <rect x="4" y="6" width="8" height="2" fill="#FFFFFF" />
              <rect x="3" y="9" width="2" height="1" fill="#FFFFFF" />
              <rect x="4" y="10" width="2" height="1" fill="#FFFFFF" />
              <rect x="6" y="9" width="4" height="5" fill="#FFFFFF" />
            </g>
            {/* Hover: crisp white Octocat on the inner black square */}
            <g
              fill="#FFFFFF"
              className="opacity-0 transition-opacity duration-150 group-hover:opacity-100"
            >
              <rect x="5" y="4" width="1" height="2" />
              <rect x="10" y="4" width="1" height="2" />
              <rect x="5" y="5" width="6" height="4" />
              <rect x="4" y="6" width="8" height="2" />
              <rect x="3" y="9" width="2" height="1" />
              <rect x="4" y="10" width="2" height="1" />
              <rect x="6" y="9" width="4" height="4" />
            </g>
          </>
        ) : (
          <g
            fill="currentColor"
            className="text-[#111111] transition-colors duration-150 group-hover:text-white"
          >
            {kind === 'phone' && (
              <>
                <rect x="4" y="4" width="3" height="2" />
                <rect x="4" y="6" width="2" height="4" />
                <rect x="6" y="8" width="2" height="2" />
                <rect x="6" y="10" width="6" height="2" />
                <rect x="10" y="9" width="2" height="2" />
              </>
            )}
            {kind === 'mail' && (
              <>
                <rect x="3" y="4" width="10" height="1" />
                <rect x="3" y="11" width="10" height="1" />
                <rect x="3" y="5" width="1" height="6" />
                <rect x="12" y="5" width="1" height="6" />
                <rect x="4" y="5" width="2" height="1" />
                <rect x="10" y="5" width="2" height="1" />
                <rect x="5" y="6" width="2" height="1" />
                <rect x="9" y="6" width="2" height="1" />
                <rect x="7" y="7" width="2" height="1" />
              </>
            )}
            {kind === 'linkedin' && (
              <>
                <rect x="4" y="4" width="2" height="1" />
                <rect x="4" y="6" width="2" height="6" />
                <rect x="7" y="6" width="2" height="6" />
                <rect x="9" y="6" width="2" height="1" />
                <rect x="10" y="7" width="2" height="5" />
              </>
            )}
          </g>
        )}
      </svg>
    </span>
  );
}

function PixelChecker({
  pattern = 'full',
  className = '',
}: {
  pattern?: 'full' | 'mini';
  className?: string;
}) {
  const cells: [number, number, string][] =
    pattern === 'full'
      ? [
        [0, 0, '#222222'],
        [2, 0, '#C8C8C4'],
        [1, 1, '#73736E'],
        [3, 1, '#222222'],
        [0, 2, '#C8C8C4'],
        [2, 2, '#52524E'],
      ]
      : [
        [0, 0, '#222222'],
        [2, 0, '#C8C8C4'],
        [1, 1, '#73736E'],
      ];

  const cols = pattern === 'full' ? 4 : 3;
  const rows = pattern === 'full' ? 3 : 2;
  const unit = 12;

  return (
    <svg
      aria-hidden="true"
      width={cols * unit}
      height={rows * unit}
      viewBox={`0 0 ${cols * unit} ${rows * unit}`}
      className={`pointer-events-none select-none ${className}`}
    >
      {cells.map(([col, row, fill]) => (
        <rect
          key={`${col}-${row}`}
          x={col * unit + 1}
          y={row * unit + 1}
          width={unit - 2}
          height={unit - 2}
          rx={1.5}
          fill={fill}
        />
      ))}
    </svg>
  );
}

function PixelCornerL({ className = '' }: { className?: string }) {
  const squareSize = 10;
  const step = 15;
  const total = 2 * step + squareSize;
  const cells: [number, number][] = [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [0, 2],
  ];

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className={`pointer-events-none select-none ${className}`}
    >
      {cells.map(([col, row]) => (
        <rect
          key={`${col}-${row}`}
          x={col * step}
          y={row * step}
          width={squareSize}
          height={squareSize}
          fill="#1B1B19"
        />
      ))}
    </svg>
  );
}

function SectionHeading({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3.5 lg:gap-[clamp(0.7rem,1.1vw,1.35rem)]">
      <span
        aria-hidden="true"
        className="w-2.5 h-2.5 sm:w-3 sm:h-3 lg:w-[clamp(10px,0.94vw,18px)] lg:h-[clamp(10px,0.94vw,18px)] rounded-[3px] bg-[#222222] shrink-0"
      />
      <h2 className="press-start-2p-regular text-[1.1rem] sm:text-[1.45rem] lg:text-[clamp(1.45rem,2.375vw,2.85rem)] tracking-[-0.02em] leading-[1.2] text-[#222222] shrink-0">
        {children}
      </h2>
      <span
        aria-hidden="true"
        className="h-[1.5px] flex-1 bg-[#222222]"
      />
    </div>
  );
}

export default function HeroSection({
  miniAvatarSrc,
  sideCharacterSrc,
}: HeroSectionProps) {
  const animIframeRef = useRef<HTMLIFrameElement>(null);
  const skillsListRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const sendLeanTarget = () => {
      const iframe = animIframeRef.current;
      const win = iframe?.contentWindow;
      const listEl = skillsListRef.current;
      if (!iframe || !win || !listEl) return;

      const iframeRect = iframe.getBoundingClientRect();
      if (iframeRect.width === 0 || iframeRect.height === 0) return;

      // Left-column boxes in the 3x5 Skills grid: indices 0 (HTML), 3 (Bootstrap), 6 (Node.js), 9 (Next.js), 12 (VectorDB)
      const items = Array.from(listEl.children) as HTMLElement[];
      const leftColIndices = [0, 3, 6, 9, 12];
      const leftBoxes = leftColIndices
        .map((idx) => items[idx]?.firstElementChild as HTMLElement | undefined)
        .filter((el): el is HTMLElement => Boolean(el))
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            left: r.left - iframeRect.left,
            top: r.top - iframeRect.top,
            bottom: r.bottom - iframeRect.top,
            width: r.width,
            height: r.height,
          };
        });

      const bootstrapBox = leftBoxes[1];
      const nodeBox = leftBoxes[2] || leftBoxes[1] || leftBoxes[0];
      if (!nodeBox) return;

      win.postMessage(
        {
          type: 'pebble-lean-target',
          boxLeft: nodeBox.left,
          boxTop: nodeBox.top,
          bootstrapBottom: bootstrapBox ? bootstrapBox.bottom : nodeBox.top - 12,
          boxWidth: nodeBox.width,
          boxHeight: nodeBox.height,
          leftBoxes,
        },
        '*'
      );
    };

    const handleMouseMove = (e: MouseEvent) => {
      const iframe = animIframeRef.current;
      const win = iframe?.contentWindow;
      if (!iframe || !win) return;
      const rect = iframe.getBoundingClientRect();
      win.postMessage(
        {
          type: 'pebble-mouse',
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        },
        '*'
      );
    };

    const handleMouseLeave = () => {
      animIframeRef.current?.contentWindow?.postMessage(
        { type: 'pebble-mouse-leave' },
        '*'
      );
    };

    const iframeEl = animIframeRef.current;
    iframeEl?.addEventListener('load', sendLeanTarget);
    const t1 = window.setTimeout(sendLeanTarget, 120);
    const t2 = window.setTimeout(sendLeanTarget, 600);

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(sendLeanTarget)
        : null;
    if (ro && skillsListRef.current) ro.observe(skillsListRef.current);

    window.addEventListener('resize', sendLeanTarget);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      iframeEl?.removeEventListener('load', sendLeanTarget);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro?.disconnect();
      window.removeEventListener('resize', sendLeanTarget);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <section
      id="hero"
      aria-label="Introduction"
      className="snap-section bg-white font-[family-name:var(--font-geist-mono)] relative z-20 min-h-screen min-h-[100dvh] w-full text-[#222222] overflow-hidden flex items-stretch"
    >
      <PixelReveal />
      {/* Decorative Pixel Checkerboard & Corner L Accents */}
      <PixelCornerL
        className="hidden lg:block absolute top-[clamp(0.75rem,1.15vw,1.5rem)] left-[clamp(0.75rem,1.15vw,1.5rem)] w-[clamp(34px,2.8vw,48px)] h-[clamp(34px,2.8vw,48px)] opacity-95"
      />
      <PixelCornerL
        className="hidden lg:block absolute bottom-[clamp(0.75rem,1.15vw,1.5rem)] left-[clamp(0.75rem,1.15vw,1.5rem)] w-[clamp(34px,2.8vw,48px)] h-[clamp(34px,2.8vw,48px)] -scale-y-100 opacity-95"
      />
      <PixelChecker
        pattern="full"
        className="absolute top-4 right-4 scale-75 origin-top-right sm:scale-100 sm:top-7 sm:right-7 lg:top-[clamp(1.75rem,3.1vw,3.75rem)] lg:right-[clamp(2rem,3.75vw,4.5rem)] opacity-90"
      />
      <PixelChecker
        pattern="full"
        className="hidden lg:block absolute bottom-[clamp(1.75rem,2.8vw,3.5rem)] right-[clamp(2rem,3.75vw,4.5rem)] opacity-75 rotate-180"
      />

      {/* Overlay Pebble-Walk Pixel Character (no extra layout space, elevated z-index) */}
      <iframe
        ref={animIframeRef}
        src="/animations/pebble-walk.html"
        title="Pixel character pebble walk animation"
        aria-hidden="true"
        tabIndex={-1}
        className="hidden lg:block pointer-events-none select-none absolute inset-0 w-full h-full z-30 border-0 bg-transparent"
      />

      {/* Full-bleed Hero Content Container */}
      <motion.div
        initial={{ opacity: 0.94, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full px-5 py-6 pb-9 sm:px-8 sm:py-8 lg:px-[clamp(2.25rem,4.375vw,5.25rem)] lg:py-[clamp(1.75rem,3.44vw,4.125rem)] flex"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-[31.5%_1fr] gap-6 sm:gap-9 lg:gap-[clamp(3.25rem,7.5vw,9rem)] items-stretch">
          {/* Left Column: Full-height Pixel Art Portrait */}
          <div className="w-full max-w-[230px] sm:max-w-[320px] lg:max-w-none mx-auto lg:mx-0 flex drop-shadow-[0_14px_26px_rgba(0,0,0,0.14)]">
            <div
              className="relative w-full aspect-[3/4.1] sm:aspect-[3/4.3] lg:aspect-auto lg:h-full lg:min-h-[calc(100dvh-clamp(3.5rem,6.88vw,8.25rem))] overflow-hidden bg-[#9AB1A6]"
              style={{
                clipPath:
                  'polygon(16px 0, calc(100% - 16px) 0, calc(100% - 16px) 8px, calc(100% - 8px) 8px, calc(100% - 8px) 16px, 100% 16px, 100% calc(100% - 16px), calc(100% - 8px) calc(100% - 16px), calc(100% - 8px) calc(100% - 8px), calc(100% - 16px) calc(100% - 8px), calc(100% - 16px) 100%, 16px 100%, 16px calc(100% - 8px), 8px calc(100% - 8px), 8px calc(100% - 16px), 0 calc(100% - 16px), 0 16px, 8px 16px, 8px 8px, 16px 8px)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/mayanksidebar.png"
                alt="Mayank Mishra pixel art portrait"
                className="w-full h-full object-cover object-top -translate-y-2 scale-[1.03] pixel-art block select-none"
                draggable={false}
              />
            </div>
          </div>

          {/* Right Area: Full-height Editorial Columns + Bottom Contact Strip */}
          <div className="flex flex-col justify-between gap-8 sm:gap-10 lg:pt-[clamp(1rem,2.5vw,3rem)] lg:pb-[clamp(0.25rem,0.625vw,0.75rem)] min-w-0">
            {/* Upper Two-Column Grid */}
            <div className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-8 sm:gap-10 lg:gap-[clamp(3.25rem,7.5vw,9rem)] items-start">
              {/* Middle Column: Hello!, Bio, Education */}
              <div className="flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex items-end gap-4 sm:gap-5">
                    <h1 className="press-start-2p-regular text-[2.1rem] sm:text-[3rem] lg:text-[clamp(2.85rem,4.75vw,5.7rem)] tracking-[-0.02em] leading-[1.1] text-[#222222]">
                      Hello!
                    </h1>

                    {/* Reserved slot for mini character appearance beside "Hello!" */}
                    {miniAvatarSrc && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={miniAvatarSrc}
                        alt="Mayank mini character"
                        className="w-14 h-14 sm:w-20 sm:h-20 object-contain shrink-0 select-none"
                      />
                    )}
                  </div>

                  <p className="mt-4 sm:mt-6 lg:mt-[clamp(1rem,1.875vw,2.25rem)] text-[13px] sm:text-[14.5px] lg:text-[clamp(12px,1.133vw,22px)] leading-[1.7] text-[#4A4A47] max-w-[48ch]">
                    I&apos;m Mayank Mishra, a Full Stack &amp; AI Developer based
                    in Lucknow. I build fast, intuitive web applications with
                    Next.js, React, and Node.js, and craft intelligent AI-powered
                    experiences using LangChain and modern LLMs.
                  </p>

                  <div className="mt-5 sm:mt-7 lg:mt-[clamp(1.25rem,2.19vw,2.625rem)] flex items-center gap-3 sm:gap-4">
                    <p className="text-[14.5px] sm:text-[16.5px] lg:text-[clamp(13.5px,1.289vw,25px)] font-normal text-[#2D2D2B]">
                      Hope you enjoy my portfolio!
                    </p>
                    <PixelChecker pattern="mini" className="opacity-85 shrink-0" />
                  </div>
                </div>

                {/* Education */}
                <div className="mt-8 sm:mt-10 lg:mt-[clamp(2.25rem,4.375vw,5.25rem)]">
                  <SectionHeading>Education</SectionHeading>
                  <p className="mt-3.5 sm:mt-4 lg:mt-[clamp(0.75rem,1.25vw,1.5rem)] text-[13px] sm:text-[14.5px] lg:text-[clamp(12px,1.133vw,22px)] font-bold text-[#232321] leading-[1.5]">
                    Dr. APJ Abdul Kalam Technical University
                    <br />
                    Bachelor of Technology (B.Tech) | 2022 – 2026
                  </p>
                  <p className="mt-2.5 sm:mt-3 lg:mt-[clamp(0.5rem,0.94vw,1.125rem)] text-[12px] sm:text-[13.5px] lg:text-[clamp(11px,1.055vw,20px)] text-[#4E4E4B]">
                    Focused on Full Stack Engineering, AI Systems &amp; Modern Web
                    Architecture.
                  </p>
                </div>
              </div>

              {/* Right Column: Resume Skills */}
              <div className="relative flex flex-col justify-between md:pr-2 lg:pr-[clamp(0.5rem,1.25vw,1.5rem)] min-w-0">
                <div>
                  <SectionHeading>Skills</SectionHeading>
                  <ul
                    ref={skillsListRef}
                    aria-label="Technical skills from resume"
                    className="font-playpen mt-4 sm:mt-5 lg:mt-[clamp(1rem,1.56vw,1.875rem)] grid grid-cols-3 gap-2.5 sm:gap-3.5 lg:gap-[clamp(10px,1.094vw,21px)] w-full sm:max-w-[310px] md:max-w-[290px] lg:max-w-[clamp(240px,22.66vw,435px)]"
                  >
                    {RESUME_SKILLS.map(({ name, Icon }) => (
                      <li key={name}>
                        <div
                          title={name}
                          aria-label={name}
                          tabIndex={0}
                          className="group aspect-square bg-[#1E1E1C] text-white flex flex-col items-center justify-center gap-1.5 lg:gap-[clamp(4px,0.47vw,9px)] px-1 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#383836] hover:text-[#F4F4F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#222222]"
                          style={{
                            clipPath:
                              'polygon(8px 0, calc(100% - 8px) 0, calc(100% - 8px) 4px, calc(100% - 4px) 4px, calc(100% - 4px) 8px, 100% 8px, 100% calc(100% - 8px), calc(100% - 4px) calc(100% - 8px), calc(100% - 4px) calc(100% - 4px), calc(100% - 8px) calc(100% - 4px), calc(100% - 8px) 100%, 8px 100%, 8px calc(100% - 4px), 4px calc(100% - 4px), 4px calc(100% - 8px), 0 calc(100% - 8px), 0 8px, 4px 8px, 4px 4px, 8px 4px)',
                          }}
                        >
                          <Icon
                            className="w-8 h-8 sm:w-6.5 sm:h-6.5 lg:w-[clamp(20px,2.03vw,39px)] lg:h-[clamp(20px,2.03vw,39px)] transition-transform duration-200 group-hover:scale-110"
                            aria-hidden="true"
                          />
                          <span className="text-[11.5px] sm:text-[10px] lg:text-[clamp(8.5px,0.78vw,15px)] font-semibold tracking-wide text-center leading-tight text-white group-hover:text-[#D5D5D0]">
                            {name}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Reserved right-edge slot for full-body character asset (to be added later) */}
                {sideCharacterSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sideCharacterSrc}
                    alt="Mayank side character"
                    className="hidden lg:block pointer-events-none select-none absolute -right-12 top-1/2 -translate-y-1/2 w-40 xl:w-48 object-contain"
                  />
                )}
              </div>
            </div>

            {/* Bottom Contact Strip (hidden on phone view; visible sm+) */}
            <div className="hidden sm:grid pt-4 pb-1 sm:pt-8 sm:pb-0 lg:pt-[clamp(1.75rem,3.125vw,3.75rem)] sm:grid-cols-2 lg:flex lg:flex-nowrap lg:items-center lg:justify-between gap-x-4 lg:gap-x-[clamp(1rem,1.875vw,2.25rem)] gap-y-3.5">
              {CONTACTS.map(({ kind, label, href, external }) => (
                <a
                  key={label}
                  href={href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  className="group inline-flex min-w-0 items-center gap-2.5 lg:gap-[clamp(8px,0.78vw,15px)] text-[11.5px] sm:text-[12px] lg:text-[clamp(10.5px,0.977vw,18.5px)] font-normal text-[#333330] hover:text-[#111111] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#222222] rounded-[2px]"
                >
                  <PixelRetroBadge kind={kind} />
                  <span className="truncate lg:whitespace-nowrap">{label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
