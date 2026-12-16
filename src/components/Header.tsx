'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Menu, X } from 'lucide-react';
import { playSilverTap } from '../lib/audio';
import { scrollToTarget } from '../lib/scroll';
import { calculateBagItemCount, useBagStore } from '../store/bag';
import { ChapterId, useUiStore } from '../store/ui';

interface ChapterNavLink {
  id: ChapterId;
  label: string;
  target: string;
}

const CHAPTER_LINKS: readonly ChapterNavLink[] = [
  { id: 'story', label: 'Story', target: '#story' },
  { id: 'collection', label: 'Collection', target: '#collection' },
  { id: 'purity', label: 'Purity', target: '#purity' },
] as const;

export function Header(): React.JSX.Element {
  const bagItems = useBagStore((state) => state.items);
  const bagCount = calculateBagItemCount(bagItems);

  const activeChapter = useUiStore((state) => state.activeChapter);
  const soundEnabled = useUiStore((state) => state.soundEnabled);
  const openCustomizer = useUiStore((state) => state.openCustomizer);
  const openBag = useUiStore((state) => state.openBag);

  const rawId = useId().replace(/:/g, '');
  const menuId = `site-menu-${rawId}`;

  const headerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);

  const [isWide, setIsWide] = useState(true);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [popoverSupported, setPopoverSupported] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const isWideRef = useRef(true);

  useEffect(() => {
    isWideRef.current = isWide;
  }, [isWide]);

  useEffect(() => {
    useBagStore.getState().hydrate();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const supportsPopover =
      typeof HTMLElement !== 'undefined' &&
      Object.hasOwn(HTMLElement.prototype, 'popover');
    setPopoverSupported(supportsPopover);
  }, []);

  useEffect(() => {
    const headerEl = headerRef.current;
    const innerEl = innerRef.current;
    const menuEl = menuRef.current;
    if (!headerEl || !innerEl || !menuEl) {
      return;
    }

    const syncPopoverAttribute = (wide: boolean) => {
      if (wide) {
        menuEl.removeAttribute('popover');
        setMenuOpen(false);
      } else {
        menuEl.setAttribute('popover', 'auto');
      }
    };

    if (typeof ResizeObserver === 'undefined') {
      syncPopoverAttribute(true);
      return;
    }

    let lastMeasuredWidth = 0;
    let clearMeasureRafId: number | null = null;

    const measureLayout = (forceMeasure = false) => {
      const currentWidth = innerEl.clientWidth;
      if (currentWidth === 0) {
        // Non-visual test environment (e.g., jsdom): keep inline desktop layout
        isWideRef.current = true;
        setIsWide(true);
        syncPopoverAttribute(true);
        return;
      }

      const wasCollapsed = !isWideRef.current;
      if (!forceMeasure && wasCollapsed && currentWidth <= lastMeasuredWidth) {
        return;
      }
      lastMeasuredWidth = currentWidth;

      let wasPopoverOpen = false;
      try {
        wasPopoverOpen = menuEl.matches(':popover-open');
      } catch {
        wasPopoverOpen = false;
      }

      if (wasCollapsed) {
        flushSync(() => {
          setIsMeasuring(true);
          isWideRef.current = true;
          setIsWide(true);
        });
      } else {
        setIsMeasuring(true);
      }
      menuEl.removeAttribute('popover');

      const fitsInline = innerEl.scrollWidth <= innerEl.clientWidth + 1;

      if (!fitsInline) {
        isWideRef.current = false;
        setIsWide(false);
        menuEl.setAttribute('popover', 'auto');
        if (wasPopoverOpen && typeof menuEl.showPopover === 'function') {
          try {
            menuEl.showPopover();
          } catch {
            // Ignore if browser rejects re-opening mid-resize.
          }
        }
      } else {
        isWideRef.current = true;
        setIsWide(true);
      }

      if (clearMeasureRafId !== null) {
        window.cancelAnimationFrame(clearMeasureRafId);
      }
      clearMeasureRafId = window.requestAnimationFrame(() => {
        clearMeasureRafId = null;
        setIsMeasuring(false);
      });
    };

    const observer = new ResizeObserver(() => {
      measureLayout(lastMeasuredWidth === 0);
    });
    observer.observe(headerEl);
    observer.observe(menuEl);

    const handleToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: string };
      if (typeof toggleEvent.newState === 'string') {
        setMenuOpen(toggleEvent.newState === 'open');
      }
    };

    menuEl.addEventListener('toggle', handleToggle);

    return () => {
      if (clearMeasureRafId !== null) {
        window.cancelAnimationFrame(clearMeasureRafId);
      }
      observer.disconnect();
      menuEl.removeEventListener('toggle', handleToggle);
    };
  }, []);

  const closeMenuPopover = () => {
    const menuEl = menuRef.current;
    if (menuEl && !isWide) {
      if (popoverSupported && typeof menuEl.hidePopover === 'function') {
        try {
          if (menuEl.matches(':popover-open')) {
            menuEl.hidePopover();
          }
        } catch {
          // Ignore if already closed.
        }
      }
      setMenuOpen(false);
    }
  };

  const handleWordmarkClick = () => {
    if (soundEnabled) {
      playSilverTap();
    }
    closeMenuPopover();
    scrollToTarget(0);
  };

  const handleChapterClick = (link: ChapterNavLink) => {
    if (soundEnabled) {
      playSilverTap();
    }
    closeMenuPopover();
    scrollToTarget(link.target);
  };

  const handleCustomizeClick = () => {
    if (soundEnabled) {
      playSilverTap();
    }
    closeMenuPopover();
    openCustomizer(activeChapter === 'story' ? 'celestial-bloom' : undefined);
  };

  const handleBagOpen = () => {
    if (soundEnabled) {
      playSilverTap();
    }
    openBag();
  };

  const handleMenuFallbackToggle = () => {
    if (!popoverSupported) {
      setMenuOpen((prev) => !prev);
    }
  };

  return (
    <header
      ref={headerRef}
      className={`site-header fixed inset-x-0 top-3 sm:top-4 z-40 pointer-events-none px-4 text-ink ${
        isWide ? 'is-wide' : ''
      } ${isMeasuring ? 'is-measuring' : ''}`}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div
        ref={innerRef}
        className={`header-inner pointer-events-auto mx-auto flex h-12 max-w-3xl items-center justify-between gap-2 rounded-full border px-3 sm:gap-5 sm:px-5 transition-[background-color,border-color,box-shadow] duration-300 ${
          scrolled
            ? 'border-ink/15 bg-bg/85 backdrop-blur-md shadow-[0_12px_32px_-12px_rgba(0,0,0,0.7)]'
            : 'border-hairline bg-bg/65 backdrop-blur-md'
        }`}
      >
        <button
          type="button"
          onClick={handleWordmarkClick}
          aria-label="S JEWELL — Scroll to top"
          className="header-action inline-flex items-center justify-center rounded-full p-1.5 text-ink hover:text-accent transition-colors cursor-pointer"
        >
          <svg
            viewBox="0 0 28 28"
            className="size-6"
            fill="none"
            aria-hidden="true"
          >
            <polygon
              points="14,2 25,14 14,26 3,14"
              stroke="currentColor"
              strokeOpacity="0.85"
              strokeWidth="1.2"
            />
            <polygon
              points="14,7 20,14 14,21 8,14"
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeWidth="0.9"
            />
            <circle cx="14" cy="14" r="2.2" fill="var(--accent)" />
          </svg>
        </button>

        <nav aria-label="Primary" className="flex items-center">
          <button
            type="button"
            className="menu-button header-action inline-flex items-center gap-1.5 rounded-full border border-hairline px-3 py-1 text-xs tracking-[0.02em] text-ink hover:border-ink/30 transition-colors cursor-pointer"
            {...(popoverSupported
              ? {
                  popoverTarget: menuId,
                  popoverTargetAction: 'toggle' as const,
                }
              : {
                  onClick: handleMenuFallbackToggle,
                  'aria-expanded': menuOpen,
                })}
            aria-controls={menuId}
            aria-label={menuOpen ? 'Menu, close navigation' : 'Menu, open navigation'}
          >
            {menuOpen ? (
              <X className="size-3.5" aria-hidden="true" />
            ) : (
              <Menu className="size-3.5" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>

          <ul
            ref={menuRef}
            id={menuId}
            className={`site-menu list-none ${
              !isWide && !popoverSupported && menuOpen ? ':popover-open' : ''
            }`}
          >
            {CHAPTER_LINKS.map((link) => {
              const isCurrent = activeChapter === link.id;
              return (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleChapterClick(link)}
                    aria-current={isCurrent ? 'location' : undefined}
                    className={`nav-trigger relative inline-flex items-center px-2.5 py-1 text-xs tracking-[0.03em] transition-colors cursor-pointer ${
                      isCurrent
                        ? 'text-ink font-medium after:absolute after:inset-x-2.5 after:bottom-0 after:h-px after:bg-accent'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {link.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleBagOpen}
            aria-label={`BAG (${bagCount}) — Open shopping bag`}
            className="header-action inline-flex items-center rounded-full px-2.5 py-1 text-xs tabular-nums tracking-[0.02em] text-muted hover:text-ink transition-colors cursor-pointer"
          >
            BAG ({bagCount})
          </button>

          <button
            type="button"
            onClick={handleCustomizeClick}
            className="header-action inline-flex items-center rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium tracking-[0.02em] text-bg hover:bg-accent transition-colors cursor-pointer"
          >
            Customize
          </button>
        </div>
      </div>
    </header>
  );
}
