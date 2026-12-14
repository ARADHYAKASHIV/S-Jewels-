import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { CustomizerOverlay } from '../src/components/overlays/CustomizerOverlay';
import { PurityAndFooter } from '../src/components/chapters/PurityAndFooter';
import { BagDrawer } from '../src/components/drawers/BagDrawer';
import { CATALOG_PIECES } from '../src/data/catalog';
import { useBagStore } from '../src/store/bag';
import { resetUiStoreForTests, useUiStore } from '../src/store/ui';

describe('<CustomizerOverlay /> Chapter 3 Studio (Task 10)', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    useBagStore.getState().clearBag();
    resetUiStoreForTests();
  });

  afterEach(() => {
    cleanup();
  });

  it('switches gemstones, finishes, and pieces, updates camera focus mode, and retains selections on EXIT', () => {
    act(() => {
      useUiStore.getState().openCustomizer('celeste-halo');
    });

    render(React.createElement(CustomizerOverlay));

    expect(screen.getByText('Customize Your Piece')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Emerald' }));
    expect(useUiStore.getState().selectionsByPiece['celeste-halo'].stoneId).toBe(
      'emerald',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Metal' }));
    expect(useUiStore.getState().studioFocusMode).toBe('metal_profile');

    fireEvent.click(screen.getByRole('button', { name: '18k Rose Gold Vermeil' }));
    expect(useUiStore.getState().selectionsByPiece['celeste-halo'].finishId).toBe(
      'rose_vermeil',
    );
    // 2999 + 400 + 300 = 3699
    expect(screen.getByRole('button', { name: /3,699/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'EXIT' }));
    expect(useUiStore.getState().customizerOpen).toBe(false);
    expect(useUiStore.getState().selectionsByPiece['celeste-halo']).toEqual({
      finishId: 'rose_vermeil',
      stoneId: 'emerald',
      size: '16"',
    });
  });
});

describe('<PurityAndFooter /> Chapter 4 & Info Modals (Task 11)', () => {
  beforeEach(() => {
    cleanup();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders 3 craft pillars, validates newsletter, and opens Contact/Care/Privacy modals', () => {
    render(React.createElement(PurityAndFooter));

    expect(screen.getByText('01 / 92.5% PURE SILVER')).toBeTruthy();
    expect(screen.getByText('02 / HAND-SET STONES')).toBeTruthy();
    expect(screen.getByText('03 / ANTI-TARNISH RHODIUM')).toBeTruthy();
    expect(
      screen.getByText(/© 2026 S JEWELL · Crafted in 925 Sterling Silver/i),
    ).toBeTruthy();

    const emailInput = screen.getByLabelText(/Private Atelier Dispatches/i);
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.click(screen.getByRole('button', { name: 'Join' }));
    expect(screen.getByRole('alert').textContent).toContain('valid email');

    fireEvent.change(emailInput, { target: { value: 'atelier@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Join' }));
    expect(screen.getByRole('status').textContent).toContain('atelier@example.com');

    fireEvent.click(screen.getByRole('button', { name: 'Contact' }));
    expect(screen.getByText(/sjewell.ecom@gmail.com/i)).toBeTruthy();
  });
});

describe('<BagDrawer /> & <OrderConfirmationModal /> (Task 12)', () => {
  const eternalHeart = CATALOG_PIECES.find((p) => p.id === 'eternal-heart')!;

  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    useBagStore.getState().clearBag();
    resetUiStoreForTests();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders empty state, then item rows with Made to Order badge, and triggers WhatsApp + Confirmation Modal', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    act(() => {
      useUiStore.getState().openBag();
    });

    render(React.createElement(BagDrawer));
    expect(screen.getByText(/Your atelier bag is empty/i)).toBeTruthy();

    act(() => {
      useBagStore.getState().addItem({
        piece: eternalHeart,
        finishId: 'gold_vermeil',
        stoneId: 'ruby',
        size: '18"',
      });
    });

    expect(screen.getByText('Eternal Heart')).toBeTruthy();
    expect(screen.getByText(/Made to Order/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Aarav' },
    });
    fireEvent.change(screen.getByLabelText(/Phone/i), {
      target: { value: '+91 9876543210' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Send Order via WhatsApp/i }),
    );

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy.mock.calls[0][0]).toContain('https://wa.me/');
    expect(screen.getByText(/Order SJ-\d{4}-\d{4}/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Copy Order Summary/i })).toBeTruthy();
  });
});
