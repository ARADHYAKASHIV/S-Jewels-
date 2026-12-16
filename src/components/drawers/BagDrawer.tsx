'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { FINISH_BY_ID, STONE_BY_ID } from '../../data/catalog';
import { formatInr } from '../../lib/pricing';
import { scrollToTarget } from '../../lib/scroll';
import {
  buildWhatsAppOrderUrl,
  formatOrderSummaryText,
  generateOrderReference,
} from '../../lib/whatsapp';
import { calculateBagSubtotalInr, useBagStore } from '../../store/bag';
import { useUiStore } from '../../store/ui';
import {
  OrderConfirmationModal,
  type OrderConfirmationData,
} from '../modals/OrderConfirmationModal';

export function BagDrawer(): React.JSX.Element {
  const bagOpen = useUiStore((state) => state.bagOpen);
  const closeBag = useUiStore((state) => state.closeBag);

  const items = useBagStore((state) => state.items);
  const incrementQuantity = useBagStore((state) => state.incrementQuantity);
  const decrementQuantity = useBagStore((state) => state.decrementQuantity);
  const removeItem = useBagStore((state) => state.removeItem);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [confirmedOrder, setConfirmedOrder] =
    useState<OrderConfirmationData | null>(null);

  useEffect(() => {
    useBagStore.getState().hydrate();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (bagOpen) {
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
  }, [bagOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !bagOpen) {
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
        closeBag();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [bagOpen, closeBag]);

  const subtotalInr = calculateBagSubtotalInr(items);

  const handleCheckoutSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (items.length === 0) {
      return;
    }

    const orderRef = generateOrderReference();
    const summaryText = formatOrderSummaryText(
      items,
      {
        name: customerName,
        phone: customerPhone,
        note: customerNote,
      },
      orderRef,
    );
    const whatsappUrl = buildWhatsAppOrderUrl(summaryText);

    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }

    closeBag();
    setConfirmedOrder({
      orderRef,
      summaryText,
      whatsappUrl,
    });
  };

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="bag-drawer-title"
        onClose={closeBag}
        onCancel={(e) => {
          e.preventDefault();
          closeBag();
        }}
        {...({ closedby: 'any' } as Record<string, string>)}
        className="sj-modal m-0 ml-auto h-full max-h-screen w-[min(100vw,28rem)] border-l border-hairline bg-bg text-ink p-0 shadow-2xl"
      >
        <div className="flex h-full flex-col justify-between">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-hairline px-6 py-5">
            <div className="flex items-center gap-2.5">
              <ShoppingBag
                className="size-4 text-accent"
                aria-hidden="true"
              />
              <h1
                id="bag-drawer-title"
                className="font-serif text-2xl font-light tracking-[0.06em] text-ink"
              >
                Your Bag
              </h1>
            </div>

            <button
              type="button"
              autoFocus
              aria-label="Close bag"
              onClick={closeBag}
              className="inline-flex size-9 items-center justify-center border border-hairline text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-14 text-center">
                <p className="font-serif italic text-lg text-muted mb-2">
                  Your atelier bag is empty.
                </p>
                <p className="text-xs text-muted mb-6 max-w-xs">
                  Explore our 925 sterling silver silhouettes or customize a
                  bespoke stone and plating combination.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeBag();
                    scrollToTarget('#collection');
                  }}
                  className="border border-accent px-5 py-2.5 text-xs uppercase tracking-[0.22em] text-ink hover:bg-accent hover:text-bg transition-colors cursor-pointer"
                >
                  Explore Collection
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-hairline">
                {items.map((item) => {
                  const finish = FINISH_BY_ID[item.finishId];
                  const stone = STONE_BY_ID[item.stoneId];
                  const lineTotal = item.unitPriceInr * item.quantity;

                  return (
                    <li key={item.key} className="py-4 first:pt-0">
                      <div className="flex items-start gap-3.5">
                        {/* Metal + Stone Swatch Preview */}
                        <div
                          aria-hidden="true"
                          className="relative mt-0.5 size-11 shrink-0 rounded-full border border-hairline"
                          style={
                            finish?.accentHex
                              ? {
                                  background: `linear-gradient(135deg, ${finish.swatchHex} 50%, ${finish.accentHex} 50%)`,
                                }
                              : {
                                  backgroundColor:
                                    finish?.swatchHex ?? '#E6E8EC',
                                }
                          }
                        >
                          <span
                            className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full border border-bg"
                            style={{
                              backgroundColor: stone?.swatchHex ?? '#F8FAFF',
                            }}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h2 className="font-serif text-lg font-light text-ink">
                              {item.name}
                            </h2>
                            <span className="font-serif text-base text-ink">
                              {formatInr(lineTotal)}
                            </span>
                          </div>

                          <p className="text-xs text-muted mt-0.5">
                            {finish?.shortLabel ?? item.finishId} ·{' '}
                            {stone?.label ?? item.stoneId} · {item.size}
                          </p>

                          {item.availability === 'made_to_order' ? (
                            <span className="mt-1.5 inline-block border border-accent/60 bg-accent/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-ink">
                              Made to Order ·{' '}
                              {item.leadTimeLabel ?? 'Ships in 7–10 days'}
                            </span>
                          ) : null}

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center border border-hairline">
                              <button
                                type="button"
                                aria-label={`Decrease quantity of ${item.name}`}
                                disabled={item.quantity <= 1}
                                onClick={() => decrementQuantity(item.key)}
                                className="inline-flex size-7 items-center justify-center text-muted hover:text-ink disabled:opacity-35 cursor-pointer"
                              >
                                <Minus className="size-3" aria-hidden="true" />
                              </button>
                              <span className="px-2.5 text-xs tabular-nums text-ink">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase quantity of ${item.name}`}
                                onClick={() => incrementQuantity(item.key)}
                                className="inline-flex size-7 items-center justify-center text-muted hover:text-ink cursor-pointer"
                              >
                                <Plus className="size-3" aria-hidden="true" />
                              </button>
                            </div>

                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => removeItem(item.key)}
                              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-ink transition-colors cursor-pointer"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Checkout Footer */}
          {items.length > 0 ? (
            <form
              onSubmit={handleCheckoutSubmit}
              aria-label="WhatsApp bespoke order form"
              className="border-t border-hairline bg-surface/35 px-6 py-5 space-y-4"
            >
              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="bag-customer-name"
                    className="block text-[10px] uppercase tracking-[0.2em] text-muted mb-1"
                  >
                    Name
                  </label>
                  <input
                    id="bag-customer-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name"
                    className="w-full border border-hairline bg-bg px-3 py-2 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bag-customer-phone"
                    className="block text-[10px] uppercase tracking-[0.2em] text-muted mb-1"
                  >
                    Phone (WhatsApp)
                  </label>
                  <input
                    id="bag-customer-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full border border-hairline bg-bg px-3 py-2 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bag-customer-note"
                    className="block text-[10px] uppercase tracking-[0.2em] text-muted mb-1"
                  >
                    Bespoke Note (Optional)
                  </label>
                  <input
                    id="bag-customer-note"
                    name="note"
                    type="text"
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="Gift wrap, engraving, or delivery note"
                    className="w-full border border-hairline bg-bg px-3 py-2 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  />
                </div>
              </div>

              <div className="border-t border-hairline pt-3">
                <div className="flex items-baseline justify-between mb-1">
                  <span className="text-xs uppercase tracking-[0.2em] text-muted">
                    Subtotal
                  </span>
                  <span className="font-serif text-2xl font-light text-ink">
                    {formatInr(subtotalInr)}
                  </span>
                </div>
                <p className="text-[11px] text-muted">
                  {BRAND_CONFIG.purityGuarantee}
                </p>
              </div>

              <button
                type="submit"
                className="w-full border border-accent bg-accent px-5 py-3 text-xs uppercase tracking-[0.22em] text-bg hover:bg-ink hover:border-ink transition-colors cursor-pointer"
              >
                Send Order via WhatsApp -&gt;
              </button>
            </form>
          ) : null}
        </div>
      </dialog>

      <OrderConfirmationModal
        order={confirmedOrder}
        onClose={() => setConfirmedOrder(null)}
      />
    </>
  );
}
