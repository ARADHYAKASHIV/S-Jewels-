import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { CATALOG_PIECES } from '../src/data/catalog';
import { useBagStore } from '../src/store/bag';
import { ThemeProvider } from '../src/components/ThemeProvider';
import {
  useUiStore,
  resetUiStoreForTests,
} from '../src/store/ui';
import { Header } from '../src/components/Header';
import { Preloader } from '../src/components/Preloader';
import { SceneCanvas } from '../src/components/three/SceneCanvas';
import { playShimmerChime } from '../src/lib/audio';

describe('useUiStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetUiStoreForTests();
  });

  it('initializes with celeste-halo active and catalog defaults for all 10 pieces', () => {
    const state = useUiStore.getState();

    expect(state.activeChapter).toBe('story');
    expect(state.customizerOpen).toBe(false);
    expect(state.bagOpen).toBe(false);
    expect(state.activePieceId).toBe('celeste-halo');
    expect(Object.keys(state.selectionsByPiece)).toHaveLength(CATALOG_PIECES.length);

    expect(state.selectionsByPiece['celeste-halo']).toEqual({
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '16"',
    });
    expect(state.selectionsByPiece['solenne-halo-ring']).toEqual({
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '48',
    });
    expect(state.selectionsByPiece['halo-hoop-earrings']).toEqual({
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: 'One Size',
    });
  });

  it('opens and closes customizer while optionally switching activePieceId', () => {
    const store = useUiStore.getState();

    store.openCustomizer();
    expect(useUiStore.getState().customizerOpen).toBe(true);
    expect(useUiStore.getState().activePieceId).toBe('celeste-halo');

    store.closeCustomizer();
    expect(useUiStore.getState().customizerOpen).toBe(false);

    store.openCustomizer('eternal-heart');
    expect(useUiStore.getState().customizerOpen).toBe(true);
    expect(useUiStore.getState().activePieceId).toBe('eternal-heart');
  });

  it('persists per-piece finish, stone, and size selections independently via setSelection', () => {
    const store = useUiStore.getState();

    store.setSelection('celeste-halo', {
      finishId: 'gold_vermeil',
      stoneId: 'emerald',
    });
    store.setSelection('solenne-halo-ring', {
      finishId: 'rose_vermeil',
      size: '54',
    });

    const selections = useUiStore.getState().selectionsByPiece;
    expect(selections['celeste-halo']).toEqual({
      finishId: 'gold_vermeil',
      stoneId: 'emerald',
      size: '16"',
    });
    expect(selections['solenne-halo-ring']).toEqual({
      finishId: 'rose_vermeil',
      stoneId: 'clear_diamond',
      size: '54',
    });
    expect(selections['pure-love']).toEqual({
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '16"',
    });
  });

  it('manages activePieceId, activeChapter, and bagOpen state', () => {
    const store = useUiStore.getState();

    store.setActivePieceId('lien-tennis-bracelet');
    expect(useUiStore.getState().activePieceId).toBe('lien-tennis-bracelet');

    store.setActiveChapter('collection');
    expect(useUiStore.getState().activeChapter).toBe('collection');

    store.openBag();
    expect(useUiStore.getState().bagOpen).toBe(true);
    expect(useBagStore.getState().isOpen).toBe(true);

    store.closeBag();
    expect(useUiStore.getState().bagOpen).toBe(false);
    expect(useBagStore.getState().isOpen).toBe(false);
  });

  it('syncs useUiStore.bagOpen two-way when useBagStore opens, closes, or toggles directly', () => {
    useBagStore.getState().openBag();
    expect(useUiStore.getState().bagOpen).toBe(true);

    useBagStore.getState().closeBag();
    expect(useUiStore.getState().bagOpen).toBe(false);

    useBagStore.getState().toggleBag();
    expect(useUiStore.getState().bagOpen).toBe(true);

    useBagStore.getState().toggleBag();
    expect(useUiStore.getState().bagOpen).toBe(false);
  });
});

