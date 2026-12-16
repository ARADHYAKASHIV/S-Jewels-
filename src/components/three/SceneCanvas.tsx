'use client';

import React, { Component, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { BRAND_CONFIG } from '../../config/brand';
import { CATALOG_PIECES } from '../../data/catalog';
import { prefersReducedMotion } from '../../lib/scroll';
import { getSelectionForPiece, useUiStore } from '../../store/ui';
import { CollectionRig } from './CollectionRig';
import { PieceRenderer } from './PieceRenderer';
import { StoryRig } from './StoryRig';
import { STUDIO_DPR, STUDIO_GL_CONFIG, StudioRig } from './StudioRig';

const DEFAULT_PIECE = CATALOG_PIECES[0];

export interface SceneCanvasProps {
  onReady?: () => void;
  onWebglSupportChange?: (supported: boolean) => void;
  interactive?: boolean;
  children?: React.ReactNode;
}

interface CanvasErrorBoundaryProps {
  onFallback: () => void;
  children: React.ReactNode;
}

interface CanvasErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  constructor(props: CanvasErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    this.props.onFallback();
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return <WebGLFallbackCard />;
    }
    return this.props.children;
  }
}

export function detectWebGLSupport(): boolean {
  if (typeof document === 'undefined') {
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function WebGLFallbackCard(): React.JSX.Element {
  return (
    <div
      role="region"
      aria-label="S JEWELL studio emblem"
      className="flex h-full w-full items-center justify-center bg-bg px-6"
    >
      <div className="relative flex max-w-md flex-col items-center border border-hairline bg-surface/55 px-10 py-12 text-center">
        <img
          src="/brand/sjewell-logo.png"
          alt=""
          aria-hidden="true"
          width={400}
          height={433}
          className="mb-6 h-24 w-auto object-contain drop-shadow-[0_1px_2px_rgba(44,40,38,0.18)]"
        />

        <p className="text-[11px] uppercase tracking-[0.28em] text-accent mb-2 font-medium">
          {BRAND_CONFIG.name} · 925 Sterling Silver
        </p>
        <p className="font-serif italic text-lg font-light text-ink mb-2">
          {DEFAULT_PIECE.name}
        </p>
        <p className="text-xs leading-relaxed text-muted">
          {BRAND_CONFIG.tagline} Interactive 3D studio preview unavailable on
          this device context.
        </p>
      </div>
    </div>
  );
}

/**
 * Default live 3D backdrop stage for Task 7 before Chapter 1 StoryRig /
 * Chapter 2 CollectionRig attach directly inside <SceneCanvas>.
 */
function DefaultBackdropStage({ active = true }: { active?: boolean }): React.JSX.Element {
  const activePieceId = useUiStore((state) => state.activePieceId);
  const selectionsByPiece = useUiStore((state) => state.selectionsByPiece);

  const piece =
    CATALOG_PIECES.find((item) => item.id === activePieceId) ?? DEFAULT_PIECE;
  const selection = getSelectionForPiece(selectionsByPiece, piece.id);

  const groupRef = useRef<THREE.Group | null>(null);
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    reduceMotionRef.current = prefersReducedMotion();
  }, []);

  useFrame((state, delta) => {
    if (!active || !groupRef.current || reduceMotionRef.current) {
      return;
    }
    groupRef.current.rotation.y += delta * 0.14;
    groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.04;
  });

  return (
    <group ref={groupRef} position={[0, -0.05, 0]} visible={active}>
      <PieceRenderer
        piece={piece}
        finishId={selection.finishId}
        stoneId={selection.stoneId}
      />
    </group>
  );
}

