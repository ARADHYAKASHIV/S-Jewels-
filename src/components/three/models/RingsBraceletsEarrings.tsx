'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { FinishId, StoneId } from '../../../data/catalog';
import {
  createBrilliantCutGeometry,
  createCushionCutGeometry,
} from '../geometries/gems';
import { useJewelryMaterials, type JewelryMaterials } from '../materials';
import {
  HallmarkPlaque,
  PaveRow,
  createTaperedClawProngGeometry,
  createTaperedTubeGeometry,
  useDisposableGeometries,
  useDisposableGeometry,
  type PavePlacement,
} from './shared';

export type RingBraceletEarringVariant =
  | 'solenne_halo_ring'
  | 'vela_eternity_band'
  | 'lien_tennis_bracelet'
  | 'halo_hoop_earrings';

export interface RingBraceletEarringModelProps {
  variant: RingBraceletEarringVariant;
  finishId: FinishId;
  stoneId: StoneId;
}

interface VariantRenderProps {
  materials: JewelryMaterials;
}

const LOCAL_UP = new THREE.Vector3(0, 1, 0);

/**
 * Builds a smooth comfort-fit (soft court) ring shank using LatheGeometry,
 * verified for outward normals and rotated to stand upright in the XY plane
 * with the finger bore along the Z axis.
 */