describe('Header & Preloader UI', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    useBagStore.getState().clearBag();
    resetUiStoreForTests();
    delete document.documentElement.dataset.theme;
  });

  it('renders Header navigation, theme toggle, muted-by-default sound toggle, and live BAG (n) count', () => {
    render(
      React.createElement(
        ThemeProvider,
        null,
        React.createElement(Header),
      ),
    );

    expect(screen.getByRole('button', { name: /S JEWELL/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Story' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Collection' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Purity' })).toBeTruthy();

    const customizeBtn = screen.getByRole('button', { name: 'Customize' });
    fireEvent.click(customizeBtn);
    expect(useUiStore.getState().customizerOpen).toBe(true);

    const bagBtn = screen.getByRole('button', { name: /BAG \(0\)/i });
    expect(bagBtn.textContent).toContain('BAG (0)');

    const menuBtn = screen.getByRole('button', { name: /^Menu,/i, hidden: true });
    expect(menuBtn.getAttribute('aria-label')).toBe('Menu, open navigation');

    act(() => {
      useBagStore.getState().addItem({
        piece: CATALOG_PIECES[0],
        finishId: '925_silver',
        stoneId: 'clear_diamond',
        size: '18"',
        quantity: 2,
      });
    });

    expect(screen.getByRole('button', { name: /BAG \(2\)/i }).textContent).toContain(
      'BAG (2)',
    );

    fireEvent.click(screen.getByRole('button', { name: /BAG \(2\)/i }));
    expect(useUiStore.getState().bagOpen).toBe(true);

    const soundBtn = screen.getByRole('button', { name: /sound/i });
    expect(soundBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(soundBtn);
    expect(soundBtn.getAttribute('aria-pressed')).toBe('true');

    const themeBtn = screen.getByRole('button', { name: /theme/i });
    expect(themeBtn.textContent).toContain('LIGHT');
    fireEvent.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(themeBtn.textContent).toContain('DARK');
  });

  it('renders Preloader monogram and tagline and dismisses after ready becomes true', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      React.createElement(Preloader, { ready: false }),
    );

    expect(screen.getByText('S JEWELL')).toBeTruthy();
    expect(screen.getByText('ELEGANCE THAT SPEAKS IN SILVER.')).toBeTruthy();

    rerender(React.createElement(Preloader, { ready: true }));

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.queryByText('ELEGANCE THAT SPEAKS IN SILVER.')).toBeNull();
    vi.useRealTimers();
  });

  it('renders editorial WebGL fallback card and signals ready when WebGL is unavailable, and safely calls audio shimmer', () => {
    const onReady = vi.fn();
    render(React.createElement(SceneCanvas, { onReady }));

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('region', { name: /S JEWELL studio emblem/i })).toBeTruthy();
    expect(screen.getByText('Celeste Halo')).toBeTruthy();
    expect(() => playShimmerChime()).not.toThrow();
  });

  it('keeps Canvas mounted on webglcontextlost and restores live view on webglcontextrestored', async () => {
    vi.resetModules();

    const canvasEl = document.createElement('canvas');
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(() => ({}) as unknown as RenderingContext);

    vi.doMock('@react-three/fiber', () => ({
      Canvas: ({
        onCreated,
      }: {
        onCreated?: (state: { gl: { domElement: HTMLCanvasElement; toneMapping: number; toneMappingExposure: number } }) => void;
      }) => {
        React.useEffect(() => {
          onCreated?.({
            gl: {
              domElement: canvasEl,
              toneMapping: 0,
              toneMappingExposure: 1,
            },
          });
        }, [onCreated]);
        return React.createElement('div', { 'data-testid': 'mock-r3f-canvas' });
      },
      useFrame: () => {},
    }));

    vi.doMock('../src/components/three/StudioRig', () => ({
      STUDIO_DPR: [1, 2],
      STUDIO_GL_CONFIG: { toneMapping: 4, toneMappingExposure: 1.05 },
      StudioRig: () => null,
    }));

    vi.doMock('../src/components/three/PieceRenderer', () => ({
      PieceRenderer: () => null,
    }));

    try {
      const { SceneCanvas: IsolatedSceneCanvas } = await import(
        '../src/components/three/SceneCanvas'
      );
      const onReady = vi.fn();
      const { unmount } = render(
        React.createElement(IsolatedSceneCanvas, { onReady }),
      );

      expect(onReady).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('mock-r3f-canvas')).toBeTruthy();
      expect(
        screen.queryByRole('region', { name: /S JEWELL studio emblem/i }),
      ).toBeNull();

      act(() => {
        const lostEvent = new Event('webglcontextlost', { cancelable: true });
        canvasEl.dispatchEvent(lostEvent);
        expect(lostEvent.defaultPrevented).toBe(true);
      });

      // Fallback renders AND Canvas remains mounted so restoration can fire
      expect(
        screen.getByRole('region', { name: /S JEWELL studio emblem/i }),
      ).toBeTruthy();
      expect(screen.getByTestId('mock-r3f-canvas')).toBeTruthy();

      act(() => {
        canvasEl.dispatchEvent(new Event('webglcontextrestored'));
      });

      expect(
        screen.queryByRole('region', { name: /S JEWELL studio emblem/i }),
      ).toBeNull();
      expect(screen.getByTestId('mock-r3f-canvas')).toBeTruthy();

      unmount();
    } finally {
      getContextSpy.mockRestore();
      vi.doUnmock('@react-three/fiber');
      vi.doUnmock('../src/components/three/StudioRig');
      vi.doUnmock('../src/components/three/PieceRenderer');
      vi.resetModules();
    }
  });
});
