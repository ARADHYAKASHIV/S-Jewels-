import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import * as THREE from 'three';
import {
  computeBailPavePlacements,
  createHallmark925StrokeGeometries,
  createHallmarkPlaqueGeometry,
  createOvalChainLinkGeometry,
  createSculptedBailGeometry,
  createTaperedClawProngGeometry,
  createTaperedTubeGeometry,
} from '../src/components/three/models/shared';
import {
  PendantModel,
  createPureLoveHeartGeometry,
  type PendantVariant,
} from '../src/components/three/models/Pendants';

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

describe('luxury procedural hardware helpers (shared.tsx)', () => {
  it('createTaperedTubeGeometry builds closed and open tubes with outward normals', () => {
    const circleCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(0, -1, 0),
      ],
      true,
      'centripetal',
    );
    const closedTube = createTaperedTubeGeometry(
      circleCurve,
      40,
      12,
      (u) => 0.05 + 0.02 * Math.sin(u * Math.PI * 2),
      true,
      0.8,
    );
    assertValidBufferGeometry(closedTube, 100);

    const pos = closedTube.getAttribute('position');
    const idx = closedTube.getIndex()!;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const triNormal = new THREE.Vector3();

    const midTri = Math.floor(20) * 12 * 6;
    a.fromBufferAttribute(pos, idx.getX(midTri));
    b.fromBufferAttribute(pos, idx.getX(midTri + 1));
    c.fromBufferAttribute(pos, idx.getX(midTri + 2));
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    triNormal.crossVectors(ab, ac).normalize();

    const center = circleCurve.getPointAt(0.5);
    const centroid = a.clone().add(b).add(c).divideScalar(3).sub(center);
    expect(triNormal.dot(centroid)).toBeGreaterThan(0);

    const openCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.4, 0, 0),
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3(0.4, 0, 0),
    ]);
    const openTube = createTaperedTubeGeometry(
      openCurve,
      24,
      10,
      () => 0.03,
      false,
      1,
    );
    assertValidBufferGeometry(openTube, 100);

    closedTube.dispose();
    openTube.dispose();
  });

  it('SculptedBail respects width along X and seats pave3/pave5 stones proud of front +Z metal face', () => {
    for (const [variant, width, height, expectedCount] of [
      ['pave3', 0.105, 0.2, 3],
      ['pave5', 0.115, 0.24, 5],
    ] as const) {
      const bailGeo = createSculptedBailGeometry(variant, width, height);
      assertValidBufferGeometry(bailGeo, 100);
      bailGeo.computeBoundingBox();
      const box = bailGeo.boundingBox!;
      const actualWidth = box.max.x - box.min.x;
      expect(actualWidth).toBeCloseTo(width, 2);
      expect(box.max.x).toBeCloseTo(width * 0.5, 2);

      const pos = bailGeo.getAttribute('position');
      const placements = computeBailPavePlacements(variant, height);
      expect(placements).toHaveLength(expectedCount);

      for (const placement of placements) {
        const [, py, pz] = placement.position;
        const r = placement.radius ?? 0.018;
        // Measure max +Z of bail metal vertices near this stone's Y slice
        let frontMetalZ = -Infinity;
        for (let i = 0; i < pos.count; i += 1) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const vz = pos.getZ(i);
          if (Math.abs(vx) < 0.02 && Math.abs(vy - py) < 0.012 && vz > frontMetalZ) {
            frontMetalZ = vz;
          }
        }
        expect(frontMetalZ).toBeGreaterThan(0.04);
        // Stone girdle center & crown must sit cleanly proud of the front +Z bail metal surface
        expect(pz).toBeGreaterThan(frontMetalZ);
        expect(pz + r * 0.39).toBeGreaterThan(frontMetalZ + 0.005);
        // Micro-beads at +-r*0.96 stay comfortably inside the bail width
        expect(r * 1.25).toBeLessThan(width * 0.5);
      }

      bailGeo.dispose();
    }
  });

  it('createPureLoveHeartGeometry builds a symmetric closed heart contour with no chord asymmetry', () => {
    const heartGeo = createPureLoveHeartGeometry();
    assertValidBufferGeometry(heartGeo, 200);
    heartGeo.computeBoundingBox();
    const box = heartGeo.boundingBox!;
    expect(Math.abs(box.min.x + box.max.x)).toBeLessThan(1e-3);
    heartGeo.dispose();
  });

  it('createOvalChainLinkGeometry, createTaperedClawProngGeometry, and hallmark builders produce valid geometry', () => {
    const link = createOvalChainLinkGeometry();
    assertValidBufferGeometry(link, 100);

    const prong = createTaperedClawProngGeometry(0.18, 0.14, 0.016);
    assertValidBufferGeometry(prong, 60);

    const plaque = createHallmarkPlaqueGeometry();
    assertValidBufferGeometry(plaque, 30);

    const strokes = createHallmark925StrokeGeometries();
    expect(strokes).toHaveLength(3);
    for (const s of strokes) {
      assertValidBufferGeometry(s, 30);
      s.dispose();
    }

    link.dispose();
    prong.dispose();
    plaque.dispose();
  });
});

describe('6 S JEWELL procedural pendant models (Pendants.tsx)', () => {
  const variants: PendantVariant[] = [
    'celeste_halo',
    'celeste_spark',
    'celestial_bloom',
    'everlasting_love',
    'pure_love',
    'eternal_heart',
  ];

  it('renders all 6 pendant variants and disposes memoized geometries cleanly on unmount', () => {
    const disposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');

    try {
      for (const variant of variants) {
        disposeSpy.mockClear();

        const { container, rerender, unmount } = render(
          React.createElement(PendantModel, {
            variant,
            finishId: '925_silver',
            stoneId: 'clear_diamond',
          }),
        );

        const meshes = container.querySelectorAll('mesh');
        expect(meshes.length).toBeGreaterThan(25);

        rerender(
          React.createElement(PendantModel, {
            variant,
            finishId: 'two_tone',
            stoneId: 'emerald',
          }),
        );

        unmount();
        expect(disposeSpy.mock.calls.length).toBeGreaterThan(4);
        cleanup();
      }
    } finally {
      disposeSpy.mockRestore();
    }
  });
});
