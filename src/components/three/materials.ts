'use client';

import React, { useEffect, useMemo } from 'react';
import { MeshRefractionMaterial } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FINISH_BY_ID,
  FinishId,
  STONE_BY_ID,
  StoneId,
} from '../../data/catalog';

export interface FinishMaterialConfig {
  id: FinishId;
  primaryColor: string;
  accentColor: string;
  metalness: number;
  roughness: number;
  accentRoughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
  isTwoTone: boolean;
}

export interface StoneMaterialConfig {
  id: StoneId;
  color: string;
  attenuationColor: string;
  emissive: string;
  emissiveIntensity: number;
  ior: number;
  refractionIor: number;
  transmission: number;
  thickness: number;
  attenuationDistance: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
  specularIntensity: number;
  dispersion: number;
  iridescence: number;
  bounces: number;
  fresnel: number;
  aberrationStrength: number;
}

export interface JewelryMaterials {
  primaryMetal: THREE.MeshPhysicalMaterial;
  accentMetal: THREE.MeshPhysicalMaterial;
  centerStone: THREE.MeshPhysicalMaterial;
  accentStones: THREE.MeshPhysicalMaterial;
  finishConfig: FinishMaterialConfig;
  stoneConfig: StoneMaterialConfig;
}

const FINISH_CONFIGS: Record<FinishId, FinishMaterialConfig> = {
  '925_silver': {
    id: '925_silver',
    primaryColor: FINISH_BY_ID['925_silver'].swatchHex,
    accentColor: FINISH_BY_ID['925_silver'].swatchHex,
    metalness: 1.0,
    roughness: 0.14,
    accentRoughness: 0.14,
    clearcoat: 0.35,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
    isTwoTone: false,
  },
  gold_vermeil: {
    id: 'gold_vermeil',
    primaryColor: FINISH_BY_ID.gold_vermeil.swatchHex,
    accentColor: FINISH_BY_ID.gold_vermeil.swatchHex,
    metalness: 1.0,
    roughness: 0.16,
    accentRoughness: 0.16,
    clearcoat: 0.3,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.42,
    isTwoTone: false,
  },
  rose_vermeil: {
    id: 'rose_vermeil',
    primaryColor: FINISH_BY_ID.rose_vermeil.swatchHex,
    accentColor: FINISH_BY_ID.rose_vermeil.swatchHex,
    metalness: 1.0,
    roughness: 0.17,
    accentRoughness: 0.17,
    clearcoat: 0.3,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.38,
    isTwoTone: false,
  },
  two_tone: {
    id: 'two_tone',
    primaryColor: FINISH_BY_ID.two_tone.swatchHex,
    accentColor: FINISH_BY_ID.two_tone.accentHex ?? '#E3BE6B',
    metalness: 1.0,
    roughness: 0.14,
    accentRoughness: 0.16,
    clearcoat: 0.35,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.45,
    isTwoTone: true,
  },
};

