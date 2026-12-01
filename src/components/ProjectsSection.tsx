'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import SeatedCharacterSvg from './SeatedCharacterSvg';
import { LandscapePromptDialog, useIsPortraitPhone } from './LandscapeOrientation';

// Exact native dimensions of public/Cozy Retro Streaming Desk.png
const DESK_W = 1672;
const DESK_H = 941;

// Exact CRT inner glass bezel inside the desk monitor (to the left of the knobs panel)
const MONITOR_SCREEN = { x: 634, y: 320, w: 338, h: 222 } as const;

// Exact pixel-art retro folder sprite matching the reference icon (33x27 pixels).
// Colors: '.' transparent, 'O' olive rim (#999900), 'K' black shadow (#000000),
// 'W' white highlight (#ffffff), 'Y' pale yellow (#ffff98), 'P' peach dither (#ffcc96).
const FOLDER_PALETTE: Record<string, string> = {
  O: '#999900',
  K: '#000000',
  W: '#ffffff',
  Y: '#ffff98',
  P: '#ffcc96',
};

const FOLDER_ROWS: readonly string[] = [
  '....OOOOOOOOOK...................',
  '...OWYYYYYYYYOK..................',
  '..OWYYYYYYYYYYOK.................',
  '.OWYYYYYYYYYYYYOK................',
  'OPPPPPPPPPPPPPPPOOOOOOOOOOOOOO...',
  'OWWWWWWWWWWWWWWWWWWWWWWWWWWWWOK..',
  'OWYYYYYYYYYYYYYYYYYYYPYYPYYYPYOK.',
  'OWYYYYYYYYYYYYYPYPYPYYYPYYYPYPOK.',
  'OWYYYYYYYYYYYYYYYYYYYYPYYPPYYYOK.',
  'OWYYYYYYYYYYYYYYYYPYPYYYPYYYYPOK.',
  'OWYYYYYYYYYYPYPYPYYYYYYYYPYPYPOK.',
  'OWYYYYYYYYYYYYYYYYPYPYPYPYYYPYOK.',
  'OWYYYYYYYYPYYYYPYYYYYYYPYYPPYPOK.',
  'OWYYYYYYYYYYYPYYPYPYYPYYPYYYPYOK.',
  'OWYYYYYYPYYYYYYYYYYYPYPYYPPYYPOK.',
  'OWYYYYYYYYPYPYPYPPYPYYYYPYYPPYOK.',
  'OWYYYYPYYYYYYYYYYYYYPYPPYPPPYPOK.',
  'OWYYYYYYPYYYPYPYPYPYYPYYPYYPPPOK.',
  'OWYYYYYYYYYPYYYYYPYPPYPPYPPYPYOK.',
  'OWYPYPYYPYPYYPYPYYYYYPPPPYPPPPPK.',
  'OWYYYYYYYYYPYYPYPPYPPYYYPPPPYPOK.',
  'OWYYPYPYYPYYYPYPYYPYYPPPYPYYPPOK.',
  'OWPYYYYYPYYPPYYPYPYYPPPYPPPPPPOK.',
  'OWYYYPYPYYPYYPPYPYPPYYPPPYPPPPOK.',
  'OWPYPYPYYPYPYYYPYPYYPPYPYPPPYPOK.',
  'OOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOK.',
  '.KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.',
];

const DESKTOP_FOLDERS: ReadonlyArray<{
  id: string;
  label: string;
  url: string;
  description: string;
  stack: string;
}> = [
    {
      id: 'rudranex',
      label: 'Rudranex',
      url: 'https://www.rudranex.com/',
      description: 'AI-enabled learning platform for teachers & students.',
      stack: 'MERN • LangChain • PostgreSQL',
    },
    {
      id: 'rudra-coder',
      label: 'Rudra-Coder',
      url: 'https://www.rudracoder.com/',
      description: 'AI platform to build web apps & websites with AI.',
      stack: 'MERN • LangChain • PostgreSQL',
    },
    {
      id: 'niyojaka',
      label: 'Niyojaka',
      url: 'https://niyojaka-2njz.vercel.app/',
      description: 'AI agent that automatically replies to Gmails.',
      stack: 'MERN • Next.js • LangChain • Gmail API',
    },
    {
      id: 'jury',
      label: 'Jury',
      url: 'https://jury-front.vercel.app/',
      description: 'Evaluates and rates UI designs automatically.',
      stack: 'MERN Stack',
    },
    {
      id: 'erp-system',
      label: 'ERP System',
      url: 'https://maintonia.vercel.app/',
      description: 'Company attendance & internal ERP management system.',
      stack: 'React.js • Django',
    },
  ];