export function createComfortFitShankGeometry(
  innerRadius = 0.5,
  outerRadius = 0.575,
  bandWidth = 0.155,
  radialSegments = 64,
): THREE.BufferGeometry {
  const safeRadial = Math.max(24, Math.floor(radialSegments));
  const halfW = bandWidth * 0.5;
  const rMid = (innerRadius + outerRadius) * 0.5;
  const halfThick = (outerRadius - innerRadius) * 0.5;
  const profileCount = 28;
  const profile: THREE.Vector2[] = [];

  for (let i = 0; i <= profileCount; i += 1) {
    const theta = (i / profileCount) * Math.PI * 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    // Subtle D-court comfort-fit: softly domed inner comfort curve, gently crowned outer wall
    const exp = cos >= 0 ? 2.35 : 2.05;
    const denom = Math.pow(
      Math.pow(Math.abs(cos), exp) + Math.pow(Math.abs(sin), exp),
      1 / exp,
    );
    const rx = rMid + (halfThick * cos) / denom;
    const ry = (halfW * sin) / denom;
    profile.push(new THREE.Vector2(rx, ry));
  }

  const geometry = new THREE.LatheGeometry(profile, safeRadial);

  // Verify outward normals on an outer-wall triangle before rotating into XY
  const posAttr = geometry.getAttribute('position');
  const idxAttr = geometry.getIndex();
  if (idxAttr) {
    const va = new THREE.Vector3();
    const vb = new THREE.Vector3();
    const vc = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const triNormal = new THREE.Vector3();

    for (let t = 0; t + 2 < idxAttr.count; t += 3) {
      va.fromBufferAttribute(posAttr, idxAttr.getX(t));
      vb.fromBufferAttribute(posAttr, idxAttr.getX(t + 1));
      vc.fromBufferAttribute(posAttr, idxAttr.getX(t + 2));
      const centroid = va.clone().add(vb).add(vc).divideScalar(3);
      const radialXZ = Math.hypot(centroid.x, centroid.z);
      if (radialXZ > rMid + halfThick * 0.45 && Math.abs(centroid.y) < halfW * 0.4) {
        ab.subVectors(vb, va);
        ac.subVectors(vc, va);
        triNormal.crossVectors(ab, ac);
        const tubeCenter = new THREE.Vector3(centroid.x, 0, centroid.z)
          .normalize()
          .multiplyScalar(rMid);
        const radialOut = centroid.sub(tubeCenter);
        if (triNormal.dot(radialOut) < 0) {
          const arr = idxAttr.array as Uint16Array | Uint32Array;
          for (let k = 0; k < arr.length; k += 3) {
            const tmp = arr[k + 1];
            arr[k + 1] = arr[k + 2];
            arr[k + 2] = tmp;
          }
          idxAttr.needsUpdate = true;
        }
        break;
      }
    }
  }

  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

function sampleSquirclePoint(
  theta: number,
  halfSize: number,
  exponent: number,
): [number, number] {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const denom = Math.pow(
    Math.pow(Math.abs(cos), exponent) + Math.pow(Math.abs(sin), exponent),
    1 / exponent,
  );
  return [(halfSize * cos) / denom, (halfSize * sin) / denom];
}

/**
 * Computes the 12 micro-pave halo placements framing the Solenne cushion centerpiece.
 */
export function computeSolenneHaloPlacements(): PavePlacement[] {
  const count = 12;
  const halfSize = 0.254;
  const exponent = 2.8;
  const haloY = 0.728;

  return Array.from({ length: count }, (_, idx) => {
    const theta = (idx / count) * Math.PI * 2 + Math.PI / count;
    const [x, z] = sampleSquirclePoint(theta, halfSize, exponent);
    return {
      position: [x, haloY, z],
      normal: [0, 1, 0],
      radius: 0.036,
    };
  });
}

function createSquircleHaloSeatGeometry(
  outerHalfSize = 0.312,
  innerHalfSize = 0.194,
  exponent = 2.8,
): THREE.BufferGeometry {
  const steps = 48;
  const shape = new THREE.Shape();
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const [x, y] = sampleSquirclePoint(theta, outerHalfSize, exponent);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }

  const hole = new THREE.Path();
  for (let i = 0; i <= steps; i += 1) {
    const theta = -(i / steps) * Math.PI * 2;
    const [x, y] = sampleSquirclePoint(theta, innerHalfSize, exponent);
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034,
    curveSegments: 24,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 1. Solenne Halo Ring — Comfort-fit LatheGeometry shank, sweeping cathedral shoulders,
 * 4-prong cushion center stone, 12-stone brilliant halo, and inner 925 stamp detail.
 */
function SolenneHaloRing({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const shankGeo = useDisposableGeometry(
    () => createComfortFitShankGeometry(0.5, 0.575, 0.155, 72),
    [],
  );

  const [leftShoulderGeo, rightShoulderGeo] = useDisposableGeometries(() => {
    const makeShoulder = (sign: -1 | 1) => {
      const curve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(sign * 0.4, 0.365, 0),
          new THREE.Vector3(sign * 0.385, 0.5, 0),
          new THREE.Vector3(sign * 0.345, 0.625, 0),
          new THREE.Vector3(sign * 0.27, 0.685, 0),
        ],
        false,
        'centripetal',
      );
      return createTaperedTubeGeometry(
        curve,
        28,
        12,
        (u) => 0.048 * (1 - 0.34 * u),
        false,
        0.72,
      );
    };
    return [makeShoulder(-1), makeShoulder(1)];
  }, []);

  const galleryStrutGeos = useDisposableGeometries(() => {
    const struts: THREE.BufferGeometry[] = [];
    for (const signX of [-1, 1] as const) {
      for (const signZ of [-1, 1] as const) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(signX * 0.125, 0.545, signZ * 0.025),
          new THREE.Vector3(signX * 0.155, 0.61, signZ * 0.055),
          new THREE.Vector3(signX * 0.18, 0.668, signZ * 0.085),
        ]);
        struts.push(
          createTaperedTubeGeometry(curve, 14, 8, () => 0.013, false, 0.88),
        );
      }
    }
    return struts;
  }, []);

  const haloSeatGeo = useDisposableGeometry(
    () => createSquircleHaloSeatGeometry(0.312, 0.194, 2.8),
    [],
  );

  const haloOuterRimGeo = useDisposableGeometry(() => {
    const pts: THREE.Vector3[] = [];
    const count = 24;
    for (let i = 0; i < count; i += 1) {
      const theta = (i / count) * Math.PI * 2;
      const [x, z] = sampleSquirclePoint(theta, 0.318, 2.8);
      pts.push(new THREE.Vector3(x, 0.706, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    return createTaperedTubeGeometry(curve, 56, 10, () => 0.011, true, 0.9);
  }, []);

  const centerCushionGeo = useDisposableGeometry(
    () => createCushionCutGeometry(0.35, 0.145),
    [],
  );

  const centerProngGeo = useDisposableGeometry(
    () => createTaperedClawProngGeometry(0.196, 0.15, 0.0175),
    [],
  );

  const [upperColletGeo, lowerColletGeo] = useDisposableGeometries(() => {
    const upper = new THREE.TorusGeometry(0.175, 0.012, 10, 32);
    upper.rotateX(Math.PI / 2);
    const lower = new THREE.TorusGeometry(0.112, 0.011, 10, 28);
    lower.rotateX(Math.PI / 2);
    return [upper, lower];
  }, []);

  const haloPlacements = useMemo(() => computeSolenneHaloPlacements(), []);
  const cornerProngAngles = [
    Math.PI / 4,
    (Math.PI * 3) / 4,
    (Math.PI * 5) / 4,
    (Math.PI * 7) / 4,
  ];

  return (
    <group>
      {/* Comfort-fit shank & cathedral shoulders */}
      <mesh geometry={shankGeo} material={materials.primaryMetal} />
      <mesh geometry={leftShoulderGeo} material={materials.primaryMetal} />
      <mesh geometry={rightShoulderGeo} material={materials.primaryMetal} />

      {/* Under-halo cathedral gallery struts */}
      {galleryStrutGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={materials.accentMetal} />
      ))}

      {/* Cushion halo seat & rim */}
      <mesh
        geometry={haloSeatGeo}
        material={materials.primaryMetal}
        position={[0, 0.695, 0]}
      />
      <mesh geometry={haloOuterRimGeo} material={materials.primaryMetal} />

      {/* 4-prong cushion centerpiece */}
      <group position={[0, 0.758, 0]}>
        <mesh geometry={centerCushionGeo} material={materials.centerStone} />
        <mesh
          geometry={upperColletGeo}
          material={materials.accentMetal}
          position={[0, -0.015, 0]}
        />
        <mesh
          geometry={lowerColletGeo}
          material={materials.accentMetal}
          position={[0, -0.058, 0]}
        />
        {cornerProngAngles.map((angle) => (
          <mesh
            key={angle}
            geometry={centerProngGeo}
            material={materials.accentMetal}
            rotation={[0, angle, 0]}
          />
        ))}
      </group>

      {/* 12-stone brilliant halo */}
      <PaveRow
        placements={haloPlacements}
        stoneMaterial={materials.accentStones}
        beadMaterial={materials.accentMetal}
      />

      {/* Inner 925 sterling silver stamp */}
      <HallmarkPlaque
        position={[0, -0.496, 0]}
        rotation={[-Math.PI / 2, Math.PI, 0]}
        scale={0.76}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />
    </group>
  );
}

