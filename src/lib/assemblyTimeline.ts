export interface CelestialAssemblyPose {
  wreathScale: number;
  wreathZ: number;
  leavesScale: number;
  leavesZ: number;
  stonesScale: number;
  stonesZ: number;
  hardwareScale: number;
  hardwareY: number;
}

/**
 * Isolated mutable preloader assembly ref (0..1) synced 1:1 with the 00%-100%
 * Preloader counter. Outside preloading (`preloaderPhase === 'done'`),
 * `CelestialBloomPendant` renders at full rest (scale=1, offset=0).
 */
export const preloaderAssemblyRef: { current: { progress: number } } = {
  current: { progress: 0 },
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

function smootherstep(t: number): number {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

function stageProgress(progress: number, start: number, end: number): number {
  return smootherstep((clamp01(progress) - start) / (end - start));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes layer-by-layer jeweler-build transforms for `CelestialBloomPendant`:
 * - Stage 1 (0.00 -> 0.32): Wreath frame emerges
 * - Stage 2 (0.25 -> 0.58): Floral leaf petals bloom into sockets
 * - Stage 3 (0.48 -> 0.75): Center & halo stones drop into claw prongs
 * - Stage 4 (0.68 -> 0.88): Sculpted bail, 925 hallmark & chain attach
 * Locks cleanly at exact rest for `progress >= 0.88`.
 */
export function computeCelestialAssembly(
  progress: number,
): CelestialAssemblyPose {
  const s1 = stageProgress(progress, 0.0, 0.36);
  const s2 = stageProgress(progress, 0.22, 0.6);
  const s3 = stageProgress(progress, 0.44, 0.76);
  const s4 = stageProgress(progress, 0.62, 0.88);

  return {
    wreathScale: lerp(0.25, 1, s1),
    wreathZ: lerp(-0.14, 0, s1),
    leavesScale: lerp(0.001, 1, s2),
    leavesZ: lerp(0.1, 0, s2),
    stonesScale: lerp(0.001, 1, s3),
    stonesZ: lerp(0.2, 0, s3),
    hardwareScale: lerp(0.001, 1, s4),
    hardwareY: lerp(0.18, 0, s4),
  };
}