const STONE_CONFIGS: Record<StoneId, StoneMaterialConfig> = {
  clear_diamond: {
    id: 'clear_diamond',
    color: STONE_BY_ID.clear_diamond.swatchHex,
    attenuationColor: '#ECF2FF',
    emissive: '#FFFFFF',
    emissiveIntensity: 0.05,
    ior: 2.33,
    refractionIor: 2.417,
    transmission: 0.94,
    thickness: 0.45,
    attenuationDistance: 0.9,
    roughness: 0.02,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.4,
    specularIntensity: 1.0,
    dispersion: 0.85,
    iridescence: 0.22,
    bounces: 4,
    fresnel: 0.15,
    aberrationStrength: 0.025,
  },
  pink_tourmaline: {
    id: 'pink_tourmaline',
    color: STONE_BY_ID.pink_tourmaline.swatchHex,
    attenuationColor: '#C93870',
    emissive: '#8F1F4A',
    emissiveIntensity: 0.05,
    ior: 1.624,
    refractionIor: 1.624,
    transmission: 0.86,
    thickness: 0.45,
    attenuationDistance: 0.4,
    roughness: 0.035,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.1,
    specularIntensity: 1.0,
    dispersion: 0.45,
    iridescence: 0.14,
    bounces: 3,
    fresnel: 0.12,
    aberrationStrength: 0.015,
  },
  aquamarine: {
    id: 'aquamarine',
    color: STONE_BY_ID.aquamarine.swatchHex,
    attenuationColor: '#4AB7CF',
    emissive: '#2A7A8F',
    emissiveIntensity: 0.05,
    ior: 1.577,
    refractionIor: 1.577,
    transmission: 0.9,
    thickness: 0.45,
    attenuationDistance: 0.48,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 2.15,
    specularIntensity: 1.0,
    dispersion: 0.42,
    iridescence: 0.15,
    bounces: 3,
    fresnel: 0.12,
    aberrationStrength: 0.014,
  },
  emerald: {
    id: 'emerald',
    color: STONE_BY_ID.emerald.swatchHex,
    attenuationColor: '#0E6E46',
    emissive: '#0A4A2E',
    emissiveIntensity: 0.06,
    ior: 1.58,
    refractionIor: 1.58,
    transmission: 0.8,
    thickness: 0.5,
    attenuationDistance: 0.34,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.0,
    specularIntensity: 1.0,
    dispersion: 0.38,
    iridescence: 0.12,
    bounces: 3,
    fresnel: 0.12,
    aberrationStrength: 0.014,
  },
  ruby: {
    id: 'ruby',
    color: STONE_BY_ID.ruby.swatchHex,
    attenuationColor: '#8C0D2C',
    emissive: '#6A0B22',
    emissiveIntensity: 0.06,
    ior: 1.77,
    refractionIor: 1.77,
    transmission: 0.82,
    thickness: 0.48,
    attenuationDistance: 0.34,
    roughness: 0.035,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.2,
    specularIntensity: 1.0,
    dispersion: 0.55,
    iridescence: 0.14,
    bounces: 3,
    fresnel: 0.13,
    aberrationStrength: 0.018,
  },
  sapphire: {
    id: 'sapphire',
    color: STONE_BY_ID.sapphire.swatchHex,
    attenuationColor: '#16388F',
    emissive: '#122B6E',
    emissiveIntensity: 0.06,
    ior: 1.77,
    refractionIor: 1.77,
    transmission: 0.84,
    thickness: 0.48,
    attenuationDistance: 0.36,
    roughness: 0.035,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.2,
    specularIntensity: 1.0,
    dispersion: 0.55,
    iridescence: 0.14,
    bounces: 3,
    fresnel: 0.13,
    aberrationStrength: 0.018,
  },
  champagne_citrine: {
    id: 'champagne_citrine',
    color: STONE_BY_ID.champagne_citrine.swatchHex,
    attenuationColor: '#BD8128',
    emissive: '#7A5114',
    emissiveIntensity: 0.05,
    ior: 1.544,
    refractionIor: 1.544,
    transmission: 0.88,
    thickness: 0.45,
    attenuationDistance: 0.44,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 2.15,
    specularIntensity: 1.0,
    dispersion: 0.46,
    iridescence: 0.14,
    bounces: 3,
    fresnel: 0.12,
    aberrationStrength: 0.015,
  },
};

export function resolveFinishMaterialConfig(
  finishId: FinishId,
): FinishMaterialConfig {
  return FINISH_CONFIGS[finishId] ?? FINISH_CONFIGS['925_silver'];
}

export function resolveStoneMaterialConfig(
  stoneId: StoneId,
): StoneMaterialConfig {
  return STONE_CONFIGS[stoneId] ?? STONE_CONFIGS.clear_diamond;
}

function applyMetalConfig(
  material: THREE.MeshPhysicalMaterial,
  colorHex: string,
  roughness: number,
  config: FinishMaterialConfig,
): void {
  material.color.set(colorHex);
  material.metalness = config.metalness;
  material.roughness = roughness;
  material.clearcoat = config.clearcoat;
  material.clearcoatRoughness = config.clearcoatRoughness;
  material.envMapIntensity = config.envMapIntensity;
  material.reflectivity = 1.0;
}

