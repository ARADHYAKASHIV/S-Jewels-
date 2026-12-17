'use client';

import React, { useState } from 'react';
import { BRAND_CONFIG } from '../../config/brand';
import { InfoModals, type InfoModalType } from '../modals/InfoModals';

interface CraftPillar {
  number: string;
  title: string;
  body: string;
}

const CRAFT_PILLARS: readonly CraftPillar[] = [
  {
    number: '01 / 92.5% PURE SILVER',
    title: 'Hallmarked Sterling Core',
    body: 'Each silhouette is cast in certified 925 sterling silver, balanced for everyday drape, luminous weight, and lifelong heirloom wear.',
  },
  {
    number: '02 / HAND-SET STONES',
    title: 'Micro-Prong Precision',
    body: 'Every brilliant centerpiece and pavé accent is hand-seated in sculpted prongs for crisp internal fire and zero snagging.',
  },
  {
    number: '03 / ANTI-TARNISH RHODIUM',
    title: 'Sealed Mirror Finish',
    body: 'Finished in protective rhodium or thick 18k gold and rose vermeil to preserve mirror-bright radiance across seasons.',
  },
] as const;

export function PurityAndFooter(): React.JSX.Element {
  const [activeModal, setActiveModal] = useState<InfoModalType>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);

  const handleNewsletterSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterStatus(null);
      setNewsletterError('Please enter a valid email address.');
      return;
    }
    setNewsletterError(null);
    setNewsletterStatus(
      `Welcome to the ${BRAND_CONFIG.name} Atelier list (${trimmed}).`,
    );
    setNewsletterEmail('');
  };

  return (
    <section
      id="purity"
      aria-labelledby="purity-heading"
      className="relative flex min-h-[100svh] flex-col justify-between px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-[max(5.5rem,calc(env(safe-area-inset-top)+4.5rem))] sm:px-12 sm:pb-12 sm:pt-28 lg:px-16"
    >
      {/* Chapter 4: Purity & Craft Pillars */}
      <div className="pointer-events-auto mx-auto w-full max-w-6xl">
        <div className="mb-12 max-w-2xl border border-hairline bg-bg/82 backdrop-blur-md px-7 py-8 sm:px-10 sm:py-10">
          <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-3 font-medium">
            Chapter 04 · Purity &amp; Craft
          </p>
          <h2
            id="purity-heading"
            className="font-serif text-3xl sm:text-5xl font-light tracking-[0.06em] text-ink mb-4"
          >
            925 Sterling Standard
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            {BRAND_CONFIG.purityGuarantee}.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {CRAFT_PILLARS.map((pillar) => (
            <article
              key={pillar.number}
              className="border border-hairline bg-bg/82 backdrop-blur-md p-6 sm:p-7"
            >
              <p className="text-[10px] uppercase tracking-[0.26em] text-accent mb-3 font-medium">
                {pillar.number}
              </p>
              <h3 className="font-serif text-xl sm:text-2xl font-light tracking-[0.04em] text-ink mb-2.5">
                {pillar.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">{pillar.body}</p>
            </article>
          ))}
        </div>
      </div>

      {/* Clean Atelier Footer */}
      <footer className="pointer-events-auto mx-auto mt-16 w-full max-w-6xl border-t border-hairline bg-bg/88 backdrop-blur-md px-6 py-10 sm:px-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-serif text-4xl sm:text-6xl font-light tracking-[0.18em] text-ink">
              {BRAND_CONFIG.name}
            </p>
            <p className="font-serif italic text-sm text-muted mt-2">
              {BRAND_CONFIG.tagline}
            </p>
          </div>

          <form
            onSubmit={handleNewsletterSubmit}
            noValidate
            aria-label="Atelier newsletter signup"
            className="flex w-full max-w-md flex-col gap-2"
          >
            <label
              htmlFor="newsletter-email"
              className="text-[10px] uppercase tracking-[0.24em] text-muted"
            >
              Private Atelier Dispatches
            </label>
            <div className="flex gap-2">
              <input
                id="newsletter-email"
                name="email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => {
                  setNewsletterEmail(e.target.value);
                  if (newsletterError) {
                    setNewsletterError(null);
                  }
                }}
                aria-invalid={newsletterError ? 'true' : undefined}
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@example.com"
                className="min-w-0 flex-1 border border-hairline bg-surface/40 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                className="border border-accent bg-accent px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-bg hover:bg-ink hover:border-ink transition-colors cursor-pointer"
              >
                Join
              </button>
            </div>
            {newsletterError ? (
              <p role="alert" className="text-xs text-accent">
                {newsletterError}
              </p>
            ) : null}
            {newsletterStatus ? (
              <p role="status" className="text-xs text-ink">
                {newsletterStatus}
              </p>
            ) : null}
          </form>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6 text-xs text-muted">
          <p>© 2026 {BRAND_CONFIG.name} · Crafted in 925 Sterling Silver</p>

          <nav aria-label="Footer links" className="flex flex-wrap gap-6">
            <button
              type="button"
              onClick={() => setActiveModal('contact')}
              className="uppercase tracking-[0.18em] hover:text-ink transition-colors cursor-pointer"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('care')}
              className="uppercase tracking-[0.18em] hover:text-ink transition-colors cursor-pointer"
            >
              Care &amp; Guarantee
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('privacy')}
              className="uppercase tracking-[0.18em] hover:text-ink transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
          </nav>
        </div>
      </footer>

      <InfoModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </section>
  );
}
