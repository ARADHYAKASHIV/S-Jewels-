import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import * as THREE from 'three';

const mockUseGLTF = vi.hoisted(() => vi.fn());

vi.mock('@react-three/drei', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@react-three/drei')>();
  return {
    ...actual,
    useGLTF: mockUseGLTF,
  };
});

import { CATALOG_PIECES, type CatalogPiece } from '../src/data/catalog';
import {
  RingBraceletEarringModel,
  computeHaloHoopPavePlacements,
  computeLienBraceletLinkTransforms,
  computeSolenneHaloPlacements,
  computeVelaEternityStations,
  createComfortFitShankGeometry,
  type RingBraceletEarringVariant,
} from '../src/components/three/models/RingsBraceletsEarrings';
import { PieceRenderer } from '../src/components/three/PieceRenderer';

function assertValidBufferGeometry(
  geometry: THREE.BufferGeometry,
  minVertices = 12,
): void {
  expect(geometry).toBeInstanceOf(THREE.BufferGeometry);
  const pos = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');

  expect(pos).toBeDefined();
  expect(normal).toBeDefined();
  expect(pos.count).toBeGreaterThanOrEqual(minVertices);
  expect(normal.count).toBe(pos.count);

  const posArr = pos.array as Float32Array;
  const normArr = normal.array as Float32Array;
  for (let i = 0; i < posArr.length; i += 1) {
    expect(Number.isFinite(posArr[i])).toBe(true);
    expect(Number.isFinite(normArr[i])).toBe(true);
  }
}

describe('4 S JEWELL procedural ring, bracelet, and earring models (RingsBraceletsEarrings.tsx)', () => {
  it('createComfortFitShankGeometry builds a smooth upright XY comfort-fit band with outward normals', () => {
    const shank = createComfortFitShankGeometry(0.5, 0.575, 0.155, 64);
    assertValidBufferGeometry(shank, 400);

    shank.computeBoundingBox();
    const box = shank.boundingBox!;
    expect(Math.abs(box.min.x + box.max.x)).toBeLessThan(1e-3);
    expect(Math.abs(box.min.y + box.max.y)).toBeLessThan(1e-3);
    expect(box.max.z - box.min.z).toBeCloseTo(0.155, 2);

    // Check outer-wall triangles point radially outward in XY from the ring centerline
    const pos = shank.getAttribute('position');
    const idx = shank.getIndex()!;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const triNormal = new THREE.Vector3();
    let checkedOuter = 0;

    for (let t = 0; t < idx.count; t += 3) {
      a.fromBufferAttribute(pos, idx.getX(t));
      b.fromBufferAttribute(pos, idx.getX(t + 1));
      c.fromBufferAttribute(pos, idx.getX(t + 2));
      const centroid = a.clone().add(b).add(c).divideScalar(3);
      const radialXY = Math.hypot(centroid.x, centroid.y);
      if (radialXY > 0.55 && Math.abs(centroid.z) < 0.03) {
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        triNormal.crossVectors(ab, ac).normalize();
        const outwardDir = new THREE.Vector3(centroid.x, centroid.y, 0).normalize();
        expect(triNormal.dot(outwardDir)).toBeGreaterThan(0.2);
        checkedOuter += 1;
      }
    }
    expect(checkedOuter).toBeGreaterThan(10);
    shank.dispose();
  });

  it('computes exact stone and link counts for Solenne (12 halo), Vela (20 eternity), Lien (28 links), and Halo Hoops', () => {
    const solenneHalo = computeSolenneHaloPlacements();
    expect(solenneHalo).toHaveLength(12);

    const velaStations = computeVelaEternityStations();
    expect(velaStations).toHaveLength(20);

    const lienLinks = computeLienBraceletLinkTransforms();
    expect(lienLinks).toHaveLength(28);

    const hoopPave = computeHaloHoopPavePlacements();
    expect(hoopPave.length).toBeGreaterThanOrEqual(7);
  });

  it('orients all 28 Lien Tennis Bracelet links with a right-handed outward radial basis', () => {
    const links = computeLienBraceletLinkTransforms(28);
    expect(links).toHaveLength(28);

    const worldUp = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < links.length; i += 1) {
      const link = links[i];
      const pos = new THREE.Vector3(...link.position);
      const q = new THREE.Quaternion(...link.quaternion);

      const localX = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      const localY = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
      const localZ = new THREE.Vector3(0, 0, 1).applyQuaternion(q);

      // True outward ellipse normal & center-to-link radial direction in XZ
      const ellipseOutward = new THREE.Vector3(
        pos.x / (1.02 * 1.02),
        0,
        pos.z / (0.78 * 0.78),
      ).normalize();
      const radialDir = new THREE.Vector3(pos.x, 0, pos.z).normalize();

      expect(localY.dot(ellipseOutward)).toBeGreaterThan(0.99);
      expect(localY.dot(radialDir)).toBeGreaterThan(0.95);
      expect(localZ.dot(worldUp)).toBeGreaterThan(0.99);

      // Right-handed basis check: localX x localY === localZ (det = +1)
      const crossXY = new THREE.Vector3().crossVectors(localX, localY);
      expect(crossXY.dot(localZ)).toBeGreaterThan(0.99);

      // Forward tangent check: localX points toward the next link along the loop
      if (i < links.length - 1) {
        const nextPos = new THREE.Vector3(...links[i + 1].position);
        const chordDir = nextPos.sub(pos).normalize();
        expect(localX.dot(chordDir)).toBeGreaterThan(0.98);
      }
    }
  });

  it('renders all 4 ring/bracelet/earring variants and disposes memoized geometries cleanly on unmount', () => {
    const variants: RingBraceletEarringVariant[] = [
      'solenne_halo_ring',
      'vela_eternity_band',
      'lien_tennis_bracelet',
      'halo_hoop_earrings',
    ];
    const disposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');

    try {
      for (const variant of variants) {
        disposeSpy.mockClear();

        const { container, rerender, unmount } = render(
          React.createElement(RingBraceletEarringModel, {
            variant,
            finishId: '925_silver',
            stoneId: 'clear_diamond',
          }),
        );

        const meshes = container.querySelectorAll('mesh');
        expect(meshes.length).toBeGreaterThan(20);

        rerender(
          React.createElement(RingBraceletEarringModel, {
            variant,
            finishId: 'two_tone',
            stoneId: 'ruby',
          }),
        );

        unmount();
        expect(disposeSpy.mock.calls.length).toBeGreaterThan(3);
        cleanup();
      }
    } finally {
      disposeSpy.mockRestore();
    }
  });
});

