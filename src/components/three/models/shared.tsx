'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  createBrilliantCutGeometry,
  createCushionCutGeometry,
} from '../geometries/gems';

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Memoizes a Three.js BufferGeometry and disposes it automatically on unmount or dependency change.
 */
export function useDisposableGeometry<T extends THREE.BufferGeometry>(
  factory: () => T,
  deps: React.DependencyList,
): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometry = useMemo(factory, deps);
  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);
  return geometry;
}

/**
 * Memoizes an array of Three.js BufferGeometries and disposes all of them on unmount or dependency change.
 */
export function useDisposableGeometries<T extends THREE.BufferGeometry>(
  factory: () => T[],
  deps: React.DependencyList,
): T[] {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometries = useMemo(factory, deps);
  useEffect(() => {
    return () => {
      for (const geo of geometries) {
        geo.dispose();
      }
    };
  }, [geometries]);
  return geometries;
}

/**
 * Sweeps a closed or open 3D curve with a variable radius function and optional elliptical
 * flattening (ovalRatio < 1) or widening (ovalRatio > 1) along the Frenet binormal.
 */
export function createTaperedTubeGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  radialSegments: number,
  radiusFn: (u: number) => number,
  closed = false,
  ovalRatio: number | ((u: number) => number) = 1,
  referenceBinormalAxis?: THREE.Vector3,
): THREE.BufferGeometry {
  const safeTubular = Math.max(8, Math.floor(tubularSegments));
  const safeRadial = Math.max(6, Math.floor(radialSegments));
  const frames = curve.computeFrenetFrames(safeTubular, closed);

  if (referenceBinormalAxis) {
    const refAxis = referenceBinormalAxis.clone().normalize();
    for (let i = 0; i <= safeTubular; i += 1) {
      const t = frames.tangents[i];
      const b = refAxis
        .clone()
        .addScaledVector(t, -refAxis.dot(t));
      if (b.lengthSq() > 1e-8) {
        b.normalize();
        frames.binormals[i].copy(b);
        frames.normals[i].crossVectors(b, t).normalize();
      }
    }
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringStride = safeRadial + 1;

  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= safeTubular; i += 1) {
    const u = i / safeTubular;
    curve.getPointAt(u, point);
    normal.copy(frames.normals[i]);
    binormal.copy(frames.binormals[i]);

    const r = Math.max(0.0005, radiusFn(u));
    const ratio = typeof ovalRatio === 'function' ? ovalRatio(u) : ovalRatio;
    const rN = r;
    const rB = Math.max(0.0005, r * ratio);

    for (let j = 0; j <= safeRadial; j += 1) {
      const v = j / safeRadial;
      const theta = v * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      vertex
        .copy(point)
        .addScaledVector(normal, rN * cos)
        .addScaledVector(binormal, rB * sin);

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < safeTubular; i += 1) {
    for (let j = 0; j < safeRadial; j += 1) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);

      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }

  if (!closed) {
    // Domed start cap
    const startPoint = curve.getPointAt(0);
    const startTangent = frames.tangents[0];
    const startRadius = Math.max(0.0005, radiusFn(0));
    const startCapIdx = positions.length / 3;
    const startCapPos = startPoint
      .clone()
      .addScaledVector(startTangent, -startRadius * 0.45);
    positions.push(startCapPos.x, startCapPos.y, startCapPos.z);
    uvs.push(0, 0.5);
    for (let j = 0; j < safeRadial; j += 1) {
      indices.push(startCapIdx, j + 1, j);
    }

    // Domed end cap
    const endPoint = curve.getPointAt(1);
    const endTangent = frames.tangents[safeTubular];
    const endRadius = Math.max(0.0005, radiusFn(1));
    const endCapIdx = positions.length / 3;
    const endCapPos = endPoint
      .clone()
      .addScaledVector(endTangent, endRadius * 0.45);
    positions.push(endCapPos.x, endCapPos.y, endCapPos.z);
    uvs.push(1, 0.5);
    const lastRingOffset = safeTubular * ringStride;
    for (let j = 0; j < safeRadial; j += 1) {
      indices.push(endCapIdx, lastRingOffset + j, lastRingOffset + j + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  // Verify local outward normal orientation on a small sample ring
  const sampleRingCenter = curve.getPointAt(0.5);
  const posAttr = geometry.getAttribute('position');
  const idxAttr = geometry.getIndex()!;
  const midTriStart = Math.floor(safeTubular / 2) * safeRadial * 6;
  if (midTriStart + 2 < idxAttr.count) {
    const i0 = idxAttr.getX(midTriStart);
    const i1 = idxAttr.getX(midTriStart + 1);
    const i2 = idxAttr.getX(midTriStart + 2);
    const va = new THREE.Vector3().fromBufferAttribute(posAttr, i0);
    const vb = new THREE.Vector3().fromBufferAttribute(posAttr, i1);
    const vc = new THREE.Vector3().fromBufferAttribute(posAttr, i2);
    const triNormal = new THREE.Vector3()
      .subVectors(vb, va)
      .cross(new THREE.Vector3().subVectors(vc, va));
    const radialOut = va
      .clone()
      .add(vb)
      .add(vc)
      .divideScalar(3)
      .sub(sampleRingCenter);
    if (triNormal.dot(radialOut) < 0) {
      const arr = idxAttr.array as Uint16Array | Uint32Array;
      for (let t = 0; t < arr.length; t += 3) {
        const tmp = arr[t + 1];
        arr[t + 1] = arr[t + 2];
        arr[t + 2] = tmp;
      }
      idxAttr.needsUpdate = true;
    }
  }

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

/**
 * Creates a single elliptical cable-chain link geometry oriented along the local X axis.
 */
export function createOvalChainLinkGeometry(
  linkLength = 0.068,
  linkWidth = 0.038,
  wireRadius = 0.009,
): THREE.BufferGeometry {
  const halfLen = linkLength * 0.5;
  const halfWidth = linkWidth * 0.5;
  const controlCount = 16;
  const points: THREE.Vector3[] = [];
  const exponent = 2.45;

  for (let i = 0; i < controlCount; i += 1) {
    const theta = (i / controlCount) * Math.PI * 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const denom = Math.pow(
      Math.pow(Math.abs(cos), exponent) + Math.pow(Math.abs(sin), exponent),
      1 / exponent,
    );
    points.push(
      new THREE.Vector3((halfLen * cos) / denom, (halfWidth * sin) / denom, 0),
    );
  }

  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  const geometry = new THREE.TubeGeometry(curve, 36, wireRadius, 12, true);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Creates a single tapered eagle-claw prong geometry curving smoothly from the lower collet
 * past the gemstone girdle and gripping onto the crown shoulder.
 */
export function createTaperedClawProngGeometry(
  gemRadius: number,
  gemHeight: number,
  prongRadius: number,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(gemRadius * 0.56, -gemHeight * 0.35, 0),
      new THREE.Vector3(gemRadius * 0.94, -gemHeight * 0.07, 0),
      new THREE.Vector3(gemRadius * 1.015, gemHeight * 0.04, 0),
      new THREE.Vector3(gemRadius * 0.92, gemHeight * 0.2, 0),
      new THREE.Vector3(gemRadius * 0.75, gemHeight * 0.315, 0),
    ],
    false,
    'centripetal',
  );

  return createTaperedTubeGeometry(
    curve,
    22,
    12,
    (u) => {
      if (u > 0.78) {
        const tipT = (u - 0.78) / 0.22;
        return prongRadius * (0.92 - 0.44 * tipT);
      }
      return prongRadius * (1.14 - 0.22 * (u / 0.78));
    },
    false,
    0.85,
  );
}

/**
 * Builds a beveled stadium/oval hallmark plaque geometry centered at (0, 0, 0).
 */
export function createHallmarkPlaqueGeometry(
  width = 0.14,
  height = 0.06,
  depth = 0.012,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(hh, hw * 0.45);
  const straight = hw - r;

  const shape = new THREE.Shape();
  shape.moveTo(-straight, -hh);
  shape.lineTo(straight, -hh);
  shape.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-straight, hh);
  shape.absarc(-straight, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 24,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 4,
  });
  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds raised 3D stroke geometry for the iconic "925" sterling silver hallmark
 * with closed domed ends for crisp macro-zoom legibility.
 */
export function createHallmark925StrokeGeometries(): THREE.BufferGeometry[] {
  const strokeRadius = 0.0035;

  const nineCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.024, 0.006, 0),
      new THREE.Vector3(-0.028, 0.014, 0),
      new THREE.Vector3(-0.036, 0.014, 0),
      new THREE.Vector3(-0.04, 0.006, 0),
      new THREE.Vector3(-0.033, -0.001, 0),
      new THREE.Vector3(-0.024, 0.004, 0),
      new THREE.Vector3(-0.025, -0.012, 0),
      new THREE.Vector3(-0.035, -0.015, 0),
    ],
    false,
    'centripetal',
  );

  const twoCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.009, 0.009, 0),
      new THREE.Vector3(-0.002, 0.015, 0),
      new THREE.Vector3(0.007, 0.011, 0),
      new THREE.Vector3(0.005, 0.001, 0),
      new THREE.Vector3(-0.008, -0.014, 0),
      new THREE.Vector3(0.009, -0.014, 0),
    ],
    false,
    'centripetal',
  );

  const fiveCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.039, 0.014, 0),
      new THREE.Vector3(0.025, 0.014, 0),
      new THREE.Vector3(0.024, 0.002, 0),
      new THREE.Vector3(0.035, 0.002, 0),
      new THREE.Vector3(0.04, -0.006, 0),
      new THREE.Vector3(0.034, -0.014, 0),
      new THREE.Vector3(0.023, -0.012, 0),
    ],
    false,
    'centripetal',
  );

  return [
    createTaperedTubeGeometry(nineCurve, 22, 10, () => strokeRadius, false, 0.92),
    createTaperedTubeGeometry(twoCurve, 20, 10, () => strokeRadius, false, 0.92),
    createTaperedTubeGeometry(fiveCurve, 22, 10, () => strokeRadius, false, 0.92),
  ];
}

