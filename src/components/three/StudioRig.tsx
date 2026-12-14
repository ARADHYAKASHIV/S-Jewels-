'use client';

import React, { useEffect } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useTheme } from '../ThemeProvider';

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
  const { gl, setDpr } = useThree();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  useEffect(() => {
    gl.toneMapping = STUDIO_GL_CONFIG.toneMapping;
    gl.toneMappingExposure = isLight ? 0.96 : 1.08;
    setDpr(STUDIO_DPR);
  }, [gl, setDpr, isLight]);

  return (
    <>
      <ambientLight
        intensity={isLight ? 0.18 : 0.24}
        color={isLight ? '#F2ECE4' : '#F7F3EE'}
      />
      <directionalLight
        position={[3.5, 5.2, 4.0]}
        intensity={isLight ? 1.55 : 1.35}
        color="#FFF7EE"
      />
      <directionalLight
        position={[-4.0, 2.5, -2.5]}
        intensity={isLight ? 0.85 : 0.65}
        color="#D6E4FF"
      />
      <pointLight
        position={[0.6, 2.4, 3.2]}
        intensity={isLight ? 1.25 : 1.1}
        distance={12}
        decay={2}
        color="#FFFFFF"
      />

      <Environment resolution={environmentResolution} frames={1}>
        <color attach="background" args={['#0B0A09']} />

        {/* Overhead studio ring softbox for circular bezel & crown table reflections */}
        <Lightformer
          form="ring"
          intensity={2.4}
          color="#FFF7EC"
          position={[0, 5.5, 0.8]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[6, 6, 1]}
        />

        {/* High-luminance overhead specular strip to spark gemstone facets */}
        <Lightformer
          form="rect"
          intensity={4.4}
          color="#FFFFFF"
          position={[0.8, 4.8, 2.6]}
          rotation={[Math.PI / 3, 0, -0.25]}
          scale={[4.5, 0.85, 1]}
        />

        {/* Dark studio contrast flags (black cards) for crisp silver & diamond facet definition */}
        <Lightformer
          form="rect"
          intensity={0.04}
          color="#090807"
          position={[-3.2, -0.4, 4.4]}
          rotation={[0, 0.45, 0]}
          scale={[2.2, 5.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.04}
          color="#090807"
          position={[3.4, -0.4, 4.2]}
          rotation={[0, -0.45, 0]}
          scale={[2.2, 5.5, 1]}
        />

        {/* Warm key vertical softbox */}
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#FFF0DC"
          position={[-5.2, 2.2, 2.6]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[2.2, 6.5, 1]}
        />

        {/* Cool silver-blue fill softbox for crisp metallic contrast */}
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#D8E6FF"
          position={[5.4, 1.8, 2.2]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[2.4, 6.2, 1]}
        />

        {/* Warm champagne rim strip behind the piece */}
        <Lightformer
          form="rect"
          intensity={2.8}
          color="#FFE8CE"
          position={[-2.6, 3.0, -5.2]}
          rotation={[0.25, 0.45, 0]}
          scale={[5.2, 1.4, 1]}
        />

        {/* Cool rim accent opposite the warm rim */}
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#E4EDFF"
          position={[3.0, -0.8, -5.0]}
          rotation={[-0.2, -0.5, 0]}
          scale={[4.2, 1.2, 1]}
        />

        {/* Subtle warm bounce floor so pavilion facets and undersides stay luminous */}
        <Lightformer
          form="ring"
          intensity={0.65}
          color="#C9B39E"
          position={[0, -4.8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[7, 7, 1]}
        />
      </Environment>

      {isLight ? (
        <ContactShadows
          position={[0, -0.95, 0]}
          opacity={0.26}
          scale={4.5}
          blur={2.4}
          far={2.5}
          resolution={256}
          color="#2C2826"
        />
      ) : null}

      {enableEffects ? (
        <EffectComposer multisampling={STUDIO_BLOOM_CONFIG.multisampling}>
          <Bloom
            luminanceThreshold={
              isLight ? 1.22 : STUDIO_BLOOM_CONFIG.luminanceThreshold
            }
            intensity={isLight ? 0.26 : STUDIO_BLOOM_CONFIG.intensity}
            mipmapBlur={STUDIO_BLOOM_CONFIG.mipmapBlur}
          />
        </EffectComposer>
      ) : null}
    </>
  );
}
