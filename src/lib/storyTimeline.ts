import type { FinishId, StoneId } from '../data/catalog';

export type StoryBeat = 1 | 2 | 3;

export interface StoryAppearance {
  beat: StoryBeat;
  finishId: FinishId;
  stoneId: StoneId;
}

export interface StoryPose {
  piecePosition: [number, number, number];
  pieceRotation: [number, number, number];
  pieceScale: number;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

/**
 * Isolated mutable progress ref (0..1) scrubbed by GSAP ScrollTrigger + Lenis
 * for Chapter 1. Kept completely separate from `useUiStore.selectionsByPiece`
 * so scrolling never mutates saved catalog/customizer choices.
 */
export const storyProgressRef: { current: { progress: number } } = {
  current: { progress: 0 },
};

export const STORY_BEAT_PROGRESS: Record<StoryBeat, number> = {
  1: 0,
  2: 0.52,
  3: 0.88,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function getBeatFromProgress(progress: number): StoryBeat {
  const p = clamp01(progress);
  if (p < 0.35) {
    return 1;
  }
  if (p < 0.72) {
    return 2;
  }
  return 3;
}

export function getStoryAppearanceForProgress(progress: number): StoryAppearance {
  const beat = getBeatFromProgress(progress);
  switch (beat) {
    case 1:
      return {
        beat: 1,
        finishId: '925_silver',
        stoneId: 'clear_diamond',
      };
    case 2:
      return {
        beat: 2,
        finishId: 'rose_vermeil',
        stoneId: 'aquamarine',
      };
    case 3:
      return {
        beat: 3,
        finishId: 'gold_vermeil',
        stoneId: 'pink_tourmaline',
      };
  }
}

const POSE_BEAT_1: StoryPose = {
  piecePosition: [-0.48, -0.04, 0],
  pieceRotation: [0.06, -0.18, 0.04],
  pieceScale: 1.0,
  cameraPosition: [0, 0.1, 4.2],
  cameraTarget: [-0.12, 0, 0],
};

const POSE_BEAT_2: StoryPose = {
  piecePosition: [0.56, 0.02, 0],
  pieceRotation: [0.18, Math.PI * 0.85, -0.14],
  pieceScale: 1.08,
  cameraPosition: [0.15, 0.14, 3.65],
  cameraTarget: [0.22, 0, 0],
};

const POSE_BEAT_3: StoryPose = {
  piecePosition: [0, -0.02, 0.15],
  pieceRotation: [0.24, 0.12, 0],
  pieceScale: 1.28,
  cameraPosition: [0, 0.08, 2.35],
  cameraTarget: [0, 0.02, 0.15],
};

export function computeStoryPose(progress: number): StoryPose {
  const p = clamp01(progress);
  const split = 0.52;

  if (p <= split) {
    const t = smoothstep(p / split);
    return {
      piecePosition: lerpVec3(POSE_BEAT_1.piecePosition, POSE_BEAT_2.piecePosition, t),
      pieceRotation: lerpVec3(POSE_BEAT_1.pieceRotation, POSE_BEAT_2.pieceRotation, t),
      pieceScale: lerp(POSE_BEAT_1.pieceScale, POSE_BEAT_2.pieceScale, t),
      cameraPosition: lerpVec3(POSE_BEAT_1.cameraPosition, POSE_BEAT_2.cameraPosition, t),
      cameraTarget: lerpVec3(POSE_BEAT_1.cameraTarget, POSE_BEAT_2.cameraTarget, t),
    };
  }

  const t = smoothstep((p - split) / (1 - split));
  return {
    piecePosition: lerpVec3(POSE_BEAT_2.piecePosition, POSE_BEAT_3.piecePosition, t),
    pieceRotation: lerpVec3(POSE_BEAT_2.pieceRotation, POSE_BEAT_3.pieceRotation, t),
    pieceScale: lerp(POSE_BEAT_2.pieceScale, POSE_BEAT_3.pieceScale, t),
    cameraPosition: lerpVec3(POSE_BEAT_2.cameraPosition, POSE_BEAT_3.cameraPosition, t),
    cameraTarget: lerpVec3(POSE_BEAT_2.cameraTarget, POSE_BEAT_3.cameraTarget, t),
  };
}
