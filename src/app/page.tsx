'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { Header } from '@/components/Header';
import { Preloader } from '@/components/Preloader';
import { CollectionStage } from '@/components/chapters/CollectionStage';
import { PurityAndFooter } from '@/components/chapters/PurityAndFooter';
import { StoryChapters } from '@/components/chapters/StoryChapters';
import { BagDrawer } from '@/components/drawers/BagDrawer';
import { CustomizerOverlay } from '@/components/overlays/CustomizerOverlay';
import { SceneCanvas } from '@/components/three/SceneCanvas';
import { getLenis, prefersReducedMotion, registerLenis } from '@/lib/scroll';
import { ChapterId, useUiStore } from '@/store/ui';

export default function HomePage(): React.JSX.Element {
  const [sceneReady, setSceneReady] = useState(false);
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const setActiveChapter = useUiStore((state) => state.setActiveChapter);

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
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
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

  return (
    <div className="relative min-h-screen bg-bg text-ink">
      <SceneCanvas onReady={handleSceneReady} />

      <Preloader ready={sceneReady} />

      {!customizerOpen ? <Header /> : null}

      <main
        id="main-content"
        className={
          customizerOpen
            ? 'invisible pointer-events-none'
            : 'relative z-10 pointer-events-none'
        }
      >
        <StoryChapters />

        <CollectionStage />

        <PurityAndFooter />
      </main>

      <CustomizerOverlay />

      <BagDrawer />
    </div>
  );
}
