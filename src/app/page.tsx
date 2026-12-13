'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { Header } from '@/components/Header';
import { Preloader } from '@/components/Preloader';
import { SceneCanvas } from '@/components/three/SceneCanvas';
import { BRAND_CONFIG } from '@/config/brand';
import { CATALOG_PIECES } from '@/data/catalog';
import { getLenis, prefersReducedMotion, registerLenis } from '@/lib/scroll';
import { ChapterId, useUiStore } from '@/store/ui';

export default function HomePage(): React.JSX.Element {
  const [sceneReady, setSceneReady] = useState(false);
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const activePieceId = useUiStore((state) => state.activePieceId);
  const setActiveChapter = useUiStore((state) => state.setActiveChapter);
  const openCustomizer = useUiStore((state) => state.openCustomizer);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  // Safety guard so preloader never stalls in restricted WebGL environments.
  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setSceneReady(true);
    }, 3000);
    return () => window.clearTimeout(fallbackTimer);
  }, []);

  // Initialize Lenis smooth scroll (disabled under prefers-reduced-motion).
  useEffect(() => {
    if (prefersReducedMotion()) {
      registerLenis(null);
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    registerLenis(lenis);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      registerLenis(null);
      lenis.destroy();
    };
  }, []);

  // Pause Lenis scrolling while Chapter 3 fullscreen studio is open.
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const lenis = getLenis();
    if (customizerOpen) {
      lenis?.stop();
      document.documentElement.classList.add('overflow-hidden');
    } else {
      document.documentElement.classList.remove('overflow-hidden');
      lenis?.start();
    }
  }, [customizerOpen]);

  // Keep Header active-chapter indicator synced with viewport position.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const chapterIds: ChapterId[] = ['story', 'collection', 'purity'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id as ChapterId;
            if (chapterIds.includes(id)) {
              setActiveChapter(id);
            }
          }
        }
      },
      { rootMargin: '-40% 0px -40% 0px', threshold: 0 },
    );

    for (const id of chapterIds) {
      const el = document.getElementById(id);
      if (el) {
        observer.observe(el);
      }
    }

    return () => observer.disconnect();
  }, [setActiveChapter]);

  const activePiece =
    CATALOG_PIECES.find((piece) => piece.id === activePieceId) ??
    CATALOG_PIECES[0];

  return (
    <div className="relative min-h-screen bg-bg text-ink">
      <SceneCanvas onReady={handleSceneReady} />

      <Preloader ready={sceneReady} />

      <Header />

      <main id="main-content" className="relative z-10 pointer-events-none">
        <section
          id="story"
          aria-labelledby="story-heading"
          className="flex min-h-screen flex-col justify-end px-6 pb-16 pt-28 sm:px-12"
        >
          <div className="pointer-events-auto max-w-xl border border-hairline bg-bg/75 backdrop-blur-sm px-7 py-8">
            <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-3 font-medium">
              Chapter 01 · The Atelier
            </p>
            <h1
              id="story-heading"
              tabIndex={-1}
              className="font-serif text-4xl sm:text-5xl font-light tracking-[0.06em] text-ink mb-4"
            >
              {BRAND_CONFIG.name}
            </h1>
            <p className="font-serif italic text-lg sm:text-xl font-light text-muted mb-5">
              &ldquo;{BRAND_CONFIG.tagline}&rdquo;
            </p>
            <p className="text-sm leading-relaxed text-muted">
              Hallmarked 925 sterling silver sculpted in luminous proportions,
              hand-set with faceted stones and finished in anti-tarnish rhodium.
            </p>
          </div>
        </section>

        <section
          id="collection"
          aria-labelledby="collection-heading"
          className="flex min-h-screen flex-col justify-end px-6 pb-16 pt-28 sm:px-12"
        >
          <div className="pointer-events-auto max-w-xl border border-hairline bg-bg/75 backdrop-blur-sm px-7 py-8">
            <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-3 font-medium">
              Chapter 02 · Collection
            </p>
            <h2
              id="collection-heading"
              className="font-serif text-3xl sm:text-4xl font-light tracking-[0.06em] text-ink mb-3"
            >
              {CATALOG_PIECES.length} Signature Silver Silhouettes
            </h2>
            <p className="text-sm leading-relaxed text-muted mb-5">
              Currently featuring{' '}
              <span className="text-ink font-medium">{activePiece.name}</span> —{' '}
              {activePiece.subtitle}.
            </p>
            <button
              type="button"
              onClick={() => openCustomizer(activePiece.id)}
              className="inline-flex items-center border border-accent px-5 py-2.5 text-xs uppercase tracking-[0.22em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
            >
              Customize in 3D
            </button>
          </div>
        </section>

        <section
          id="purity"
          aria-labelledby="purity-heading"
          className="flex min-h-screen flex-col justify-end px-6 pb-20 pt-28 sm:px-12"
        >
          <div className="pointer-events-auto max-w-xl border border-hairline bg-bg/75 backdrop-blur-sm px-7 py-8">
            <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-3 font-medium">
              Chapter 04 · Purity &amp; Craft
            </p>
            <h2
              id="purity-heading"
              className="font-serif text-3xl sm:text-4xl font-light tracking-[0.06em] text-ink mb-3"
            >
              925 Sterling Standard
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              {BRAND_CONFIG.purityGuarantee}.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
