'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Snap from 'lenis/snap';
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
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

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
        setActiveBeat((prev) => (prev === nextBeat ? prev : nextBeat));
      },
    });

    const beatElements = ([1, 2, 3] as const)
      .map((beat) => beatRefs.current[beat])
      .filter((el): el is HTMLDivElement => el !== null);

    let snap: Snap | null = null;
    if (lenis && beatElements.length > 0) {
      snap = new Snap(lenis, {
        type: 'proximity',
        distanceThreshold: '50%',
        duration: 0.78,
        debounce: 100,
        easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      });
      snap.addElements(beatElements, { align: ['start'] });
    }

    return () => {
      snap?.destroy();
      trigger.kill();
      lenis?.off('scroll', handleLenisScroll);
    };
  }, []);

  const handleJumpToBeat = useCallback(
    (beat: StoryBeat) => {
      const targetEl = beatRefs.current[beat];
      if (!targetEl) {
        return;
      }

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

  return (
    <section
      id="story"
      ref={sectionRef}
      aria-labelledby="story-heading"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative"
    >
      {/* Beat 1: Flagship Atelier Hero — Celestial Bloom left/center, open editorial column right */}
      <div
        ref={(el) => {
          beatRefs.current[1] = el;
        }}
        data-beat="1"
        className="sj-story-beat relative flex min-h-screen items-center justify-end overflow-hidden pl-4 pr-20 pb-20 pt-24 sm:px-14 lg:px-24"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-serif font-light text-[clamp(5.5rem,16vw,14rem)] leading-none tracking-[0.03em] text-ink/[0.05] absolute left-6 top-1/2 -translate-y-1/2"
        >
          {STORY_BEATS[0].watermark}
        </span>

        <div className="pointer-events-auto relative z-10 max-w-xl border-l border-accent/45 pl-6 sm:pl-10 py-2 bg-gradient-to-r from-bg/70 via-bg/45 to-transparent backdrop-blur-[2px]">
          <div className="mb-5 flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.3em]">
            <span className="inline-flex items-center gap-2 text-accent font-medium">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
              {STORY_BEATS[0].eyebrow}
            </span>
            <span className="text-hairline" aria-hidden="true">
              /
            </span>
            <span className="text-muted">Celestial Bloom · Drag 3D</span>
          </div>

          <h1
            id="story-heading"
            tabIndex={-1}
            className="font-serif text-4xl sm:text-6xl lg:text-[4.25rem] font-light leading-[0.98] tracking-[0.02em] text-ink mb-5"
          >
            {STORY_BEATS[0].heading}
          </h1>

          <p className="font-serif italic text-lg sm:text-xl font-light text-ink/80 mb-4">
            &ldquo;{BRAND_CONFIG.tagline}&rdquo;
          </p>

          <p className="text-sm sm:text-[15px] leading-relaxed text-muted max-w-md mb-8">
            {STORY_BEATS[0].body}
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToTarget('#collection')}
              className="inline-flex items-center gap-3 border border-accent bg-accent px-7 py-3.5 text-[11px] uppercase tracking-[0.26em] text-bg hover:bg-ink hover:border-ink transition-colors duration-300 cursor-pointer"
            >
              Explore Collection
            </button>
            <button
              type="button"
              onClick={() => openCustomizer('celestial-bloom')}
              className="inline-flex items-center border border-hairline px-6 py-3.5 text-[11px] uppercase tracking-[0.24em] text-ink hover:border-accent hover:text-accent transition-colors duration-300 cursor-pointer"
            >
              Bespoke 3D
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.28em] text-muted">
            Scroll to discover
          </span>
          <span className="h-5 w-px bg-gradient-to-b from-accent to-transparent" aria-hidden="true" />
        </div>
      </div>

      {/* Beat 2: Piece glides right & tilts; left editorial block */}
      <div
        ref={(el) => {
          beatRefs.current[2] = el;
        }}
        data-beat="2"
        className="sj-story-beat relative flex min-h-screen items-center justify-start overflow-hidden pl-4 pr-20 pb-20 pt-24 sm:px-14 lg:px-20"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-serif font-light text-[clamp(4.5rem,14vw,12rem)] leading-none tracking-[0.04em] text-ink/[0.07] absolute right-6 top-1/2 -translate-y-1/2"
        >
          {STORY_BEATS[1].watermark}
        </span>

        <div className="pointer-events-auto relative z-10 max-w-lg border border-hairline bg-bg/85 backdrop-blur-md px-6 py-8 sm:px-10 sm:py-11">
          <p className="text-xs tracking-[0.02em] text-accent mb-3 font-medium">
            {STORY_BEATS[1].eyebrow}
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-light tracking-[0.06em] text-ink mb-4">
            {STORY_BEATS[1].heading}
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            {STORY_BEATS[1].body}
          </p>
        </div>
      </div>

      {/* Beat 3: Macro close-up; Customize Now CTA */}
      <div
        ref={(el) => {
          beatRefs.current[3] = el;
        }}
        data-beat="3"
        className="sj-story-beat relative flex min-h-screen items-center justify-end overflow-hidden pl-4 pr-20 pb-24 pt-24 sm:px-14 sm:pb-28 lg:px-20"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-serif font-light text-[clamp(5rem,15vw,13rem)] leading-none tracking-[0.04em] text-ink/[0.07] absolute left-6 top-1/3"
        >
          {STORY_BEATS[2].watermark}
        </span>

        <div className="pointer-events-auto relative z-10 max-w-lg border border-hairline bg-bg/85 backdrop-blur-md px-6 py-8 sm:px-10 sm:py-11">
          <p className="text-xs tracking-[0.02em] text-accent mb-3 font-medium">
            {STORY_BEATS[2].eyebrow}
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-light tracking-[0.06em] text-ink mb-4">
            {STORY_BEATS[2].heading}
          </h2>
          <p className="text-sm leading-relaxed text-muted mb-7">
            {STORY_BEATS[2].body}
          </p>
          <button
            type="button"
            onClick={() => openCustomizer('celestial-bloom')}
            className="inline-flex items-center border border-accent bg-accent/15 px-6 py-3 text-xs tracking-[0.02em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
          >
            Customize Now
          </button>
        </div>
      </div>

      {/* Right-edge editorial beat index */}
      {showDots ? (
        <nav
          aria-label="Story sections"
          className="sj-story-index pointer-events-auto fixed right-3 top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-3 sm:right-8"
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
