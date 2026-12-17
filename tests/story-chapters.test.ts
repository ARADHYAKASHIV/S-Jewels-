import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import {
  computeStoryPose,
  getBeatFromProgress,
  getStoryAppearanceForProgress,
  storyProgressRef,
} from '../src/lib/storyTimeline';
import { StoryChapters } from '../src/components/chapters/StoryChapters';
import { registerLenis } from '../src/lib/scroll';
import { resetUiStoreForTests, useUiStore } from '../src/store/ui';

describe('Chapter 1 Story Timeline & Beat Calculation', () => {
  beforeEach(() => {
    storyProgressRef.current.progress = 0;
    resetUiStoreForTests();
  });

  it('maps progress 0..1 to beats 1, 2, 3 at exact thresholds (<0.35, 0.35..0.72, >=0.72)', () => {
    expect(getBeatFromProgress(-0.2)).toBe(1);
    expect(getBeatFromProgress(0)).toBe(1);
    expect(getBeatFromProgress(0.349)).toBe(1);

    expect(getBeatFromProgress(0.35)).toBe(2);
    expect(getBeatFromProgress(0.52)).toBe(2);
    expect(getBeatFromProgress(0.719)).toBe(2);

    expect(getBeatFromProgress(0.72)).toBe(3);
    expect(getBeatFromProgress(0.88)).toBe(3);
    expect(getBeatFromProgress(1.25)).toBe(3);
  });

  it('maps beat thresholds to isolated finish and gemstone presets', () => {
    expect(getStoryAppearanceForProgress(0.1)).toEqual({
      beat: 1,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
    });

    expect(getStoryAppearanceForProgress(0.5)).toEqual({
      beat: 2,
      finishId: 'rose_vermeil',
      stoneId: 'aquamarine',
    });

    expect(getStoryAppearanceForProgress(0.85)).toEqual({
      beat: 3,
      finishId: 'gold_vermeil',
      stoneId: 'pink_tourmaline',
    });
  });

  it('computes left/center, right-tilted 925 hallmark, and macro close-up poses across progress 0..1', () => {
    const pose1 = computeStoryPose(0);
    const pose2 = computeStoryPose(0.52);
    const pose3 = computeStoryPose(1);

    expect(pose1.piecePosition[0]).toBeLessThan(0);
    expect(pose2.piecePosition[0]).toBeGreaterThan(0.3);
    expect(pose2.pieceRotation[1]).toBeGreaterThan(Math.PI * 0.7);
    expect(pose3.cameraPosition[2]).toBeLessThan(pose1.cameraPosition[2]);
    expect(pose3.pieceScale).toBeGreaterThan(pose1.pieceScale);
  });

  it('never mutates useUiStore.selectionsByPiece across story timeline progress updates', () => {
    useUiStore.getState().setSelection('celeste-halo', {
      finishId: 'two_tone',
      stoneId: 'emerald',
      size: '20"',
    });

    const before = structuredClone(useUiStore.getState().selectionsByPiece);

    for (const progress of [0, 0.25, 0.35, 0.55, 0.72, 1, 0.4, 0]) {
      storyProgressRef.current.progress = progress;
      getStoryAppearanceForProgress(storyProgressRef.current.progress);
      computeStoryPose(storyProgressRef.current.progress);
    }

    expect(useUiStore.getState().selectionsByPiece).toEqual(before);
    expect(useUiStore.getState().selectionsByPiece['celeste-halo']).toEqual({
      finishId: 'two_tone',
      stoneId: 'emerald',
      size: '20"',
    });
  });
});