export interface VelaStationTransform {
  stonePosition: [number, number, number];
  stoneQuaternion: [number, number, number, number];
  prongPosition: [number, number, number];
  prongQuaternion: [number, number, number, number];
  scallopPosition: [number, number, number];
  scallopQuaternion: [number, number, number, number];
}

/**
 * Computes the 20 radially-distributed shared-prong stone stations for Vela Eternity Band.
 */
export function computeVelaEternityStations(
  count = 20,
): VelaStationTransform[] {
  const stoneRadiusCenter = 0.592;
  const prongRadiusCenter = 0.586;
  const scallopRadiusCenter = 0.548;
  const zAxis = new THREE.Vector3(0, 0, 1);
  const qStone = new THREE.Quaternion();
  const qProng = new THREE.Quaternion();
  const qScallop = new THREE.Quaternion();

  return Array.from({ length: count }, (_, idx) => {
    const theta = (idx / count) * Math.PI * 2;
    qStone.setFromAxisAngle(zAxis, theta - Math.PI / 2);

    const midTheta = ((idx + 0.5) / count) * Math.PI * 2;
    qProng.setFromAxisAngle(zAxis, midTheta - Math.PI / 2);

    qScallop.setFromAxisAngle(zAxis, theta - Math.PI / 2);

    return {
      stonePosition: [
        Math.cos(theta) * stoneRadiusCenter,
        Math.sin(theta) * stoneRadiusCenter,
        0,
      ],
      stoneQuaternion: [qStone.x, qStone.y, qStone.z, qStone.w],
      prongPosition: [
        Math.cos(midTheta) * prongRadiusCenter,
        Math.sin(midTheta) * prongRadiusCenter,
        0,
      ],
      prongQuaternion: [qProng.x, qProng.y, qProng.z, qProng.w],
      scallopPosition: [
        Math.cos(theta) * scallopRadiusCenter,
        Math.sin(theta) * scallopRadiusCenter,
        0,
      ],
      scallopQuaternion: [qScallop.x, qScallop.y, qScallop.z, qScallop.w],
    };
  });
}

