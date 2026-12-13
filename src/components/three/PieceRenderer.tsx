'use client';

import React, { Component, Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type {
  CatalogPiece,
  FinishId,
  GeometryType,
  StoneId,
} from '../../data/catalog';
import { useJewelryMaterials } from './materials';
import { PendantModel } from './models/Pendants';
import { RingBraceletEarringModel } from './models/RingsBraceletsEarrings';

export interface PieceRendererProps {
  piece: CatalogPiece;
  finishId: FinishId;
  stoneId: StoneId;
}

interface GltfErrorBoundaryProps {
  resetKey: string;
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface GltfErrorBoundaryState {
  hasError: boolean;
  prevResetKey: string;
}

/**
 * Error boundary isolating optional GLTF asset loading so any missing or corrupt
 * .glb file falls back seamlessly to the procedural 3D model without crashing the Canvas.
 */
class GltfErrorBoundary extends Component<
  GltfErrorBoundaryProps,
  GltfErrorBoundaryState
> {
  constructor(props: GltfErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      prevResetKey: props.resetKey,
    };
  }

  static getDerivedStateFromProps(
    nextProps: GltfErrorBoundaryProps,
    prevState: GltfErrorBoundaryState,
  ): Partial<GltfErrorBoundaryState> | null {
    if (nextProps.resetKey !== prevState.prevResetKey) {
      return {
        hasError: false,
        prevResetKey: nextProps.resetKey,
      };
    }
    return null;
  }

  static getDerivedStateFromError(): Partial<GltfErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[PieceRenderer] GLTF load failed for "${this.props.resetKey}", falling back to procedural geometry:`,
        error.message,
      );
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function renderProceduralGeometry(
  geometryType: GeometryType,
  finishId: FinishId,
  stoneId: StoneId,
): React.JSX.Element {
  switch (geometryType) {
    case 'celeste_halo':
    case 'celeste_spark':
    case 'celestial_bloom':
    case 'everlasting_love':
    case 'pure_love':
    case 'eternal_heart':
      return (
        <PendantModel
          variant={geometryType}
          finishId={finishId}
          stoneId={stoneId}
        />
      );
    case 'solenne_halo_ring':
    case 'vela_eternity_band':
    case 'lien_tennis_bracelet':
    case 'halo_hoop_earrings':
      return (
        <RingBraceletEarringModel
          variant={geometryType}
          finishId={finishId}
          stoneId={stoneId}
        />
      );
    default: {
      const exhaustive: never = geometryType;
      return exhaustive;
    }
  }
}

function ProceduralPieceModel({
  geometryType,
  finishId,
  stoneId,
}: {
  geometryType: GeometryType;
  finishId: FinishId;
  stoneId: StoneId;
}): React.JSX.Element {
  return (
    <group name="procedural-piece-root">
      {renderProceduralGeometry(geometryType, finishId, stoneId)}
    </group>
  );
}

function GltfModelAsset({
  modelUrl,
  finishId,
  stoneId,
}: {
  modelUrl: string;
  finishId: FinishId;
  stoneId: StoneId;
}): React.JSX.Element {
  const gltf = useGLTF(modelUrl);
  const materials = useJewelryMaterials(finishId, stoneId);

  const { primaryMetal, accentMetal, centerStone, accentStones } = materials;

  const clonedScene = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const matName = Array.isArray(obj.material)
        ? ''
        : (obj.material?.name ?? '');
      const hint = `${obj.name} ${matName}`.toLowerCase();

      if (
        hint.includes('accent_stone') ||
        hint.includes('pave') ||
        hint.includes('halo_stone')
      ) {
        obj.material = accentStones;
      } else if (
        hint.includes('stone') ||
        hint.includes('gem') ||
        hint.includes('diamond') ||
        hint.includes('crystal')
      ) {
        obj.material = centerStone;
      } else if (
        hint.includes('accent') ||
        hint.includes('prong') ||
        hint.includes('clasp') ||
        hint.includes('collet')
      ) {
        obj.material = accentMetal;
      } else if (
        hint.includes('metal') ||
        hint.includes('silver') ||
        hint.includes('gold') ||
        hint.includes('shank') ||
        hint.includes('band') ||
        hint.includes('chain')
      ) {
        obj.material = primaryMetal;
      }
    });
    return root;
  }, [gltf.scene, primaryMetal, accentMetal, centerStone, accentStones]);

  return (
    <group name="gltf-piece-root">
      <primitive object={clonedScene} />
    </group>
  );
}

/**
 * Renders any catalog jewelry piece by routing `piece.geometryType` across all
 * 10 procedural 3D models, or loading an optional `piece.modelUrl` `.glb` asset
 * with automatic Suspense + ErrorBoundary fallback to the procedural model.
 */
export function PieceRenderer({
  piece,
  finishId,
  stoneId,
}: PieceRendererProps): React.JSX.Element {
  const proceduralFallback = (
    <ProceduralPieceModel
      geometryType={piece.geometryType}
      finishId={finishId}
      stoneId={stoneId}
    />
  );

  const trimmedUrl = piece.modelUrl?.trim();
  if (!trimmedUrl) {
    return proceduralFallback;
  }

  return (
    <GltfErrorBoundary resetKey={trimmedUrl} fallback={proceduralFallback}>
      <Suspense fallback={proceduralFallback}>
        <GltfModelAsset
          modelUrl={trimmedUrl}
          finishId={finishId}
          stoneId={stoneId}
        />
      </Suspense>
    </GltfErrorBoundary>
  );
}
