'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getPieceById, type FinishId, type StoneId } from '../../data/catalog';
import { prefersReducedMotion } from '../../lib/scroll';
import {
  computeStoryPose,
  getStoryAppearanceForProgress,
  storyProgressRef,
} from '../../lib/storyTimeline';
import { useUiStore } from '../../store/ui';
import { PieceRenderer } from './PieceRenderer';

const CELESTIAL_BLOOM = getPieceById('celestial-bloom');

/**
 * Isolated Chapter 1 3D stage for Celestial Bloom.
 * - Reads `storyProgressRef` directly so the 3D pose stays synchronized with page scroll
 * - Supports pointer-hover magnetic tilt and pointer-drag 3D inspection
 *   that springs back cleanly without trapping vertical page scroll.
 */
export interface StoryRigProps {
  active?: boolean;
}

export function StoryRig({ active = true }: StoryRigProps): React.JSX.Element {
  const groupRef = useRef<THREE.Group | null>(null);
  const lookAtTargetRef = useRef(new THREE.Vector3(0, 0, 0));
  const morphAlphaRef = useRef(0);
  const reduceMotionRef = useRef(false);
  const { camera, gl, size } = useThree();

  // Interactive pointer hover + drag state (kept in refs for 60fps zero-rerender updates)
  const hoverOffsetRef = useRef({ x: 0, y: 0 });
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    yaw: 0,
    pitch: 0,
  });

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

  useEffect(() => {
    if (!active) {
      dragStateRef.current.active = false;
      dragStateRef.current.pointerId = -1;
      return;
    }

    const domEl = gl.domElement;
    if (!domEl) {
      return;
    }

    domEl.style.cursor = 'grab';
    domEl.style.touchAction = 'pan-y';

    const handleWindowPointerMove = (event: PointerEvent) => {
      if (reduceMotionRef.current) {
        return;
      }
      const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      hoverOffsetRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      hoverOffsetRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);

      const drag = dragStateRef.current;
      if (drag.active && event.pointerId === drag.pointerId) {
        const dx = event.clientX - drag.lastX;
        const dy = event.clientY - drag.lastY;
        drag.lastX = event.clientX;
        drag.lastY = event.clientY;
        drag.yaw = THREE.MathUtils.clamp(drag.yaw + dx * 0.0085, -1.35, 1.35);
        drag.pitch = THREE.MathUtils.clamp(
          drag.pitch + dy * 0.0065,
          -0.65,
          0.65,
        );
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || reduceMotionRef.current) {
        return;
      }
      dragStateRef.current.active = true;
      dragStateRef.current.pointerId = event.pointerId;
      dragStateRef.current.lastX = event.clientX;
      dragStateRef.current.lastY = event.clientY;
      domEl.style.cursor = 'grabbing';
      try {
        domEl.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable in synthetic environments
      }
    };

    const endDrag = (event: PointerEvent) => {
      const drag = dragStateRef.current;
      if (drag.active && event.pointerId === drag.pointerId) {
        drag.active = false;
        drag.pointerId = -1;
        domEl.style.cursor = 'grab';
        try {
          if (domEl.hasPointerCapture(event.pointerId)) {
            domEl.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore
        }
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove, {
      passive: true,
    });
    domEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    return () => {
      domEl.style.cursor = '';
      window.removeEventListener('pointermove', handleWindowPointerMove);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, [active, gl]);

  useFrame((state, delta) => {
    if (!active) {
      return;
    }

    const rawProgress = Math.min(
      1,
      Math.max(0, storyProgressRef.current.progress),
    );
    const reduced = reduceMotionRef.current;

    const progress = rawProgress;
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

    const preloaderPhase = useUiStore.getState().preloaderPhase;
    if (reduced || preloaderPhase === 'done') {
      morphAlphaRef.current =
        morphAlphaRef.current >= 0.999 || reduced
          ? 1
          : THREE.MathUtils.damp(morphAlphaRef.current, 1, 4.2, delta);
    } else if (preloaderPhase === 'gliding') {
      morphAlphaRef.current = THREE.MathUtils.damp(
        morphAlphaRef.current,
        1,
        3.4,
        delta,
      );
    } else {
      morphAlphaRef.current = 0;
    }

    const m = morphAlphaRef.current;
    const morphEase = m * m * m * (m * (m * 6 - 15) + 10);

    const storyPose = computeStoryPose(progress);
    const preloadPose = {
      piecePosition: [0, 0.02, 0] as [number, number, number],
      pieceRotation: [
        0.08,
        reduced ? -0.18 : -0.18 + Math.sin(state.clock.elapsedTime * 0.85) * 0.2,
        0,
      ] as [number, number, number],
      pieceScale: 1.1,
      cameraPosition: [0, 0.08, 3.6] as [number, number, number],
      cameraTarget: [0, 0, 0] as [number, number, number],
    };

    const pose =
      morphEase >= 0.999
        ? storyPose
        : {
            piecePosition: [
              THREE.MathUtils.lerp(preloadPose.piecePosition[0], storyPose.piecePosition[0], morphEase),
              THREE.MathUtils.lerp(preloadPose.piecePosition[1], storyPose.piecePosition[1], morphEase),
              THREE.MathUtils.lerp(preloadPose.piecePosition[2], storyPose.piecePosition[2], morphEase),
            ] as [number, number, number],
            pieceRotation: [
              THREE.MathUtils.lerp(preloadPose.pieceRotation[0], storyPose.pieceRotation[0], morphEase),
              THREE.MathUtils.lerp(preloadPose.pieceRotation[1], storyPose.pieceRotation[1], morphEase),
              THREE.MathUtils.lerp(preloadPose.pieceRotation[2], storyPose.pieceRotation[2], morphEase),
            ] as [number, number, number],
            pieceScale: THREE.MathUtils.lerp(preloadPose.pieceScale, storyPose.pieceScale, morphEase),
            cameraPosition: [
              THREE.MathUtils.lerp(preloadPose.cameraPosition[0], storyPose.cameraPosition[0], morphEase),
              THREE.MathUtils.lerp(preloadPose.cameraPosition[1], storyPose.cameraPosition[1], morphEase),
              THREE.MathUtils.lerp(preloadPose.cameraPosition[2], storyPose.cameraPosition[2], morphEase),
            ] as [number, number, number],
            cameraTarget: [
              THREE.MathUtils.lerp(preloadPose.cameraTarget[0], storyPose.cameraTarget[0], morphEase),
              THREE.MathUtils.lerp(preloadPose.cameraTarget[1], storyPose.cameraTarget[1], morphEase),
              THREE.MathUtils.lerp(preloadPose.cameraTarget[2], storyPose.cameraTarget[2], morphEase),
            ] as [number, number, number],
          };

    const dampLambda = reduced ? 100 : 10;

    // Spring drag offset back to 0 smoothly once released
    const drag = dragStateRef.current;
    if (!drag.active) {
      drag.yaw = THREE.MathUtils.damp(drag.yaw, 0, 4.2, delta);
      drag.pitch = THREE.MathUtils.damp(drag.pitch, 0, 4.2, delta);
    }

    const hoverYaw = reduced ? 0 : hoverOffsetRef.current.x * 0.16;
    const hoverPitch = reduced ? 0 : hoverOffsetRef.current.y * 0.09;

    const aspect = size.width / Math.max(1, size.height);
    const isPortrait = aspect < 0.85;
    const portraitScale = isPortrait
      ? THREE.MathUtils.clamp(aspect / 0.85, 0.56, 1)
      : 1;
    const portraitZBoost = isPortrait ? (0.85 - aspect) * 2.1 : 0;
    const targetPieceX = isPortrait
      ? pose.piecePosition[0] * (aspect < 0.7 ? 0 : 0.45)
      : pose.piecePosition[0];
    const targetPieceY = isPortrait
      ? pose.piecePosition[1] + 0.34
      : pose.piecePosition[1];
    const targetCameraX = isPortrait ? 0 : pose.cameraPosition[0];
    const targetCameraY = isPortrait
      ? pose.cameraPosition[1] + 0.08
      : pose.cameraPosition[1];
    const targetCameraZ = pose.cameraPosition[2] + portraitZBoost;
    const targetScale = pose.pieceScale * portraitScale;

    if (groupRef.current) {
      const floatOffset = reduced
        ? 0
        : Math.sin(state.clock.elapsedTime * 0.9) * 0.025;

      groupRef.current.position.set(
        THREE.MathUtils.damp(
          groupRef.current.position.x,
          targetPieceX,
          dampLambda,
          delta,
        ),
        THREE.MathUtils.damp(
          groupRef.current.position.y,
          targetPieceY + floatOffset,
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
          pose.pieceRotation[0] + hoverPitch + drag.pitch,
          dampLambda,
          delta,
        ),
        THREE.MathUtils.damp(
          groupRef.current.rotation.y,
          pose.pieceRotation[1] + hoverYaw + drag.yaw,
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
        targetScale,
        dampLambda,
        delta,
      );
      groupRef.current.scale.setScalar(nextScale);
    }

    camera.position.set(
      THREE.MathUtils.damp(
        camera.position.x,
        targetCameraX,
        dampLambda,
        delta,
      ),
      THREE.MathUtils.damp(
        camera.position.y,
        targetCameraY,
        dampLambda,
        delta,
      ),
      THREE.MathUtils.damp(
        camera.position.z,
        targetCameraZ,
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
    <group ref={groupRef} position={[0, 0.02, 0]} visible={active}>
      <PieceRenderer
        piece={CELESTIAL_BLOOM}
        finishId={appearance.finishId}
        stoneId={appearance.stoneId}
      />
    </group>
  );
}
