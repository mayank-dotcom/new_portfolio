'use client';

import { useEffect, useRef, useState } from 'react';
import {
  createOfficeRoomRenderer,
  ROOM_SHIFT_X,
  WORLD_ROOM_H,
  WORLD_ROOM_W,
  type OfficePose,
} from './officeRoom/buildRoom';
import { createOfficeAnimation } from './officeRoom/animation';
import { paintRoomBackdrop } from './officeRoom/roomBackdrop';
import OfficeHudPanels from './OfficeHudPanels';

interface OfficeRoomSceneProps {
  officeName: string;
  onExit?: () => void;
}

// The new room owns the stretch sequence, cat breathing, steam and LED.
// These offsets only retarget the portfolio's existing typing-time glints so
// they land on the redrawn character instead of the old sprite position.
const STRETCH_GLINT: Partial<
  Record<OfficePose, { face: [number, number]; hair: [number, number] }>
> = {
  lift: { face: [1, -1], hair: [2, -1] },
  reach: { face: [4, -1], hair: [5, -2] },
  stretch: { face: [6, -3], hair: [8, -4] },
  peak: { face: [8, -4], hair: [10, -5] },
};
const FACE_GLINT = { x: 216, y: 71 };
const HAIR_GLINT = { x: 225, y: 53 };

