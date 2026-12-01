'use client';

import { useEffect, useRef, useState } from 'react';

const MONO_PALETTE = [
  '#0D0D0D',
  '#111111',
  '#141414',
  '#1A1A18',
  '#222222',
  '#2B2B28',
  '#4A4A46',
  '#73736E',
  '#B8B8B2',
  '#EDEDEB',
];

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Full-viewport black, white & grey de-pixelation reveal on initial page load.
 */
export default function PixelReveal() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDone(true);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setDone(true);
      return;
    }

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    const coarseSize = 44;

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width || window.innerWidth);
      h = Math.max(1, rect.height || window.innerHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      // Scale X and Y identically to the actual bitmap-to-CSS ratio so every box stays an exact 1:1 square.
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      cols = Math.ceil(w / coarseSize);
      rows = Math.ceil(h / coarseSize);
    };

    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    ro.observe(canvas);

    const HOLD_MS = 320;
    const REVEAL_MS = 1850;
    const TOTAL_MS = HOLD_MS + REVEAL_MS;
    const start = performance.now();
    let rafId = 0;

    const drawFrame = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);

      if (elapsed >= TOTAL_MS) {
        setDone(true);
        return;
      }

      const progress = Math.max(0, (elapsed - HOLD_MS) / REVEAL_MS);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const seed = hash2D(c, r);
          // Staggered threshold: center-out bias + organic pixel dither
          const threshold = seed * 0.78;
          const local = (progress - threshold) / 0.24;

          if (local >= 1) continue;

          const x = c * coarseSize;
          const y = r * coarseSize;

          if (local <= 0) {
            const color =
              MONO_PALETTE[Math.floor(seed * MONO_PALETTE.length)];
            ctx.fillStyle = color;
            ctx.fillRect(x, y, coarseSize, coarseSize);
            ctx.strokeStyle = '#070707';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 1.25, y + 1.25, coarseSize - 2.5, coarseSize - 2.5);
          } else {
            // Subdivide into 2x2 finer pixel blocks as it de-pixelates
            const sub = coarseSize / 2;
            for (let sy = 0; sy < 2; sy++) {
              for (let sx = 0; sx < 2; sx++) {
                const subSeed = hash2D(c * 2 + sx, r * 2 + sy);
                if (local > subSeed * 0.85 + 0.15) continue;
                const subColor =
                  MONO_PALETTE[Math.floor(subSeed * MONO_PALETTE.length)];
                const px = x + sx * sub;
                const py = y + sy * sub;
                ctx.fillStyle = subColor;
                ctx.fillRect(px, py, sub, sub);
                ctx.strokeStyle = '#070707';
                ctx.lineWidth = 1.75;
                ctx.strokeRect(px + 0.875, py + 0.875, sub - 1.75, sub - 1.75);
              }
            }
          }
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  if (done) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-50 w-full h-full pointer-events-none"
    />
  );
}
