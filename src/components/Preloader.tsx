'use client';

import React, { useEffect, useRef, useState } from 'react';
import { preloaderAssemblyRef } from '../lib/assemblyTimeline';
import { prefersReducedMotion } from '../lib/scroll';
import { useUiStore } from '../store/ui';

export interface PreloaderProps {
  ready: boolean;
  webglAvailable?: boolean;
  onComplete?: () => void;
}

const MIN_SHOWCASE_MS = 1650;
const HOLD_AT_100_MS = 180;
const GLIDE_DURATION_MS = 950;

export function Preloader({
  ready,
  webglAvailable = true,
  onComplete,
}: PreloaderProps): React.JSX.Element | null {
  const preloaderPhase = useUiStore((state) => state.preloaderPhase);
  const setPreloaderPhase = useUiStore((state) => state.setPreloaderPhase);

  const [percent, setPercent] = useState(0);
  const mountTimeRef = useRef<number>(Date.now());
  const readyRef = useRef(ready);
  readyRef.current = ready;

  // Immediate skip on prefers-reduced-motion once ready (or on mount if already ready).
  useEffect(() => {
    if (!ready) {
      return;
    }

    if (prefersReducedMotion()) {
      preloaderAssemblyRef.current.progress = 1;
      setPercent(100);
      setPreloaderPhase('done');
      onComplete?.();
      return;
    }

    const elapsed = Date.now() - mountTimeRef.current;
    const remainingMinBeat = Math.max(0, MIN_SHOWCASE_MS - elapsed);

    const lockTimer = window.setTimeout(() => {
      preloaderAssemblyRef.current.progress = 1;
      setPercent(100);
    }, remainingMinBeat);

    const glideTimer = window.setTimeout(() => {
      preloaderAssemblyRef.current.progress = 1;
      setPercent(100);
      setPreloaderPhase('gliding');
    }, remainingMinBeat + HOLD_AT_100_MS);

    const doneTimer = window.setTimeout(() => {
      setPreloaderPhase('done');
      onComplete?.();
    }, remainingMinBeat + HOLD_AT_100_MS + GLIDE_DURATION_MS);

    return () => {
      window.clearTimeout(lockTimer);
      window.clearTimeout(glideTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete, ready, setPreloaderPhase]);

  // Continuously drive floating-point assembly progress via requestAnimationFrame.
  useEffect(() => {
    if (preloaderPhase === 'done' || prefersReducedMotion()) {
      preloaderAssemblyRef.current.progress = 1;
      return;
    }

    preloaderAssemblyRef.current.progress = 0;
    let rafId = 0;

    const tick = () => {
      const elapsed = Date.now() - mountTimeRef.current;
      const ratio = Math.min(1, elapsed / MIN_SHOWCASE_MS);
      // Quintic smootherstep for silky acceleration and deceleration
      const eased = ratio * ratio * ratio * (ratio * (ratio * 6 - 15) + 10);

      if (readyRef.current && ratio >= 1) {
        preloaderAssemblyRef.current.progress = 1;
        setPercent(100);
        return;
      }

      const cap = readyRef.current ? 0.99 : 0.92;
      const continuous = Math.max(
        preloaderAssemblyRef.current.progress,
        Math.min(cap, eased * cap),
      );
      preloaderAssemblyRef.current.progress = continuous;

      const rounded = Math.round(continuous * 100);
      setPercent((prev) => (prev >= rounded ? prev : rounded));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [preloaderPhase]);

  if (preloaderPhase === 'done') {
    return null;
  }

  const formattedPercent = `${String(percent).padStart(2, '0')}%`;
  const isGliding = preloaderPhase === 'gliding';

  return (
    <div
      role="region"
      aria-label="Preparing S JEWELL 3D studio"
      className={`sj-preloader fixed inset-0 z-50 flex flex-col items-center justify-end px-6 pb-12 sm:pb-16 ${
        webglAvailable ? 'bg-transparent' : 'bg-bg'
      } ${isGliding ? 'is-gliding pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      {!webglAvailable ? (
        <div
          className="mb-auto mt-auto flex flex-col items-center justify-center"
          aria-hidden="true"
        >
          <svg viewBox="0 0 96 96" className="size-24 text-ink">
            <circle
              cx="48"
              cy="48"
              r="38"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1"
            />
            <polygon
              points="48,14 68,48 48,82 28,48"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <circle cx="48" cy="48" r="3" fill="var(--accent)" />
          </svg>
        </div>
      ) : null}

      <div className="flex flex-col items-center gap-2">
        <span
          aria-hidden="true"
          className="font-serif text-2xl sm:text-3xl font-light tabular-nums tracking-[0.06em] text-ink"
        >
          {formattedPercent}
        </span>
        <span role="status" aria-live="polite" className="visually-hidden">
          {isGliding ? 'Entering S JEWELL studio' : `Loading 3D studio ${formattedPercent}`}
        </span>
      </div>
    </div>
  );
}