export default function OfficeRoomScene({ officeName, onExit }: OfficeRoomSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fixed native 384 x 216 backing store. CSS `object-fit: cover` now fills
    // the whole viewport instead of extending empty backdrop on wide screens.
    canvas.width = WORLD_ROOM_W;
    canvas.height = WORLD_ROOM_H;
    ctx.imageSmoothingEnabled = false;

    const roomCanvas = document.createElement('canvas');
    roomCanvas.width = WORLD_ROOM_W;
    roomCanvas.height = WORLD_ROOM_H;
    const roomCtx = roomCanvas.getContext('2d');
    if (!roomCtx) return;
    roomCtx.imageSmoothingEnabled = false;
    const paintRoom = createOfficeRoomRenderer(roomCtx);
    const animation = createOfficeAnimation();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Used only for the thin strip exposed by the small right-edge nudge.
    const backdrop = document.createElement('canvas');
    backdrop.width = WORLD_ROOM_W;
    backdrop.height = WORLD_ROOM_H;
    const backdropCtx = backdrop.getContext('2d');
    if (backdropCtx) {
      backdropCtx.imageSmoothingEnabled = false;
      paintRoomBackdrop(backdropCtx, WORLD_ROOM_W, WORLD_ROOM_H);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code === 'Escape' || e.code === 'Backspace') && onExit) {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let lastTs = performance.now();
    const onVisibilityChange = () => {
      // Background tabs should not fast-forward through a stretch break.
      lastTs = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let activeTime = 0;
    let clock = 0;
    let rafId = 0;
    let markedReady = false;

    const motes = [
      { x: 226, y: 32, phase: 0.4, speed: 0.9 },
      { x: 250, y: 39, phase: 1.9, speed: 0.7 },
      { x: 234, y: 56, phase: 3.1, speed: 1.1 },
      { x: 122, y: 44, phase: 4.5, speed: 0.8 },
    ];

    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      activeTime += dt * 1000;
      clock += dt;

      const animate = !motion.matches;
      const { pose } = animation.sample(activeTime, motion.matches);
      // typingFrame stays neutral: the portfolio keeps its own key-tap animation.
      paintRoom(pose, activeTime, animate, 0);
      canvas.dataset.pose = pose;
      canvas.dataset.typingFrame = '0';

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, WORLD_ROOM_W, WORLD_ROOM_H);
      if (backdropCtx) ctx.drawImage(backdrop, 0, 0);
      ctx.drawImage(
        roomCanvas,
        0,
        0,
        WORLD_ROOM_W,
        WORLD_ROOM_H,
        ROOM_SHIFT_X,
        0,
        WORLD_ROOM_W,
        WORLD_ROOM_H
      );

      ctx.save();
      ctx.translate(ROOM_SHIFT_X, 0);

      // 1. Slowly drifting crisp pixel cloud inside the mountain monitor sky.
      const cloudU = animate ? 3 + (Math.floor(clock * 1.8) % 14) : 8;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 9; i++) {
        const u = cloudU + i;
        if (u > 21) continue;
        const px = 155 + u;
        const topY = 60 - Math.round((u + 4) * 0.362);
        ctx.fillRect(px, topY + 6, 1, 3);
        if (i >= 2 && i <= 6) ctx.fillRect(px, topY + 4, 1, 2);
      }
      ctx.fillStyle = '#d9f2ff';
      for (let i = 0; i < 8; i++) {
        const u = cloudU + i;
        if (u > 21) continue;
        const px = 155 + u;
        const topY = 60 - Math.round((u + 4) * 0.362);
        ctx.fillRect(px, topY + 9, 1, 1);
      }

      // 2. Gentle breathing halo around the table lamp (the renderer already
      //    paints the static wall glow, steam and blinking tower LED).
      const pulse = animate ? 0.5 + 0.5 * Math.sin(clock * 2.5) : 0.5;
      ctx.fillStyle = `rgba(255, 222, 130, ${(0.03 + 0.035 * pulse).toFixed(3)})`;
      for (let dy = -16; dy <= 16; dy += 2) {
        const span = Math.floor(Math.sqrt(Math.max(0, 256 - dy * dy)));
        ctx.fillRect(247 - span, 62 + dy, span * 2, 2);
      }

      // 3. Floating pixel Z from the sleeping cat. The cat's breathing itself
      //    comes from the new room renderer.
      if (animate) {
        const zStep = Math.floor(clock * 1.8) % 6;
        const zAlpha = zStep < 4 ? 0.55 - zStep * 0.1 : 0;
        if (zAlpha > 0) {
          ctx.fillStyle = `rgba(255, 238, 194, ${zAlpha.toFixed(2)})`;
          const zx = 294 + Math.floor(zStep * 0.7);
          const zy = 150 - zStep;
          ctx.fillRect(zx, zy, 3, 1);
          ctx.fillRect(zx + 1, zy + 1, 1, 1);
          ctx.fillRect(zx, zy + 2, 3, 1);
        }
      }

      // 4. The portfolio's existing typing animation: alternating key taps and
      //    face/hair glints, retargeted to the new character coordinates.
      if (animate && pose === 'typing') {
        const typeStep = Math.floor(clock * 6.5) % 4;
        if (typeStep === 0 || typeStep === 2) {
          const hx = 182 + (typeStep === 2 ? 3 : 0);
          ctx.fillStyle = '#e0a274';
          ctx.fillRect(hx, 100, 2, 2);
          ctx.fillStyle = '#120f16';
          ctx.fillRect(hx, 99, 2, 1);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.fillRect(hx - 1, 103, 2, 1);
        }
        if (typeStep === 1 || typeStep === 3) {
          const hx = 199 + (typeStep === 3 ? 2 : 0);
          ctx.fillStyle = '#e0a274';
          ctx.fillRect(hx, 96, 2, 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(hx - 1, 99, 2, 1);
        }
      }
      const workBreath = animate && Math.sin(clock * 2.4) > 0.3 ? 1 : 0;
      if (workBreath && (pose === 'typing' || pose === 'lift')) {
        const glint = STRETCH_GLINT[pose];
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(FACE_GLINT.x + (glint?.face[0] ?? 0), FACE_GLINT.y + (glint?.face[1] ?? 0), 1, 1);
        ctx.fillStyle = '#282524';
        ctx.fillRect(HAIR_GLINT.x + (glint?.hair[0] ?? 0), HAIR_GLINT.y + (glint?.hair[1] ?? 0), 4, 1);
      }

      // 5. Drifting warm ambient dust motes.
      if (animate) {
        for (const m of motes) {
          const mx = Math.round(m.x + Math.sin(clock * m.speed + m.phase) * 3.0);
          const my = Math.round(m.y + Math.cos(clock * m.speed * 0.8 + m.phase) * 2.5);
          const alpha = 0.22 + 0.2 * Math.sin(clock * 2 + m.phase);
          ctx.fillStyle = `rgba(255, 232, 166, ${alpha.toFixed(2)})`;
          ctx.fillRect(mx, my, 1, 1);
        }
      }

      ctx.restore();
      if (!markedReady) {
        markedReady = true;
        setSceneReady(true);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [onExit]);

  return (
    <div
      role="dialog"
      aria-label={`${officeName} office interior, pixel art`}
      onWheel={(e) => e.stopPropagation()}
      className="absolute inset-0 z-40 flex w-full select-none items-center justify-center overflow-hidden bg-[#2c2234]"
    >
      <canvas
        ref={canvasRef}
        width={WORLD_ROOM_W}
        height={WORLD_ROOM_H}
        className="pixel-art block h-full w-full object-cover"
        style={{ objectPosition: '60% 25%' }}
      />
      <OfficeHudPanels officeName={officeName} ready={sceneReady} />
      {onExit && (
        <button
          type="button"
          onClick={onExit}
          aria-label="Exit office room (Escape)"
          className="group press-start-2p-regular absolute top-3 right-3 sm:top-4 sm:right-4 z-50 cursor-pointer transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-[2px]"
          style={{
            filter: 'drop-shadow(3px 3px 0 rgba(14, 17, 36, 0.55))',
          }}
        >
          {/* Outer 8-bit stepped pixel outline */}
          <span
            className="relative flex items-center bg-[#14172e] p-[3px]"
            style={{
              clipPath:
                'polygon(3px 0, calc(100% - 3px) 0, calc(100% - 3px) 3px, 100% 3px, 100% calc(100% - 3px), calc(100% - 3px) calc(100% - 3px), calc(100% - 3px) 100%, 3px 100%, 3px calc(100% - 3px), 0 calc(100% - 3px), 0 3px, 3px 3px)',
            }}
          >
            {/* Inner lighter slate-indigo body with 3D top highlight, dotted pixel streak & chunky bottom lip */}
            <span
              className="relative flex items-center gap-2 bg-[#2a336b] px-3 pt-2 pb-2.5 transition-colors group-hover:bg-[#354085] sm:gap-2.5 sm:px-[clamp(12px,1.1vw,20px)] sm:pt-[clamp(8px,0.7vw,12px)] sm:pb-[clamp(10px,0.9vw,15px)]"
              style={{
                clipPath:
                  'polygon(2px 0, calc(100% - 2px) 0, calc(100% - 2px) 2px, 100% 2px, 100% calc(100% - 2px), calc(100% - 2px) calc(100% - 2px), calc(100% - 2px) 100%, 2px 100%, 2px calc(100% - 2px), 0 calc(100% - 2px), 0 2px, 2px 2px)',
                boxShadow:
                  'inset 3px 0 0 #3f4b96, inset -3px 0 0 #1f2552, inset 0 -4px 0 #181d42',
              }}
            >
              {/* Top-left 8-bit specular bar + trailing pixel dots */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[2px] left-[4px] right-[5px] flex items-center gap-[2.5px]"
              >
                <span className="h-[2px] flex-1 max-w-[54%] bg-[#8cecff]/80 transition-colors group-hover:bg-[#b5f4ff]" />
                <span className="h-[2px] w-[2px] bg-[#8cecff]/80" />
                <span className="h-[2px] w-[2px] bg-[#8cecff]/80" />
                <span className="h-[2px] w-[2px] bg-[#8cecff]/55" />
              </span>

              {/* Pixel-art left/back arrow */}
              <svg
                aria-hidden="true"
                viewBox="0 0 9 9"
                shapeRendering="crispEdges"
                className="h-2.5 w-2.5 shrink-0 sm:h-[clamp(10px,0.85vw,14px)] sm:w-[clamp(10px,0.85vw,14px)]"
              >
                <path
                  d="M4 0h2v2H4zM2 2h2v2H2zM0 4h9v1H0zM2 5h2v2H2zM4 7h2v2H4z"
                  fill="#95efff"
                />
              </svg>

              <span
                className="text-[9px] leading-none tracking-[0.08em] text-[#95efff] sm:text-[clamp(9px,0.75vw,12px)]"
                style={{ textShadow: '0 2px 0 #090a14' }}
              >
                ESC
              </span>
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
