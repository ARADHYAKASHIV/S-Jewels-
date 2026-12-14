'use client';

import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/brand';

export interface PreloaderProps {
  ready: boolean;
}

type PreloaderPhase = 'loading' | 'completing' | 'leaving' | 'done';

export function Preloader({ ready }: PreloaderProps): React.JSX.Element | null {
  const [phase, setPhase] = useState<PreloaderPhase>('loading');
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setProgress((prev) => (prev < 78 ? 78 : prev));
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    setProgress(100);
    setPhase('completing');

    const completeTimer = window.setTimeout(() => {
      setPhase('leaving');
    }, 260);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 700);

    return () => {
      window.clearTimeout(completeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [ready]);

  if (phase === 'done') {
    return null;
  }

  const isLeaving = phase === 'leaving';
  const progressLabel = `${String(progress).padStart(2, '0')}%`;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading S JEWELL atelier"
      className={`sj-preloader fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg text-ink px-6 select-none ${
        isLeaving ? 'is-leaving' : ''
      }`}
    >
      {/* Subtle radial studio halo behind monogram */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--surface)_0%,transparent_62%)] opacity-70"
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        <span className="text-[10px] uppercase tracking-[0.42em] text-accent mb-6 font-medium">
          925 Sterling Atelier
        </span>

        {/* Native <progress> ring with diamond crest & monogram */}
        <div className="sj-progress-ring-wrapper mb-6">
          <progress
            value={progress}
            max={100}
            aria-label="Atelier 3D studio loading progress"
            aria-valuetext={progressLabel}
            style={{ '--value': progress } as React.CSSProperties}
            className="sj-progress-ring"
          />
          <div
            aria-hidden="true"
            className="sj-progress-ring-content flex flex-col items-center justify-center"
          >
            <svg
              viewBox="0 0 64 64"
              className="size-10 text-accent mb-1"
              fill="none"
            >
              <polygon
                points="32,6 46,32 32,58 18,32"
                stroke="currentColor"
                strokeWidth="1.15"
              />
              <polygon
                points="32,14 40,32 32,50 24,32"
                stroke="currentColor"
                strokeWidth="0.7"
                opacity="0.55"
              />
              <line
                x1="18"
                y1="32"
                x2="46"
                y2="32"
                stroke="currentColor"
                strokeWidth="0.7"
                opacity="0.45"
              />
            </svg>
            <span className="font-sans text-[10px] tabular-nums tracking-[0.26em] text-muted">
              {progressLabel}
            </span>
          </div>
        </div>

        <h2 className="font-serif text-2xl sm:text-3xl font-light tracking-[0.26em] text-ink mb-2">
          {BRAND_CONFIG.name}
        </h2>

        <p className="font-serif italic text-xs sm:text-sm font-light tracking-[0.14em] text-muted">
          {BRAND_CONFIG.tagline}
        </p>
      </div>
    </div>
  );
}
