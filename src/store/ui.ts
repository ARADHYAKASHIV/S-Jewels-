'use client';

import { create } from 'zustand';
import {
  CATALOG_PIECES,
  CatalogPiece,
  CameraPresetKey,
  FinishId,
  StoneId,
} from '../data/catalog';
import { useBagStore } from './bag';

export type ChapterId = 'story' | 'collection' | 'purity';

export interface PieceSelection {
  finishId: FinishId;
  stoneId: StoneId;
  size: string;
}

const PIECE_BY_ID: Record<string, CatalogPiece> = Object.fromEntries(
  CATALOG_PIECES.map((piece) => [piece.id, piece]),
);

const DEFAULT_PIECE = CATALOG_PIECES[0];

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
  selectionsByPiece: Record<string, PieceSelection>;
  setActiveChapter: (chapter: ChapterId) => void;
  openCustomizer: (pieceId?: string) => void;
  closeCustomizer: () => void;
  setSelection: (pieceId: string, partial: Partial<PieceSelection>) => void;
  setActivePieceId: (pieceId: string) => void;
  setActiveCameraPreset: (preset: CameraPresetKey) => void;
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
  selectionsByPiece: buildInitialSelectionsByPiece(),

  setActiveChapter: (chapter) => set({ activeChapter: chapter }),

  openCustomizer: (pieceId) => {
    set((state) => ({
      customizerOpen: true,
      activePieceId:
        typeof pieceId === 'string' && pieceId.trim().length > 0
          ? pieceId
          : state.activePieceId,
    }));
  },

  closeCustomizer: () => set({ customizerOpen: false }),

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
  useUiStore.setState({
    activeChapter: 'story',
    customizerOpen: false,
    bagOpen: false,
    soundEnabled: false,
    activePieceId: DEFAULT_PIECE.id,
    activeCameraPreset: 'front',
    selectionsByPiece: buildInitialSelectionsByPiece(),
  });
}
