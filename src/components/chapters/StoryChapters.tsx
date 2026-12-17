'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BRAND_CONFIG } from '../../config/brand';
import {
  getLenis,
  prefersReducedMotion,
  scrollToTarget,
} from '../../lib/scroll';
import {
  getBeatFromProgress,
  STORY_BEAT_PROGRESS,
  storyProgressRef,
  type StoryBeat,
} from '../../lib/storyTimeline';
import { useUiStore } from '../../store/ui';
import { MorphText } from '../MorphText';

interface BeatMeta {
  beat: StoryBeat;
  label: string;
  eyebrow: string;
  heading: string;
  watermark: string;
  body: string;
}

const STORY_BEATS: readonly BeatMeta[] = [
  {
    beat: 1,
    label: 'Beat 1: Elegance in 925 Silver',
    eyebrow: 'Chapter 01 · The Atelier',
    heading: 'ELEGANCE IN 925 SILVER',
    watermark: 'Sterling',
    body: 'Hallmarked 925 sterling silver sculpted in luminous proportions, hand-set with faceted stones and finished in anti-tarnish rhodium.',
  },
  {
    beat: 2,
    label: 'Beat 2: Crafted to Last',
    eyebrow: 'Chapter 01 · Hallmark & Pavé',
    heading: 'CRAFTED TO LAST',
    watermark: 'Hallmarked',
    body: 'Micro-prong pavé facets catch every angle of studio light while the engraved 925 hallmark seals lasting heirloom purity.',
  },
  {
    beat: 3,
    label: 'Beat 3: Make It Yours',
    eyebrow: 'Chapter 01 · Bespoke Studio',
    heading: 'MAKE IT YOURS',
    watermark: 'Bespoke',
    body: 'Select from four precious metal finishes and seven hand-set gemstones in our interactive 3D customizer studio.',
  },
];

const BEAT_GLIDE_DURATION = 0.72;
const BEAT_PAUSE_MS = 450;
const WHEEL_DELTA_THRESHOLD = 14;
const TOUCH_DELTA_THRESHOLD = 28;

