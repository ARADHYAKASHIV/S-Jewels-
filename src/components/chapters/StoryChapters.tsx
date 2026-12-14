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
      scrub: true,
      onUpdate: (self) => {
        const clamped = Math.min(1, Math.max(0, self.progress));
        storyProgressRef.current.progress = clamped;
        const nextBeat = getBeatFromProgress(clamped);
        setActiveBeat((prev) => (prev === nextBeat ? prev : nextBeat));
      },
    });

    return () => {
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
        className="sj-story-beat relative flex min-h-screen items-center justify-end overflow-hidden px-6 pb-20 pt-28 sm:px-14 lg:px-24"
      >
        {/* Subtle chiaroscuro studio spotlight behind Celestial Bloom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[-10%] top-1/2 -translate-y-1/2 h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,rgba(158,107,93,0.12)_0%,rgba(13,12,11,0)_70%)]"
        />

        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-serif italic font-light text-[clamp(5.5rem,16vw,14rem)] leading-none tracking-[0.03em] text-ink/[0.05] absolute left-6 top-1/2 -translate-y-1/2"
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
        className="sj-story-beat relative flex min-h-screen items-center justify-start overflow-hidden px-6 pb-20 pt-28 sm:px-14 lg:px-20"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-serif italic font-light text-[clamp(4.5rem,14vw,12rem)] leading-none tracking-[0.04em] text-ink/[0.07] absolute right-6 top-1/2 -translate-y-1/2"
        >
          {STORY_BEATS[1].watermark}
        </span>

        <div className="pointer-events-auto relative z-10 max-w-lg border border-hairline bg-bg/82 backdrop-blur-md shadow-[0_24px_60px_-24px_rgba(0,0,0,0.28)] px-7 py-8 sm:px-10 sm:py-11">
          <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-3 font-medium">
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
        className="sj-story-beat relative flex min-h-screen items-end justify-end overflow-hidden px-6 pb-20 pt-28 sm:px-14 lg:px-20"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-serif italic font-light text-[clamp(5rem,15vw,13rem)] leading-none tracking-[0.04em] text-ink/[0.07] absolute left-6 top-1/3"
        >
          {STORY_BEATS[2].watermark}
        </span>

        <div className="pointer-events-auto relative z-10 max-w-lg border border-hairline bg-bg/82 backdrop-blur-md shadow-[0_24px_60px_-24px_rgba(0,0,0,0.28)] px-7 py-8 sm:px-10 sm:py-11">
          <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-3 font-medium">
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
            className="inline-flex items-center border border-accent bg-accent/15 px-6 py-3 text-xs uppercase tracking-[0.22em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
          >
            Customize Now
          </button>
        </div>
      </div>

      {/* Right-edge editorial beat index */}
      {showDots ? (
        <nav
          aria-label="Story sections"
          className="sj-story-index pointer-events-auto fixed right-5 top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-3 sm:right-8"
        >
          {STORY_BEATS.map(({ beat, label }) => {
            const isActive = activeBeat === beat;
            return (
              <button
                key={beat}
                type="button"
                aria-label={label}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => handleJumpToBeat(beat)}
                className="group inline-flex min-h-8 items-center gap-2.5 cursor-pointer"
              >
                <span
                  className={`sj-story-index__number font-sans text-[11px] tabular-nums tracking-[0.12em] transition-colors duration-300 ${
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