export interface ProngStoneProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  radius?: number;
  height?: number;
  cut?: 'brilliant' | 'cushion';
  prongCount?: 4 | 6;
  stoneMaterial: THREE.Material;
  metalMaterial: THREE.Material;
  galleryMaterial?: THREE.Material;
  prongRadius?: number;
  includeGallery?: boolean;
}

/**
 * Luxury prong-set gemstone assembly with faceted brilliant or cushion cut stone,
 * open basket gallery collet rings, and 4 or 6 tapered eagle-claw prongs.
 * Local crown faces +Y (rotate [Math.PI / 2, 0, 0] to face +Z camera).
 */
export function ProngStone({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  radius = 0.18,
  height = 0.14,
  cut = 'brilliant',
  prongCount = 4,
  stoneMaterial,
  metalMaterial,
  galleryMaterial,
  prongRadius,
  includeGallery = true,
}: ProngStoneProps): React.JSX.Element {
  const effectiveProngRadius = prongRadius ?? Math.max(0.011, radius * 0.088);
  const colletMat = galleryMaterial ?? metalMaterial;

  const gemGeometry = useDisposableGeometry(() => {
    return cut === 'cushion'
      ? createCushionCutGeometry(radius * 2, height)
      : createBrilliantCutGeometry(radius, height);
  }, [cut, radius, height]);

  const prongGeometry = useDisposableGeometry(() => {
    return createTaperedClawProngGeometry(radius, height, effectiveProngRadius);
  }, [radius, height, effectiveProngRadius]);

  const [upperRingGeometry, lowerRingGeometry] = useDisposableGeometries(() => {
    const upper = new THREE.TorusGeometry(
      radius * 0.94,
      effectiveProngRadius * 0.72,
      12,
      44,
    );
    upper.rotateX(Math.PI / 2);

    const lower = new THREE.TorusGeometry(
      radius * 0.56,
      effectiveProngRadius * 0.68,
      12,
      36,
    );
    lower.rotateX(Math.PI / 2);

    return [upper, lower];
  }, [radius, effectiveProngRadius]);

  const prongAngles = useMemo(() => {
    const offset = prongCount === 4 ? Math.PI / 4 : 0;
    return Array.from(
      { length: prongCount },
      (_, idx) => offset + (idx * Math.PI * 2) / prongCount,
    );
  }, [prongCount]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={gemGeometry} material={stoneMaterial} />

      {includeGallery ? (
        <>
          <mesh
            geometry={upperRingGeometry}
            material={colletMat}
            position={[0, -height * 0.06, 0]}
          />
          <mesh
            geometry={lowerRingGeometry}
            material={colletMat}
            position={[0, -height * 0.34, 0]}
          />
        </>
      ) : null}

      {prongAngles.map((angle) => (
        <mesh
          key={angle}
          geometry={prongGeometry}
          material={metalMaterial}
          rotation={[0, angle, 0]}
        />
      ))}
    </group>
  );
}

