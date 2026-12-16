import { describe, expect, it } from 'vitest';
import { computeCelestialAssembly } from '../src/lib/assemblyTimeline';

describe('Celestial Bloom 4-Layer Preloader Assembly', () => {
  it('progresses sequentially from wreath -> leaves -> stones -> hardware and clamps invalid input', () => {
    const start = computeCelestialAssembly(-0.5);
    expect(start.wreathScale).toBeCloseTo(0.25);
    expect(start.leavesScale).toBeCloseTo(0.001);
    expect(start.stonesScale).toBeCloseTo(0.001);
    expect(start.hardwareScale).toBeCloseTo(0.001);

    const stage2 = computeCelestialAssembly(0.36);
    expect(stage2.wreathScale).toBeCloseTo(1);
    expect(stage2.wreathZ).toBeCloseTo(0);
    expect(stage2.leavesScale).toBeGreaterThan(0.1);
    expect(stage2.stonesScale).toBeCloseTo(0.001);
    expect(stage2.hardwareScale).toBeCloseTo(0.001);

    const stage3 = computeCelestialAssembly(0.6);
    expect(stage3.leavesScale).toBeCloseTo(1);
    expect(stage3.stonesScale).toBeGreaterThan(0.4);
    expect(stage3.hardwareScale).toBeCloseTo(0.001);

    const nanPose = computeCelestialAssembly(Number.NaN);
    expect(nanPose.wreathScale).toBeCloseTo(0.25);
  });

  it('locks all 4 layers at exact rest (scale=1, offset=0) at progress >= 0.88', () => {
    for (const p of [0.88, 0.95, 1.0, 1.4]) {
      const locked = computeCelestialAssembly(p);
      expect(locked.wreathScale).toBe(1);
      expect(locked.wreathZ).toBe(0);
      expect(locked.leavesScale).toBe(1);
      expect(locked.leavesZ).toBe(0);
      expect(locked.stonesScale).toBe(1);
      expect(locked.stonesZ).toBe(0);
      expect(locked.hardwareScale).toBe(1);
      expect(locked.hardwareY).toBe(0);
    }
  });
});
