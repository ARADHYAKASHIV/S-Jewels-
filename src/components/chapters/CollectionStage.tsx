'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronUp, Sparkles } from 'lucide-react';
import {
  CATEGORIES,
  CATALOG_PIECES,
  FINISHES,
  STONE_BY_ID,
  type CameraPresetKey,
  type CatalogPiece,
  type JewelryCategory,
} from '../../data/catalog';
import { calculatePiecePricing, formatInr } from '../../lib/pricing';
import { useBagStore } from '../../store/bag';
import { getSelectionForPiece, useUiStore } from '../../store/ui';
import { PieceDetailsModal } from '../modals/PieceDetailsModal';

type CategoryFilter = 'all' | JewelryCategory;

const CAMERA_PRESET_BUTTONS: readonly { key: CameraPresetKey; label: string }[] = [
  { key: 'front', label: 'Front' },
  { key: 'side', label: 'Side' },
  { key: 'crown', label: 'Crown' },
] as const;

export function CollectionStage(): React.JSX.Element {
  const activeChapter = useUiStore((state) => state.activeChapter);
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const activePieceId = useUiStore((state) => state.activePieceId);
  const activeCameraPreset = useUiStore((state) => state.activeCameraPreset);
  const selectionsByPiece = useUiStore((state) => state.selectionsByPiece);

  const setActivePieceId = useUiStore((state) => state.setActivePieceId);
  const setActiveCameraPreset = useUiStore((state) => state.setActiveCameraPreset);
  const setSelection = useUiStore((state) => state.setSelection);
  const openCustomizer = useUiStore((state) => state.openCustomizer);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sizePopoverOpen, setSizePopoverOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const justAddedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (justAddedTimerRef.current !== null) {
        window.clearTimeout(justAddedTimerRef.current);
      }
    };
  }, []);

  const sizePopoverRef = useRef<HTMLDivElement | null>(null);

  const filteredPieces = useMemo<readonly CatalogPiece[]>(() => {
    if (categoryFilter === 'all') {
      return CATALOG_PIECES;
    }
    return CATALOG_PIECES.filter((piece) => piece.category === categoryFilter);
  }, [categoryFilter]);

  const activeIndex = useMemo(() => {
    const idx = filteredPieces.findIndex((piece) => piece.id === activePieceId);
    return idx >= 0 ? idx : 0;
  }, [filteredPieces, activePieceId]);

  const activePiece = filteredPieces[activeIndex] ?? CATALOG_PIECES[0];
  const prevPiece =
    filteredPieces.length > 1
      ? filteredPieces[
          (activeIndex - 1 + filteredPieces.length) % filteredPieces.length
        ]
      : null;
  const nextPiece =
    filteredPieces.length > 1
      ? filteredPieces[(activeIndex + 1) % filteredPieces.length]
      : null;

  const selection = getSelectionForPiece(selectionsByPiece, activePiece.id);
  const stone = STONE_BY_ID[selection.stoneId];
  const pricing = calculatePiecePricing(
    activePiece,
    selection.finishId,
    selection.stoneId,
  );

  const handleSelectCategory = useCallback(
    (nextCategory: CategoryFilter) => {
      setCategoryFilter(nextCategory);
      setSizePopoverOpen(false);
      const nextList =
        nextCategory === 'all'
          ? CATALOG_PIECES
          : CATALOG_PIECES.filter((piece) => piece.category === nextCategory);
      if (
        nextList.length > 0 &&
        !nextList.some((piece) => piece.id === activePieceId)
      ) {
        setActivePieceId(nextList[0].id);
      }
    },
    [activePieceId, setActivePieceId],
  );

  const handleStepPiece = useCallback(
    (direction: -1 | 1) => {
      if (filteredPieces.length <= 1) {
        return;
      }
      const nextIdx =
        (activeIndex + direction + filteredPieces.length) %
        filteredPieces.length;
      setActivePieceId(filteredPieces[nextIdx].id);
      setSizePopoverOpen(false);
    },
    [activeIndex, filteredPieces, setActivePieceId],
  );

  // Keyboard ArrowLeft / ArrowRight navigation while viewing Collection chapter
  useEffect(() => {
    if (activeChapter !== 'collection' || customizerOpen || detailsOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleStepPiece(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleStepPiece(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeChapter, customizerOpen, detailsOpen, handleStepPiece]);

  // Close upward size popover on Escape or outside click
  useEffect(() => {
    if (!sizePopoverOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSizePopoverOpen(false);
      }
    };

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        sizePopoverRef.current &&
        !sizePopoverRef.current.contains(event.target as Node)
      ) {
        setSizePopoverOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);
    window.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [sizePopoverOpen]);

  const handleAddToBag = useCallback(() => {
    useBagStore.getState().addItem({
      piece: activePiece,
      finishId: selection.finishId,
      stoneId: selection.stoneId,
      size: selection.size,
      quantity: 1,
    });
    setJustAdded(true);
    if (justAddedTimerRef.current !== null) {
      window.clearTimeout(justAddedTimerRef.current);
    }
    justAddedTimerRef.current = window.setTimeout(() => {
      justAddedTimerRef.current = null;
      setJustAdded(false);
    }, 1600);
  }, [activePiece, selection.finishId, selection.size, selection.stoneId]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: CATALOG_PIECES.length,
      pendant: 0,
      ring: 0,
      bracelet: 0,
      earring: 0,
    };
    for (const piece of CATALOG_PIECES) {
      counts[piece.category] += 1;
    }
    return counts;
  }, []);

  const addToBagLabel = justAdded
    ? 'Added to Bag'
    : activePiece.availability === 'made_to_order'
      ? 'Add to Bag (Made to Order) ->'
      : 'Add to Bag ->';

  return (
    <section
      id="collection"
      aria-labelledby="collection-heading"
      className="relative flex min-h-[100svh] flex-col justify-between px-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(5.25rem,calc(env(safe-area-inset-top)+4.25rem))] sm:px-10 sm:pb-8 sm:pt-24 lg:px-14"
    >
      {/* Top Bar: Heading + Category Filter Pills */}
      <div className="pointer-events-auto flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-1 font-medium">
            Chapter 02 · Collection
          </p>
          <h2
            id="collection-heading"
            className="font-serif text-2xl sm:text-4xl font-light tracking-[0.06em] text-ink"
          >
            {CATALOG_PIECES.length} Signature Silver Silhouettes
          </h2>
        </div>

        <div
          role="group"
          aria-label="Filter collection by category"
          className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible items-center gap-2 pb-1 sm:pb-0"
        >
          <button
            type="button"
            aria-pressed={categoryFilter === 'all'}
            onClick={() => handleSelectCategory('all')}
            className={`shrink-0 whitespace-nowrap border px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
              categoryFilter === 'all'
                ? 'border-accent bg-accent text-bg'
                : 'border-hairline bg-bg/75 text-muted hover:border-ink hover:text-ink'
            }`}
          >
            All ({categoryCounts.all})
          </button>

          {CATEGORIES.map((category) => {
            const isActive = categoryFilter === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectCategory(category.id)}
                className={`shrink-0 whitespace-nowrap border px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                  isActive
                    ? 'border-accent bg-accent text-bg'
                    : 'border-hairline bg-bg/75 text-muted hover:border-ink hover:text-ink'
                }`}
              >
                {category.pluralLabel} ({categoryCounts[category.id]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Middle Stage: Edge Preview Pills + Prev/Next Arrows + Bottom-Right Camera Presets */}
      <div className="relative my-auto flex items-center justify-between py-6">
        {/* Left Arrow + Adjacent Preview */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            aria-label="Previous piece"
            disabled={filteredPieces.length <= 1}
            onClick={() => handleStepPiece(-1)}
            className="inline-flex size-10 items-center justify-center border border-hairline bg-bg/75 backdrop-blur-sm text-ink hover:border-accent disabled:opacity-40 transition-colors cursor-pointer"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>

          {prevPiece ? (
            <button
              type="button"
              onClick={() => handleStepPiece(-1)}
              className="hidden md:flex flex-col items-start border border-hairline bg-bg/65 backdrop-blur-sm px-3.5 py-2 text-left opacity-70 hover:opacity-100 hover:border-accent transition-all cursor-pointer"
            >
              <span className="text-[9px] uppercase tracking-[0.22em] text-muted">
                Previous
              </span>
              <span className="font-serif text-sm text-ink">
                {prevPiece.name}
              </span>
            </button>
          ) : null}
        </div>

        {/* Right Adjacent Preview + Arrow + Camera Presets */}
        <div className="pointer-events-auto flex flex-col items-end gap-4">
          <div className="flex items-center gap-3">
            {nextPiece ? (
              <button
                type="button"
                onClick={() => handleStepPiece(1)}
                className="hidden md:flex flex-col items-end border border-hairline bg-bg/65 backdrop-blur-sm px-3.5 py-2 text-right opacity-70 hover:opacity-100 hover:border-accent transition-all cursor-pointer"
              >
                <span className="text-[9px] uppercase tracking-[0.22em] text-muted">
                  Next
                </span>
                <span className="font-serif text-sm text-ink">
                  {nextPiece.name}
                </span>
              </button>
            ) : null}

            <button
              type="button"
              aria-label="Next piece"
              disabled={filteredPieces.length <= 1}
              onClick={() => handleStepPiece(1)}
              className="inline-flex size-10 items-center justify-center border border-hairline bg-bg/75 backdrop-blur-sm text-ink hover:border-accent disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom-right Camera Angle Presets */}
          <div
            role="group"
            aria-label="Camera angle presets"
            className="flex items-center border border-hairline bg-bg/75 backdrop-blur-sm p-1 gap-1"
          >
            {CAMERA_PRESET_BUTTONS.map(({ key, label }) => {
              const isActive = activeCameraPreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCameraPreset(key)}
                  className={`px-3 py-1 text-[10px] uppercase tracking-[0.2em] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-accent text-bg'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Persistent Action Dock */}
      <div className="pointer-events-auto border border-hairline bg-bg/85 backdrop-blur-md shadow-[0_24px_60px_-24px_rgba(0,0,0,0.32)] px-4 py-4 sm:px-7 sm:py-6">
        <div className="flex flex-col gap-3.5 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Piece Identity + Details & Customize triggers */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[10px] uppercase tracking-[0.24em] text-accent font-medium">
                {activePiece.category} · {stone.label}
              </span>
              {activePiece.badge ? (
                <span className="border border-accent/60 bg-accent/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-ink">
                  {activePiece.badge}
                </span>
              ) : null}
              <span className="text-[10px] uppercase tracking-[0.2em] text-muted">
                {activeIndex + 1} / {filteredPieces.length}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h3 className="font-serif text-2xl sm:text-3xl font-light tracking-[0.04em] text-ink">
                {activePiece.name}
              </h3>
              <span className="font-serif italic text-sm text-muted">
                {activePiece.subtitle}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => setDetailsOpen(true)}
                className="text-[11px] uppercase tracking-[0.2em] text-muted underline underline-offset-4 hover:text-ink transition-colors cursor-pointer"
              >
                Piece Details
              </button>
              <button
                type="button"
                onClick={() => openCustomizer(activePiece.id)}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-accent hover:text-ink transition-colors cursor-pointer"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                Customize 3D -&gt;
              </button>
            </div>
          </div>

          {/* Center: 4 Plating Swatches + Upward Size Popover */}
          <div className="flex flex-wrap items-center gap-5">
            <div
              role="group"
              aria-label="Metal plating finish"
              className="flex items-center gap-2.5"
            >
              {FINISHES.map((finish) => {
                const isSelected = selection.finishId === finish.id;
                return (
                  <button
                    key={finish.id}
                    type="button"
                    aria-label={finish.label}
                    aria-pressed={isSelected}
                    title={finish.label}
                    onClick={() => {
                      setSelection(activePiece.id, { finishId: finish.id });
                    }}
                    className={`relative size-8 rounded-full border transition-transform cursor-pointer ${
                      isSelected
                        ? 'scale-110 border-ink ring-2 ring-accent ring-offset-2 ring-offset-bg'
                        : 'border-hairline hover:scale-105'
                    }`}
                    style={
                      finish.accentHex
                        ? {
                            background: `linear-gradient(135deg, ${finish.swatchHex} 50%, ${finish.accentHex} 50%)`,
                          }
                        : { backgroundColor: finish.swatchHex }
                    }
                  />
                );
              })}
            </div>

            {/* Upward Size / Chain-Length Popover */}
            <div ref={sizePopoverRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={sizePopoverOpen}
                onClick={() => setSizePopoverOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 border border-hairline bg-surface/50 px-3.5 py-2 text-xs uppercase tracking-[0.18em] text-ink hover:border-accent transition-colors cursor-pointer"
              >
                <span>Size: {selection.size}</span>
                <ChevronUp
                  className={`size-3.5 transition-transform ${
                    sizePopoverOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {sizePopoverOpen ? (
                <ul
                  role="listbox"
                  aria-label="Select size"
                  className="absolute bottom-full left-0 z-30 mb-2 min-w-full border border-hairline bg-bg p-1 shadow-xl"
                >
                  {activePiece.sizes.map((sizeOption) => {
                    const isSelected = selection.size === sizeOption;
                    return (
                      <li key={sizeOption} role="option" aria-selected={isSelected}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelection(activePiece.id, { size: sizeOption });
                            setSizePopoverOpen(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs tracking-[0.14em] transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-accent text-bg'
                              : 'text-ink hover:bg-surface'
                          }`}
                        >
                          {sizeOption}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          </div>

          {/* Right: Live INR Price + Add to Bag */}
          <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
            <div className="flex items-baseline gap-2.5">
              <span className="font-serif text-2xl font-light text-ink">
                {formatInr(pricing.unitPriceInr)}
              </span>
              {pricing.compareAtPriceInr ? (
                <span className="text-xs text-muted line-through">
                  {formatInr(pricing.compareAtPriceInr)}
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleAddToBag}
              className="border border-accent bg-accent px-5 py-3 text-xs uppercase tracking-[0.22em] text-bg hover:bg-ink hover:border-ink transition-colors cursor-pointer"
            >
              {addToBagLabel}
            </button>
          </div>
        </div>
      </div>

      <PieceDetailsModal
        open={detailsOpen}
        piece={activePiece}
        finishId={selection.finishId}
        stoneId={selection.stoneId}
        size={selection.size}
        onClose={() => setDetailsOpen(false)}
        onCustomize={() => openCustomizer(activePiece.id)}
      />
    </section>
  );
}
