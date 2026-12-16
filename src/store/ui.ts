'use client';

import { create } from 'zustand';
import {
  CATALOG_PIECES,
  CatalogPiece,
  CameraPresetKey,
  FinishId,
  StoneId,
} from '../data/catalog';
import {
  getStoryAppearanceForProgress,
  storyProgressRef,
} from '../lib/storyTimeline';
import { useBagStore } from './bag';

export type ChapterId = 'story' | 'collection' | 'purity';

export type StudioFocusMode = 'default' | 'gem_zoom' | 'metal_profile';

export type PreloaderPhase = 'loading' | 'gliding' | 'done';

export interface PieceSelection {
  finishId: FinishId;
  stoneId: StoneId;
  size: string;
}

const PIECE_BY_ID: Record<string, CatalogPiece> = Object.fromEntries(
  CATALOG_PIECES.map((piece) => [piece.id, piece]),
);

const DEFAULT_PIECE =
  CATALOG_PIECES.find((piece) => piece.id === 'celestial-bloom') ??
  CATALOG_PIECES[0];

export function buildDefaultSelection(piece: CatalogPiece): PieceSelection {
  return {
    finishId: piece.defaultFinish,
    stoneId: piece.defaultStone,
    size: piece.sizes[0] ?? 'One Size',
  };
}

export function buildInitialSelectionsByPiece(): Record<string, PieceSelection> {
  const selections: Record<string, PieceSelection> = {};
  for (const piece of CATALOG_PIECES) {
    selections[piece.id] = buildDefaultSelection(piece);
  }
  return selections;
}

export function getSelectionForPiece(
  selectionsByPiece: Record<string, PieceSelection>,
  pieceId: string,
): PieceSelection {
  const existing = selectionsByPiece[pieceId];
  if (existing) {
    return existing;
  }
  const piece = PIECE_BY_ID[pieceId] ?? DEFAULT_PIECE;
  return buildDefaultSelection(piece);
}

export interface UiState {
  activeChapter: ChapterId;
  customizerOpen: boolean;
  bagOpen: boolean;
  soundEnabled: boolean;
  activePieceId: string;
  activeCameraPreset: CameraPresetKey;
  studioFocusMode: StudioFocusMode;
  preloaderPhase: PreloaderPhase;
  selectionsByPiece: Record<string, PieceSelection>;
  setActiveChapter: (chapter: ChapterId) => void;
  setPreloaderPhase: (phase: PreloaderPhase) => void;
  openCustomizer: (pieceId?: string) => void;
  closeCustomizer: () => void;
  setSelection: (pieceId: string, partial: Partial<PieceSelection>) => void;
  setActivePieceId: (pieceId: string) => void;
  setActiveCameraPreset: (preset: CameraPresetKey) => void;
  setStudioFocusMode: (mode: StudioFocusMode) => void;
  openBag: () => void;
  closeBag: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => boolean;
}

export const useUiStore = create<UiState>((set, get) => ({
  activeChapter: 'story',
  customizerOpen: false,
  bagOpen: false,
  soundEnabled: false,
  activePieceId: DEFAULT_PIECE.id,
  activeCameraPreset: 'front',
  studioFocusMode: 'default',
  preloaderPhase: 'loading',
  selectionsByPiece: buildInitialSelectionsByPiece(),

  setActiveChapter: (chapter) => set({ activeChapter: chapter }),
  setPreloaderPhase: (phase) => set({ preloaderPhase: phase }),

  openCustomizer: (pieceId) => {
    set((state) => {
      const nextPieceId =
        typeof pieceId === 'string' && pieceId.trim().length > 0
          ? pieceId
          : state.activePieceId;
      const shouldCarryStoryAppearance =
        state.activeChapter === 'story' && nextPieceId === 'celestial-bloom';

      if (!shouldCarryStoryAppearance) {
        return {
          customizerOpen: true,
          studioFocusMode: 'gem_zoom',
          activePieceId: nextPieceId,
        };
      }

      const { finishId, stoneId } = getStoryAppearanceForProgress(
        storyProgressRef.current.progress,
      );
      const currentSelection = getSelectionForPiece(
        state.selectionsByPiece,
        nextPieceId,
      );

      return {
        customizerOpen: true,
        studioFocusMode: 'gem_zoom',
        activePieceId: nextPieceId,
        selectionsByPiece: {
          ...state.selectionsByPiece,
          [nextPieceId]: { ...currentSelection, finishId, stoneId },
        },
      };
    });
  },

  closeCustomizer: () => set({ customizerOpen: false, studioFocusMode: 'default' }),

  setSelection: (pieceId, partial) => {
    set((state) => {
      const current = getSelectionForPiece(state.selectionsByPiece, pieceId);
      return {
        selectionsByPiece: {
          ...state.selectionsByPiece,
          [pieceId]: {
            ...current,
            ...partial,
          },
        },
      };
    });
  },

  setActivePieceId: (pieceId) => {
    if (typeof pieceId === 'string' && pieceId.trim().length > 0) {
      set({ activePieceId: pieceId, activeCameraPreset: 'front' });
    }
  },

  setActiveCameraPreset: (preset) => set({ activeCameraPreset: preset }),

  setStudioFocusMode: (mode) => set({ studioFocusMode: mode }),

  openBag: () => {
    useBagStore.getState().openBag();
    set({ bagOpen: true });
  },

  closeBag: () => {
    useBagStore.getState().closeBag();
    set({ bagOpen: false });
  },

  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    return next;
  },
}));

useBagStore.subscribe((state, prevState) => {
  if (
    state.isOpen !== prevState.isOpen &&
    useUiStore.getState().bagOpen !== state.isOpen
  ) {
    useUiStore.setState({ bagOpen: state.isOpen });
  }
});

export function resetUiStoreForTests(): void {
  useBagStore.getState().closeBag();
  storyProgressRef.current.progress = 0;
  useUiStore.setState({
    activeChapter: 'story',
    customizerOpen: false,
    bagOpen: false,
    soundEnabled: false,
    activePieceId: DEFAULT_PIECE.id,
    activeCameraPreset: 'front',
    studioFocusMode: 'default',
    selectionsByPiece: buildInitialSelectionsByPiece(),
  });
}
