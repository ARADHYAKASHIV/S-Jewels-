'use client';

import React, { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getPieceById } from '../../data/catalog';
import { prefersReducedMotion } from '../../lib/scroll';
import { getSelectionForPiece, useUiStore } from '../../store/ui';
import { PieceRenderer } from './PieceRenderer';

/**
 * Chapter 2 3D stage:
 * - Renders 1 active 3D piece at a time with smooth scale-in transition on switch
 * - Mounts OrbitControls with enableZoom={false} so pointer-dragging tilts/rotates
 *   without trapping vertical page scroll
 * - Tweens camera & target toward activePiece.cameraPresets[activeCameraPreset]
 */
export interface CollectionRigProps {
  studioMode?: boolean;
  active?: boolean;
}

export function CollectionRig({
  studioMode = false,
  active = true,
}: CollectionRigProps): React.JSX.Element {
  const activePieceId = useUiStore((state) => state.activePieceId);
  const activeCameraPreset = useUiStore((state) => state.activeCameraPreset);
  const studioFocusMode = useUiStore((state) => state.studioFocusMode);
  const selectionsByPiece = useUiStore((state) => state.selectionsByPiece);

  const piece = getPieceById(activePieceId, 'celeste-halo');
  const selection = getSelectionForPiece(selectionsByPiece, piece.id);
  const resolvedPresetKey = studioMode
    ? studioFocusMode === 'gem_zoom'
      ? 'crown'
      : studioFocusMode === 'metal_profile'
        ? 'side'
        : 'front'
    : activeCameraPreset;
  const preset = piece.cameraPresets[resolvedPresetKey] ?? piece.cameraPresets.front;

  const groupRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();

  const reduceMotionRef = useRef(false);
  const isTweeningPresetRef = useRef(true);
  const desiredPosRef = useRef(new THREE.Vector3(...preset.position));
  const desiredTargetRef = useRef(new THREE.Vector3(...preset.target));

  useEffect(() => {
    reduceMotionRef.current = prefersReducedMotion();
  }, []);

  useEffect(() => {
    if (!active) {
      return;
    }
    desiredPosRef.current.set(...preset.position);
    desiredTargetRef.current.set(...preset.target);
    isTweeningPresetRef.current = true;

    if (groupRef.current && !reduceMotionRef.current) {
      groupRef.current.scale.setScalar(0.92);
    }
  }, [active, piece.id, resolvedPresetKey, preset]);

  useFrame((state, delta) => {
    if (!active) {
      return;
    }

    const reduced = reduceMotionRef.current;

    const aspect = size.width / Math.max(1, size.height);
    const isPortrait = aspect < 0.85;
    const portraitScale = isPortrait
      ? THREE.MathUtils.clamp(aspect / 0.85, 0.58, 1)
      : 1;
    const portraitZBoost = isPortrait ? (0.85 - aspect) * 2.2 : 0;

    if (groupRef.current) {
      const targetScale = portraitScale;
      const nextScale = reduced
        ? targetScale
        : THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 8, delta);
      groupRef.current.scale.setScalar(nextScale);

      const floatY = reduced
        ? 0
        : Math.sin(state.clock.elapsedTime * 0.85) * 0.025;
      const baseY = isPortrait ? (studioMode ? 0.16 : 0.1) : -0.02;
      groupRef.current.position.y = THREE.MathUtils.damp(
        groupRef.current.position.y,
        baseY + floatY,
        8,
        delta,
      );
    }

    if (isTweeningPresetRef.current) {
      const lambda = reduced ? 100 : 10;
      camera.position.set(
        THREE.MathUtils.damp(camera.position.x, desiredPosRef.current.x, lambda, delta),
        THREE.MathUtils.damp(camera.position.y, desiredPosRef.current.y, lambda, delta),
        THREE.MathUtils.damp(camera.position.z, desiredPosRef.current.z + portraitZBoost, lambda, delta),
      );

      if (controlsRef.current) {
        controlsRef.current.target.set(
          THREE.MathUtils.damp(
            controlsRef.current.target.x,
            desiredTargetRef.current.x,
            lambda,
            delta,
          ),
          THREE.MathUtils.damp(
            controlsRef.current.target.y,
            desiredTargetRef.current.y,
            lambda,
            delta,
          ),
          THREE.MathUtils.damp(
            controlsRef.current.target.z,
            desiredTargetRef.current.z,
            lambda,
            delta,
          ),
        );
        controlsRef.current.update();
      } else {
        camera.lookAt(desiredTargetRef.current);
      }

      if (camera.position.distanceTo(desiredPosRef.current) < 0.015) {
        camera.position.copy(desiredPosRef.current);
        if (controlsRef.current) {
          controlsRef.current.target.copy(desiredTargetRef.current);
          controlsRef.current.update();
        }
        isTweeningPresetRef.current = false;
      }
    }
  });

  return (
    <>
      {active ? (
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableZoom={studioMode}
          minDistance={studioMode ? 1.35 : undefined}
          maxDistance={studioMode ? 6.2 : undefined}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={studioMode ? 0.08 : Math.PI * 0.2}
          maxPolarAngle={studioMode ? Math.PI - 0.08 : Math.PI * 0.78}
          onStart={() => {
            isTweeningPresetRef.current = false;
          }}
        />
      ) : null}
      <group ref={groupRef} position={[0, -0.02, 0]} visible={active}>
        <PieceRenderer
          piece={piece}
          finishId={selection.finishId}
          stoneId={selection.stoneId}
        />
      </group>
    </>
  );
}