function applyStoneConfig(
  material: THREE.MeshPhysicalMaterial,
  config: StoneMaterialConfig,
  isAccent: boolean,
): void {
  material.color.set(config.color);
  material.attenuationColor.set(config.attenuationColor);
  material.emissive.set(config.emissive);
  material.emissiveIntensity = isAccent
    ? config.emissiveIntensity + 0.03
    : config.emissiveIntensity;
  material.ior = config.ior;
  material.transmission = isAccent
    ? Math.max(0.74, config.transmission - 0.06)
    : config.transmission;
  material.thickness = isAccent ? 0.18 : config.thickness;
  material.attenuationDistance = config.attenuationDistance;
  material.roughness = config.roughness;
  material.metalness = config.metalness;
  material.clearcoat = config.clearcoat;
  material.clearcoatRoughness = config.clearcoatRoughness;
  material.envMapIntensity = isAccent
    ? config.envMapIntensity + 0.25
    : config.envMapIntensity;
  material.specularIntensity = config.specularIntensity;
  material.specularColor.set('#FFFFFF');
  material.dispersion = config.dispersion;
  material.iridescence = config.iridescence;
  material.flatShading = true;
  material.toneMapped = false;
}

/**
 * Allocates and maintains memoized PBR metal and faceted gemstone materials
 * corresponding to the active FinishId and StoneId.
 */
export function useJewelryMaterials(
  finishId: FinishId,
  stoneId: StoneId,
): JewelryMaterials {
  const finishConfig = resolveFinishMaterialConfig(finishId);
  const stoneConfig = resolveStoneMaterialConfig(stoneId);

  const materials = useMemo(() => {
    const primaryMetal = new THREE.MeshPhysicalMaterial();
    const accentMetal = new THREE.MeshPhysicalMaterial();
    const centerStone = new THREE.MeshPhysicalMaterial();
    const accentStones = new THREE.MeshPhysicalMaterial();

    return {
      primaryMetal,
      accentMetal,
      centerStone,
      accentStones,
    };
  }, []);

  applyMetalConfig(
    materials.primaryMetal,
    finishConfig.primaryColor,
    finishConfig.roughness,
    finishConfig,
  );
  applyMetalConfig(
    materials.accentMetal,
    finishConfig.accentColor,
    finishConfig.accentRoughness,
    finishConfig,
  );
  applyStoneConfig(materials.centerStone, stoneConfig, false);
  applyStoneConfig(materials.accentStones, stoneConfig, true);

  useEffect(() => {
    materials.primaryMetal.needsUpdate = true;
    materials.accentMetal.needsUpdate = true;
    materials.centerStone.needsUpdate = true;
    materials.accentStones.needsUpdate = true;
  }, [materials, finishId, stoneId]);

  useEffect(() => {
    return () => {
      materials.primaryMetal.dispose();
      materials.accentMetal.dispose();
      materials.centerStone.dispose();
      materials.accentStones.dispose();
    };
  }, [materials]);

  return {
    ...materials,
    finishConfig,
    stoneConfig,
  };
}

/**
 * Optional declarative center-stone shader that upgrades to drei's ray-traced
 * MeshRefractionMaterial once the procedural PMREM environment texture is mounted,
 * and renders a calibrated MeshPhysicalMaterial beforehand.
 */
export function GemstoneMaterial({
  stoneId,
}: {
  stoneId: StoneId;
}): React.JSX.Element {
  const envMap = useThree((state) => state.scene.environment);
  const config = resolveStoneMaterialConfig(stoneId);

  if (envMap && envMap.image) {
    return React.createElement(MeshRefractionMaterial, {
      envMap,
      bounces: config.bounces,
      ior: config.refractionIor,
      fresnel: config.fresnel,
      aberrationStrength: config.aberrationStrength,
      color: config.color,
      toneMapped: false,
    });
  }

  return React.createElement('meshPhysicalMaterial', {
    color: config.color,
    attenuationColor: config.attenuationColor,
    attenuationDistance: config.attenuationDistance,
    emissive: config.emissive,
    emissiveIntensity: config.emissiveIntensity,
    ior: config.ior,
    transmission: config.transmission,
    thickness: config.thickness,
    roughness: config.roughness,
    metalness: config.metalness,
    clearcoat: config.clearcoat,
    clearcoatRoughness: config.clearcoatRoughness,
    envMapIntensity: config.envMapIntensity,
    specularIntensity: config.specularIntensity,
    dispersion: config.dispersion,
    iridescence: config.iridescence,
    flatShading: true,
    toneMapped: false,
  });
}
