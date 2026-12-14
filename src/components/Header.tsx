'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Menu, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { playShimmerChime, playSilverTap } from '../lib/audio';
import { scrollToTarget } from '../lib/scroll';
import { calculateBagItemCount, useBagStore } from '../store/bag';
import { ChapterId, useUiStore } from '../store/ui';
import { useTheme } from './ThemeProvider';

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
  const { theme, toggleTheme } = useTheme();
  const bagItems = useBagStore((state) => state.items);
  const bagCount = calculateBagItemCount(bagItems);

  const activeChapter = useUiStore((state) => state.activeChapter);
  const soundEnabled = useUiStore((state) => state.soundEnabled);
  const setActiveChapter = useUiStore((state) => state.setActiveChapter);
  const openCustomizer = useUiStore((state) => state.openCustomizer);
  const openBag = useUiStore((state) => state.openBag);
  const toggleSound = useUiStore((state) => state.toggleSound);

  const rawId = useId().replace(/:/g, '');
  const menuId = `site-menu-${rawId}`;

  const headerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);

  const [isWide, setIsWide] = useState(true);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [popoverSupported, setPopoverSupported] = useState(true);
  const isWideRef = useRef(true);

  useEffect(() => {
    isWideRef.current = isWide;
  }, [isWide]);

  useEffect(() => {
    useBagStore.getState().hydrate();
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
    setActiveChapter('story');
    if (soundEnabled) {
      playSilverTap();
    }
    closeMenuPopover();
    scrollToTarget(0);
  };

  const handleChapterClick = (link: ChapterNavLink) => {
    setActiveChapter(link.id);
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
    openCustomizer();
  };

  const handleThemeToggle = () => {
    if (soundEnabled) {
      playSilverTap();
    }
    toggleTheme();
  };

  const handleSoundToggle = () => {
    const nextEnabled = toggleSound();
    if (nextEnabled) {
      playShimmerChime();
    }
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

  const nextThemeLabel = theme === 'dark' ? 'LIGHT' : 'DARK';

  return (
    <header
      ref={headerRef}
      className={`site-header fixed inset-x-0 top-0 z-40 border-b border-hairline bg-bg/85 backdrop-blur-md text-ink ${
        isWide ? 'is-wide' : ''
      } ${isMeasuring ? 'is-measuring' : ''}`}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div
        ref={innerRef}
        className="header-inner mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8"
      >
        <button
          type="button"
          onClick={handleWordmarkClick}
          aria-label="S JEWELL — Scroll to top"
          className="header-action inline-flex items-center gap-2.5 font-serif text-lg sm:text-xl font-light tracking-[0.22em] text-ink hover:text-accent transition-colors cursor-pointer"
        >
          <img
            src="/brand/sjewell-logo.png"
            alt=""
            aria-hidden="true"
            width={400}
            height={433}
            className="h-7 w-auto object-contain drop-shadow-[0_1px_2px_rgba(44,40,38,0.16)]"
          />
          <span>{BRAND_CONFIG.name}</span>
        </button>

        <nav aria-label="Primary" className="flex items-center">
          <button
            type="button"
            className="menu-button header-action inline-flex items-center gap-1.5 border border-hairline px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-ink hover:border-accent transition-colors cursor-pointer"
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
                    className={`nav-trigger relative inline-flex items-center py-1 text-xs uppercase tracking-[0.2em] transition-colors cursor-pointer ${
                      isCurrent
                        ? 'text-ink font-medium'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {link.label}
                  </button>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={handleCustomizeClick}
                className="nav-trigger inline-flex items-center border border-accent/60 px-3 py-1 text-xs uppercase tracking-[0.2em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
              >
                Customize
              </button>
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="header-action inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-muted hover:text-ink transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="size-3.5" aria-hidden="true" />
            ) : (
              <Moon className="size-3.5" aria-hidden="true" />
            )}
            <span>{nextThemeLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundEnabled}
            aria-label={
              soundEnabled ? 'Mute ambient sound' : 'Unmute ambient sound'
            }
            className={`header-action inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] transition-colors cursor-pointer ${
              soundEnabled ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="size-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? 'SOUND ON' : 'SOUND'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleBagOpen}
            aria-label={`BAG (${bagCount}) — Open shopping bag`}
            className="header-action inline-flex items-center border border-hairline bg-surface/60 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-ink hover:border-accent transition-colors cursor-pointer"
          >
            BAG ({bagCount})
          </button>
        </div>
      </div>
    </header>
  );
}