describe('PieceRenderer routing & GLTF fallback (PieceRenderer.tsx)', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    mockUseGLTF.mockReset();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    cleanup();
  });

  it('routes all 10 CATALOG_PIECES to procedural 3D meshes', () => {
    expect(CATALOG_PIECES).toHaveLength(10);

    for (const piece of CATALOG_PIECES) {
      const { container, unmount } = render(
        React.createElement(PieceRenderer, {
          piece,
          finishId: piece.defaultFinish,
          stoneId: piece.defaultStone,
        }),
      );

      const proceduralRoot = container.querySelector(
        'group[name="procedural-piece-root"]',
      );
      expect(proceduralRoot).not.toBeNull();
      expect(container.querySelectorAll('mesh').length).toBeGreaterThan(20);
      expect(mockUseGLTF).not.toHaveBeenCalled();

      unmount();
      cleanup();
    }
  });

  it('falls back seamlessly to the procedural model if modelUrl .glb loading throws', () => {
    mockUseGLTF.mockImplementation(() => {
      throw new Error('404 Not Found: /models/missing-solenne.glb');
    });

    const ringWithBrokenModel: CatalogPiece = {
      ...CATALOG_PIECES.find((p) => p.geometryType === 'solenne_halo_ring')!,
      modelUrl: '/models/missing-solenne.glb',
    };

    const { container } = render(
      React.createElement(PieceRenderer, {
        piece: ringWithBrokenModel,
        finishId: 'gold_vermeil',
        stoneId: 'sapphire',
      }),
    );

    expect(mockUseGLTF).toHaveBeenCalledWith('/models/missing-solenne.glb');
    expect(
      container.querySelector('group[name="procedural-piece-root"]'),
    ).not.toBeNull();
    expect(
      container.querySelector('group[name="gltf-piece-root"]'),
    ).toBeNull();
    expect(container.querySelectorAll('mesh').length).toBeGreaterThan(20);
  });

  it('renders GLTF scene when modelUrl succeeds and resets ErrorBoundary when switching pieces', () => {
    const mockScene = new THREE.Group();
    const mockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshStandardMaterial(),
    );
    mockMesh.name = 'Primary_Silver_Mesh';
    mockScene.add(mockMesh);

    mockUseGLTF.mockImplementation((url: string) => {
      if (url === '/models/broken.glb') {
        throw new Error('Failed to load GLB');
      }
      return { scene: mockScene };
    });

    const basePiece = CATALOG_PIECES.find(
      (p) => p.geometryType === 'vela_eternity_band',
    )!;
    const brokenPiece: CatalogPiece = {
      ...basePiece,
      modelUrl: '/models/broken.glb',
    };
    const validPiece: CatalogPiece = {
      ...basePiece,
      modelUrl: '/models/valid-vela.glb',
    };

    const { container, rerender } = render(
      React.createElement(PieceRenderer, {
        piece: brokenPiece,
        finishId: '925_silver',
        stoneId: 'clear_diamond',
      }),
    );

    // First piece fails -> procedural fallback
    expect(
      container.querySelector('group[name="procedural-piece-root"]'),
    ).not.toBeNull();

    // Switching to valid modelUrl resets ErrorBoundary and renders GLTF
    rerender(
      React.createElement(PieceRenderer, {
        piece: validPiece,
        finishId: 'rose_vermeil',
        stoneId: 'emerald',
      }),
    );

    expect(
      container.querySelector('group[name="gltf-piece-root"]'),
    ).not.toBeNull();
    expect(container.querySelector('primitive')).not.toBeNull();

    mockMesh.geometry.dispose();
    (mockMesh.material as THREE.Material).dispose();
  });
});