describe('<StoryChapters /> DOM & 3-Dot Pagination', () => {
  const originalMatchMedia = window.matchMedia;
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  beforeEach(() => {
    cleanup();
    storyProgressRef.current.progress = 0;
    resetUiStoreForTests();
    Element.prototype.scrollIntoView = vi.fn();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    cleanup();
    window.matchMedia = originalMatchMedia;
    Element.prototype.scrollIntoView = originalScrollIntoView;
    vi.restoreAllMocks();
  });

  it('renders all 3 editorial beats, Explore Collection CTA, Scroll cue, and Customize Now CTA', () => {
    render(React.createElement(StoryChapters));

    expect(screen.getByRole('heading', { name: /ELEGANCE IN 925 SILVER/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /CRAFTED TO LAST/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /MAKE IT YOURS/i })).toBeTruthy();
    expect(screen.getByText(/Scroll to discover/i)).toBeTruthy();

    const exploreBtn = screen.getByRole('button', { name: /Explore Collection/i });
    expect(exploreBtn).toBeTruthy();

    const customizeBtn = screen.getByRole('button', { name: /Customize Now/i });
    fireEvent.click(customizeBtn);

    expect(useUiStore.getState().customizerOpen).toBe(true);
    expect(useUiStore.getState().activePieceId).toBe('celestial-bloom');
  });

  it('renders right-edge 3-dot pagination and tracks the current beat while scrolling', () => {
    render(React.createElement(StoryChapters));

    const dotsNav = screen.getByRole('navigation', { name: 'Story sections' });
    expect(dotsNav.className).toContain('sj-story-index');

    const dot1 = screen.getByRole('button', { name: /beat 1/i });
    const dot2 = screen.getByRole('button', { name: /beat 2/i });
    const dot3 = screen.getByRole('button', { name: /beat 3/i });

    expect(dot1.getAttribute('data-active')).toBe('true');
    expect(dot1.getAttribute('aria-current')).toBe('step');
    expect(dot2.getAttribute('data-active')).toBe('false');

    fireEvent.click(dot2);
    expect(dot1.getAttribute('data-active')).toBe('true');
    expect(dot2.getAttribute('data-active')).toBe('false');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    fireEvent.click(dot3);
    expect(dot1.getAttribute('data-active')).toBe('true');
    expect(dot3.getAttribute('data-active')).toBe('false');
  });

  it('hides 3-dot pagination when customizerOpen is true or activeChapter leaves story', () => {
    render(React.createElement(StoryChapters));

    expect(screen.getByRole('navigation', { name: 'Story sections' })).toBeTruthy();

    act(() => {
      useUiStore.getState().openCustomizer('celeste-halo');
    });
    expect(screen.queryByRole('navigation', { name: 'Story sections' })).toBeNull();

    act(() => {
      useUiStore.getState().closeCustomizer();
    });
    expect(screen.getByRole('navigation', { name: 'Story sections' })).toBeTruthy();

    act(() => {
      useUiStore.getState().setActiveChapter('collection');
    });
    expect(screen.queryByRole('navigation', { name: 'Story sections' })).toBeNull();
  });

  it('disables continuous scrub motion cleanly when prefers-reduced-motion: reduce is active', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    const { container } = render(React.createElement(StoryChapters));
    const storySection = container.querySelector('#story');
    expect(storySection?.getAttribute('data-reduced-motion')).toBe('true');

    const dot2 = screen.getByRole('button', { name: /beat 2/i });
    fireEvent.click(dot2);
    expect(getBeatFromProgress(storyProgressRef.current.progress)).toBe(2);
    expect(useUiStore.getState().selectionsByPiece['celeste-halo'].finishId).toBe(
      '925_silver',
    );
  });

  it('steps strictly one beat per scroll, pauses for 450ms after settling, and releases Beat 3 into #collection', () => {
    vi.useFakeTimers();
    try {
      let lastScrollToOpts: { onComplete?: () => void } | undefined;
      const mockLenis = {
        on: vi.fn(),
        off: vi.fn(),
        stop: vi.fn(),
        start: vi.fn(),
        scrollTo: vi.fn((_target: unknown, opts?: { onComplete?: () => void }) => {
          lastScrollToOpts = opts;
        }),
      };
      registerLenis(mockLenis as unknown as Parameters<typeof registerLenis>[0]);

      act(() => {
        useUiStore.getState().setPreloaderPhase('done');
      });

      const collectionEl = document.createElement('section');
      collectionEl.id = 'collection';
      document.body.appendChild(collectionEl);

      const { container } = render(React.createElement(StoryChapters));
      const storySection = container.querySelector('#story') as HTMLElement;
      storySection.getBoundingClientRect = () =>
        ({
          top: 0,
          bottom: window.innerHeight * 2,
          left: 0,
          right: 1024,
          width: 1024,
          height: window.innerHeight * 2,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect;

      // 1 -> 2 on first wheel down
      act(() => {
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, cancelable: true }));
      });
      expect(getBeatFromProgress(storyProgressRef.current.progress)).toBe(2);
      expect(mockLenis.scrollTo).toHaveBeenCalledTimes(1);

      // Extra wheel during glide is ignored (prevents overscrolling)
      act(() => {
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, cancelable: true }));
      });
      expect(getBeatFromProgress(storyProgressRef.current.progress)).toBe(2);
      expect(mockLenis.scrollTo).toHaveBeenCalledTimes(1);

      // Glide completes -> enters 450ms pause and stops Lenis
      act(() => {
        lastScrollToOpts?.onComplete?.();
      });
      expect(mockLenis.stop).toHaveBeenCalledTimes(1);

      // Wheel during 450ms pause is still blocked
      act(() => {
        vi.advanceTimersByTime(250);
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 90, cancelable: true }));
      });
      expect(getBeatFromProgress(storyProgressRef.current.progress)).toBe(2);
      expect(mockLenis.scrollTo).toHaveBeenCalledTimes(1);

      // After 450ms pause, Lenis restarts and 2 -> 3 is allowed
      act(() => {
        vi.advanceTimersByTime(250);
      });
      expect(mockLenis.start).toHaveBeenCalled();

      act(() => {
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, cancelable: true }));
      });
      expect(getBeatFromProgress(storyProgressRef.current.progress)).toBe(3);
      expect(mockLenis.scrollTo).toHaveBeenCalledTimes(2);

      // Complete Beat 3 glide + 450ms pause, then next wheel down releases to #collection
      act(() => {
        lastScrollToOpts?.onComplete?.();
        vi.advanceTimersByTime(500);
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, cancelable: true }));
      });
      expect(mockLenis.scrollTo).toHaveBeenCalledTimes(3);
      expect(mockLenis.scrollTo.mock.calls[2][0]).toBe(collectionEl);

      collectionEl.remove();
      registerLenis(null);
    } finally {
      vi.useRealTimers();
    }
  });
});
