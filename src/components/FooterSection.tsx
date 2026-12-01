'use client';

import { useEffect, useState } from 'react';

function PixelEmailIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 18 14"
      shapeRendering="crispEdges"
      className="h-[20px] w-[26px] shrink-0 drop-shadow-[2px_2px_0_rgba(0,0,0,0.45)] sm:h-[24px] sm:w-[30px]"
    >
      <rect x="0" y="0" width="18" height="14" fill="#141414" />
      <rect x="1" y="1" width="16" height="12" fill="#f7c8a8" />
      <rect x="2" y="2" width="14" height="10" fill="#fde2cc" />
      {/* Envelope flap lines */}
      <path
        d="M1 2h2v1H1zM3 3h2v1H3zM5 4h2v1H5zM7 5h4v1H7zM11 4h2v1h-2zM13 3h2v1h-2zM15 2h2v1h-2z"
        fill="#8c4b32"
      />
      <path
        d="M2 10h2v1H2zM4 8h2v2H4zM12 8h2v2h-2zM14 10h2v1h-2z"
        fill="#d69c78"
      />
    </svg>
  );
}

function PixelGithubIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="h-[22px] w-[22px] shrink-0 drop-shadow-[2px_2px_0_rgba(0,0,0,0.45)] sm:h-[26px] sm:w-[26px]"
    >
      <path
        d="M4 0h8v1h2v1h1v2h1v8h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2z"
        fill="#1e1e24"
      />
      {/* White pixel octocat silhouette */}
      <path
        d="M4 3h2v2H4zM10 3h2v2h-2zM4 5h8v5H4zM5 10h6v2H5zM6 12h1v3H6zM9 12h1v3H9zM2 10h2v1H2zM3 11h2v1H3z"
        fill="#FFFBE0"
      />
    </svg>
  );
}

function PixelLinkedinIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="h-[22px] w-[22px] shrink-0 drop-shadow-[2px_2px_0_rgba(0,0,0,0.45)] sm:h-[26px] sm:w-[26px]"
    >
      <rect x="1" y="0" width="14" height="16" fill="#1e1e24" />
      <rect x="0" y="1" width="16" height="14" fill="#1e1e24" />
      {/* White pixel 'in' */}
      <rect x="3" y="3" width="2" height="2" fill="#FFFBE0" />
      <rect x="3" y="6" width="2" height="7" fill="#FFFBE0" />
      <rect x="7" y="6" width="2" height="7" fill="#FFFBE0" />
      <rect x="9" y="6" width="3" height="2" fill="#FFFBE0" />
      <rect x="11" y="8" width="2" height="5" fill="#FFFBE0" />
    </svg>
  );
}

function PixelResumeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 14 16"
      shapeRendering="crispEdges"
      className="h-[22px] w-[20px] shrink-0 drop-shadow-[2px_2px_0_rgba(0,0,0,0.45)] sm:h-[26px] sm:w-[23px]"
    >
      <path d="M0 0h10v1h1v1h1v1h1v13H0z" fill="#141414" />
      <path d="M1 1h8v3h3v11H1z" fill="#FFFBE0" />
      <rect x="9" y="2" width="2" height="2" fill="#d9cca0" />
      {/* Text lines */}
      <rect x="3" y="5" width="7" height="1" fill="#4f483b" />
      <rect x="3" y="7" width="7" height="1" fill="#4f483b" />
      <rect x="3" y="9" width="7" height="1" fill="#4f483b" />
      <rect x="3" y="11" width="5" height="1" fill="#4f483b" />
    </svg>
  );
}

const FOOTER_LINKS = [
  {
    label: 'EMAIL',
    href: 'mailto:mayank642work@gmail.com',
    external: false,
    Icon: PixelEmailIcon,
  },
  {
    label: 'GITHUB',
    href: 'https://github.com/mayank-dotcom',
    external: true,
    Icon: PixelGithubIcon,
  },
  {
    label: 'LINKEDIN',
    href: 'https://linkedin.com/in/mayank-mishra-475570328',
    external: true,
    Icon: PixelLinkedinIcon,
  },
  {
    label: 'RESUME',
    href: '/resume.pdf',
    external: true,
    Icon: PixelResumeIcon,
  },
] as const;

const PIXEL_OUTLINE_SM =
  '1px 1px 0 #141414, -1px -1px 0 #141414, 1px -1px 0 #141414, -1px 1px 0 #141414, 2px 2px 0 #141414';