export interface PavePlacement {
  position: [number, number, number];
  normal?: [number, number, number];
  radius?: number;
}

export interface PaveRowProps {
  placements: readonly PavePlacement[];
  defaultRadius?: number;
  stoneMaterial: THREE.Material;
  beadMaterial: THREE.Material;
  seatMaterial?: THREE.Material;
  includeMicroBeads?: boolean;
  includeCupSeats?: boolean;
}

interface ComputedPaveItem {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  radius: number;
  beadA: [number, number, number];
  beadB: [number, number, number];
}

/**
 * Hand-set micro-pave row rendering faceted brilliant stones oriented along each placement
 * normal with flanking micro-bead prongs and optional bezel cup collars.
 */
export function PaveRow({
  placements,
  defaultRadius = 0.032,
  stoneMaterial,
  beadMaterial,
  seatMaterial,
  includeMicroBeads = true,
  includeCupSeats = true,
}: PaveRowProps): React.JSX.Element {
  const [unitGemGeometry, unitBeadGeometry, unitSeatGeometry] =
    useDisposableGeometries(() => {
      const gem = createBrilliantCutGeometry(1, 0.78);
      const bead = new THREE.SphereGeometry(1, 12, 10);
      const seat = new THREE.TorusGeometry(0.98, 0.16, 10, 28);
      seat.rotateX(Math.PI / 2);
      return [gem, bead, seat];
    }, []);

  const items = useMemo<ComputedPaveItem[]>(() => {
    const nVec = new THREE.Vector3();
    const posVec = new THREE.Vector3();
    const prevVec = new THREE.Vector3();
    const nextVec = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const bitangent = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const fallbackAxis = new THREE.Vector3(1, 0, 0);

    return placements.map((item, idx) => {
      const r = item.radius ?? defaultRadius;
      posVec.set(item.position[0], item.position[1], item.position[2]);

      const normRaw = item.normal ?? [0, 0, 1];
      nVec.set(normRaw[0], normRaw[1], normRaw[2]);
      if (nVec.lengthSq() < 1e-6) {
        nVec.set(0, 0, 1);
      } else {
        nVec.normalize();
      }

      quat.setFromUnitVectors(UP_AXIS, nVec);

      if (placements.length > 1) {
        const prev = placements[Math.max(0, idx - 1)].position;
        const next = placements[Math.min(placements.length - 1, idx + 1)].position;
        prevVec.set(prev[0], prev[1], prev[2]);
        nextVec.set(next[0], next[1], next[2]);
        tangent.subVectors(nextVec, prevVec);
      } else {
        tangent.set(1, 0, 0);
      }

      // Project tangent perpendicular to surface normal
      tangent.addScaledVector(nVec, -tangent.dot(nVec));
      if (tangent.lengthSq() < 1e-6) {
        tangent.copy(fallbackAxis).addScaledVector(nVec, -fallbackAxis.dot(nVec));
        if (tangent.lengthSq() < 1e-6) {
          tangent.set(0, 1, 0);
        }
      }
      tangent.normalize();
      bitangent.crossVectors(nVec, tangent).normalize();

      const beadOffset = r * 0.96;
      const beadHeight = r * 0.14;

      const beadA: [number, number, number] = [
        posVec.x + bitangent.x * beadOffset + nVec.x * beadHeight,
        posVec.y + bitangent.y * beadOffset + nVec.y * beadHeight,
        posVec.z + bitangent.z * beadOffset + nVec.z * beadHeight,
      ];
      const beadB: [number, number, number] = [
        posVec.x - bitangent.x * beadOffset + nVec.x * beadHeight,
        posVec.y - bitangent.y * beadOffset + nVec.y * beadHeight,
        posVec.z - bitangent.z * beadOffset + nVec.z * beadHeight,
      ];

      return {
        position: [posVec.x, posVec.y, posVec.z],
        quaternion: [quat.x, quat.y, quat.z, quat.w],
        radius: r,
        beadA,
        beadB,
      };
    });
  }, [placements, defaultRadius]);

  const effectiveSeatMat = seatMaterial ?? beadMaterial;

  return (
    <group>
      {items.map((item, idx) => (
        <group key={idx}>
          <mesh
            geometry={unitGemGeometry}
            material={stoneMaterial}
            position={item.position}
            quaternion={item.quaternion}
            scale={item.radius}
          />
          {includeCupSeats ? (
            <mesh
              geometry={unitSeatGeometry}
              material={effectiveSeatMat}
              position={item.position}
              quaternion={item.quaternion}
              scale={item.radius}
            />
          ) : null}
          {includeMicroBeads ? (
            <>
              <mesh
                geometry={unitBeadGeometry}
                material={beadMaterial}
                position={item.beadA}
                scale={item.radius * 0.27}
              />
              <mesh
                geometry={unitBeadGeometry}
                material={beadMaterial}
                position={item.beadB}
                scale={item.radius * 0.27}
              />
            </>
          ) : null}
        </group>
      ))}
    </group>
  );
}

