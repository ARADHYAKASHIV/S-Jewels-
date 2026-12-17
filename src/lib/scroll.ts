'use client';

import type Lenis from 'lenis';

let activeLenis: Lenis | null = null;

export function registerLenis(instance: Lenis | null): void {
  activeLenis = instance;
}

export function getLenis(): Lenis | null {
  return activeLenis;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smooth-scrolls to a numeric Y offset or CSS selector/element via Lenis when
 * active, respecting `prefers-reduced-motion: reduce` and falling back cleanly
 * to native scrolling when Lenis is unavailable.
 */
export function scrollToTarget(target: string | number): void {
  if (typeof window === 'undefined') {
    return;
  }

  const reduced = prefersReducedMotion();

  if (activeLenis) {
    activeLenis.start();
    activeLenis.scrollTo(target, {
      immediate: reduced,
      duration: reduced ? 0 : 1.15,
    });
    return;
  }

  if (typeof target === 'number') {
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({
        top: target,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
    return;
  }

  const element = document.querySelector(target);
  if (element && typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    });
  }
}
