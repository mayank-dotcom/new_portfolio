'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CELL_SIZE,
  CHARACTER_LAYERS,
  CHARACTER_PALETTE,
  EYE_LIDS,
  JOINT_BACKING,
  OFFSET_X,
  OFFSET_Y,
  type PixelRun,
} from '@/data/seatedCharacterGrid';

const RECT_BLEED = 0.35;

function renderRunRects(runs: readonly PixelRun[], prefix: string) {
  return runs.map((run, idx) => {
    const [row, col, length, colorIndex] = run;
    return (
      <rect
        key={`${prefix}-${idx}`}
        x={OFFSET_X + col * CELL_SIZE}
        y={OFFSET_Y + row * CELL_SIZE}
        width={Number((length * CELL_SIZE + RECT_BLEED).toFixed(2))}
        height={Number((CELL_SIZE + RECT_BLEED).toFixed(2))}
        fill={CHARACTER_PALETTE[colorIndex] ?? '#0e0e13'}
      />
    );
  });
}

export default function SeatedCharacterSvg({
  animated = true,
  className = 'block h-full w-full',
}: {
  animated?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const [pupilOffset, setPupilOffset] = useState({ x: 0, y: 0 });

  const shadowRects = useMemo(() => renderRunRects(CHARACTER_LAYERS.shadow, 's'), []);
  const legBackingRects = useMemo(
    () => renderRunRects(JOINT_BACKING.pantsBehindTorso, 'lb'),
    []
  );
  const legRects = useMemo(() => renderRunRects(CHARACTER_LAYERS.legs, 'l'), []);
  const neckBackingRects = useMemo(
    () => renderRunRects(JOINT_BACKING.neckBehindHead, 'nb'),
    []
  );
  const torsoRects = useMemo(() => renderRunRects(CHARACTER_LAYERS.torso, 't'), []);
  const headRects = useMemo(() => renderRunRects(CHARACTER_LAYERS.head, 'h'), []);
  const chinArmRects = useMemo(() => renderRunRects(CHARACTER_LAYERS.chinArm, 'c'), []);

  const leftEyeX = OFFSET_X + EYE_LIDS.left.col * CELL_SIZE;
  const leftEyeY = OFFSET_Y + EYE_LIDS.left.row * CELL_SIZE;
  const leftEyeW = EYE_LIDS.left.widthCols * CELL_SIZE;
  const leftEyeH = EYE_LIDS.left.heightRows * CELL_SIZE;

  const rightEyeX = OFFSET_X + EYE_LIDS.right.col * CELL_SIZE;
  const rightEyeY = OFFSET_Y + EYE_LIDS.right.row * CELL_SIZE;
  const rightEyeW = EYE_LIDS.right.widthCols * CELL_SIZE;
  const rightEyeH = EYE_LIDS.right.heightRows * CELL_SIZE;

  // Base pupil positions inside left (cols 41..42) and right (cols 50..51) eye sockets
  const leftPupilBaseX = OFFSET_X + 41 * CELL_SIZE;
  const rightPupilBaseX = OFFSET_X + 50 * CELL_SIZE;
  const pupilBaseY = OFFSET_Y + 20 * CELL_SIZE;
  const pupilSize = 2 * CELL_SIZE;

  useEffect(() => {
    if (!animated) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return;

    const onMouseMove = (e: MouseEvent) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Eye midpoint inside viewBox="70 40 460 515" is around (286, 140)
      const eyeCenterX = rect.left + ((286 - 70) / 460) * rect.width;
      const eyeCenterY = rect.top + ((140 - 40) / 515) * rect.height;

      const dx = e.clientX - eyeCenterX;
      const dy = e.clientY - eyeCenterY;
      const dist = Math.hypot(dx, dy) || 1;
      const strength = Math.min(1, dist / 180);

      // Quantize to 1px SVG steps inside [-4..4] horizontal and [-2..2] vertical
      const ox = Math.round((dx / dist) * strength * 4);
      const oy = Math.round((dy / dist) * strength * 2);

      setPupilOffset((prev) => (prev.x === ox && prev.y === oy ? prev : { x: ox, y: oy }));
    };

    const onMouseLeave = () => {
      setPupilOffset({ x: 0, y: 0 });
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [animated]);

  const leftClipId = `seated-eye-l-${uid}`;
  const rightClipId = `seated-eye-r-${uid}`;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="70 40 460 515"
      shapeRendering="crispEdges"
      role="img"
      aria-label="Seated pixel-art character"
      className={`${animated ? 'character-animated' : 'character-paused'} ${className}`}
    >
      <defs>
        <clipPath id={leftClipId}>
          <rect x={leftEyeX} y={leftEyeY} width={leftEyeW} height={leftEyeH} />
        </clipPath>
        <clipPath id={rightClipId}>
          <rect x={rightEyeX} y={rightEyeY} width={rightEyeW} height={rightEyeH} />
        </clipPath>
      </defs>

      <g id="front-ground-shadow">{shadowRects}</g>

      <g id="front-legs-group">
        {legBackingRects}
        {legRects}
      </g>

      <g id="front-upper-rig">
        <g id="front-torso-group">
          {neckBackingRects}
          {torsoRects}
        </g>

        <g id="front-head-rig">
          {headRects}

          {/* Clean sclera backing + mouse-tracking pupils clipped inside each eye socket */}
          <g aria-hidden="true">
            {/* Left eye sclera */}
            <rect
              x={OFFSET_X + 40 * CELL_SIZE}
              y={leftEyeY}
              width={CELL_SIZE + RECT_BLEED}
              height={CELL_SIZE + RECT_BLEED}
              fill="#b8c3cf"
            />
            <rect
              x={OFFSET_X + 41 * CELL_SIZE}
              y={leftEyeY}
              width={3 * CELL_SIZE + RECT_BLEED}
              height={CELL_SIZE + RECT_BLEED}
              fill="#f0e4d8"
            />
            <rect
              x={leftEyeX}
              y={OFFSET_Y + 21 * CELL_SIZE}
              width={leftEyeW + RECT_BLEED}
              height={CELL_SIZE + RECT_BLEED}
              fill="#f0e4d8"
            />
            <g clipPath={`url(#${leftClipId})`}>
              <rect
                x={leftPupilBaseX + pupilOffset.x}
                y={pupilBaseY + pupilOffset.y}
                width={pupilSize + RECT_BLEED}
                height={pupilSize + RECT_BLEED}
                fill="#24221b"
              />
            </g>

            {/* Right eye sclera */}
            <rect
              x={rightEyeX}
              y={rightEyeY}
              width={4 * CELL_SIZE + RECT_BLEED}
              height={CELL_SIZE + RECT_BLEED}
              fill="#f0e4d8"
            />
            <rect
              x={rightEyeX}
              y={OFFSET_Y + 21 * CELL_SIZE}
              width={rightEyeW + RECT_BLEED}
              height={CELL_SIZE + RECT_BLEED}
              fill="#f0e4d8"
            />
            <g clipPath={`url(#${rightClipId})`}>
              <rect
                x={rightPupilBaseX + pupilOffset.x}
                y={pupilBaseY + pupilOffset.y}
                width={pupilSize + RECT_BLEED}
                height={pupilSize + RECT_BLEED}
                fill="#24221b"
              />
            </g>
          </g>

          <g id="front-eye-lid-l">
            <rect
              x={leftEyeX}
              y={leftEyeY}
              width={leftEyeW + RECT_BLEED}
              height={leftEyeH + RECT_BLEED}
              fill={EYE_LIDS.left.skinFill}
            />
            <rect
              x={leftEyeX}
              y={leftEyeY + leftEyeH - 2}
              width={leftEyeW + RECT_BLEED}
              height={2.2}
              fill={EYE_LIDS.left.lashFill}
            />
          </g>
          <g id="front-eye-lid-r">
            <rect
              x={rightEyeX}
              y={rightEyeY}
              width={rightEyeW + RECT_BLEED}
              height={rightEyeH + RECT_BLEED}
              fill={EYE_LIDS.right.skinFill}
            />
            <rect
              x={rightEyeX}
              y={rightEyeY + rightEyeH - 2}
              width={rightEyeW + RECT_BLEED}
              height={2.2}
              fill={EYE_LIDS.right.lashFill}
            />
          </g>
        </g>

        <g id="sit-chin-arm-group">{chinArmRects}</g>
      </g>
    </svg>
  );
}
