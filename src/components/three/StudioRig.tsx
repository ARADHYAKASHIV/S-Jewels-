'use client';

import React, { useEffect, useRef } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useUiStore } from '../../store/ui';

export const STUDIO_DPR: [number, number] = [1, 2];

export const STUDIO_GL_CONFIG = {
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance' as const,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.05,
};

export const STUDIO_BLOOM_CONFIG = {
  luminanceThreshold: 1.05,
  intensity: 0.45,
  mipmapBlur: true,
  multisampling: 4,
} as const;

export interface StudioRigProps {
  enableEffects?: boolean;
  environmentResolution?: number;
}

/**
 * Procedural 3D jewelry studio lighting rig:
 * - Enforces ACESFilmicToneMapping and DPR [1, 2] on the active WebGLRenderer
 * - Builds a theme-aware 256px PMREM studio environment with dark contrast flags
 *   so 925 silver and clear diamonds keep crisp dark-to-bright facets in Light mode
 * - Adds soft studio ContactShadows in Light mode and specular-only Bloom
 */
export function StudioRig({
  enableEffects = true,
  environmentResolution = 256,
}: StudioRigProps): React.JSX.Element {
  const { gl, setDpr, size } = useThree();
  const isCompactViewport = size.width > 0 && size.width < 768;
  const effectiveEnvResolution = isCompactViewport
    ? Math.min(environmentResolution, 128)
    : environmentResolution;
  const ambientRef = useRef<THREE.AmbientLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const pointLightRef = useRef<THREE.PointLight | null>(null);

  useEffect(() => {
    gl.toneMapping = STUDIO_GL_CONFIG.toneMapping;
    gl.toneMappingExposure = 0.72;
    setDpr(isCompactViewport ? [1, 1.5] : STUDIO_DPR);
  }, [gl, setDpr, isCompactViewport]);

  useFrame((_, delta) => {
    const phase = useUiStore.getState().preloaderPhase;
    const isSilhouette = phase === 'loading';
    const lambda = 2.8;

    const targetAmbient = isSilhouette ? 0.04 : 0.2;
    const targetKey = isSilhouette ? 0.14 : 1.48;
    const targetRim = isSilhouette ? 1.25 : 0.78;
    const targetPoint = isSilhouette ? 0.22 : 1.2;
    const targetExposure = isSilhouette ? 0.72 : 1.08;

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity,
        targetAmbient,
        lambda,
        delta,
      );
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = THREE.MathUtils.damp(
        keyLightRef.current.intensity,
        targetKey,
        lambda,
        delta,
      );
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = THREE.MathUtils.damp(
        rimLightRef.current.intensity,
        targetRim,
        lambda,
        delta,
      );
    }
    if (pointLightRef.current) {
      pointLightRef.current.intensity = THREE.MathUtils.damp(
        pointLightRef.current.intensity,
        targetPoint,
        lambda,
        delta,
      );
    }
    gl.toneMappingExposure = THREE.MathUtils.damp(
      gl.toneMappingExposure,
      targetExposure,
      lambda,
      delta,
    );
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.04} color="#F7F3EE" />
      <directionalLight
        ref={keyLightRef}
        position={[3.5, 5.2, 4.0]}
        intensity={0.14}
        color="#FFF7EE"
      />
      <directionalLight
        ref={rimLightRef}
        position={[-4.0, 2.5, -2.5]}
        intensity={1.25}
        color="#D6E4FF"
      />
      <pointLight
        ref={pointLightRef}
        position={[0.6, 2.4, 3.2]}
        intensity={0.22}
        distance={12}
        decay={2}
        color="#FFFFFF"
      />

      <Environment resolution={effectiveEnvResolution} frames={1}>
        <color attach="background" args={['#080706']} />

        {/* Overhead studio ring softbox for circular bezel & crown table reflections */}
        <Lightformer
          form="ring"
          intensity={2.5}
          color="#FFF7EC"
          position={[0, 5.5, 0.8]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[6, 6, 1]}
        />

        {/* High-luminance overhead specular strip to spark gemstone facets */}
        <Lightformer
          form="rect"
          intensity={5.2}
          color="#FFFFFF"
          position={[0.8, 4.8, 2.6]}
          rotation={[Math.PI / 3, 0, -0.25]}
          scale={[4.8, 0.65, 1]}
        />

        {/* Dark studio contrast flags (black cards) for crisp silver & diamond facet definition */}
        <Lightformer
          form="rect"
          intensity={0.01}
          color="#090807"
          position={[-3.2, -0.4, 4.4]}
          rotation={[0, 0.45, 0]}
          scale={[2.6, 6.0, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.01}
          color="#090807"
          position={[3.4, -0.4, 4.2]}
          rotation={[0, -0.45, 0]}
          scale={[2.6, 6.0, 1]}
        />

        {/* Warm key vertical softbox */}
        <Lightformer
          form="rect"
          intensity={3.6}
          color="#FFF0DC"
          position={[-5.2, 2.2, 2.6]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[2.0, 6.8, 1]}
        />

        {/* Cool silver-blue fill softbox for crisp metallic contrast */}
        <Lightformer
          form="rect"
          intensity={2.3}
          color="#D8E6FF"
          position={[5.4, 1.8, 2.2]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[2.2, 6.2, 1]}
        />

        {/* Warm champagne rim strip behind the piece */}
        <Lightformer
          form="rect"
          intensity={3.4}
          color="#FFE8CE"
          position={[-2.6, 3.0, -5.2]}
          rotation={[0.25, 0.45, 0]}
          scale={[5.4, 1.1, 1]}
        />

        {/* Cool silver-blue rim accent opposite the warm rim */}
        <Lightformer
          form="rect"
          intensity={3.1}
          color="#DCE9FF"
          position={[3.0, -0.6, -5.0]}
          rotation={[-0.2, -0.5, 0]}
          scale={[4.6, 0.95, 1]}
        />

        {/* Subtle warm bounce floor so pavilion facets and undersides stay luminous */}
        <Lightformer
          form="ring"
          intensity={0.5}
          color="#C9B39E"
          position={[0, -4.8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[7, 7, 1]}
        />
      </Environment>

      {enableEffects && !isCompactViewport ? (
        <EffectComposer multisampling={STUDIO_BLOOM_CONFIG.multisampling}>
          <Bloom
            luminanceThreshold={STUDIO_BLOOM_CONFIG.luminanceThreshold}
            intensity={STUDIO_BLOOM_CONFIG.intensity}
            mipmapBlur={STUDIO_BLOOM_CONFIG.mipmapBlur}
          />
        </EffectComposer>
      ) : null}
    </>
  );
}
