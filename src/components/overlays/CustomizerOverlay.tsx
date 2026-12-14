'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Gem, Layers, LayoutGrid, X } from 'lucide-react';
import {
  CATALOG_PIECES,
  FINISHES,
  STONES,
} from '../../data/catalog';
import { playShimmerChime, playSilverTap } from '../../lib/audio';
import { calculatePiecePricing, formatInr } from '../../lib/pricing';
import { useBagStore } from '../../store/bag';
import { getSelectionForPiece, useUiStore } from '../../store/ui';

type StudioDrawer = 'stone' | 'metal' | 'models' | null;

export function CustomizerOverlay(): React.JSX.Element | null {
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const activePieceId = useUiStore((state) => state.activePieceId);
  const selectionsByPiece = useUiStore((state) => state.selectionsByPiece);
  const soundEnabled = useUiStore((state) => state.soundEnabled);

  const closeCustomizer = useUiStore((state) => state.closeCustomizer);
  const setSelection = useUiStore((state) => state.setSelection);
  const setActivePieceId = useUiStore((state) => state.setActivePieceId);
  const setStudioFocusMode = useUiStore((state) => state.setStudioFocusMode);

  const [activeDrawer, setActiveDrawer] = useState<StudioDrawer>('stone');
  const [justAdded, setJustAdded] = useState(false);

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

  const activePiece =
    CATALOG_PIECES.find((piece) => piece.id === activePieceId) ??
    CATALOG_PIECES[0];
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
      if (soundEnabled) {
        playSilverTap();
      }
    },
    [setStudioFocusMode, soundEnabled],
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
    if (soundEnabled) {
      playShimmerChime();
    }
    window.setTimeout(() => {
      setJustAdded(false);
    }, 1500);
  }, [
    activePiece,
    selection.finishId,
    selection.size,
    selection.stoneId,
    soundEnabled,
  ]);

  if (!customizerOpen) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="3D Customizer Studio"
      className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-7"
    >
      {/* Top Studio Bar */}
      <div className="sj-studio-panel sj-studio-panel--top pointer-events-auto flex flex-wrap items-center justify-between gap-4 border border-hairline bg-bg/85 backdrop-blur-md px-5 py-3.5 shadow-xl">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-accent font-medium">
              Chapter 03 · Bespoke Studio
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-light tracking-[0.05em] text-ink">
              Customize Your Piece
            </h2>
          </div>

          <span className="border border-hairline bg-surface/60 px-3 py-1 text-xs font-serif italic text-ink">
            {activePiece.name}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleAddToBag}
            className="border border-accent bg-accent px-4 py-2 text-xs uppercase tracking-[0.2em] text-bg hover:bg-ink hover:border-ink transition-colors cursor-pointer"
          >
            {justAdded
              ? 'Added to Bag'
              : `Add to Bag · ${formatInr(pricing.unitPriceInr)}`}
          </button>

          <button
            type="button"
            onClick={closeCustomizer}
            className="inline-flex items-center gap-1.5 border border-hairline bg-surface/50 px-3.5 py-2 text-xs uppercase tracking-[0.2em] text-ink hover:border-accent transition-colors cursor-pointer"
          >
            <span>EXIT</span>
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Floating Drawer + 3-Icon Toolbar */}
      <div className="sj-studio-panel sj-studio-panel--bottom pointer-events-auto mx-auto flex w-full max-w-2xl flex-col items-center gap-3">
        {activeDrawer === 'stone' ? (
          <div
            role="group"
            aria-label="Select gemstone"
            className="w-full border border-hairline bg-bg/88 backdrop-blur-md px-4 py-3.5 shadow-xl"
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
                      if (soundEnabled) {
                        playShimmerChime();
                      }
                    }}
                    className={`flex items-center gap-2 border px-2.5 py-1.5 text-[11px] tracking-[0.12em] transition-all cursor-pointer ${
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
            className="w-full border border-hairline bg-bg/88 backdrop-blur-md px-4 py-3.5 shadow-xl"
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
                      if (soundEnabled) {
                        playSilverTap();
                      }
                    }}
                    className={`flex items-center gap-2 border px-3 py-1.5 text-[11px] tracking-[0.12em] transition-all cursor-pointer ${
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
            className="w-full border border-hairline bg-bg/88 backdrop-blur-md px-4 py-3.5 shadow-xl"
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
                      if (soundEnabled) {
                        playSilverTap();
                      }
                    }}
                    className={`border px-2.5 py-1.5 text-[11px] tracking-[0.1em] transition-colors cursor-pointer ${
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