/**
 * 2. Vela Eternity Band — 20 shared-prong brilliant stones encircling a comfort-fit
 * band with scalloped gallery cutouts and inner 925 hallmark.
 */
function VelaEternityBand({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const innerComfortLinerGeo = useDisposableGeometry(
    () => createComfortFitShankGeometry(0.5, 0.538, 0.136, 72),
    [],
  );

  const edgeRailGeo = useDisposableGeometry(
    () => new THREE.TorusGeometry(0.552, 0.012, 10, 64),
    [],
  );

  const stoneGeo = useDisposableGeometry(
    () => createBrilliantCutGeometry(0.072, 0.068),
    [],
  );

  const [sharedProngPostGeo, sharedProngTipGeo, scallopArchGeo] =
    useDisposableGeometries(() => {
      const post = new THREE.CylinderGeometry(0.014, 0.016, 0.072, 12);
      const tip = new THREE.SphereGeometry(0.0155, 12, 10);
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.072, 0.004, 0),
        new THREE.Vector3(-0.036, -0.014, 0),
        new THREE.Vector3(0, -0.02, 0),
        new THREE.Vector3(0.036, -0.014, 0),
        new THREE.Vector3(0.072, 0.004, 0),
      ]);
      const arch = createTaperedTubeGeometry(
        archCurve,
        14,
        8,
        () => 0.009,
        false,
        0.9,
      );
      return [post, tip, arch];
    }, []);

  const stations = useMemo(() => computeVelaEternityStations(20), []);

  return (
    <group>
      {/* Comfort-fit inner sleeve & twin outer edge rails */}
      <mesh geometry={innerComfortLinerGeo} material={materials.primaryMetal} />
      <mesh
        geometry={edgeRailGeo}
        material={materials.primaryMetal}
        position={[0, 0, 0.056]}
      />
      <mesh
        geometry={edgeRailGeo}
        material={materials.primaryMetal}
        position={[0, 0, -0.056]}
      />

      {/* 20 shared-prong brilliant stones & scalloped gallery arches */}
      {stations.map((station, idx) => (
        <group key={idx}>
          <mesh
            geometry={stoneGeo}
            material={materials.centerStone}
            position={station.stonePosition}
            quaternion={station.stoneQuaternion}
          />

          {/* Scalloped gallery cutout ribs flanking stone pavilion */}
          <group
            position={station.scallopPosition}
            quaternion={station.scallopQuaternion}
          >
            <mesh
              geometry={scallopArchGeo}
              material={materials.accentMetal}
              position={[0, 0, 0.052]}
            />
            <mesh
              geometry={scallopArchGeo}
              material={materials.accentMetal}
              position={[0, 0, -0.052]}
            />
          </group>

          {/* Twin shared-prong posts + beaded tips at boundary */}
          <group
            position={station.prongPosition}
            quaternion={station.prongQuaternion}
          >
            <mesh
              geometry={sharedProngPostGeo}
              material={materials.accentMetal}
              position={[0, 0, 0.044]}
            />
            <mesh
              geometry={sharedProngTipGeo}
              material={materials.accentMetal}
              position={[0, 0.036, 0.044]}
            />
            <mesh
              geometry={sharedProngPostGeo}
              material={materials.accentMetal}
              position={[0, 0, -0.044]}
            />
            <mesh
              geometry={sharedProngTipGeo}
              material={materials.accentMetal}
              position={[0, 0.036, -0.044]}
            />
          </group>
        </group>
      ))}

      {/* Inner 925 hallmark */}
      <HallmarkPlaque
        position={[0, -0.495, 0]}
        rotation={[-Math.PI / 2, Math.PI, 0]}
        scale={0.7}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />
    </group>
  );
}

