import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { CollectionStage } from '../src/components/chapters/CollectionStage';
import { useBagStore } from '../src/store/bag';
import { resetUiStoreForTests, useUiStore } from '../src/store/ui';

describe('<CollectionStage /> Chapter 2 Showcase & Action Dock', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    useBagStore.getState().clearBag();
    resetUiStoreForTests();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders category filter pills and filters pieces cleanly', () => {
    render(React.createElement(CollectionStage));

    expect(screen.getByRole('button', { name: 'All (10)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pendants (6)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rings (2)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bracelets (1)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Earrings (1)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Rings (2)' }));
    expect(useUiStore.getState().activePieceId).toBe('solenne-halo-ring');
    expect(screen.getByRole('heading', { name: 'Solenne Halo Ring' })).toBeTruthy();
  });

  it('switches pieces via arrows and keyboard left/right, and updates camera presets', () => {
    render(React.createElement(CollectionStage));

    fireEvent.click(screen.getByRole('button', { name: 'Next piece' }));
    expect(useUiStore.getState().activePieceId).toBe('everlasting-love');

    act(() => {
      useUiStore.getState().setActiveChapter('collection');
    });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(useUiStore.getState().activePieceId).toBe('celestial-bloom');

    fireEvent.click(screen.getByRole('button', { name: 'Crown' }));
    expect(useUiStore.getState().activeCameraPreset).toBe('crown');
  });

  it('updates live INR surcharge price on finish change, selects size via popover, opens details modal, and adds to bag', () => {
    render(React.createElement(CollectionStage));

    expect(screen.getAllByText(/2,999/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: '18k Gold Vermeil' }));
    expect(screen.getAllByText(/3,399/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Size: 16"/i }));
    fireEvent.click(screen.getByRole('button', { name: '20"' }));
    expect(useUiStore.getState().selectionsByPiece['celestial-bloom'].size).toBe('20"');

    fireEvent.click(screen.getByRole('button', { name: 'Piece Details' }));
    expect(screen.getByText(/925 Purity & Care/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close piece details' }));

    fireEvent.click(screen.getByRole('button', { name: /Add to Bag ->/i }));
    expect(useBagStore.getState().items).toHaveLength(1);
    expect(useBagStore.getState().items[0].unitPriceInr).toBe(3399);
    expect(useBagStore.getState().items[0].size).toBe('20"');
  });

  it('shows Made to Order Add to Bag label for Eternal Heart', () => {
    useUiStore.getState().setActivePieceId('eternal-heart');
    render(React.createElement(CollectionStage));

    expect(
      screen.getByRole('button', { name: /Add to Bag \(Made to Order\) ->/i }),
    ).toBeTruthy();
  });
});