export interface CableChainCurveProps {
  material: THREE.Material;
  bailPosition?: [number, number, number];
  leftAnchor?: [number, number, number];
  rightAnchor?: [number, number, number];
  spanX?: number;
  topY?: number;
  backZ?: number;
  linkScale?: number;
  linksPerSide?: number;
}

interface ChainLinkTransform {
  position: [number, number, number];
  quaternion: [number, number, number, number];
}

/**
 * Interlocking elliptical 925 cable-chain links draped along a catenary neck arc.
 * Supports single-bail pendants (bailPosition) and dual-point crescent bars (leftAnchor/rightAnchor).
 */
export function CableChainCurve({
  material,
  bailPosition = [0, 0.54, 0],
  leftAnchor,
  rightAnchor,
  spanX = 1.24,
  topY = 1.48,
  backZ = -0.34,
  linkScale = 1,
  linksPerSide,
}: CableChainCurveProps): React.JSX.Element {
  const linkGeometry = useDisposableGeometry(
    () =>
      createOvalChainLinkGeometry(
        0.068 * linkScale,
        0.038 * linkScale,
        0.009 * linkScale,
      ),
    [linkScale],
  );

  const linkTransforms = useMemo<ChainLinkTransform[]>(() => {
    const startLeft = leftAnchor
      ? new THREE.Vector3(...leftAnchor)
      : new THREE.Vector3(
          bailPosition[0] - 0.025,
          bailPosition[1] + 0.01,
          bailPosition[2],
        );
    const startRight = rightAnchor
      ? new THREE.Vector3(...rightAnchor)
      : new THREE.Vector3(
          bailPosition[0] + 0.025,
          bailPosition[1] + 0.01,
          bailPosition[2],
        );

    const buildStrand = (
      start: THREE.Vector3,
      signX: -1 | 1,
      phaseOffset: number,
    ): ChainLinkTransform[] => {
      const mid1 = new THREE.Vector3(
        THREE.MathUtils.lerp(start.x, signX * spanX, 0.34),
        THREE.MathUtils.lerp(start.y, topY, 0.36) - 0.04,
        THREE.MathUtils.lerp(start.z, backZ, 0.25),
      );
      const mid2 = new THREE.Vector3(
        THREE.MathUtils.lerp(start.x, signX * spanX, 0.68),
        THREE.MathUtils.lerp(start.y, topY, 0.7) - 0.02,
        THREE.MathUtils.lerp(start.z, backZ, 0.62),
      );
      const end = new THREE.Vector3(signX * spanX, topY, backZ);

      const curve = new THREE.CatmullRomCurve3(
        [start, mid1, mid2, end],
        false,
        'centripetal',
      );

      const totalLength = curve.getLength();
      const pitch = 0.042 * linkScale;
      const count =
        linksPerSide !== undefined
          ? Math.max(10, linksPerSide)
          : Math.max(10, Math.round(totalLength / pitch));

      const result: ChainLinkTransform[] = [];
      const xAxis = new THREE.Vector3(1, 0, 0);
      const alignQuat = new THREE.Quaternion();
      const rollQuat = new THREE.Quaternion();

      for (let i = 0; i < count; i += 1) {
        const u = (i + 0.5) / count;
        const pt = curve.getPointAt(u);
        const tangent = curve.getTangentAt(u).normalize();

        alignQuat.setFromUnitVectors(xAxis, tangent);
        const rollAngle = ((i + phaseOffset) % 2) * (Math.PI / 2);
        rollQuat.setFromAxisAngle(tangent, rollAngle);
        alignQuat.premultiply(rollQuat);

        result.push({
          position: [pt.x, pt.y, pt.z],
          quaternion: [alignQuat.x, alignQuat.y, alignQuat.z, alignQuat.w],
        });
      }
      return result;
    };

    return [
      ...buildStrand(startLeft, -1, 0),
      ...buildStrand(startRight, 1, 1),
    ];
  }, [
    bailPosition,
    leftAnchor,
    rightAnchor,
    spanX,
    topY,
    backZ,
    linkScale,
    linksPerSide,
  ]);

  return (
    <group>
      {linkTransforms.map((link, idx) => (
        <mesh
          key={idx}
          geometry={linkGeometry}
          material={material}
          position={link.position}
          quaternion={link.quaternion}
        />
      ))}
    </group>
  );
}