export interface TennisLinkTransform {
  position: [number, number, number];
  quaternion: [number, number, number, number];
}

function createBraceletOvalCurve(a = 1.02, b = 0.78): THREE.CatmullRomCurve3 {
  const sampleCount = 48;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < sampleCount; i += 1) {
    // Start at -Z (back center, theta = -PI/2) where the box clasp sits
    const theta = -Math.PI / 2 + (i / sampleCount) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(theta) * a, 0, Math.sin(theta) * b));
  }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

/**
 * Computes 28 uniformly arc-length-spaced articulated link transforms around
 * an elliptical wrist contour, leaving u = 0 (-Z) clear for the box clasp.
 */
export function computeLienBraceletLinkTransforms(
  count = 28,
): TennisLinkTransform[] {
  const curve = createBraceletOvalCurve(1.02, 0.78);
  const uStart = 0.028;
  const uEnd = 0.972;

  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const radialOut = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const quat = new THREE.Quaternion();

  return Array.from({ length: count }, (_, idx) => {
    const t = (idx + 0.5) / count;
    const u = THREE.MathUtils.lerp(uStart, uEnd, t);
    curve.getPointAt(u, point);
    curve.getTangentAt(u, tangent).normalize();

    // Right-handed basis: +X along link chain tangent, +Y radially outward in XZ, +Z wrist up
    radialOut.crossVectors(LOCAL_UP, tangent).normalize();
    basis.makeBasis(tangent, radialOut, LOCAL_UP);
    quat.setFromRotationMatrix(basis);

    return {
      position: [point.x, point.y, point.z],
      quaternion: [quat.x, quat.y, quat.z, quat.w],
    };
  });
}

