import { describe, it, expect, vi } from 'vitest';
import { renderHook, cleanup } from '@testing-library/react';
import * as THREE from 'three';
import { FINISHES, STONES, type FinishId, type StoneId } from '../src/data/catalog';
import {
  createBrilliantCutGeometry,
  createCushionCutGeometry,
} from '../src/components/three/geometries/gems';
import {
  resolveFinishMaterialConfig,
  resolveStoneMaterialConfig,
  useJewelryMaterials,
} from '../src/components/three/materials';
import {
  STUDIO_BLOOM_CONFIG,
  STUDIO_DPR,
  STUDIO_GL_CONFIG,
  StudioRig,
} from '../src/components/three/StudioRig';

function assertValidFacetedGeometry(geometry: THREE.BufferGeometry): void {
  expect(geometry).toBeInstanceOf(THREE.BufferGeometry);

  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');

  expect(position).toBeDefined();
  expect(normal).toBeDefined();
  expect(position.itemSize).toBe(3);
  expect(normal.itemSize).toBe(3);
  expect(position.count).toBeGreaterThan(60);
  expect(normal.count).toBe(position.count);
  expect(position.count % 3).toBe(0);

  const posArray = position.array as Float32Array;
  const normArray = normal.array as Float32Array;

  for (let i = 0; i < posArray.length; i += 1) {
    expect(Number.isFinite(posArray[i])).toBe(true);
    expect(Number.isFinite(normArray[i])).toBe(true);
  }

  // Verify every triangle has a unit-length outward-facing normal relative to the gem center
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const centroid = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();
  const storedNormal = new THREE.Vector3();
  const directedEdges = new Map<string, number>();

  const keyFor = (v: THREE.Vector3): string =>
    `${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;

  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);

    centroid.copy(a).add(b).add(c).divideScalar(3);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    faceNormal.crossVectors(ab, ac);

    expect(faceNormal.length()).toBeGreaterThan(1e-7);
    faceNormal.normalize();

    expect(faceNormal.dot(centroid)).toBeGreaterThan(0);

    const ka = keyFor(a);
    const kb = keyFor(b);
    const kc = keyFor(c);
    for (const [u, v] of [
      [ka, kb],
      [kb, kc],
      [kc, ka],
    ]) {
      const edgeKey = `${u}->${v}`;
      directedEdges.set(edgeKey, (directedEdges.get(edgeKey) ?? 0) + 1);
    }

    for (let k = 0; k < 3; k += 1) {
      storedNormal.fromBufferAttribute(normal, i + k);
      expect(storedNormal.length()).toBeCloseTo(1, 4);
      expect(storedNormal.dot(faceNormal)).toBeGreaterThan(0.99);
    }
  }

  // Every directed edge must appear once and have an exact opposite twin (watertight manifold)
  for (const [edgeKey, count] of directedEdges.entries()) {
    expect(count).toBe(1);
    const [u, v] = edgeKey.split('->');
    expect(directedEdges.get(`${v}->${u}`)).toBe(1);
  }

  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  expect(box.min.x).toBeCloseTo(-box.max.x, 4);
  expect(box.min.z).toBeCloseTo(-box.max.z, 4);
  expect(box.min.y).toBeCloseTo(-box.max.y, 4);
}

describe('faceted gemstone geometries', () => {
  it('createBrilliantCutGeometry builds a multi-tier faceted gem with outward normals and count > 60', () => {
    const defaultGem = createBrilliantCutGeometry();
    assertValidFacetedGeometry(defaultGem);

    defaultGem.computeBoundingBox();
    const box = defaultGem.boundingBox!;
    const width = box.max.x - box.min.x;
    const height = box.max.y - box.min.y;
    expect(width).toBeCloseTo(0.44, 2);
    expect(height).toBeCloseTo(0.18, 2);

    const customGem = createBrilliantCutGeometry(0.5, 0.36);
    assertValidFacetedGeometry(customGem);
    customGem.computeBoundingBox();
    expect(customGem.boundingBox!.max.x - customGem.boundingBox!.min.x).toBeCloseTo(1.0, 2);
    expect(customGem.boundingBox!.max.y - customGem.boundingBox!.min.y).toBeCloseTo(0.36, 2);

    defaultGem.dispose();
    customGem.dispose();
  });

  it('createCushionCutGeometry builds a multi-tier cushion gem with outward normals and count > 60', () => {
    const defaultCushion = createCushionCutGeometry();
    assertValidFacetedGeometry(defaultCushion);

    defaultCushion.computeBoundingBox();
    const box = defaultCushion.boundingBox!;
    expect(box.max.x - box.min.x).toBeCloseTo(0.28, 2);
    expect(box.max.z - box.min.z).toBeCloseTo(0.28, 2);
    expect(box.max.y - box.min.y).toBeCloseTo(0.2, 2);

    const customCushion = createCushionCutGeometry(0.6, 0.42);
    assertValidFacetedGeometry(customCushion);
    customCushion.computeBoundingBox();
    expect(customCushion.boundingBox!.max.x - customCushion.boundingBox!.min.x).toBeCloseTo(0.6, 2);
    expect(customCushion.boundingBox!.max.y - customCushion.boundingBox!.min.y).toBeCloseTo(0.42, 2);

    defaultCushion.dispose();
    customCushion.dispose();
  });
});

describe('PBR finish & refractive gemstone material configs', () => {
  it('resolves every FinishId cleanly with high metalness and calibrated roughness', () => {
    for (const finish of FINISHES) {
      const config = resolveFinishMaterialConfig(finish.id);
      expect(config.id).toBe(finish.id);
      expect(config.metalness).toBe(1);
      expect(config.roughness).toBeGreaterThanOrEqual(0.12);
      expect(config.roughness).toBeLessThanOrEqual(0.2);
      expect(config.accentRoughness).toBeGreaterThanOrEqual(0.12);
      expect(config.accentRoughness).toBeLessThanOrEqual(0.2);
      expect(config.clearcoat).toBeGreaterThan(0);
      expect(config.envMapIntensity).toBeGreaterThan(1);
      expect(config.primaryColor).toMatch(/^#[0-9A-F]{6}$/i);
      expect(config.accentColor).toMatch(/^#[0-9A-F]{6}$/i);

      if (finish.id === 'two_tone') {
        expect(config.isTwoTone).toBe(true);
        expect(config.primaryColor).not.toBe(config.accentColor);
      } else {
        expect(config.isTwoTone).toBe(false);
        expect(config.primaryColor).toBe(config.accentColor);
      }
    }
  });

  it('resolves every StoneId cleanly with physically plausible refraction settings', () => {
    for (const stone of STONES) {
      const config = resolveStoneMaterialConfig(stone.id);
      expect(config.id).toBe(stone.id);
      expect(config.color).toMatch(/^#[0-9A-F]{6}$/i);
      expect(config.attenuationColor).toMatch(/^#[0-9A-F]{6}$/i);
      expect(config.ior).toBeGreaterThanOrEqual(1.5);
      expect(config.transmission).toBeGreaterThan(0.7);
      expect(config.transmission).toBeLessThanOrEqual(1);
      expect(config.roughness).toBeLessThan(0.1);
      expect(config.dispersion).toBeGreaterThan(0);
      expect(config.aberrationStrength).toBeGreaterThan(0);
      expect(config.envMapIntensity).toBeGreaterThan(1.5);
    }
  });
});

describe('StudioRig constants', () => {
  it('exposes DPR [1, 2], ACESFilmic GL config, and specular-only Bloom configuration', () => {
    expect(STUDIO_DPR).toEqual([1, 2]);
    expect(STUDIO_GL_CONFIG.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    expect(STUDIO_GL_CONFIG.antialias).toBe(true);
    expect(STUDIO_GL_CONFIG.powerPreference).toBe('high-performance');
    expect(STUDIO_BLOOM_CONFIG.luminanceThreshold).toBeGreaterThanOrEqual(1.05);
    expect(STUDIO_BLOOM_CONFIG).toEqual({
      luminanceThreshold: 1.05,
      intensity: 0.45,
      mipmapBlur: true,
      multisampling: 4,
    });
    expect(typeof StudioRig).toBe('function');
  });
});

describe('useJewelryMaterials hook', () => {
  it('creates and updates PBR metal and refractive gemstone material instances cleanly', () => {
    const { result, rerender, unmount } = renderHook(
      ({ finishId, stoneId }: { finishId: FinishId; stoneId: StoneId }) =>
        useJewelryMaterials(finishId, stoneId),
      {
        initialProps: {
          finishId: '925_silver' as FinishId,
          stoneId: 'clear_diamond' as StoneId,
        },
      },
    );

    const initialPrimary = result.current.primaryMetal;
    const initialAccent = result.current.accentMetal;
    const initialCenterStone = result.current.centerStone;
    const initialAccentStones = result.current.accentStones;

    expect(initialPrimary).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(initialAccent).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(initialCenterStone).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(initialAccentStones).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(initialPrimary.color.getHexString()).toBe(
      initialAccent.color.getHexString(),
    );
    expect(initialCenterStone.flatShading).toBe(true);

    rerender({ finishId: 'two_tone', stoneId: 'emerald' });

    expect(result.current.primaryMetal).toBe(initialPrimary);
    expect(result.current.accentMetal).toBe(initialAccent);
    expect(result.current.primaryMetal.color.getHexString()).not.toBe(
      result.current.accentMetal.color.getHexString(),
    );
    expect(result.current.centerStone.color.getHexString()).toBe('1f9d68');
    expect(result.current.accentStones.color.getHexString()).toBe('1f9d68');

    const primaryDisposeSpy = vi.spyOn(initialPrimary, 'dispose');
    const accentDisposeSpy = vi.spyOn(initialAccent, 'dispose');
    const centerStoneDisposeSpy = vi.spyOn(initialCenterStone, 'dispose');
    const accentStonesDisposeSpy = vi.spyOn(initialAccentStones, 'dispose');

    unmount();
    cleanup();

    expect(primaryDisposeSpy).toHaveBeenCalledTimes(1);
    expect(accentDisposeSpy).toHaveBeenCalledTimes(1);
    expect(centerStoneDisposeSpy).toHaveBeenCalledTimes(1);
    expect(accentStonesDisposeSpy).toHaveBeenCalledTimes(1);
  });
});