export type BailVariant = 'tapered' | 'pave3' | 'pave5' | 'carabiner';

export interface SculptedBailProps {
  variant?: BailVariant;
  position?: [number, number, number];
  height?: number;
  width?: number;
  primaryMetal: THREE.Material;
  accentMetal: THREE.Material;
  stoneMaterial?: THREE.Material;
  centerStoneMaterial?: THREE.Material;
  includeJumpRing?: boolean;
}

function createTeardropBailCurve(height: number): THREE.CatmullRomCurve3 {
  const hh = height * 0.5;
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, -hh, 0),
      new THREE.Vector3(0, -hh * 0.25, 0.054),
      new THREE.Vector3(0, hh * 0.52, 0.048),
      new THREE.Vector3(0, hh, 0),
      new THREE.Vector3(0, hh * 0.52, -0.048),
      new THREE.Vector3(0, -hh * 0.25, -0.054),
    ],
    true,
    'centripetal',
  );
}

function teardropBailWallHalfThickness(u: number): number {
  const frontWeight = Math.max(0, Math.sin(u * Math.PI * 2));
  return 0.012 + 0.004 * frontWeight;
}

/**
 * Builds the bail BufferGeometry. For non-carabiner bails in the YZ plane, Frenet normal lies
 * in YZ (wall thickness) and binormal lies along +-X (ribbon width).
 */