function createTennisBasketFrameGeometry(
  halfSize = 0.072,
  thickness = 0.022,
): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 16;
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const [x, z] = sampleSquirclePoint(theta, halfSize, 3.0);
    pts.push(new THREE.Vector3(x, 0, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  return createTaperedTubeGeometry(
    curve,
    24,
    8,
    () => thickness * 0.5,
    true,
    1.15,
  );
}

function createBoxClaspHousingGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = 0.135;
  const hh = 0.054;
  const r = 0.016;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.072,
    curveSegments: 12,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * 3. Lien Tennis Bracelet — 28 articulated 4-prong basket links around an oval wrist
 * contour with hinged connecting pins, sculpted box clasp, safety catch, and 925 stamp.
 */
function LienTennisBracelet({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const [
    basketFrameGeo,
    lowerBasketColletGeo,
    basketProngGeo,
    hingePinGeo,
    linkStoneGeo,
  ] = useDisposableGeometries(() => {
    const frame = createTennisBasketFrameGeometry(0.068, 0.02);
    const collet = createTennisBasketFrameGeometry(0.044, 0.016);
    const prong = createTaperedClawProngGeometry(0.064, 0.056, 0.01);
    const pin = new THREE.CylinderGeometry(0.009, 0.009, 0.056, 10);
    pin.rotateZ(Math.PI / 2);
    const stone = createBrilliantCutGeometry(0.061, 0.054);
    return [frame, collet, prong, pin, stone];
  }, []);

  const [
    claspBoxGeo,
    claspTongueGeo,
    claspButtonGeo,
    safetyLoopGeo,
    claspAccentStoneGeo,
  ] = useDisposableGeometries(() => {
    const box = createBoxClaspHousingGeometry();
    const tongue = new THREE.BoxGeometry(0.09, 0.038, 0.046);
    const button = new THREE.CylinderGeometry(0.018, 0.018, 0.024, 18);
    const safety = new THREE.TorusGeometry(0.036, 0.0075, 10, 26);
    const accent = createBrilliantCutGeometry(0.026, 0.022);
    return [box, tongue, button, safety, accent];
  }, []);

  const linkTransforms = useMemo(
    () => computeLienBraceletLinkTransforms(28),
    [],
  );

  const prongAngles = [
    Math.PI / 4,
    (Math.PI * 3) / 4,
    (Math.PI * 5) / 4,
    (Math.PI * 7) / 4,
  ];

  return (
    <group rotation={[0.24, 0, 0]}>
      {/* 28 articulated 4-prong basket links */}
      {linkTransforms.map((link, idx) => (
        <group
          key={idx}
          position={link.position}
          quaternion={link.quaternion}
        >
          <mesh
            geometry={basketFrameGeo}
            material={materials.primaryMetal}
            position={[0, 0.008, 0]}
          />
          <mesh
            geometry={lowerBasketColletGeo}
            material={materials.accentMetal}
            position={[0, -0.024, 0]}
          />
          <mesh
            geometry={hingePinGeo}
            material={materials.primaryMetal}
            position={[0.088, -0.004, 0.032]}
          />
          <mesh
            geometry={hingePinGeo}
            material={materials.primaryMetal}
            position={[0.088, -0.004, -0.032]}
          />
          <mesh
            geometry={linkStoneGeo}
            material={materials.centerStone}
            position={[0, 0.022, 0]}
          />
          {prongAngles.map((angle) => (
            <mesh
              key={angle}
              geometry={basketProngGeo}
              material={materials.accentMetal}
              position={[0, 0.022, 0]}
              rotation={[0, angle, 0]}
            />
          ))}
        </group>
      ))}

      {/* Sculpted box clasp & double-safety figure-8 catch at back (-Z) */}
      <group position={[0, 0, -0.78]}>
        <mesh geometry={claspBoxGeo} material={materials.primaryMetal} />
        <mesh
          geometry={claspTongueGeo}
          material={materials.accentMetal}
          position={[-0.145, 0, 0]}
        />
        <mesh
          geometry={claspTongueGeo}
          material={materials.accentMetal}
          position={[0.145, 0, 0]}
        />
        <mesh
          geometry={claspButtonGeo}
          material={materials.accentMetal}
          position={[0, 0, -0.048]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <mesh
          geometry={claspAccentStoneGeo}
          material={materials.accentStones}
          position={[0, 0, -0.06]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
        {/* Hinged figure-8 double safety catch */}
        <mesh
          geometry={safetyLoopGeo}
          material={materials.accentMetal}
          position={[-0.088, 0, -0.048]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={safetyLoopGeo}
          material={materials.accentMetal}
          position={[0.088, 0, -0.048]}
          rotation={[0, 0, Math.PI / 2]}
        />
        {/* Inner clasp 925 hallmark facing +Z toward wrist */}
        <HallmarkPlaque
          position={[0, 0, 0.043]}
          rotation={[0, Math.PI, 0]}
          scale={0.62}
          plaqueMaterial={materials.primaryMetal}
          engraveMaterial={materials.accentMetal}
        />
      </group>
    </group>
  );
}

/**
 * Computes front-facing channel-set pave stone placements along a single huggie hoop arc.
 */
export function computeHaloHoopPavePlacements(
  sideOffsetX = 0,
): PavePlacement[] {
  const count = 9;
  const arcRadius = 0.365;
  const thetaSpan = Math.PI * 0.36;

  return Array.from({ length: count }, (_, idx) => {
    const t = idx / (count - 1);
    const theta = THREE.MathUtils.lerp(-thetaSpan, thetaSpan, t);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    return {
      position: [sideOffsetX, sin * arcRadius, cos * arcRadius],
      normal: [0, sin, cos],
      radius: idx === 4 ? 0.036 : 0.03,
    };
  });
}

interface HuggieHoopGeometries {
  frontHoopGeo: THREE.BufferGeometry;
  backHoopGeo: THREE.BufferGeometry;
  channelRailGeo: THREE.BufferGeometry;
  postPinGeo: THREE.BufferGeometry;
  hingeBarrelGeo: THREE.BufferGeometry;
  claspSaddleGeo: THREE.BufferGeometry;
}

function HuggieHoopSingle({
  position,
  rotation,
  materials,
  geometries,
  centerPlacement,
  sidePlacements,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  materials: JewelryMaterials;
  geometries: HuggieHoopGeometries;
  centerPlacement: PavePlacement[];
  sidePlacements: PavePlacement[];
}): React.JSX.Element {
  return (
    <group position={position} rotation={rotation}>
      <mesh
        geometry={geometries.frontHoopGeo}
        material={materials.primaryMetal}
      />
      <mesh
        geometry={geometries.backHoopGeo}
        material={materials.primaryMetal}
      />

      {/* Front pave channel rails */}
      <mesh
        geometry={geometries.channelRailGeo}
        material={materials.accentMetal}
        position={[0.042, 0, 0]}
      />
      <mesh
        geometry={geometries.channelRailGeo}
        material={materials.accentMetal}
        position={[-0.042, 0, 0]}
      />

      {/* Front-facing channel pave stones */}
      <PaveRow
        placements={centerPlacement}
        stoneMaterial={materials.centerStone}
        beadMaterial={materials.accentMetal}
        includeCupSeats={false}
      />
      <PaveRow
        placements={sidePlacements}
        stoneMaterial={materials.accentStones}
        beadMaterial={materials.accentMetal}
        includeCupSeats={false}
      />

      {/* Bottom hinge knuckle */}
      <mesh
        geometry={geometries.hingeBarrelGeo}
        material={materials.accentMetal}
        position={[0, -0.312, 0]}
      />

      {/* Top click-lock clasp & curved post pin */}
      <mesh geometry={geometries.postPinGeo} material={materials.accentMetal} />
      <mesh
        geometry={geometries.claspSaddleGeo}
        material={materials.accentMetal}
        position={[0, 0.305, 0.062]}
        rotation={[0.25, 0, 0]}
      />

      {/* Inner back 925 stamp */}
      <HallmarkPlaque
        position={[0, 0, -0.278]}
        rotation={[0, Math.PI, 0]}
        scale={0.42}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />
    </group>
  );
}

/**
 * 4. Halo Hoop Earrings — Matched left & right pair of hinged huggie hoops with
 * front-facing pavé channel stones, polished clasp/hinge detail, and post pin.
 */
function HaloHoopEarrings({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const [
    frontHoopGeo,
    backHoopGeo,
    channelRailGeo,
    postPinGeo,
    hingeBarrelGeo,
    claspSaddleGeo,
  ] = useDisposableGeometries(() => {
    const hoopRadius = 0.315;
    const frontPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i += 1) {
      const theta = THREE.MathUtils.lerp(
        -Math.PI * 0.44,
        Math.PI * 0.44,
        i / 16,
      );
      frontPts.push(
        new THREE.Vector3(
          0,
          Math.sin(theta) * hoopRadius,
          Math.cos(theta) * hoopRadius,
        ),
      );
    }
    const frontCurve = new THREE.CatmullRomCurve3(
      frontPts,
      false,
      'centripetal',
    );
    const front = createTaperedTubeGeometry(
      frontCurve,
      40,
      14,
      () => 0.044,
      false,
      1.32,
      new THREE.Vector3(1, 0, 0),
    );

    const backPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i += 1) {
      const theta = THREE.MathUtils.lerp(
        Math.PI * 0.57,
        Math.PI * 1.43,
        i / 16,
      );
      backPts.push(
        new THREE.Vector3(
          0,
          Math.sin(theta) * hoopRadius,
          Math.cos(theta) * hoopRadius,
        ),
      );
    }
    const backCurve = new THREE.CatmullRomCurve3(
      backPts,
      false,
      'centripetal',
    );
    const back = createTaperedTubeGeometry(
      backCurve,
      36,
      14,
      (u) => 0.032 + 0.008 * Math.sin(u * Math.PI),
      false,
      1.15,
      new THREE.Vector3(1, 0, 0),
    );

    // Twin channel walls framing the front pave stones
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i += 1) {
      const theta = THREE.MathUtils.lerp(
        -Math.PI * 0.39,
        Math.PI * 0.39,
        i / 12,
      );
      railPts.push(
        new THREE.Vector3(
          0,
          Math.sin(theta) * 0.358,
          Math.cos(theta) * 0.358,
        ),
      );
    }
    const railCurve = new THREE.CatmullRomCurve3(
      railPts,
      false,
      'centripetal',
    );
    const rail = createTaperedTubeGeometry(
      railCurve,
      24,
      8,
      () => 0.0085,
      false,
      1,
    );

    // Curved ear post pin bridging top opening
    const pinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.295, -0.068),
      new THREE.Vector3(0, 0.315, 0),
      new THREE.Vector3(0, 0.295, 0.068),
    ]);
    const pin = createTaperedTubeGeometry(
      pinCurve,
      16,
      8,
      () => 0.0095,
      false,
      1,
    );

    const hinge = new THREE.CylinderGeometry(0.032, 0.032, 0.118, 20);
    hinge.rotateZ(Math.PI / 2);

    const claspShape = new THREE.Shape();
    const chw = 0.038;
    const chh = 0.02;
    const cr = 0.006;
    claspShape.moveTo(-chw + cr, -chh);
    claspShape.lineTo(chw - cr, -chh);
    claspShape.quadraticCurveTo(chw, -chh, chw, -chh + cr);
    claspShape.lineTo(chw, chh - cr);
    claspShape.quadraticCurveTo(chw, chh, chw - cr, chh);
    claspShape.lineTo(-chw + cr, chh);
    claspShape.quadraticCurveTo(-chw, chh, -chw, chh - cr);
    claspShape.lineTo(-chw, -chh + cr);
    claspShape.quadraticCurveTo(-chw, -chh, -chw + cr, -chh);
    const clasp = new THREE.ExtrudeGeometry(claspShape, {
      depth: 0.034,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
    });
    clasp.center();
    clasp.computeVertexNormals();

    return [front, back, rail, pin, hinge, clasp];
  }, []);

  const sharedGeometries = useMemo<HuggieHoopGeometries>(
    () => ({
      frontHoopGeo,
      backHoopGeo,
      channelRailGeo,
      postPinGeo,
      hingeBarrelGeo,
      claspSaddleGeo,
    }),
    [
      frontHoopGeo,
      backHoopGeo,
      channelRailGeo,
      postPinGeo,
      hingeBarrelGeo,
      claspSaddleGeo,
    ],
  );

  const allPlacements = useMemo(() => computeHaloHoopPavePlacements(0), []);
  const centerPlacement = useMemo(() => [allPlacements[4]], [allPlacements]);
  const sidePlacements = useMemo(
    () => allPlacements.filter((_, idx) => idx !== 4),
    [allPlacements],
  );

  return (
    <group>
      <HuggieHoopSingle
        position={[-0.43, 0, 0]}
        rotation={[0.06, 0.2, 0]}
        materials={materials}
        geometries={sharedGeometries}
        centerPlacement={centerPlacement}
        sidePlacements={sidePlacements}
      />
      <HuggieHoopSingle
        position={[0.43, 0, 0]}
        rotation={[0.06, -0.2, 0]}
        materials={materials}
        geometries={sharedGeometries}
        centerPlacement={centerPlacement}
        sidePlacements={sidePlacements}
      />
    </group>
  );
}

/**
 * Renders any of the 4 S JEWELL procedural ring, bracelet, or earring models with live
 * finish (925 silver, 18k gold vermeil, rose vermeil, two-tone) and gemstone shaders.
 */
export function RingBraceletEarringModel({
  variant,
  finishId,
  stoneId,
}: RingBraceletEarringModelProps): React.JSX.Element {
  const materials = useJewelryMaterials(finishId, stoneId);

  switch (variant) {
    case 'solenne_halo_ring':
      return <SolenneHaloRing materials={materials} />;
    case 'vela_eternity_band':
      return <VelaEternityBand materials={materials} />;
    case 'lien_tennis_bracelet':
      return <LienTennisBracelet materials={materials} />;
    case 'halo_hoop_earrings':
      return <HaloHoopEarrings materials={materials} />;
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}
