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
        storyProgressRef.current.progress = self.progress;
        const nextBeat = getBeatFromProgress(self.progress);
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
      setActiveBeat(beat);
      storyProgressRef.current.progress = STORY_BEAT_PROGRESS[beat];

      const targetEl = beatRefs.current[beat];
      if (!targetEl) {
        return;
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
      {/* Beat 1: Left/center Celeste Halo, right editorial block */}
      <div
        ref={(el) => {
          beatRefs.current[1] = el;
        }}
        data-beat="1"
        className="sj-story-beat relative flex min-h-screen items-center justify-end overflow-hidden px-6 pb-20 pt-28 sm:px-14 lg:px-20"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-serif italic font-light text-[clamp(5rem,15vw,13rem)] leading-none tracking-[0.04em] text-ink/[0.07] absolute left-6 top-1/2 -translate-y-1/2"
        >
          {STORY_BEATS[0].watermark}
        </span>

        <div className="pointer-events-auto relative z-10 max-w-lg border border-hairline bg-bg/82 backdrop-blur-md shadow-[0_24px_60px_-24px_rgba(0,0,0,0.28)] px-7 py-8 sm:px-10 sm:py-11">
          <div className="mb-3 flex items-center justify-between gap-4">
            <p className="text-[11px] uppercase tracking-[0.28em] text-accent font-medium">
              {STORY_BEATS[0].eyebrow}
            </p>
            <span className="text-[10px] uppercase tracking-[0.22em] text-muted">
              Interactive 3D · Drag
            </span>
          </div>
          <h1
            id="story-heading"
            tabIndex={-1}
            className="font-serif text-3xl sm:text-5xl font-light tracking-[0.06em] text-ink mb-4"
          >
            {STORY_BEATS[0].heading}
          </h1>
          <p className="font-serif italic text-base sm:text-lg font-light text-muted mb-4">
            &ldquo;{BRAND_CONFIG.tagline}&rdquo;
          </p>
          <p className="text-sm leading-relaxed text-muted mb-7">
            {STORY_BEATS[0].body}
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToTarget('#collection')}
              className="inline-flex items-center border border-accent px-5 py-2.5 text-xs uppercase tracking-[0.22em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
            >
              Explore Collection
            </button>
            <span className="text-[11px] uppercase tracking-[0.24em] text-muted">
              Scroll to discover
            </span>
          </div>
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
            onClick={() => openCustomizer('celeste-halo')}
            className="inline-flex items-center border border-accent bg-accent/15 px-6 py-3 text-xs uppercase tracking-[0.22em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
          >
            Customize Now
          </button>
        </div>
      </div>

      {/* Right-edge 3-dot vertical pagination */}
      {showDots ? (
        <nav
          aria-label="Story sections"
          className="sj-story-dots pointer-events-auto fixed right-5 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-4 sm:right-8"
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
                style={{
                  transform: isActive ? 'scale(1.5)' : 'scale(1)',
                }}
                className={`size-2.5 rounded-full border transition-transform duration-200 cursor-pointer ${
                  isActive
                    ? 'border-accent bg-accent'
                    : 'border-muted/60 bg-transparent hover:border-ink'
                }`}
              />
            );
          })}
        </nav>
      ) : null}
    </section>
  );
}