// Hero-section retro stepped speech bubble geometry & colors
const SPEECH_FRAME_CLIP =
  'polygon(12px 0, calc(100% - 12px) 0, calc(100% - 12px) 4px, calc(100% - 4px) 4px, calc(100% - 4px) 12px, 100% 12px, 100% calc(100% - 12px), 100% 100%, 12px 100%, 12px calc(100% - 4px), 4px calc(100% - 4px), 4px calc(100% - 12px), 0 calc(100% - 12px), 0 12px, 4px 12px, 4px 4px, 12px 4px)';
const SPEECH_PAPER_CLIP =
  'polygon(8px 0, calc(100% - 8px) 0, calc(100% - 8px) 3px, calc(100% - 3px) 3px, calc(100% - 3px) 8px, 100% 8px, 100% calc(100% - 8px), 100% 100%, 8px 100%, 8px calc(100% - 3px), 3px calc(100% - 3px), 3px calc(100% - 8px), 0 calc(100% - 8px), 0 8px, 3px 8px, 3px 3px, 8px 3px)';

const GUIDE_SPEECH_TEXT =
  "Hi, I'm Mayank! Hover a folder for specs, double-click to launch it, or click me to ask about my projects.";

const QUICK_PROMPTS = [
  'Rudranex?',
  'Rudra-Coder?',
  'Niyojaka?',
  'Jury?',
  'ERP System?',
] as const;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

function RetroFolderIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 33 27"
      shapeRendering="crispEdges"
      className={className}
    >
      {FOLDER_ROWS.map((row, y) =>
        Array.from(row).map((ch, x) => {
          const fill = FOLDER_PALETTE[ch];
          return fill ? (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
          ) : null;
        })
      )}
    </svg>
  );
}

// Pixelated 4-color waving Windows XP flag icon (20x14 crisp pixel grid).
const WIN_FLAG_PALETTE: Record<string, string> = {
  R: '#ec4422', // red-orange
  r: '#ff8050', // red highlight
  A: '#b2220e', // red shade
  G: '#76c218', // green
  g: '#b0e84c', // green highlight
  E: '#4c860c', // green shade
  B: '#1892ee', // blue
  b: '#66caff', // blue highlight
  F: '#0e62b2', // blue shade
  Y: '#f2ba12', // yellow
  y: '#ffe456', // yellow highlight
  Z: '#b88008', // yellow shade
};

const WIN_FLAG_ROWS: readonly string[] = [
  '....rrrrrr..........',
  '...rRRRRRRA...ggggg.',
  '...rRRRRRRA..gGGGGGE',
  '..rRRRRRRRA..gGGGGGE',
  '..rRRRRRRRA.gGGGGGE.',
  '..rAAAAAA...gGGGGGE.',
  '............EEEEEE..',
  '..bbbbbb............',
  '.bBBBBBBF...yyyyy...',
  '.bBBBBBBF..yYYYYYYZ.',
  'bBBBBBBBF..yYYYYYYZ.',
  'bBBBBBBBF.yYYYYYYZ..',
  'bFFFFFF...yYYYYYYZ..',
  '..........ZZZZZZZ...',
];

function PixelWindowsIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 14"
      shapeRendering="crispEdges"
      className={className}
    >
      {WIN_FLAG_ROWS.map((row, y) =>
        Array.from(row).map((ch, x) => {
          const fill = WIN_FLAG_PALETTE[ch];
          return fill ? (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
          ) : null;
        })
      )}
    </svg>
  );
}

function PixelSpeakerIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 11 10"
      shapeRendering="crispEdges"
      className={className}
    >
      {/* Speaker body & cone */}
      <rect x="0" y="3" width="2" height="4" fill="#d9f0ff" />
      <rect x="2" y="2" width="1" height="6" fill="#eef8ff" />
      <rect x="3" y="1" width="1" height="8" fill="#ffffff" />
      <rect x="4" y="0" width="1" height="10" fill="#eef8ff" />
      {/* Sound waves */}
      <rect x="6" y="3" width="1" height="4" fill="#cce9ff" />
      <rect x="8" y="2" width="1" height="1" fill="#cce9ff" />
      <rect x="9" y="3" width="1" height="4" fill="#b4dcff" />
      <rect x="8" y="7" width="1" height="1" fill="#cce9ff" />
    </svg>
  );
}

function PixelBatteryIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 8"
      shapeRendering="crispEdges"
      className={className}
    >
      {/* Battery shell outline */}
      <rect x="0" y="0" width="10" height="1" fill="#e6f4ff" />
      <rect x="0" y="7" width="10" height="1" fill="#cce6ff" />
      <rect x="0" y="1" width="1" height="6" fill="#e6f4ff" />
      <rect x="9" y="1" width="1" height="6" fill="#cce6ff" />
      {/* Right terminal nub */}
      <rect x="10" y="2" width="2" height="4" fill="#d9efff" />
      {/* Inner dark blue charge bar matching reference */}
      <rect x="2" y="2" width="6" height="4" fill="#174c8f" />
    </svg>
  );
}

// Subtle pixel-art steam wisps anchored right above the coffee mug rim (cx = 624, y = 710),
// blending warmly with the left-window golden sunlight and dark keyboard shadow.
const STEAM_WISPS: ReadonlyArray<{
  id: string;
  x: number;
  y: number;
  dur: string;
  delay: string;
  peak: string;
  mid: string;
  driftMid: string;
  driftEnd: string;
  blocks: readonly [number, number, number, number][];
}> = [
    {
      id: 'wisp-left',
      x: 598,
      y: 668,
      dur: '4.4s',
      delay: '0s',
      peak: '0.46',
      mid: '0.35',
      driftMid: '7px',
      driftEnd: '15px',
      blocks: [
        [8, 0, 8, 6],
        [4, 6, 12, 6],
        [0, 12, 10, 8],
        [6, 20, 12, 6],
        [10, 26, 8, 8],
        [4, 34, 8, 6],
      ],
    },
    {
      id: 'wisp-center',
      x: 618,
      y: 662,
      dur: '3.9s',
      delay: '-1.4s',
      peak: '0.42',
      mid: '0.32',
      driftMid: '5px',
      driftEnd: '12px',
      blocks: [
        [4, 0, 10, 6],
        [10, 6, 8, 6],
        [6, 12, 10, 8],
        [0, 20, 12, 6],
        [6, 26, 10, 8],
        [10, 34, 6, 6],
      ],
    },
    {
      id: 'wisp-right',
      x: 636,
      y: 670,
      dur: '4.7s',
      delay: '-2.7s',
      peak: '0.38',
      mid: '0.28',
      driftMid: '8px',
      driftEnd: '16px',
      blocks: [
        [6, 0, 8, 6],
        [0, 6, 10, 6],
        [6, 12, 10, 6],
        [10, 18, 8, 8],
        [4, 26, 10, 6],
        [0, 32, 8, 6],
      ],
    },
  ];