export function createSculptedBailGeometry(
  variant: BailVariant = 'tapered',
  width = 0.105,
  height = 0.2,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;

  if (variant === 'carabiner') {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, hh, 0),
        new THREE.Vector3(hw * 0.85, hh * 0.72, 0.008),
        new THREE.Vector3(hw * 0.92, 0, 0.012),
        new THREE.Vector3(hw * 0.78, -hh * 0.78, 0.008),
        new THREE.Vector3(0, -hh, 0),
        new THREE.Vector3(-hw * 0.78, -hh * 0.78, -0.008),
        new THREE.Vector3(-hw * 0.92, 0, -0.012),
        new THREE.Vector3(-hw * 0.85, hh * 0.72, -0.008),
      ],
      true,
      'centripetal',
    );
    return createTaperedTubeGeometry(
      curve,
      48,
      14,
      (u) => 0.019 + 0.004 * Math.sin(u * Math.PI * 2),
      true,
      0.85,
    );
  }

  const curve = createTeardropBailCurve(height);
  return createTaperedTubeGeometry(
    curve,
    52,
    14,
    teardropBailWallHalfThickness,
    true,
    (u) => {
      const frontWeight = Math.max(0, Math.sin(u * Math.PI * 2));
      const halfWidth = width * (0.28 + 0.22 * frontWeight);
      return halfWidth / teardropBailWallHalfThickness(u);
    },
    new THREE.Vector3(1, 0, 0),
  );
}

