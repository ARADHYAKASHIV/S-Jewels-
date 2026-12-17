'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Gem, Layers, LayoutGrid, X } from 'lucide-react';
import {
  CATALOG_PIECES,
  FINISHES,
  STONES,
  getPieceById,
} from '../../data/catalog';
import { calculatePiecePricing, formatInr } from '../../lib/pricing';
import { useBagStore } from '../../store/bag';
import { getSelectionForPiece, useUiStore } from '../../store/ui';

type StudioDrawer = 'stone' | 'metal' | 'models' | null;

export function CustomizerOverlay(): React.JSX.Element | null {
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const activePieceId = useUiStore((state) => state.activePieceId);
  const selectionsByPiece = useUiStore((state) => state.selectionsByPiece);

  const closeCustomizer = useUiStore((state) => state.closeCustomizer);
  const setSelection = useUiStore((state) => state.setSelection);
  const setActivePieceId = useUiStore((state) => state.setActivePieceId);
  const setStudioFocusMode = useUiStore((state) => state.setStudioFocusMode);

  const [activeDrawer, setActiveDrawer] = useState<StudioDrawer>('stone');
  const [justAdded, setJustAdded] = useState(false);
  const justAddedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (justAddedTimerRef.current !== null) {
        window.clearTimeout(justAddedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!customizerOpen) {
      return;
    }
    setActiveDrawer('stone');
    setJustAdded(false);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCustomizer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [customizerOpen, closeCustomizer]);

  const activePiece = getPieceById(activePieceId);
  const selection = getSelectionForPiece(selectionsByPiece, activePiece.id);
  const pricing = calculatePiecePricing(
    activePiece,
    selection.finishId,
    selection.stoneId,
  );

  const handleToggleDrawer = useCallback(
    (drawer: Exclude<StudioDrawer, null>) => {
      setActiveDrawer((prev) => {
        const next = prev === drawer ? null : drawer;
        if (next === 'stone') {
          setStudioFocusMode('gem_zoom');
        } else if (next === 'metal') {
          setStudioFocusMode('metal_profile');
        } else {
          setStudioFocusMode('default');
        }
        return next;
      });
    },
    [setStudioFocusMode],
  );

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
    }, 1500);
  }, [activePiece, selection.finishId, selection.size, selection.stoneId]);

  if (!customizerOpen) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="3D Customizer Studio"
      className="fixed inset-0 z-50 pointer-events-none flex flex-col justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-7"
    >
      {/* Top Studio Bar */}
      <div className="sj-studio-panel sj-studio-panel--top pointer-events-auto flex items-center justify-between gap-2 sm:gap-4 border border-hairline bg-bg/85 backdrop-blur-md px-3 py-2 sm:px-5 sm:py-3.5 shadow-xl">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="hidden sm:block text-[10px] uppercase tracking-[0.28em] text-accent font-medium">
              Chapter 03 · Bespoke Studio
            </p>
            <h2 className="truncate font-serif text-base sm:text-2xl font-light tracking-[0.04em] sm:tracking-[0.05em] text-ink">
              Customize Your Piece
            </h2>
          </div>

          <span className="hidden sm:inline-block border border-hairline bg-surface/60 px-3 py-1 text-xs font-serif italic text-ink">
            {activePiece.name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={handleAddToBag}
            className="border border-accent bg-accent px-2.5 py-1.5 sm:px-4 sm:py-2 text-[10px] sm:text-xs uppercase tracking-[0.12em] sm:tracking-[0.2em] text-bg hover:bg-ink hover:border-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            {justAdded
              ? 'Added to Bag'
              : `Add to Bag · ${formatInr(pricing.unitPriceInr)}`}
          </button>

          <button
            type="button"
            onClick={closeCustomizer}
            className="inline-flex items-center gap-1 border border-hairline bg-surface/50 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs uppercase tracking-[0.12em] sm:tracking-[0.2em] text-ink hover:border-accent transition-colors cursor-pointer"
          >
            <span>EXIT</span>
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Floating Drawer + 3-Icon Toolbar */}
      <div className="sj-studio-panel sj-studio-panel--bottom pointer-events-auto mx-auto flex w-full max-w-2xl flex-col items-center gap-2 sm:gap-3">
        {activeDrawer === 'stone' ? (
          <div
            role="group"
            aria-label="Select gemstone"
            className="w-full max-h-[25svh] overflow-y-auto sm:max-h-none sm:overflow-visible border border-hairline bg-bg/88 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-3.5 shadow-xl"
          >
            <div className="mb-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-muted">
              <span>Gemstone Setting (7)</span>
              <span className="text-ink">
                {STONES.find((s) => s.id === selection.stoneId)?.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {STONES.map((stone) => {
                const isSelected = selection.stoneId === stone.id;
                return (
                  <button
                    key={stone.id}
                    type="button"
                    aria-label={stone.label}
                    aria-pressed={isSelected}
                    title={stone.label}
                    onClick={() => {
                      setSelection(activePiece.id, { stoneId: stone.id });
                    }}
                    className={`flex items-center gap-2 border px-3 py-2 text-xs tracking-[0.02em] transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-accent bg-accent/15 text-ink'
                        : 'border-hairline bg-surface/40 text-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="size-3.5 rounded-full border border-hairline"
                      style={{ backgroundColor: stone.swatchHex }}
                    />
                    <span>{stone.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {activeDrawer === 'metal' ? (
          <div
            role="group"
            aria-label="Select metal finish"
            className="w-full max-h-[25svh] overflow-y-auto sm:max-h-none sm:overflow-visible border border-hairline bg-bg/88 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-3.5 shadow-xl"
          >
            <div className="mb-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-muted">
              <span>Precious Metal Plating (4)</span>
              <span className="text-ink">
                {FINISHES.find((f) => f.id === selection.finishId)?.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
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
                    className={`flex items-center gap-2 border px-3 py-2 text-xs tracking-[0.02em] transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-accent bg-accent/15 text-ink'
                        : 'border-hairline bg-surface/40 text-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="size-3.5 rounded-full border border-hairline"
                      style={
                        finish.accentHex
                          ? {
                              background: `linear-gradient(135deg, ${finish.swatchHex} 50%, ${finish.accentHex} 50%)`,
                            }
                          : { backgroundColor: finish.swatchHex }
                      }
                    />
                    <span>{finish.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {activeDrawer === 'models' ? (
          <div
            role="group"
            aria-label="Switch jewelry piece"
            className="w-full max-h-[25svh] overflow-y-auto sm:max-h-none sm:overflow-visible border border-hairline bg-bg/88 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-3.5 shadow-xl"
          >
            <div className="mb-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-muted">
              <span>All Silhouettes ({CATALOG_PIECES.length})</span>
              <span className="text-ink">{activePiece.name}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {CATALOG_PIECES.map((piece) => {
                const isSelected = piece.id === activePiece.id;
                return (
                  <button
                    key={piece.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setActivePieceId(piece.id);
                      setStudioFocusMode('default');
                    }}
                    className={`border px-3 py-2 text-xs tracking-[0.02em] transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-accent bg-accent text-bg'
                        : 'border-hairline bg-surface/40 text-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    {piece.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Bottom 3-Icon Dock */}
        <div
          role="toolbar"
          aria-label="Studio customization tools"
          className="inline-flex items-center gap-2 border border-hairline bg-bg/88 backdrop-blur-md p-1.5 shadow-xl"
        >
          <button
            type="button"
            aria-pressed={activeDrawer === 'stone'}
            onClick={() => handleToggleDrawer('stone')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.18em] transition-colors cursor-pointer ${
              activeDrawer === 'stone'
                ? 'bg-accent text-bg'
                : 'text-ink hover:bg-surface/60'
            }`}
          >
            <Gem className="size-3.5" aria-hidden="true" />
            <span>Stone</span>
          </button>

          <button
            type="button"
            aria-pressed={activeDrawer === 'metal'}
            onClick={() => handleToggleDrawer('metal')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.18em] transition-colors cursor-pointer ${
              activeDrawer === 'metal'
                ? 'bg-accent text-bg'
                : 'text-ink hover:bg-surface/60'
            }`}
          >
            <Layers className="size-3.5" aria-hidden="true" />
            <span>Metal</span>
          </button>

          <button
            type="button"
            aria-pressed={activeDrawer === 'models'}
            onClick={() => handleToggleDrawer('models')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.18em] transition-colors cursor-pointer ${
              activeDrawer === 'models'
                ? 'bg-accent text-bg'
                : 'text-ink hover:bg-surface/60'
            }`}
          >
            <LayoutGrid className="size-3.5" aria-hidden="true" />
            <span>Models</span>
          </button>
        </div>
      </div>
    </div>
  );
}
