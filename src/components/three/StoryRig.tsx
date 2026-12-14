'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CATALOG_PIECES, type FinishId, type StoneId } from '../../data/catalog';
import { prefersReducedMotion } from '../../lib/scroll';
import {
  computeStoryPose,
  getStoryAppearanceForProgress,
  storyProgressRef,
} from '../../lib/storyTimeline';
import { PieceRenderer } from './PieceRenderer';

const CELESTE_HALO =
  CATALOG_PIECES.find((piece) => piece.id === 'celeste-halo') ??
  CATALOG_PIECES[0];

/**
 * Isolated Chapter 1 3D stage for Celeste Halo.
 * Reads `storyProgressRef` every frame and never reads or mutates
 * `useUiStore.selectionsByPiece`.
 */
export function StoryRig(): React.JSX.Element {
  const groupRef = useRef<THREE.Group | null>(null);
  const lookAtTargetRef = useRef(new THREE.Vector3(-0.12, 0, 0));
  const reduceMotionRef = useRef(false);
  const { camera } = useThree();

  const initialAppearance = getStoryAppearanceForProgress(
    storyProgressRef.current.progress,
  );
  const [appearance, setAppearance] = useState<{
    finishId: FinishId;
    stoneId: StoneId;
  }>({
    finishId: initialAppearance.finishId,
    stoneId: initialAppearance.stoneId,
  });

  const lastAppearanceRef = useRef(appearance);

  useEffect(() => {
    reduceMotionRef.current = prefersReducedMotion();
  }, []);

  useFrame((state, delta) => {
    const progress = storyProgressRef.current.progress;
    const nextAppearance = getStoryAppearanceForProgress(progress);

    if (
      nextAppearance.finishId !== lastAppearanceRef.current.finishId ||
      nextAppearance.stoneId !== lastAppearanceRef.current.stoneId
    ) {
      const updated = {
        finishId: nextAppearance.finishId,
        stoneId: nextAppearance.stoneId,
      };
      lastAppearanceRef.current = updated;
      setAppearance(updated);
    }

    const pose = computeStoryPose(progress);
    const reduced = reduceMotionRef.current;
    const dampLambda = reduced ? 100 : 7;

    if (groupRef.current) {
      const floatOffset = reduced
        ? 0
        : Math.sin(state.clock.elapsedTime * 0.9) * 0.025;

      groupRef.current.position.set(
        THREE.MathUtils.damp(
          groupRef.current.position.x,
          pose.piecePosition[0],
          dampLambda,
          delta,
        ),
        THREE.MathUtils.damp(
          groupRef.current.position.y,
          pose.piecePosition[1] + floatOffset,
          dampLambda,
          delta,
        ),
        THREE.MathUtils.damp(
          groupRef.current.position.z,
          pose.piecePosition[2],
          dampLambda,
          delta,
        ),
      );

      groupRef.current.rotation.set(
        THREE.MathUtils.damp(
          groupRef.current.rotation.x,
          pose.pieceRotation[0],
          dampLambda,
          delta,
        ),
        THREE.MathUtils.damp(
          groupRef.current.rotation.y,
          pose.pieceRotation[1],
          dampLambda,
          delta,
        ),
        THREE.MathUtils.damp(
          groupRef.current.rotation.z,
          pose.pieceRotation[2],
          dampLambda,
          delta,
        ),
      );

      const nextScale = THREE.MathUtils.damp(
        groupRef.current.scale.x,
        pose.pieceScale,
        dampLambda,
        delta,
      );
      groupRef.current.scale.setScalar(nextScale);
    }

    camera.position.set(
      THREE.MathUtils.damp(
        camera.position.x,
        pose.cameraPosition[0],
        dampLambda,
        delta,
      ),
      THREE.MathUtils.damp(
        camera.position.y,
        pose.cameraPosition[1],
        dampLambda,
        delta,
      ),
      THREE.MathUtils.damp(
        camera.position.z,
        pose.cameraPosition[2],
        dampLambda,
        delta,
      ),
    );

    lookAtTargetRef.current.set(
      THREE.MathUtils.damp(
        lookAtTargetRef.current.x,
        pose.cameraTarget[0],
        dampLambda,
        delta,
      ),
      THREE.MathUtils.damp(
        lookAtTargetRef.current.y,
        pose.cameraTarget[1],
        dampLambda,
        delta,
      ),
      THREE.MathUtils.damp(
        lookAtTargetRef.current.z,
        pose.cameraTarget[2],
        dampLambda,
        delta,
      ),
    );

    camera.lookAt(lookAtTargetRef.current);
  });

  return (
    <group ref={groupRef} position={[-0.48, -0.04, 0]}>
      <PieceRenderer
        piece={CELESTE_HALO}
        finishId={appearance.finishId}
        stoneId={appearance.stoneId}
      />
    </group>
  );
}
