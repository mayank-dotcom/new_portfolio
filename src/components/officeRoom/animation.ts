import type { OfficePose, TypingFrame } from './character';
import type { StretchPose } from './stretchArms';

export const WORK_INTERVAL_MS = 12_000;
export const STRETCH_DURATION_MS = 3_400;
const REDUCED_BREAK_MS = 1_200;

export const STRETCH_SEQUENCE: ReadonlyArray<readonly [number, StretchPose]> = [
  [240, 'lift'],
  [540, 'reach'],
  [900, 'stretch'],
  [2250, 'peak'],
  [2620, 'stretch'],
  [2980, 'reach'],
  [STRETCH_DURATION_MS, 'lift'],
];

const TYPING_CADENCE: readonly TypingFrame[] = [0, 1, 0, 2, 0, 1, 2, 0, 1, 0, 2, 0, 0, 0, 0, 0];

export function stretchPoseAt(elapsed: number): OfficePose {
  if (elapsed < 0) return 'typing';
  return STRETCH_SEQUENCE.find(([end]) => elapsed < end)?.[1] ?? 'typing';
}

export function createOfficeAnimation() {
  let breakStart: number | null = null;
  let nextBreakAt = WORK_INTERVAL_MS;
  let previousReducedMotion: boolean | null = null;

  function toggleStretch(time: number) {
    breakStart = breakStart === null ? time : null;
    nextBreakAt = time + WORK_INTERVAL_MS;
  }

  function sample(time: number, reducedMotion: boolean): { pose: OfficePose; typingFrame: TypingFrame } {
    if (previousReducedMotion !== null && reducedMotion !== previousReducedMotion) {
      breakStart = null;
      nextBreakAt = time + WORK_INTERVAL_MS;
    }
    previousReducedMotion = reducedMotion;

    if (!reducedMotion && breakStart === null && time >= nextBreakAt) breakStart = time;

    if (breakStart !== null) {
      const elapsed = time - breakStart;
      const duration = reducedMotion ? REDUCED_BREAK_MS : STRETCH_DURATION_MS;
      if (elapsed < duration) return { pose: reducedMotion ? 'peak' : stretchPoseAt(elapsed), typingFrame: 0 };
      breakStart = null;
      nextBreakAt = time + WORK_INTERVAL_MS;
    }

    return {
      pose: 'typing',
      typingFrame: reducedMotion ? 0 : TYPING_CADENCE[Math.floor(time / 140) % TYPING_CADENCE.length],
    };
  }

  return { sample, toggleStretch };
}