'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';

export type InfoModalType = 'contact' | 'care' | 'privacy' | null;

export interface InfoModalsProps {
  activeModal: InfoModalType;
  onClose: () => void;
}

export function InfoModals({
  activeModal,
  onClose,
}: InfoModalsProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (activeModal) {
      setContactSent(false);
      setContactError(null);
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
  }, [activeModal]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !activeModal) {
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
  }, [activeModal, onClose]);

  const handleContactSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (!message) {
      setContactError('Please enter your message for our atelier.');
      return;
    }

    setContactError(null);
    setContactSent(true);
    event.currentTarget.reset();
  };

  const title =
    activeModal === 'contact'
      ? 'Contact the Atelier'
      : activeModal === 'care'
        ? 'Care & 925 Guarantee'
        : activeModal === 'privacy'
          ? 'Privacy Policy'
          : 'Atelier Information';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="info-modal-title"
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
            <p className="text-[10px] uppercase tracking-[0.28em] text-accent mb-1 font-medium">
              {BRAND_CONFIG.name}
            </p>
            <h1
              id="info-modal-title"
              className="font-serif text-2xl sm:text-3xl font-light tracking-[0.05em] text-ink"
            >
              {title}
            </h1>
          </div>

          <button
            type="button"
            autoFocus
            aria-label="Close modal"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center border border-hairline text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {activeModal === 'contact' ? (
          <div className="space-y-5 text-sm text-muted">
            <p className="leading-relaxed">
              Reach our bespoke concierge directly at{' '}
              <a
                href={`mailto:${BRAND_CONFIG.email}`}
                className="text-ink underline underline-offset-4 hover:text-accent"
              >
                {BRAND_CONFIG.email}
              </a>{' '}
              or leave an inquiry below.
            </p>

            <form
              onSubmit={handleContactSubmit}
              noValidate
              className="space-y-4"
              aria-labelledby="info-modal-title"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-email"
                  className="text-[11px] uppercase tracking-[0.2em] text-ink"
                >
                  Email <span aria-hidden="true">*</span>
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@example.com"
                  className="border border-hairline bg-surface/40 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-message"
                  className="text-[11px] uppercase tracking-[0.2em] text-ink"
                >
                  Message <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={3}
                  required
                  placeholder="Bespoke sizing, gemstone request, or order inquiry..."
                  className="border border-hairline bg-surface/40 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                />
              </div>

              {contactError ? (
                <p role="alert" className="text-xs text-accent">
                  {contactError}
                </p>
              ) : null}

              {contactSent ? (
                <p role="status" className="text-xs text-ink">
                  Inquiry noted for {BRAND_CONFIG.email}. Our concierge
                  will respond shortly.
                </p>
              ) : null}

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="border border-hairline px-4 py-2 text-xs uppercase tracking-[0.2em] text-muted hover:text-ink cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="border border-accent bg-accent px-5 py-2 text-xs uppercase tracking-[0.2em] text-bg hover:bg-ink hover:border-ink transition-colors cursor-pointer"
                >
                  Send Inquiry
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {activeModal === 'care' ? (
          <div className="space-y-4 text-sm leading-relaxed text-muted">
            <p className="text-ink font-medium">{BRAND_CONFIG.purityGuarantee}.</p>
            <p>
              Every {BRAND_CONFIG.name} silhouette is cast in certified 925
              sterling silver (92.5% pure silver) and sealed with anti-tarnish
              rhodium or 18k vermeil plating.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Put jewelry on after applying perfumes, lotions, or hairspray.
              </li>
              <li>
                Remove before swimming, bathing, or high-intensity exercise.
              </li>
              <li>
                Store each piece separately in its dry anti-tarnish pouch and
                polish gently with a soft microfiber cloth.
              </li>
            </ul>
          </div>
        ) : null}

        {activeModal === 'privacy' ? (
          <div className="space-y-4 text-sm leading-relaxed text-muted">
            <p>
              {BRAND_CONFIG.name} stores your bag selections and theme
              preference locally in your browser (`localStorage`) so your
              customized silhouettes persist across visits.
            </p>
            <p>
              When you initiate a WhatsApp bespoke order or contact{' '}
              {BRAND_CONFIG.email}, your inquiry details are used solely
              to craft, size, and ship your order.
            </p>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
