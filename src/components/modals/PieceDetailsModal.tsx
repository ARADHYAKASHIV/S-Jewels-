'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import {
  FINISH_BY_ID,
  STONE_BY_ID,
  type CatalogPiece,
  type FinishId,
  type StoneId,
} from '../../data/catalog';
import { calculatePiecePricing, formatInr } from '../../lib/pricing';

export interface PieceDetailsModalProps {
  open: boolean;
  piece: CatalogPiece;
  finishId: FinishId;
  stoneId: StoneId;
  size: string;
  onClose: () => void;
  onCustomize: () => void;
}

export function PieceDetailsModal({
  open,
  piece,
  finishId,
  stoneId,
  size,
  onClose,
  onCustomize,
}: PieceDetailsModalProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open || dialog.hasAttribute('open')) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  // Fallback light-dismiss for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) {
      return;
    }
    if (
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype
    ) {
      return;
    }

    const isOutside = (event: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = dialog.open && isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && dialog.open && isOutside(event)) {
        onClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [open, onClose]);

  const finish = FINISH_BY_ID[finishId];
  const stone = STONE_BY_ID[stoneId];
  const pricing = calculatePiecePricing(piece, finishId, stoneId);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="piece-details-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="sj-modal m-auto w-[min(92vw,34rem)] border border-hairline bg-bg text-ink p-0 shadow-2xl"
    >
      <div className="p-7 sm:p-9">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.26em] text-accent mb-1.5 font-medium">
              {piece.category} ·{' '}
              {piece.availability === 'made_to_order'
                ? piece.leadTimeLabel ?? 'Made to Order'
                : 'In Stock'}
            </p>
            <h1
              id="piece-details-title"
              className="font-serif text-2xl sm:text-3xl font-light tracking-[0.05em] text-ink"
            >
              {piece.name}
            </h1>
            <p className="font-serif italic text-sm text-muted mt-1">
              {piece.subtitle}
            </p>
          </div>

          <button
            type="button"
            autoFocus
            aria-label="Close piece details"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center border border-hairline text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-muted mb-6">
          {piece.description}
        </p>

        <dl className="grid grid-cols-2 gap-3 border border-hairline bg-surface/40 p-4 text-xs mb-6">
          <div>
            <dt className="uppercase tracking-[0.18em] text-muted text-[10px]">
              Selected Plating
            </dt>
            <dd className="mt-1 font-medium text-ink">{finish.label}</dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.18em] text-muted text-[10px]">
              Selected Gemstone
            </dt>
            <dd className="mt-1 font-medium text-ink">{stone.label}</dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.18em] text-muted text-[10px]">
              Size / Length
            </dt>
            <dd className="mt-1 font-medium text-ink">{size}</dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.18em] text-muted text-[10px]">
              Configured Price
            </dt>
            <dd className="mt-1 font-medium text-ink">
              {formatInr(pricing.unitPriceInr)}
            </dd>
          </div>
        </dl>

        <div className="space-y-2 border-t border-hairline pt-4 text-xs leading-relaxed text-muted mb-6">
          <p className="uppercase tracking-[0.2em] text-[10px] text-accent font-medium">
            925 Purity &amp; Care
          </p>
          <p>{BRAND_CONFIG.purityGuarantee}.</p>
          <p>
            Store in a dry anti-tarnish pouch away from perfumes and moisture;
            buff gently with a soft microfiber cloth after wear.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-hairline px-4 py-2.5 text-xs uppercase tracking-[0.2em] text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onCustomize();
            }}
            className="border border-accent bg-accent/15 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
          >
            Customize in 3D -&gt;
          </button>
        </div>
      </div>
    </dialog>
  );
}
