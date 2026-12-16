'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';

export interface OrderConfirmationData {
  orderRef: string;
  summaryText: string;
  whatsappUrl: string;
}

export interface OrderConfirmationModalProps {
  order: OrderConfirmationData | null;
  onClose: () => void;
}

export function OrderConfirmationModal({
  order,
  onClose,
}: OrderConfirmationModalProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (order) {
      setCopied(false);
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
  }, [order]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !order) {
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
  }, [order, onClose]);

  const handleCopy = async () => {
    if (!order) {
      return;
    }
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(order.summaryText);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="order-confirmation-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="sj-modal m-auto w-[min(92vw,36rem)] border border-hairline bg-bg text-ink p-0 shadow-2xl"
    >
      {order ? (
        <div className="p-7 sm:p-9">
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-accent mb-1 font-medium">
                {BRAND_CONFIG.name} · Bespoke Inquiry Ready
              </p>
              <h1
                id="order-confirmation-title"
                className="font-serif text-2xl sm:text-3xl font-light tracking-[0.05em] text-ink"
              >
                Order {order.orderRef}
              </h1>
            </div>

            <button
              type="button"
              autoFocus
              aria-label="Close order confirmation"
              onClick={onClose}
              className="inline-flex size-9 items-center justify-center border border-hairline text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-muted mb-4">
            Your itemized bespoke order summary has been prepared for WhatsApp
            concierge handoff. If a popup was blocked, use the button below or
            copy your summary directly.
          </p>

          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap border border-hairline bg-surface/40 p-4 font-sans text-xs leading-relaxed text-ink mb-5">
            {order.summaryText}
          </pre>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 border border-hairline px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-ink hover:border-accent transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-accent" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>Copy Order Summary</span>
                  </>
                )}
              </button>

              <a
                href={order.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-hairline px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-muted hover:border-ink hover:text-ink transition-colors"
              >
                <span>Open WhatsApp</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="border border-accent bg-accent px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-bg hover:bg-ink hover:border-ink transition-colors cursor-pointer"
            >
              Continue Exploring
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