export function SceneCanvas({
  onReady,
  onWebglSupportChange,
  interactive = false,
  children,
}: SceneCanvasProps): React.JSX.Element {
  const customizerOpen = useUiStore((state) => state.customizerOpen);
  const activeChapter = useUiStore((state) => state.activeChapter);

  const [webglStatus, setWebglStatus] = useState<
    'pending' | 'supported' | 'unsupported'
  >('pending');
  const [contextLost, setContextLost] = useState(false);

  const readySignaledRef = useRef(false);
  const cleanupContextListenersRef = useRef<(() => void) | null>(null);

  const signalReady = useCallback(() => {
    if (!readySignaledRef.current) {
      readySignaledRef.current = true;
      onReady?.();
    }
  }, [onReady]);

  useEffect(() => {
    const supported = detectWebGLSupport();
    setWebglStatus(supported ? 'supported' : 'unsupported');
    onWebglSupportChange?.(supported);
    if (!supported) {
      signalReady();
    }
  }, [onWebglSupportChange, signalReady]);

  useEffect(() => {
    if (webglStatus !== 'supported') {
      cleanupContextListenersRef.current?.();
      cleanupContextListenersRef.current = null;
    }
  }, [webglStatus]);

  useEffect(() => {
    return () => {
      cleanupContextListenersRef.current?.();
      cleanupContextListenersRef.current = null;
    };
  }, []);

  const attachContextListeners = useCallback(
    (domEl: HTMLCanvasElement) => {
      cleanupContextListenersRef.current?.();

      const handleContextLost = (event: Event) => {
        event.preventDefault();
        setContextLost(true);
        signalReady();
      };

      const handleContextRestored = () => {
        setContextLost(false);
      };

      domEl.addEventListener('webglcontextlost', handleContextLost);
      domEl.addEventListener('webglcontextrestored', handleContextRestored);

      cleanupContextListenersRef.current = () => {
        domEl.removeEventListener('webglcontextlost', handleContextLost);
        domEl.removeEventListener('webglcontextrestored', handleContextRestored);
      };
    },
    [signalReady],
  );

  const handleCanvasErrorFallback = useCallback(() => {
    cleanupContextListenersRef.current?.();
    cleanupContextListenersRef.current = null;
    signalReady();
  }, [signalReady]);

  const pointerInteractive =
    interactive ||
    customizerOpen ||
    activeChapter === 'story' ||
    activeChapter === 'collection';
  const showingFallback = webglStatus === 'unsupported' || contextLost;

  return (
    <div
      className={`sj-canvas-layer ${
        pointerInteractive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-hidden={!pointerInteractive && !showingFallback}
    >
      {showingFallback ? (
        <div className="relative z-10 h-full w-full">
          <WebGLFallbackCard />
        </div>
      ) : null}
      {webglStatus === 'supported' ? (
        <div
          className={
            contextLost
              ? 'invisible pointer-events-none absolute inset-0 h-full w-full'
              : 'h-full w-full'
          }
          aria-hidden={contextLost}
        >
          <CanvasErrorBoundary onFallback={handleCanvasErrorFallback}>
            <Canvas
              dpr={STUDIO_DPR}
              gl={STUDIO_GL_CONFIG}
              camera={{
                position: DEFAULT_PIECE.cameraPresets.front.position,
                fov: 35,
                near: 0.1,
                far: 100,
              }}
              onCreated={({ gl }) => {
                gl.toneMapping = STUDIO_GL_CONFIG.toneMapping;
                gl.toneMappingExposure = STUDIO_GL_CONFIG.toneMappingExposure;
                attachContextListeners(gl.domElement);
                signalReady();
              }}
            >
              <StudioRig />
              {children ?? (
                <>
                  <StoryRig active={activeChapter === 'story' && !customizerOpen} />
                  <CollectionRig
                    active={activeChapter === 'collection' || customizerOpen}
                    studioMode={customizerOpen}
                  />
                  <DefaultBackdropStage
                    active={
                      !customizerOpen &&
                      activeChapter !== 'story' &&
                      activeChapter !== 'collection'
                    }
                  />
                </>
              )}
            </Canvas>
          </CanvasErrorBoundary>
        </div>
      ) : null}
    </div>
  );
}