export function StoryChapters(): React.JSX.Element {
  const sectionRef = useRef<HTMLElement | null>(null);
  const beatRefs = useRef<Record<StoryBeat, HTMLDivElement | null>>({
    1: null,
    2: null,
    3: null,
  });

  const activeChapter = useUiStore((state) => state.activeChapter);
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const openCustomizer = useUiStore((state) => state.openCustomizer);

  const [activeBeat, setActiveBeat] = useState<StoryBeat>(() =>
    getBeatFromProgress(storyProgressRef.current.progress),
  );
  const activeBeatRef = useRef<StoryBeat>(activeBeat);
  const lockRef = useRef<boolean>(false);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const clearBeatTimers = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const releaseBeatLock = useCallback(() => {
    clearBeatTimers();
    lockRef.current = false;
    const lenis = getLenis();
    const { customizerOpen: isOpen, preloaderPhase } = useUiStore.getState();
    if (lenis && !isOpen && preloaderPhase === 'done') {
      lenis.start();
    }
  }, [clearBeatTimers]);

  useEffect(() => {
    const isReduced = prefersReducedMotion();
    setReducedMotion(isReduced);

    if (isReduced || !sectionRef.current) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const lenis = getLenis();
    const handleLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis?.on('scroll', handleLenisScroll);

    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.65,
      onUpdate: (self) => {
        const clamped = Math.min(1, Math.max(0, self.progress));
        storyProgressRef.current.progress = clamped;
        const nextBeat = getBeatFromProgress(clamped);
        activeBeatRef.current = nextBeat;
        setActiveBeat((prev) => (prev === nextBeat ? prev : nextBeat));
      },
    });

    const isStoryViewportActive = (): boolean => {
      const sectionEl = sectionRef.current;
      if (!sectionEl) return false;
      const { customizerOpen: isOpen, preloaderPhase } = useUiStore.getState();
      if (isOpen || preloaderPhase !== 'done') return false;
      const rect = sectionEl.getBoundingClientRect();
      const viewportH = window.innerHeight || 1;
      return rect.top <= 4 && rect.bottom >= viewportH - 24;
    };

    const startPauseCooldown = () => {
      clearBeatTimers();
      const activeLenis = getLenis();
      activeLenis?.stop();
      pauseTimerRef.current = setTimeout(() => {
        releaseBeatLock();
      }, BEAT_PAUSE_MS);
    };

    const stepInDirection = (direction: 1 | -1): boolean => {
      const activeLenis = getLenis();
      if (!activeLenis || !isStoryViewportActive()) {
        return false;
      }

      if (lockRef.current) {
        return true;
      }

      const currentBeat = activeBeatRef.current;

      if (currentBeat === 1 && direction === -1) {
        return false;
      }

      if (currentBeat === 3 && direction === 1) {
        const collectionEl = document.getElementById('collection');
        if (!collectionEl) return false;
        lockRef.current = true;
        clearBeatTimers();
        safetyTimerRef.current = setTimeout(
          releaseBeatLock,
          BEAT_GLIDE_DURATION * 1000 + 200,
        );
        activeLenis.scrollTo(collectionEl, {
          duration: 0.9,
          lock: true,
          onComplete: releaseBeatLock,
        });
        return true;
      }

      const nextBeat = (currentBeat + direction) as StoryBeat;
      const targetEl = beatRefs.current[nextBeat];
      if (!targetEl) {
        return false;
      }

      lockRef.current = true;
      activeBeatRef.current = nextBeat;
      storyProgressRef.current.progress = STORY_BEAT_PROGRESS[nextBeat];
      setActiveBeat(nextBeat);

      clearBeatTimers();
      // Safety unlock in case Lenis skips onComplete (e.g. target already aligned)
      safetyTimerRef.current = setTimeout(
        releaseBeatLock,
        BEAT_GLIDE_DURATION * 1000 + BEAT_PAUSE_MS + 200,
      );

      activeLenis.scrollTo(targetEl, {
        duration: BEAT_GLIDE_DURATION,
        lock: true,
        onComplete: startPauseCooldown,
      });

      return true;
    };

    const handleWheel = (event: WheelEvent) => {
      if (!isStoryViewportActive()) return;

      if (lockRef.current) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (Math.abs(event.deltaY) < WHEEL_DELTA_THRESHOLD) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      const direction: 1 | -1 = event.deltaY > 0 ? 1 : -1;
      if (stepInDirection(direction)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    let touchStartY: number | null = null;
    const handleTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!isStoryViewportActive()) return;

      if (lockRef.current) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (touchStartY === null) return;
      const currentY = event.touches[0]?.clientY;
      if (typeof currentY !== 'number') return;

      const deltaY = touchStartY - currentY;
      if (Math.abs(deltaY) < TOUCH_DELTA_THRESHOLD) {
        return;
      }

      const direction: 1 | -1 = deltaY > 0 ? 1 : -1;
      if (stepInDirection(direction)) {
        touchStartY = null;
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('wheel', handleWheel, {
      passive: false,
      capture: true,
    });
    window.addEventListener('touchstart', handleTouchStart, {
      passive: true,
      capture: true,
    });
    window.addEventListener('touchmove', handleTouchMove, {
      passive: false,
      capture: true,
    });

    return () => {
      window.removeEventListener('wheel', handleWheel, true);
      window.removeEventListener('touchstart', handleTouchStart, true);
      window.removeEventListener('touchmove', handleTouchMove, true);
      releaseBeatLock();
      trigger.kill();
      lenis?.off('scroll', handleLenisScroll);
    };
  }, [clearBeatTimers, releaseBeatLock]);

  const handleJumpToBeat = useCallback(
    (beat: StoryBeat) => {
      const targetEl = beatRefs.current[beat];
      if (!targetEl) {
        return;
      }

      releaseBeatLock();
      activeBeatRef.current = beat;

      if (reducedMotion) {
        storyProgressRef.current.progress = STORY_BEAT_PROGRESS[beat];
        setActiveBeat(beat);
      }

      const lenis = getLenis();
      if (lenis && !reducedMotion) {
        lenis.scrollTo(targetEl, { duration: 1.05 });
        return;
      }

      if (typeof targetEl.scrollIntoView === 'function') {
        targetEl.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [reducedMotion],
  );

  const showDots = !customizerOpen && activeChapter === 'story';

  const isBeat1 = activeBeat === 1;
  const isBeat2 = activeBeat === 2;
  const isBeat3 = activeBeat === 3;

  return (
    <section
      id="story"
      ref={sectionRef}
      aria-labelledby="story-heading"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative"
    >
      {/* Pinned 100svh borderless alternating editorial morph stage */}
      <div className="sticky top-0 z-10 h-[100svh] overflow-x-clip pointer-events-none flex items-center">
        {/* Beat 1: Sterling — Right editorial column beside left/center 3D Celestial Bloom */}
        <div
          className={`sj-story-beat absolute inset-0 flex items-end sm:items-center justify-end bg-gradient-to-t from-bg/92 via-bg/55 to-transparent sm:bg-none px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-20 sm:px-14 sm:pb-20 sm:pt-24 lg:px-24 transition-opacity duration-500 ${
            isBeat1
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none select-none font-serif font-light text-[clamp(4rem,16vw,14rem)] leading-none tracking-[0.03em] text-ink/[0.05] absolute left-4 sm:left-6 top-[18%] sm:top-1/2 -translate-y-1/2"
          >
            <MorphText text={STORY_BEATS[0].watermark} active={isBeat1} staggerMs={28} />
          </span>

          <div className="relative z-10 w-full sm:w-auto sm:max-w-xl border-l border-accent/45 pl-4 sm:pl-10 py-1 sm:py-2">
            <div className="mb-2 sm:mb-5 flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs tracking-[0.02em]">
              <span className="inline-flex items-center gap-2 text-accent font-medium">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                {STORY_BEATS[0].eyebrow}
              </span>
              <span className="hidden sm:inline text-hairline" aria-hidden="true">
                /
              </span>
              <span className="hidden sm:inline text-muted">Celestial Bloom · Drag 3D</span>
            </div>

            <h1
              id="story-heading"
              tabIndex={-1}
              className="font-serif text-[clamp(1.85rem,7.8vw,4.25rem)] font-light leading-[1.02] sm:leading-[0.98] tracking-[0.02em] text-ink mb-3 sm:mb-5"
            >
              <MorphText text={STORY_BEATS[0].heading} active={isBeat1} staggerMs={14} />
            </h1>

            <p className="font-serif text-base sm:text-xl font-light text-ink/80 mb-2.5 sm:mb-4">
              &ldquo;{BRAND_CONFIG.tagline}&rdquo;
            </p>

            <p className="text-xs sm:text-[15px] leading-relaxed text-muted max-w-md mb-5 sm:mb-8">
              {STORY_BEATS[0].body}
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                tabIndex={isBeat1 ? 0 : -1}
                onClick={() => scrollToTarget('#collection')}
                className="inline-flex min-h-10 items-center gap-3 border border-accent bg-accent px-5 py-2.5 sm:px-6 sm:py-3 text-xs tracking-[0.02em] text-bg hover:bg-ink hover:border-ink transition-colors duration-300 cursor-pointer"
              >
                Explore Collection
              </button>
              <button
                type="button"
                tabIndex={isBeat1 ? 0 : -1}
                onClick={() => openCustomizer('celestial-bloom')}
                className="inline-flex min-h-10 items-center border border-hairline px-5 py-2.5 sm:px-6 sm:py-3 text-xs tracking-[0.02em] text-ink hover:border-accent hover:text-accent transition-colors duration-300 cursor-pointer"
              >
                Bespoke 3D
              </button>
            </div>
          </div>

          <div className="pointer-events-none hidden sm:flex absolute bottom-8 left-1/2 -translate-x-1/2 flex-col items-center gap-2">
            <span className="text-xs tracking-[0.02em] text-muted">
              Scroll to discover
            </span>
            <span className="h-5 w-px bg-accent/60" aria-hidden="true" />
          </div>
        </div>

        {/* Beat 2: Hallmarked — Borderless left editorial column beside right-tilted 925 hallmark */}
        <div
          className={`sj-story-beat absolute inset-0 flex items-end sm:items-center justify-start bg-gradient-to-t from-bg/92 via-bg/55 to-transparent sm:bg-none px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-20 sm:px-14 sm:pb-20 sm:pt-24 lg:px-24 transition-opacity duration-500 ${
            isBeat2
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none select-none font-serif font-light text-[clamp(3.5rem,14vw,12rem)] leading-none tracking-[0.04em] text-ink/[0.06] absolute right-4 sm:right-6 top-[18%] sm:top-1/2 -translate-y-1/2"
          >
            <MorphText text={STORY_BEATS[1].watermark} active={isBeat2} staggerMs={26} />
          </span>

          <div className="relative z-10 w-full sm:w-auto sm:max-w-lg border-l border-accent/45 pl-4 sm:pl-10 py-1 sm:py-2">
            <p className="text-[11px] sm:text-xs tracking-[0.02em] text-accent mb-2.5 sm:mb-3 font-medium">
              {STORY_BEATS[1].eyebrow}
            </p>
            <h2 className="font-serif text-[clamp(1.75rem,7vw,3rem)] font-light tracking-[0.04em] text-ink mb-3 sm:mb-4">
              <MorphText text={STORY_BEATS[1].heading} active={isBeat2} staggerMs={16} />
            </h2>
            <p className="text-xs sm:text-[15px] leading-relaxed text-muted">
              {STORY_BEATS[1].body}
            </p>
          </div>
        </div>

        {/* Beat 3: Bespoke — Borderless right editorial column beside macro stone close-up */}
        <div
          className={`sj-story-beat absolute inset-0 flex items-end sm:items-center justify-end bg-gradient-to-t from-bg/92 via-bg/55 to-transparent sm:bg-none px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-20 sm:px-14 sm:pb-28 sm:pt-24 lg:px-24 transition-opacity duration-500 ${
            isBeat3
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none select-none font-serif font-light text-[clamp(3.75rem,15vw,13rem)] leading-none tracking-[0.04em] text-ink/[0.06] absolute left-4 sm:left-6 top-[18%] sm:top-1/3"
          >
            <MorphText text={STORY_BEATS[2].watermark} active={isBeat3} staggerMs={26} />
          </span>

          <div className="relative z-10 w-full sm:w-auto sm:max-w-lg border-l border-accent/45 pl-4 sm:pl-10 py-1 sm:py-2">
            <p className="text-[11px] sm:text-xs tracking-[0.02em] text-accent mb-2.5 sm:mb-3 font-medium">
              {STORY_BEATS[2].eyebrow}
            </p>
            <h2 className="font-serif text-[clamp(1.75rem,7vw,3rem)] font-light tracking-[0.04em] text-ink mb-3 sm:mb-4">
              <MorphText text={STORY_BEATS[2].heading} active={isBeat3} staggerMs={16} />
            </h2>
            <p className="text-xs sm:text-[15px] leading-relaxed text-muted mb-5 sm:mb-7">
              {STORY_BEATS[2].body}
            </p>
            <button
              type="button"
              tabIndex={isBeat3 ? 0 : -1}
              onClick={() => openCustomizer('celestial-bloom')}
              className="inline-flex min-h-10 items-center border border-accent bg-accent/15 px-5 py-2.5 sm:px-6 sm:py-3 text-xs tracking-[0.02em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
            >
              Customize Now
            </button>
          </div>
        </div>
      </div>

      {/* 3x 100vh scroll anchors for Lenis Snap & ScrollTrigger */}
      <div className="-mt-[100svh] pointer-events-none" aria-hidden="true">
        <div
          ref={(el) => {
            beatRefs.current[1] = el;
          }}
          data-beat="1"
          className="min-h-screen"
        />
        <div
          ref={(el) => {
            beatRefs.current[2] = el;
          }}
          data-beat="2"
          className="min-h-screen"
        />
        <div
          ref={(el) => {
            beatRefs.current[3] = el;
          }}
          data-beat="3"
          className="min-h-screen"
        />
      </div>

      {/* Right-edge editorial beat index */}
      {showDots ? (
        <nav
          aria-label="Story sections"
          className="sj-story-index pointer-events-auto fixed right-3 top-[22%] sm:top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-2.5 sm:gap-3 sm:right-8"
        >
          {STORY_BEATS.map(({ beat, label }) => {
            const isActive = activeBeat === beat;
            return (
              <button
                key={beat}
                type="button"
                aria-label={label}
                aria-current={isActive ? 'step' : undefined}
                data-active={isActive ? 'true' : 'false'}
                onClick={() => handleJumpToBeat(beat)}
                className="group inline-flex min-h-8 items-center gap-2.5 cursor-pointer"
              >
                <span
                  className={`sj-story-index__number font-sans text-xs tabular-nums tracking-[0.02em] transition-colors duration-300 ${
                    isActive
                      ? 'text-accent'
                      : 'text-muted/70 group-hover:text-ink'
                  }`}
                >
                  {String(beat).padStart(2, '0')}
                </span>
                <span
                  aria-hidden="true"
                  className={`sj-story-index__line h-px transition-[width,background-color] duration-300 ${
                    isActive
                      ? 'w-7 bg-accent'
                      : 'w-3 bg-muted/45 group-hover:w-5 group-hover:bg-ink/70'
                  }`}
                />
              </button>
            );
          })}
        </nav>
      ) : null}
    </section>
  );
}