/**
 * Computes front-surface micro-pave placements for pave3 and pave5 bails so every stone sits
 * cleanly proud of the +Z metal ribbon face.
 */
export function computeBailPavePlacements(
  variant: BailVariant,
  height = 0.2,
): PavePlacement[] {
  if (variant !== 'pave3' && variant !== 'pave5') return [];
  const count = variant === 'pave5' ? 5 : 3;
  const curve = createTeardropBailCurve(height);
  const uStart = variant === 'pave5' ? 0.13 : 0.16;
  const uEnd = variant === 'pave5' ? 0.37 : 0.34;
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const outwardNormal = new THREE.Vector3();

  return Array.from({ length: count }, (_, idx) => {
    const t = idx / (count - 1);
    // Reverse order so idx=0 starts near top and descends smoothly down the front face
    const u = THREE.MathUtils.lerp(uEnd, uStart, t);
    curve.getPointAt(u, point);
    curve.getTangentAt(u, tangent).normalize();

    // Curve lies in YZ with tangent.y > 0 on the front arc -> outward +Z normal is (0, -tz, ty)
    outwardNormal.set(0, -tangent.z, tangent.y).normalize();

    const r =
      variant === 'pave5'
        ? idx === 2
          ? 0.023
          : idx === 1 || idx === 3
            ? 0.0195
            : 0.0165
        : 0.0185;
    const wallHalf = teardropBailWallHalfThickness(u);
    const surfaceOffset = wallHalf + r * 0.32;

    return {
      position: [
        0,
        point.y + outwardNormal.y * surfaceOffset,
        point.z + outwardNormal.z * surfaceOffset,
      ] as [number, number, number],
      normal: [outwardNormal.x, outwardNormal.y, outwardNormal.z] as [
        number,
        number,
        number,
      ],
      radius: r,
    };
  });
}

