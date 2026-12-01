'use client';

import { useEffect, useState } from 'react';

let landscapeLockActive = false;

export function useIsPortraitPhone(): boolean {
  const [isPortraitPhone, setIsPortraitPhone] = useState(false);

  useEffect(() => {
    const check = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isCoarse = window.matchMedia('(pointer: coarse)').matches;
      const isPhoneSize = Math.min(vw, vh) < 640 && (isCoarse || vw < 768);
      setIsPortraitPhone(isPhoneSize && vh > vw);
    };

    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  return isPortraitPhone;
}

export async function requestLandscapeMode(): Promise<boolean> {
  landscapeLockActive = true;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen().catch(() => undefined);
    }
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
      return true;
    }
  } catch {
    // Some mobile browsers (e.g. iOS Safari) block programmatic orientation.lock
  }
  return false;
}

export function releaseLandscapeMode(): void {
  if (!landscapeLockActive && !document.fullscreenElement) return;
  landscapeLockActive = false;

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      unlock?: () => void;
    };
    if (orientation && typeof orientation.unlock === 'function') {
      orientation.unlock();
    }
  } catch {
    // Ignore unsupported unlock
  }

  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => undefined);
  }
}

/**
 * Watches Hero (#hero) and Footer (#contact) sections and automatically
 * unlocks landscape orientation back to portrait when the user enters them.
 */
export function OrientationReturnWatcher() {
  useEffect(() => {
    const hero = document.getElementById('hero');
    const footer = document.getElementById('contact');
    const targets = [hero, footer].filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const returnedToPortraitSection = entries.some(
          (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.45
        );
        if (returnedToPortraitSection) {
          releaseLandscapeMode();
        }
      },
      { threshold: [0.45] }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return null;
}

interface LandscapePromptDialogProps {
  sectionLabel: string;
}

export function LandscapePromptDialog({ sectionLabel }: LandscapePromptDialogProps) {
  const [blockedHint, setBlockedHint] = useState(false);

  const handleSwitchLandscape = async () => {
    const locked = await requestLandscapeMode();
    if (!locked) {
      setBlockedHint(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${sectionLabel} requires landscape orientation`}
      className="relative z-40 flex h-full w-full items-center justify-center bg-[#234d8c] px-5 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 35%, rgba(84, 154, 247, 0.42) 0%, rgba(16, 46, 102, 0.88) 100%)',
      }}
    >
      {/* Classic Windows XP Dialog Window */}
      <div
        className="w-full max-w-[330px] overflow-hidden rounded-t-[8px] rounded-b-[4px] border-[3px] border-[#0046c7] bg-[#ece9d8] shadow-[0_14px_34px_rgba(0,0,0,0.55)]"
        style={{
          fontFamily: 'Tahoma, "Segoe UI", Arial, sans-serif',
        }}
      >
        {/* Glossy Blue XP Titlebar */}
        <div
          className="flex items-center justify-between px-2.5 py-1.5"
          style={{
            background:
              'linear-gradient(to bottom, #3b8af5 0%, #0b58d6 22%, #0046c7 84%, #003399 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
          }}
        >
          <div className="flex items-center gap-1.5">
            {/* Mini 4-color Windows XP flag */}
            <svg aria-hidden="true" viewBox="0 0 16 14" className="h-3.5 w-4 shrink-0">
              <path d="M1 2c2-1 4-1 6 0v4c-2-1-4-1-6 0V2z" fill="#ef4b28" />
              <path d="M8 2c2 1 4 1 6 0v4c-2 1-4 1-6 0V2z" fill="#77c322" />
              <path d="M1 7c2-1 4-1 6 0v4c-2-1-4-1-6 0V7z" fill="#1e92f4" />
              <path d="M8 7c2 1 4 1 6 0v4c-2 1-4 1-6 0V7z" fill="#f5be18" />
            </svg>
            <span
              className="text-[13px] font-bold tracking-[0.01em] text-white"
              style={{ textShadow: '1px 1px 1px rgba(0,0,0,0.65)' }}
            >
              Landscape Required
            </span>
          </div>

          {/* Glossy Red XP Close Button (visual chrome matching XP dialog) */}
          <span
            aria-hidden="true"
            className="inline-flex h-[21px] w-[21px] items-center justify-center rounded-[3px] border border-white/75 text-[14px] font-bold leading-none text-white"
            style={{
              background:
                'linear-gradient(to bottom, #f07b65 0%, #df4225 45%, #c52a12 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
            }}
          >
            ×
          </span>
        </div>

        {/* XP Beige Body */}
        <div className="p-3.5">
          {/* Recessed inner panel matching reference screenshot */}
          <div className="flex items-center gap-3.5 rounded-[3px] border border-[#d0ccc0] bg-[#f4f2e8]/65 px-3.5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]">
            {/* Yellow Warning Triangle */}
            <svg
              aria-hidden="true"
              viewBox="0 0 36 32"
              className="h-9 w-10 shrink-0 drop-shadow-[1px_2px_1px_rgba(0,0,0,0.22)]"
            >
              <path
                d="M18 2L34 29.5H2L18 2Z"
                fill="#ffd824"
                stroke="#3a2f00"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M18 6.2L30.2 27.5H5.8L18 6.2Z"
                fill="none"
                stroke="#fff4a8"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <rect x="16.6" y="11.5" width="2.8" height="9.2" rx="1.2" fill="#181818" />
              <circle cx="18" cy="24.2" r="1.65" fill="#181818" />
            </svg>

            <p className="text-[12.5px] leading-[1.45] text-[#111111]">
              Turn your phone to <strong>landscape mode</strong> to view the{' '}
              {sectionLabel} experience.
            </p>
          </div>

          {/* Single Centered XP Action Button */}
          <div className="mt-3.5 flex flex-col items-center">
            <button
              type="button"
              onClick={handleSwitchLandscape}
              className="min-w-[126px] cursor-pointer rounded-[3px] border border-[#003c74] px-5 py-1.5 text-[12.5px] font-medium text-[#000000] shadow-[inset_0_1px_0_#ffffff,0_1px_2px_rgba(0,0,0,0.16)] active:translate-y-[1px]"
              style={{
                background:
                  'linear-gradient(to bottom, #ffffff 0%, #f1f0ea 55%, #dcd8cc 100%)',
                outline: '1px dotted #111111',
                outlineOffset: '-4px',
              }}
            >
              Landscape
            </button>

            {blockedHint && (
              <p className="mt-2.5 text-center text-[11px] leading-snug text-[#4b4942]">
                Auto-rotate is blocked by your browser — please rotate your phone
                sideways.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
