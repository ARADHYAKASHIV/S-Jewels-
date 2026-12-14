'use client';

import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../config/brand';

export interface PreloaderProps {
  ready: boolean;
}

type PreloaderPhase = 'loading' | 'completing' | 'leaving' | 'done';

export function Preloader({ ready }: PreloaderProps): React.JSX.Element | null {
  const [phase, setPhase] = useState<PreloaderPhase>('loading');
  const [hairlineStarted, setHairlineStarted] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setHairlineStarted(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    setPhase('completing');

    const completeTimer = window.setTimeout(() => {
      setPhase('leaving');
    }, 240);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 660);

    return () => {
      window.clearTimeout(completeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [ready]);

  if (phase === 'done') {
    return null;
  }

  const isLeaving = phase === 'leaving';
  const isComplete = phase === 'completing' || phase === 'leaving';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading S JEWELL atelier"
      className={`sj-preloader fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg text-ink px-6 select-none ${
        isLeaving ? 'is-leaving' : ''
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-md">
        <span className="text-[11px] uppercase tracking-[0.36em] text-accent mb-5 font-medium">
          925 Sterling Silver
        </span>

        <img
          src="/brand/sjewell-logo.png"
          alt=""
          aria-hidden="true"
          width={400}
          height={433}
          fetchPriority="high"
          className="mb-4 h-24 w-auto object-contain sm:h-28 drop-shadow-[0_1px_2px_rgba(44,40,38,0.18)]"
        />
        <span className="visually-hidden">{BRAND_CONFIG.name}</span>

        <p className="font-serif italic text-sm sm:text-base font-light tracking-[0.14em] text-muted mb-7">
          {BRAND_CONFIG.tagline}
        </p>

        <div
          className="sj-preloader-hairline-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={isComplete ? 100 : hairlineStarted ? 72 : 0}
          aria-label="Scene initialization progress"
        >
          <span
            className={`sj-preloader-hairline ${
              isComplete
                ? 'is-complete'
                : hairlineStarted
                  ? 'is-active'
                  : ''
            }`}
          />
        </div>
      </div>
    </div>
  );
}