function CarabinerHingeCollar({
  material,
  width,
}: {
  material: THREE.Material;
  width: number;
}): React.JSX.Element {
  const hingeCollarGeometry = useDisposableGeometry(
    () => new THREE.TorusGeometry(0.024, 0.007, 12, 24),
    [],
  );

  return (
    <mesh
      geometry={hingeCollarGeometry}
      material={material}
      position={[width * 0.45, 0, 0.01]}
      rotation={[Math.PI / 2, 0, 0]}
    />
  );
}

/**
 * Tapered luxury pendant bail with optional micro-pave front strip or hinged carabiner clasp,
 * plus bottom soldered jump ring connecting cleanly to the pendant body.
 */
export function SculptedBail({
  variant = 'tapered',
  position = [0, 0.44, 0],
  height = 0.2,
  width = 0.105,
  primaryMetal,
  accentMetal,
  stoneMaterial,
  centerStoneMaterial,
  includeJumpRing = true,
}: SculptedBailProps): React.JSX.Element {
  const bailGeometry = useDisposableGeometry(
    () => createSculptedBailGeometry(variant, width, height),
    [variant, width, height],
  );

  const jumpRingGeometry = useDisposableGeometry(
    () => new THREE.TorusGeometry(0.034, 0.0095, 12, 32),
    [],
  );

  const pavePlacements = useMemo(
    () => computeBailPavePlacements(variant, height),
    [variant, height],
  );

  const centerPlacement = useMemo(
    () => (variant === 'pave5' && centerStoneMaterial ? [pavePlacements[2]] : []),
    [variant, centerStoneMaterial, pavePlacements],
  );

  const accentPlacements = useMemo(() => {
    if (variant === 'pave5' && centerStoneMaterial) {
      return pavePlacements.filter((_, idx) => idx !== 2);
    }
    return pavePlacements;
  }, [variant, centerStoneMaterial, pavePlacements]);

  return (
    <group position={position}>
      <mesh
        geometry={bailGeometry}
        material={variant === 'carabiner' ? accentMetal : primaryMetal}
      />

      {variant === 'carabiner' ? (
        <CarabinerHingeCollar material={primaryMetal} width={width} />
      ) : null}

      {includeJumpRing ? (
        <mesh
          geometry={jumpRingGeometry}
          material={accentMetal}
          position={[0, -height * 0.56, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
      ) : null}

      {centerPlacement.length > 0 && centerStoneMaterial ? (
        <PaveRow
          placements={centerPlacement}
          stoneMaterial={centerStoneMaterial}
          beadMaterial={accentMetal}
          includeCupSeats={false}
        />
      ) : null}

      {accentPlacements.length > 0 && stoneMaterial ? (
        <PaveRow
          placements={accentPlacements}
          stoneMaterial={stoneMaterial}
          beadMaterial={accentMetal}
          includeCupSeats={false}
        />
      ) : null}
    </group>
  );
}

export interface HallmarkPlaqueProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  plaqueMaterial: THREE.Material;
  engraveMaterial: THREE.Material;
}

/**
 * Recessed/beveled sterling silver back hallmark plaque stamped with crisp 3D "925" relief
 * facing -Z (reads left-to-right when orbited behind the piece).
 */
export function HallmarkPlaque({
  position = [0, -0.34, -0.04],
  rotation = [0, 0, 0],
  scale = 1,
  plaqueMaterial,
  engraveMaterial,
}: HallmarkPlaqueProps): React.JSX.Element {
  const plaqueGeometry = useDisposableGeometry(
    () => createHallmarkPlaqueGeometry(),
    [],
  );
  const strokeGeometries = useDisposableGeometries(
    () => createHallmark925StrokeGeometries(),
    [],
  );

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group rotation={[0, Math.PI, 0]}>
        <mesh geometry={plaqueGeometry} material={plaqueMaterial} />
        {strokeGeometries.map((geo, idx) => (
          <mesh
            key={idx}
            geometry={geo}
            material={engraveMaterial}
            position={[0, 0, 0.0092]}
          />
        ))}
      </group>
    </group>
  );
}
