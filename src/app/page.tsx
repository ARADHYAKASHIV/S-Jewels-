'use client';

import React, { useCallback, useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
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
  const [webglAvailable, setWebglAvailable] = useState(true);
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const preloaderPhase = useUiStore((state) => state.preloaderPhase);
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

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
    });
    registerLenis(lenis);

    lenis.on('scroll', ScrollTrigger.update);

    const update = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
      lenis.off('scroll', ScrollTrigger.update);
      registerLenis(null);
      lenis.destroy();
    };
  }, []);

  // Pause Lenis scrolling while preloader handoff or Chapter 3 fullscreen studio is active.
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const lenis = getLenis();
    if (customizerOpen || preloaderPhase !== 'done') {
      lenis?.stop();
      document.documentElement.classList.add('overflow-hidden');
    } else {
      document.documentElement.classList.remove('overflow-hidden');
      lenis?.start();
    }
  }, [customizerOpen, preloaderPhase]);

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
      <SceneCanvas
        onReady={handleSceneReady}
        onWebglSupportChange={setWebglAvailable}
      />

      <Preloader ready={sceneReady} webglAvailable={webglAvailable} />

      {!customizerOpen && preloaderPhase !== 'loading' ? <Header /> : null}

      <main
        id="main-content"
        className={
          customizerOpen
            ? 'invisible pointer-events-none'
            : preloaderPhase === 'loading'
              ? 'relative z-10 pointer-events-none opacity-0 transition-opacity duration-500'
              : 'relative z-10 pointer-events-none opacity-100 transition-opacity duration-700'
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