export default function ProjectsSection() {
  const isPortraitPhone = useIsPortraitPhone();
  const sectionRef = useRef<HTMLElement>(null);
  const [hasPoweredOn, setHasPoweredOn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState('--:--');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [desktopScale, setDesktopScale] = useState<number | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [bubbleTypedCount, setBubbleTypedCount] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask me about Rudranex, Rudra-Coder, Niyojaka, Jury, or the Django ERP System!',
    },
  ]);
  const chatLogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFullscreen) {
      setBubbleTypedCount(0);
      setChatOpen(false);
      return;
    }
    setBubbleTypedCount(0);
    let intervalId: number | null = null;
    const startDelay = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setBubbleTypedCount((prev) => {
          if (prev >= GUIDE_SPEECH_TEXT.length) {
            if (intervalId !== null) window.clearInterval(intervalId);
            return prev;
          }
          return prev + 1;
        });
      }, 24);
    }, 220);
    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (chatOpen && chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [chatMessages, chatOpen, isReplying]);

  const handleSendQuestion = async (rawQuestion?: string) => {
    const question = (rawQuestion ?? chatInput).trim();
    if (!question || isReplying) return;

    const nextMessages: ChatMessage[] = [
      ...chatMessages,
      { role: 'user', content: question },
    ];
    setChatMessages(nextMessages);
    if (!rawQuestion) setChatInput('');
    setIsReplying(true);

    try {
      const res = await fetch('/api/project-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = (await res.json()) as { reply?: string };
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            data.reply ||
            'Double-click any project folder on the left to open it live!',
        },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Connection hiccup — please ask again in a moment!',
        },
      ]);
    } finally {
      setIsReplying(false);
    }
  };

  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 640) {
        setDesktopScale(null);
        return;
      }
      // Lock proportions to the 1920x1080 @ 150% (1280x620) reference viewport.
      const next = Math.min(vw / 1280, vh / 620);
      setDesktopScale(Math.max(0.55, Math.min(2.2, next)));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setClockText(`${hh}:${mm}`);
    };
    updateClock();
    const id = window.setInterval(updateClock, 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (isPortraitPhone) {
      setHasPoweredOn(false);
      setIsFullscreen(false);
      return;
    }

    const el = sectionRef.current;
    if (!el) return;

    let timerId: number | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          if (timerId === null) {
            timerId = window.setTimeout(() => {
              setHasPoweredOn(true);
              timerId = null;
            }, 2000);
          }
        } else {
          if (timerId !== null) {
            window.clearTimeout(timerId);
            timerId = null;
          }
          setHasPoweredOn(false);
          setIsFullscreen(false);
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(el);
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      observer.disconnect();
    };
  }, [isPortraitPhone]);

  useEffect(() => {
    document.documentElement.classList.toggle('hide-page-scrollbar', isFullscreen);

    if (!isFullscreen) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => { });
      }
      return;
    }

    const enterBrowserFullscreen = () => {
      if (window.innerWidth < 640) return;
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => { });
      }
    };

    enterBrowserFullscreen();

    // If the browser blocks automatic fullscreen after scroll, activate on the first click/key gesture.
    const onFirstGesture = () => {
      enterBrowserFullscreen();
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true });
    window.addEventListener('keydown', onFirstGesture, { once: true });

    return () => {
      document.documentElement.classList.remove('hide-page-scrollbar');
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, [isFullscreen]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      aria-label="Projects"
      className="snap-section relative h-screen h-[100dvh] w-full overflow-hidden bg-[#1e1620] select-none"
    >
      <svg
        viewBox={`0 0 ${DESK_W} ${DESK_H}`}
        preserveAspectRatio="xMidYMid slice"
        className={isPortraitPhone ? 'hidden' : 'block h-full w-full'}
        role="img"
        aria-label="Cozy retro pixel-art desk with steaming coffee and CRT monitor"
      >
        <defs>
          {/* Warm golden-hour sunlit gradient so steam blends naturally with window light & room shadow */}
          <linearGradient id="sunlitSteamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff8de" stopOpacity="1" />
            <stop offset="50%" stopColor="#ffe5b2" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#f2c494" stopOpacity="0.52" />
          </linearGradient>

          {/* Soft vertical fade mask above cup so steam emerges smoothly and dissolves before screen */}
          <linearGradient id="steamVerticalMaskGrad" x1="0" y1="716" x2="0" y2="545" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="16%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="68%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <mask id="coffeeSteamMask">
            <rect x="570" y="545" width="120" height="175" fill="url(#steamVerticalMaskGrad)" />
          </mask>
          <filter id="steamSoften" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>

        {/* Base cozy retro pixel desk */}
        <image
          href="/Cozy Retro Streaming Desk.png"
          x="0"
          y="0"
          width={DESK_W}
          height={DESK_H}
          preserveAspectRatio="none"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Sunlit pixel-art coffee steam blended into room lighting */}
        <g mask="url(#coffeeSteamMask)" style={{ mixBlendMode: 'screen' }}>
          {STEAM_WISPS.map((wisp) => {
            const wispStyle = {
              '--steam-dur': wisp.dur,
              '--steam-delay': wisp.delay,
              '--steam-peak': wisp.peak,
              '--steam-mid': wisp.mid,
              '--steam-drift-mid': wisp.driftMid,
              '--steam-drift-end': wisp.driftEnd,
            } as CSSProperties;
            return (
              <g key={wisp.id} className="coffee-steam-wisp" style={wispStyle}>
                {/* Subtle sunlit atmospheric aura matching warm window light */}
                <g filter="url(#steamSoften)" opacity="0.7">
                  {wisp.blocks.map(([bx, by, bw, bh], i) => (
                    <rect
                      key={`glow-${i}`}
                      x={wisp.x + bx - 2}
                      y={wisp.y + by - 1}
                      width={bw + 4}
                      height={bh + 2}
                      fill="#ffdfa3"
                    />
                  ))}
                </g>
                {/* Crisp retro pixel steam puffs */}
                <g shapeRendering="crispEdges">
                  {wisp.blocks.map(([bx, by, bw, bh], i) => (
                    <rect
                      key={`px-${i}`}
                      x={wisp.x + bx}
                      y={wisp.y + by}
                      width={bw}
                      height={bh}
                      fill="url(#sunlitSteamGrad)"
                    />
                  ))}
                </g>
              </g>
            );
          })}
        </g>

        {/* CRT Monitor Screen (TV power-on effect plays once when entering Projects) */}
        <foreignObject
          x={MONITOR_SCREEN.x}
          y={MONITOR_SCREEN.y}
          width={MONITOR_SCREEN.w}
          height={MONITOR_SCREEN.h}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[4px] bg-transparent">
            {hasPoweredOn && (
              <div
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget) setIsFullscreen(true);
                }}
                className="crt-tv-power-on relative h-full w-full overflow-hidden"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 48%, rgba(20, 22, 26, 0.92) 0%, rgba(10, 12, 15, 0.97) 72%, rgba(4, 5, 7, 1) 100%)',
                  boxShadow:
                    'inset 0 0 22px rgba(255, 255, 255, 0.05), inset 0 0 4px rgba(255, 248, 225, 0.12)',
                }}
              >
                {/* Classic CRT scanlines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, transparent 0px, transparent 3px, rgba(0, 0, 0, 0.6) 3px, rgba(0, 0, 0, 0.6) 5px)',
                  }}
                />

                {/* Preserve subtle diagonal glass sheen matching the pixel artwork */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(255, 248, 230, 0.07) 0%, rgba(255, 248, 230, 0.03) 44%, transparent 45%)',
                  }}
                />

                {/* Brief phosphor bloom flash during the 1-shot TV turn-on */}
                <div
                  aria-hidden="true"
                  className="crt-tv-phosphor-flash pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at center, rgba(255, 252, 240, 0.95) 0%, rgba(210, 225, 235, 0.42) 55%, transparent 100%)',
                  }}
                />
              </div>
            )}
          </div>
        </foreignObject>
      </svg>

      {isPortraitPhone && (
        <div className="absolute inset-0 z-50">
          <LandscapePromptDialog sectionLabel="Projects" />
        </div>
      )}

      {!isPortraitPhone && isFullscreen && (
        <div className="fixed inset-0 z-50 h-screen h-[100dvh] w-screen overflow-hidden bg-[#1e4a8a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/projects-desktop-bg.jpg"
            alt="Projects desktop landscape"
            draggable={false}
            className="pixel-art block h-full w-full object-cover object-center"
          />

          {/* Desktop Project Folders (rendered behind the CRT scanline grid & vignette) */}
          <div
            aria-label="Project folders"
            onClick={() => setSelectedFolderId(null)}
            className="press-start-2p-regular absolute top-0 left-0 z-10 flex flex-col content-start items-stretch pb-20 sm:flex-wrap sm:items-start sm:gap-7 sm:p-10 sm:pb-24"
            style={
              desktopScale !== null
                ? {
                  width: `${100 / desktopScale}%`,
                  height: `${100 / desktopScale}%`,
                  transform: desktopScale === 1 ? undefined : `scale(${desktopScale})`,
                  transformOrigin: 'top left',
                }
                : { width: '100%', height: '100%' }
            }
          >
            <div className="grid grid-cols-3 gap-2 px-3 pt-4 sm:contents">
              {DESKTOP_FOLDERS.map((folder) => {
                const isSelected = selectedFolderId === folder.id;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    aria-label={`${folder.label}: ${folder.description} (${folder.stack}). Double-click to open.`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFolderId(folder.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      window.open(folder.url, '_blank', 'noopener,noreferrer');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        window.open(folder.url, '_blank', 'noopener,noreferrer');
                      }
                    }}
                    className={`group relative flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-[2px] px-1.5 py-2 transition-colors hover:z-30 focus-visible:z-30 sm:w-[116px] sm:gap-2 sm:px-2 sm:py-2.5 ${isSelected
                        ? 'bg-[#0b3d91]/55 outline outline-1 outline-dashed outline-[#fffbe0]'
                        : 'hover:bg-[#0b3d91]/35 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#fffbe0]/80'
                      }`}
                  >
                    <RetroFolderIcon className="h-[44px] w-[54px] shrink-0 drop-shadow-[2px_3px_0_rgba(0,0,0,0.45)] transition-transform duration-100 group-hover:-translate-y-0.5 sm:h-[62px] sm:w-[76px]" />
                    <span
                      className="text-center text-[7.5px] leading-[1.45] tracking-[0.02em] text-white sm:text-[9.5px]"
                      style={{
                        textShadow:
                          '1px 1px 0 #000000, -1px -1px 0 #000000, 1px -1px 0 #000000, -1px 1px 0 #000000, 0 2px 0 #000000',
                      }}
                    >
                      {folder.label}
                    </span>

                    {/* Retro XP Desktop Hover Tooltip (desktop/tablet only) */}
                    <span
                      role="tooltip"
                      className="pointer-events-none hidden sm:block absolute top-1 left-[calc(100%+10px)] z-30 w-[252px] -translate-x-1 border border-[#141414] bg-[#ffffe1] p-3 text-left opacity-0 shadow-[3px_3px_0_rgba(0,0,0,0.55)] transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                    >
                      <span className="mb-1.5 flex items-center justify-between border-b border-[#d6c98b] pb-1 text-[9px] leading-none text-[#0b3d91]">
                        <span>{folder.label.toUpperCase()}</span>
                        <span className="text-[7px] text-[#7a6428]">
                          2x CLICK
                        </span>
                      </span>
                      <span className="block text-[8px] leading-[1.65] text-[#1f1f1f]">
                        {folder.description}
                      </span>
                      <span className="mt-2 block border-t border-[#ece2ad] pt-1.5 text-[7.5px] leading-[1.55] text-[#0b3d91]">
                        <span className="text-[#7a4b00]">STACK:</span> {folder.stack}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Mobile Tap-to-Inspect Retro XP Project Window */}
            {(() => {
              const selectedFolder = DESKTOP_FOLDERS.find((f) => f.id === selectedFolderId);
              if (!selectedFolder) return null;
              return (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mx-3 mt-2.5 border-2 border-[#0831d9] bg-[#ffffe1] shadow-[4px_4px_0_rgba(0,0,0,0.5)] sm:hidden"
                >
                  <div
                    className="flex items-center justify-between px-2.5 py-1.5 text-white"
                    style={{
                      background:
                        'linear-gradient(to right, #0a58d6 0%, #2b7df5 60%, #0b47b8 100%)',
                    }}
                  >
                    <span className="text-[8.5px] tracking-[0.03em]">
                      {selectedFolder.label.toUpperCase()}
                    </span>
                    <button
                      type="button"
                      aria-label="Close project details"
                      onClick={() => setSelectedFolderId(null)}
                      className="cursor-pointer border border-white/70 bg-[#d83b28] px-1.5 py-0.5 text-[7.5px] leading-none text-white"
                    >
                      ×
                    </button>
                  </div>
                  <div className="p-3 text-left">
                    <p className="text-[7.8px] leading-[1.7] text-[#1f1f1f]">
                      {selectedFolder.description}
                    </p>
                    <p className="mt-2 border-t border-[#e0d49b] pt-2 text-[7px] leading-[1.6] text-[#0b3d91]">
                      <span className="text-[#7a4b00]">STACK:</span> {selectedFolder.stack}
                    </p>
                    <a
                      href={selectedFolder.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 border border-[#0b47b8] bg-[#245edb] px-2.5 py-1.5 text-[7.5px] leading-none text-white shadow-[2px_2px_0_rgba(0,0,0,0.35)] active:translate-y-[1px]"
                    >
                      OPEN PROJECT ↗
                    </a>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Seated Animated Pixel Character + Hero-style Retro Chat Cloud on the right side (behind CRT grid) */}
          <div
            className="pointer-events-none absolute right-2 bottom-[36px] z-10 h-[170px] w-[152px] sm:right-6 sm:bottom-[36px] sm:h-[340px] sm:w-[304px]"
            style={
              desktopScale !== null
                ? {
                  right: `${Math.round(24 * desktopScale)}px`,
                  bottom: `${Math.round(36 * desktopScale)}px`,
                  transform: desktopScale === 1 ? undefined : `scale(${desktopScale})`,
                  transformOrigin: 'bottom right',
                }
                : undefined
            }
          >
            {/* Hero-style Retro 8-bit Speech Cloud shifted cleanly left of the character */}
            <div
              onClick={(e) => e.stopPropagation()}
              className={`pointer-events-auto z-20 ${
                chatOpen
                  ? 'fixed inset-x-3 bottom-[44px] sm:absolute sm:inset-x-auto sm:right-[234px] sm:bottom-[268px]'
                  : 'absolute right-[122px] bottom-[126px] sm:right-[234px] sm:bottom-[268px]'
              }`}
              style={{
                filter: 'drop-shadow(5px 5px 0 rgba(63, 18, 19, 0.24))',
              }}
            >
              {/* Stepped pixel tail pointing down-right toward his mouth */}
              <svg
                aria-hidden="true"
                viewBox="0 0 52 28"
                shapeRendering="crispEdges"
                className={`pointer-events-none absolute right-[-32px] bottom-[-18px] h-[18px] w-[36px] sm:right-[-44px] sm:bottom-[-24px] sm:h-[28px] sm:w-[52px] ${
                  chatOpen ? 'hidden sm:block' : ''
                }`}
              >
                <path
                  d="M0 0H30V12H44V22H52V28H40V24H28V14H0Z"
                  fill="#FFFBE0"
                  stroke="#3F1213"
                  strokeWidth="4"
                />
              </svg>

              {/* Outer stepped burgundy frame */}
              <div
                className={`relative bg-[#3F1213] p-[4px] transition-all duration-200 ${chatOpen
                    ? 'w-full sm:w-[330px]'
                    : 'w-[196px] cursor-pointer hover:-translate-y-0.5 sm:w-[255px]'
                  }`}
                style={{ clipPath: SPEECH_FRAME_CLIP }}
                onClick={() => {
                  if (!chatOpen) setChatOpen(true);
                }}
              >
                {/* Inner cream graph-paper bubble */}
                <div
                  className="press-start-2p-regular relative block p-3 text-left text-[#3F1213] sm:p-3.5"
                  style={{
                    clipPath: SPEECH_PAPER_CLIP,
                    backgroundColor: '#FFFBE0',
                    backgroundImage:
                      'linear-gradient(to right, rgba(63, 18, 19, 0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(63, 18, 19, 0.2) 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                >
                  {!chatOpen ? (
                    <div>
                      <p className="text-[7.5px] leading-[1.8] tracking-[0.01em] sm:text-[9px]">
                        {GUIDE_SPEECH_TEXT.slice(0, bubbleTypedCount)}
                        {bubbleTypedCount < GUIDE_SPEECH_TEXT.length && (
                          <span
                            aria-hidden="true"
                            className="ml-1 inline-block h-[0.85em] w-[6px] translate-y-[0.08em] bg-[#3F1213] animate-pulse"
                          />
                        )}
                      </p>
                      <span className="mt-2 inline-block border-t border-[#3F1213]/25 pt-1.5 text-[6.5px] tracking-[0.03em] text-[#782628] sm:text-[7.5px]">
                        ▶ CLICK ME TO ASK
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {/* Header */}
                      <div className="flex items-center justify-between border-b border-[#3F1213]/25 pb-1.5">
                        <span className="text-[7.5px] tracking-[0.04em] text-[#3F1213] sm:text-[8.5px]">
                          ASK ABOUT PROJECTS
                        </span>
                        <button
                          type="button"
                          aria-label="Close project chat"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChatOpen(false);
                          }}
                          className="cursor-pointer bg-[#3F1213] px-1.5 py-0.5 text-[7px] leading-none text-[#FFFBE0] hover:bg-[#5e1b1d]"
                        >
                          ×
                        </button>
                      </div>

                      {/* Messages log */}
                      <div
                        ref={chatLogRef}
                        onWheel={(e) => e.stopPropagation()}
                        className="max-h-[125px] space-y-1.5 overflow-y-auto pr-1 text-[7px] leading-[1.65] sm:max-h-[155px] sm:text-[7.8px]"
                      >
                        {chatMessages.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`rounded-[2px] px-2 py-1.5 ${msg.role === 'user'
                                ? 'ml-4 bg-[#3F1213] text-[#FFFBE0]'
                                : 'mr-2 border border-[#3F1213]/25 bg-[#fff5bf]/80 text-[#3F1213]'
                              }`}
                          >
                            {msg.content}
                          </div>
                        ))}
                        {isReplying && (
                          <div className="mr-2 border border-[#3F1213]/25 bg-[#fff5bf]/80 px-2 py-1 text-[#3F1213]">
                            THINKING...
                          </div>
                        )}
                      </div>

                      {/* Quick starter chips */}
                      <div className="flex flex-wrap gap-1">
                        {QUICK_PROMPTS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => handleSendQuestion(chip)}
                            disabled={isReplying}
                            className="cursor-pointer border border-[#3F1213]/50 bg-[#fff3b8] px-1.5 py-0.5 text-[6px] text-[#3F1213] transition-colors hover:bg-[#3F1213] hover:text-[#FFFBE0] disabled:opacity-50 sm:text-[6.8px]"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      {/* Question input form */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendQuestion();
                        }}
                        className="flex items-stretch gap-1.5 pt-0.5"
                      >
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => e.stopPropagation()}
                          placeholder="Ask anything..."
                          className="min-w-0 flex-1 border-2 border-[#3F1213] bg-white/90 px-2 py-1 text-[7px] text-[#3F1213] placeholder:text-[#3F1213]/45 focus:outline-none sm:text-[8px]"
                        />
                        <button
                          type="submit"
                          disabled={isReplying || !chatInput.trim()}
                          className="cursor-pointer bg-[#3F1213] px-2 py-1 text-[7px] text-[#FFFBE0] transition-colors hover:bg-[#5e1b1d] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[8px]"
                        >
                          ASK
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Clickable Seated Character SVG */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setChatOpen((prev) => !prev);
              }}
              aria-label="Ask questions about Mayank's projects"
              title="Click to ask about Mayank's projects"
              className="pointer-events-auto block h-full w-full cursor-pointer transition-transform duration-150 hover:scale-[1.02] focus:outline-none"
            >
              <SeatedCharacterSvg animated />
            </button>
          </div>

          {/* Retro XP-Style Full-Width Taskbar pinned to the bottom edge (behind CRT grid) */}
          <div
            aria-label="Desktop taskbar"
            className="press-start-2p-regular pointer-events-auto absolute bottom-0 left-0 z-10 flex h-[34px] items-stretch justify-between overflow-hidden border-t border-[#3b84f0] sm:h-[38px]"
            style={{
              width: desktopScale !== null ? `${100 / desktopScale}%` : '100%',
              transform:
                desktopScale !== null && desktopScale !== 1
                  ? `scale(${desktopScale})`
                  : undefined,
              transformOrigin: 'bottom left',
              background:
                'linear-gradient(to bottom, #3d89f5 0%, #245edb 18%, #1e52c8 78%, #133c9e 100%)',
              boxShadow:
                'inset 0 2px 2px rgba(154, 206, 255, 0.55), inset 0 -2px 3px rgba(7, 23, 79, 0.7), 0 -2px 8px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div className="flex h-full items-stretch">
              <button
                type="button"
                className="group relative flex h-full cursor-pointer items-center gap-2 pr-4 pl-3 transition-all hover:brightness-110 active:brightness-95 sm:gap-2.5 sm:pr-5 sm:pl-4"
                style={{
                  borderTopRightRadius: '14px 50%',
                  borderBottomRightRadius: '14px 50%',
                  background:
                    'linear-gradient(to bottom, #63c75a 0%, #3ca633 18%, #2e8d26 78%, #1d6418 100%)',
                  boxShadow:
                    'inset 0 2px 2px rgba(190, 245, 178, 0.55), inset 0 -2px 3px rgba(15, 66, 12, 0.7), 2px 0 4px rgba(10, 32, 92, 0.55)',
                }}
              >
                <PixelWindowsIcon className="h-[16px] w-[22px] shrink-0 drop-shadow-[1px_1px_0_rgba(12,48,10,0.75)] sm:h-[18px] sm:w-[25px]" />
                <span
                  className="italic text-[11px] leading-none tracking-[0.02em] text-white sm:text-[13px]"
                  style={{ textShadow: '1px 2px 0 rgba(14, 58, 12, 0.85)' }}
                >
                  start
                </span>
              </button>

              {/* Mobile-only exit/continue button so touch users are never trapped in fullscreen */}
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  const footer = document.getElementById('contact');
                  footer?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="ml-2 my-1 flex items-center border border-[#72a7f7] bg-[#1a4bb8] px-2.5 text-[7.5px] leading-none text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] active:brightness-90 sm:hidden"
              >
                NEXT ↓
              </button>
            </div>

            {/* Sky-Blue XP System Tray Box (Speaker, Battery, Live Clock) */}
            <div
              aria-label="System tray"
              className="flex h-full items-center gap-3 border-l border-[#0e3f9e] px-3.5 sm:gap-3.5 sm:px-5"
              style={{
                background:
                  'linear-gradient(to bottom, #2ca9f5 0%, #1386df 18%, #1078d4 80%, #0b58ad 100%)',
                boxShadow:
                  'inset 1px 0 0 rgba(138, 218, 255, 0.45), inset 0 2px 2px rgba(150, 224, 255, 0.5), inset 0 -2px 3px rgba(7, 45, 110, 0.65)',
              }}
            >
              <PixelSpeakerIcon className="h-[13px] w-[14px] shrink-0 drop-shadow-[1px_1px_0_rgba(6,36,88,0.5)] sm:h-[15px] sm:w-[16px]" />
              <PixelBatteryIcon className="h-[11px] w-[16px] shrink-0 drop-shadow-[1px_1px_0_rgba(6,36,88,0.5)] sm:h-[12px] sm:w-[18px]" />
              <span
                className="text-[9.5px] leading-none tracking-[0.04em] text-[#f2f9ff] sm:text-[11px]"
                style={{ textShadow: '1px 1px 0 rgba(7, 42, 98, 0.7)' }}
              >
                {clockText}
              </span>
            </div>
          </div>

          {/* Subtle CRT TV scanlines (above folders & wallpaper) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0, 0, 0, 0.45) 2px, rgba(0, 0, 0, 0.45) 4px)',
            }}
          />
          {/* Subtle CRT screen vignette (above folders & wallpaper) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              boxShadow: 'inset 0 0 90px rgba(0, 0, 0, 0.35)',
            }}
          />
        </div>
      )}
    </section>
  );
}