const PIXEL_OUTLINE_LG =
  '2px 2px 0 #141414, -2px -2px 0 #141414, 2px -2px 0 #141414, -2px 2px 0 #141414, 0 2px 0 #141414, 0 -2px 0 #141414, 2px 0 0 #141414, -2px 0 0 #141414, 4px 4px 0 #141414';

export default function FooterSection() {
  const [footerScale, setFooterScale] = useState<number | null>(null);

  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 640) {
        setFooterScale(null);
        return;
      }
      // Lock proportions to the 1920x1080 @ 150% (1280x620) reference viewport.
      const next = Math.min(vw / 1280, vh / 620);
      setFooterScale(Math.max(0.75, Math.min(2.2, next)));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      id="contact"
      aria-label="Footer and contact"
      className="snap-section press-start-2p-regular relative h-screen h-[100dvh] w-full overflow-hidden bg-[#4dc9f6] select-none"
    >
      {/* Full-bleed pixel-art cliffside landscape background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/footer.png"
        alt="Pixel-art cliffside landscape with Mayank and black cat"
        draggable={false}
        className="pixel-art block h-full w-full object-cover object-[72%_center] sm:object-center"
      />

      {/* Overlay Content Layer (proportionally locked to 1920x1080 @ 150% across larger screens) */}
      <div
        className="pointer-events-none absolute top-0 left-0 z-10 flex flex-col justify-between px-5 py-7 sm:px-16 sm:py-14"
        style={
          footerScale !== null
            ? {
                width: `${100 / footerScale}%`,
                height: `${100 / footerScale}%`,
                transform: footerScale === 1 ? undefined : `scale(${footerScale})`,
                transformOrigin: 'top left',
              }
            : { width: '100%', height: '100%' }
        }
      >
        {/* Top-Left Headline + Contact Links */}
        <div className="mt-6 max-w-[780px] sm:mt-20">
          <h2
            className="text-[24px] uppercase leading-[1.35] tracking-[0.02em] text-[#FFFBE0] sm:text-[46px]"
            style={{ textShadow: PIXEL_OUTLINE_LG }}
          >
            LET&apos;S WORK
            <br />
            TOGETHER!
          </h2>

          <nav
            aria-label="Contact and social links"
            className="pointer-events-auto mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 sm:mt-8 sm:gap-x-8"
          >
            {FOOTER_LINKS.map(({ label, href, external, Icon }) => (
              <a
                key={label}
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="group inline-flex items-center gap-2.5 transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141414] sm:gap-3"
              >
                <Icon />
                <span
                  className="text-[10px] tracking-[0.04em] text-[#FFFBE0] transition-colors group-hover:text-white sm:text-[13px]"
                  style={{ textShadow: PIXEL_OUTLINE_SM }}
                >
                  {label}
                </span>
              </a>
            ))}
          </nav>
        </div>

        {/* Bottom Copyright & Back to Top */}
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div
            className="space-y-1.5 text-[7.5px] leading-[1.6] tracking-[0.03em] text-[#FFFBE0] sm:text-[9.5px]"
            style={{ textShadow: PIXEL_OUTLINE_SM }}
          >
            <p>© 2026 • DESIGNED &amp; DEVELOPED BY ME</p>
            <p className="flex items-center gap-1.5">
              <span>MADE WITH</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 11 10"
                shapeRendering="crispEdges"
                className="inline-block h-[12px] w-[13px] shrink-0 drop-shadow-[1px_1px_0_#141414] sm:h-[14px] sm:w-[16px]"
              >
                <path
                  d="M2 0h2v1H2zM7 0h2v1H7zM1 1h1v1H1zM4 1h1v1H4zM6 1h1v1H6zM9 1h1v1H9zM0 2h1v3H0zM5 2h1v1H5zM10 2h1v3H10zM1 5h1v1H1zM9 5h1v1H9zM2 6h1v1H2zM8 6h1v1H8zM3 7h1v1H3zM7 7h1v1H7zM4 8h1v1H4zM6 8h1v1H6zM5 9h1v1H5z"
                  fill="#FFFBE0"
                />
              </svg>
            </p>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="pointer-events-auto cursor-pointer text-[8.5px] tracking-[0.04em] text-[#FFFBE0] transition-transform duration-150 hover:-translate-y-0.5 sm:text-[10.5px]"
            style={{ textShadow: PIXEL_OUTLINE_SM }}
          >
            BACK TO TOP ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
