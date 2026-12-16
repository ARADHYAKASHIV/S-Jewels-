'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { FinishId, StoneId } from '../../../data/catalog';
import {
  computeCelestialAssembly,
  preloaderAssemblyRef,
} from '../../../lib/assemblyTimeline';
import { prefersReducedMotion } from '../../../lib/scroll';
import { useUiStore } from '../../../store/ui';
import { useJewelryMaterials, type JewelryMaterials } from '../materials';
import {
  CableChainCurve,
  HallmarkPlaque,
  PaveRow,
  ProngStone,
  SculptedBail,
  createTaperedTubeGeometry,
  useDisposableGeometries,
  useDisposableGeometry,
  type PavePlacement,
} from './shared';

export type PendantVariant =
  | 'celeste_halo'
  | 'celeste_spark'
  | 'celestial_bloom'
  | 'everlasting_love'
  | 'pure_love'
  | 'eternal_heart';

export interface PendantModelProps {
  variant: PendantVariant;
  finishId: FinishId;
  stoneId: StoneId;
}

interface VariantRenderProps {
  materials: JewelryMaterials;
}

/**
 * 1. Celeste Halo — Layered circular beveled halo with 16 micro-prong pave stones,
 * elevated 4-prong brilliant centerpiece, open back gallery spokes, and 3-stone pave bail.
 */
function CelesteHaloPendant({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const haloRingGeo = useDisposableGeometry(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.415, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.258, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.044,
      curveSegments: 48,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.013,
      bevelSegments: 4,
    });
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }, []);

  const innerBezelRimGeo = useDisposableGeometry(() => {
    return new THREE.TorusGeometry(0.26, 0.013, 12, 48);
  }, []);

  const outerRimWireGeo = useDisposableGeometry(() => {
    return new THREE.TorusGeometry(0.422, 0.011, 10, 56);
  }, []);

  const gallerySpokeGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.098, 0, -0.002),
      new THREE.Vector3(0.18, 0, -0.018),
      new THREE.Vector3(0.275, 0, -0.012),
    ]);
    return createTaperedTubeGeometry(
      curve,
      14,
      8,
      (u) => 0.013 - 0.002 * u,
      false,
      0.85,
    );
  }, []);

  const haloPavePlacements = useMemo<PavePlacement[]>(() => {
    const count = 16;
    const radius = 0.338;
    return Array.from({ length: count }, (_, idx) => {
      const theta = (idx / count) * Math.PI * 2;
      return {
        position: [
          Math.cos(theta) * radius,
          -0.06 + Math.sin(theta) * radius,
          0.039,
        ],
        normal: [0, 0, 1],
        radius: 0.033,
      };
    });
  }, []);

  const spokeAngles = [
    Math.PI / 4,
    (Math.PI * 3) / 4,
    (Math.PI * 5) / 4,
    (Math.PI * 7) / 4,
  ];

  return (
    <group>
      <mesh
        geometry={haloRingGeo}
        material={materials.primaryMetal}
        position={[0, -0.06, 0]}
      />
      <mesh
        geometry={innerBezelRimGeo}
        material={materials.accentMetal}
        position={[0, -0.06, 0.018]}
      />
      <mesh
        geometry={outerRimWireGeo}
        material={materials.primaryMetal}
        position={[0, -0.06, 0.01]}
      />

      {spokeAngles.map((angle) => (
        <mesh
          key={angle}
          geometry={gallerySpokeGeo}
          material={materials.accentMetal}
          position={[0, -0.06, 0]}
          rotation={[0, 0, angle]}
        />
      ))}

      <ProngStone
        position={[0, -0.06, 0.048]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.185}
        height={0.145}
        cut="brilliant"
        prongCount={4}
        stoneMaterial={materials.centerStone}
        metalMaterial={materials.accentMetal}
      />

      <PaveRow
        placements={haloPavePlacements}
        stoneMaterial={materials.accentStones}
        beadMaterial={materials.accentMetal}
      />

      <SculptedBail
        variant="pave3"
        position={[0, 0.48, 0]}
        height={0.2}
        primaryMetal={materials.primaryMetal}
        accentMetal={materials.accentMetal}
        stoneMaterial={materials.accentStones}
      />

      <HallmarkPlaque
        position={[0, -0.4, -0.038]}
        scale={0.82}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />

      <CableChainCurve
        material={materials.primaryMetal}
        bailPosition={[0, 0.55, 0]}
      />
    </group>
  );
}

/**
 * 2. Celeste Silver Spark — Swept crescent bar anchored by a sculpted infinity knot center
 * and an articulated suspended solitaire drop.
 */
function CelesteSparkPendant({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const crescentBarGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.48, 0.24, -0.012),
        new THREE.Vector3(-0.26, 0.1, 0.008),
        new THREE.Vector3(0, 0.045, 0.018),
        new THREE.Vector3(0.26, 0.1, 0.008),
        new THREE.Vector3(0.48, 0.24, -0.012),
      ],
      false,
      'centripetal',
    );
    return createTaperedTubeGeometry(
      curve,
      64,
      14,
      (u) => 0.014 + 0.02 * Math.sin(u * Math.PI),
      false,
      0.68,
    );
  }, []);

  const primaryKnotRibbonGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.15, 0.06, 0.022),
        new THREE.Vector3(-0.08, 0.125, 0.042),
        new THREE.Vector3(0, 0.055, 0.048),
        new THREE.Vector3(0.08, -0.01, 0.036),
        new THREE.Vector3(0.145, 0.06, 0.022),
      ],
      false,
      'centripetal',
    );
    return createTaperedTubeGeometry(
      curve,
      40,
      12,
      (u) => 0.016 + 0.008 * Math.sin(u * Math.PI),
      false,
      0.75,
    );
  }, []);

  const accentKnotRibbonGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.145, 0.06, 0.024),
        new THREE.Vector3(-0.08, -0.01, 0.036),
        new THREE.Vector3(0, 0.055, 0.024),
        new THREE.Vector3(0.08, 0.125, 0.042),
        new THREE.Vector3(0.15, 0.06, 0.024),
      ],
      false,
      'centripetal',
    );
    return createTaperedTubeGeometry(
      curve,
      40,
      12,
      (u) => 0.015 + 0.007 * Math.sin(u * Math.PI),
      false,
      0.75,
    );
  }, []);

  const dropBezelTeardropGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, -0.04, 0.028),
        new THREE.Vector3(0.155, -0.145, 0.032),
        new THREE.Vector3(0.19, -0.245, 0.03),
        new THREE.Vector3(0, -0.43, 0.026),
        new THREE.Vector3(-0.19, -0.245, 0.03),
        new THREE.Vector3(-0.155, -0.145, 0.032),
      ],
      true,
      'centripetal',
    );
    return createTaperedTubeGeometry(
      curve,
      56,
      12,
      (u) => 0.015 + 0.005 * Math.sin(u * Math.PI * 2),
      true,
      0.8,
    );
  }, []);

  const endEyeletGeo = useDisposableGeometry(() => {
    return new THREE.TorusGeometry(0.024, 0.008, 10, 22);
  }, []);

  const dropLinkGeo = useDisposableGeometry(() => {
    return new THREE.TorusGeometry(0.03, 0.009, 10, 22);
  }, []);

  const knotPavePlacements = useMemo<PavePlacement[]>(
    () => [
      { position: [-0.085, 0.112, 0.055], normal: [0, 0.15, 0.99], radius: 0.019 },
      { position: [-0.042, 0.085, 0.059], normal: [0, 0.1, 0.995], radius: 0.021 },
      { position: [0, 0.055, 0.062], normal: [0, 0, 1], radius: 0.024 },
      { position: [0.042, 0.085, 0.057], normal: [0, 0.1, 0.995], radius: 0.021 },
      { position: [0.085, 0.112, 0.055], normal: [0, 0.15, 0.99], radius: 0.019 },
    ],
    [],
  );

  return (
    <group>
      <mesh geometry={crescentBarGeo} material={materials.primaryMetal} />
      <mesh geometry={primaryKnotRibbonGeo} material={materials.primaryMetal} />
      <mesh geometry={accentKnotRibbonGeo} material={materials.accentMetal} />

      <PaveRow
        placements={knotPavePlacements}
        stoneMaterial={materials.accentStones}
        beadMaterial={materials.accentMetal}
      />

      {/* Articulated drop connector */}
      <mesh
        geometry={dropLinkGeo}
        material={materials.accentMetal}
        position={[0, -0.02, 0.028]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh geometry={dropBezelTeardropGeo} material={materials.primaryMetal} />

      <ProngStone
        position={[0, -0.235, 0.042]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.145}
        height={0.118}
        cut="brilliant"
        prongCount={4}
        stoneMaterial={materials.centerStone}
        metalMaterial={materials.accentMetal}
      />

      {/* Left & right chain anchor eyelets */}
      <mesh
        geometry={endEyeletGeo}
        material={materials.accentMetal}
        position={[-0.495, 0.246, -0.012]}
      />
      <mesh
        geometry={endEyeletGeo}
        material={materials.accentMetal}
        position={[0.495, 0.246, -0.012]}
      />

      <HallmarkPlaque
        position={[0, 0.048, -0.012]}
        scale={0.72}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />

      <CableChainCurve
        material={materials.primaryMetal}
        leftAnchor={[-0.505, 0.252, -0.012]}
        rightAnchor={[0.505, 0.252, -0.012]}
      />
    </group>
  );
}

/**
 * 3. Celestial Bloom — Open floral diamond-wreath frame with sculpted beveled leaf petals,
 * clustered accent stones, and botanical solitaire focal stone.
 */
function CelestialBloomPendant({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const wreathGroupRef = useRef<THREE.Group | null>(null);
  const leavesGroupRef = useRef<THREE.Group | null>(null);
  const stonesGroupRef = useRef<THREE.Group | null>(null);
  const hardwareGroupRef = useRef<THREE.Group | null>(null);
  const outerWreathGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.38, 0),
        new THREE.Vector3(0.23, 0.19, 0.008),
        new THREE.Vector3(0.41, -0.05, 0.005),
        new THREE.Vector3(0.22, -0.28, 0.006),
        new THREE.Vector3(0, -0.46, 0),
        new THREE.Vector3(-0.22, -0.28, 0.006),
        new THREE.Vector3(-0.41, -0.05, 0.005),
        new THREE.Vector3(-0.23, 0.19, 0.008),
      ],
      true,
      'centripetal',
    );
    return createTaperedTubeGeometry(
      curve,
      80,
      14,
      (u) => 0.02 + 0.005 * Math.cos(u * Math.PI * 4),
      true,
      0.8,
    );
  }, []);

  const innerWreathGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.32, -0.008),
        new THREE.Vector3(0.19, 0.16, -0.006),
        new THREE.Vector3(0.35, -0.05, -0.008),
        new THREE.Vector3(0.19, -0.24, -0.006),
        new THREE.Vector3(0, -0.4, -0.008),
        new THREE.Vector3(-0.19, -0.24, -0.006),
        new THREE.Vector3(-0.35, -0.05, -0.008),
        new THREE.Vector3(-0.19, 0.16, -0.006),
      ],
      true,
      'centripetal',
    );
    return createTaperedTubeGeometry(curve, 72, 10, () => 0.011, true, 0.9);
  }, []);

  const leafPetalGeo = useDisposableGeometry(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.044, 0.036, 0.042, 0.118, 0, 0.168);
    shape.bezierCurveTo(-0.042, 0.118, -0.044, 0.036, 0, 0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.012,
      curveSegments: 24,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 4,
    });
    geo.computeVertexNormals();
    return geo;
  }, []);

  const leafPlacements = useMemo(
    () => [
      // Lower-left floral cluster
      {
        pos: [-0.24, -0.25, 0.012] as [number, number, number],
        rot: [-0.15, 0.18, 0.78] as [number, number, number],
        scale: 1.02,
        accent: false,
      },
      {
        pos: [-0.28, -0.17, 0.018] as [number, number, number],
        rot: [-0.12, 0.22, 0.15] as [number, number, number],
        scale: 0.92,
        accent: true,
      },
      {
        pos: [-0.17, -0.32, 0.018] as [number, number, number],
        rot: [-0.1, -0.15, -1.38] as [number, number, number],
        scale: 0.95,
        accent: true,
      },
      {
        pos: [-0.33, -0.08, 0.012] as [number, number, number],
        rot: [-0.08, 0.2, -0.45] as [number, number, number],
        scale: 0.85,
        accent: false,
      },
      {
        pos: [-0.06, -0.39, 0.014] as [number, number, number],
        rot: [-0.1, -0.12, -1.95] as [number, number, number],
        scale: 0.82,
        accent: false,
      },
      // Upper-right botanical sprig
      {
        pos: [0.22, 0.18, 0.014] as [number, number, number],
        rot: [0.1, -0.18, -2.35] as [number, number, number],
        scale: 0.94,
        accent: false,
      },
      {
        pos: [0.29, 0.08, 0.018] as [number, number, number],
        rot: [0.12, -0.15, -1.85] as [number, number, number],
        scale: 0.82,
        accent: true,
      },
      {
        pos: [0.14, 0.27, 0.016] as [number, number, number],
        rot: [0.12, -0.12, -2.85] as [number, number, number],
        scale: 0.78,
        accent: false,
      },
    ],
    [],
  );

  const budPlacements = useMemo<PavePlacement[]>(
    () => [
      { position: [-0.31, -0.13, 0.042], normal: [0, 0, 1], radius: 0.034 },
      { position: [-0.35, -0.03, 0.038], normal: [0, 0, 1], radius: 0.027 },
      { position: [-0.05, -0.39, 0.04], normal: [0, 0, 1], radius: 0.033 },
      { position: [0.04, -0.44, 0.034], normal: [0, 0, 1], radius: 0.024 },
      { position: [0.23, 0.16, 0.04], normal: [0, 0, 1], radius: 0.033 },
      { position: [0.3, 0.06, 0.036], normal: [0, 0, 1], radius: 0.026 },
    ],
    [],
  );

  const preloaderPhase = useUiStore((state) => state.preloaderPhase);

  useEffect(() => {
    const current = computeCelestialAssembly(
      preloaderPhase === 'done' || prefersReducedMotion()
        ? 1
        : preloaderAssemblyRef.current.progress,
    );

    const writePose = (pose: ReturnType<typeof computeCelestialAssembly>) => {
      if (wreathGroupRef.current?.scale && wreathGroupRef.current?.position) {
        wreathGroupRef.current.scale.setScalar(pose.wreathScale);
        wreathGroupRef.current.position.z = pose.wreathZ;
      }
      if (leavesGroupRef.current?.scale && leavesGroupRef.current?.position) {
        leavesGroupRef.current.scale.setScalar(pose.leavesScale);
        leavesGroupRef.current.position.z = pose.leavesZ;
      }
      if (stonesGroupRef.current?.scale && stonesGroupRef.current?.position) {
        stonesGroupRef.current.scale.setScalar(pose.stonesScale);
        stonesGroupRef.current.position.z = pose.stonesZ;
      }
      if (hardwareGroupRef.current?.scale && hardwareGroupRef.current?.position) {
        hardwareGroupRef.current.scale.setScalar(pose.hardwareScale);
        hardwareGroupRef.current.position.y = pose.hardwareY;
      }
    };

    if (preloaderPhase === 'done' || prefersReducedMotion()) {
      writePose(computeCelestialAssembly(1));
      return;
    }

    writePose(current);
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const alpha = 1 - Math.exp(-12 * dt);
      const target = computeCelestialAssembly(preloaderAssemblyRef.current.progress);

      current.wreathScale += (target.wreathScale - current.wreathScale) * alpha;
      current.wreathZ += (target.wreathZ - current.wreathZ) * alpha;
      current.leavesScale += (target.leavesScale - current.leavesScale) * alpha;
      current.leavesZ += (target.leavesZ - current.leavesZ) * alpha;
      current.stonesScale += (target.stonesScale - current.stonesScale) * alpha;
      current.stonesZ += (target.stonesZ - current.stonesZ) * alpha;
      current.hardwareScale += (target.hardwareScale - current.hardwareScale) * alpha;
      current.hardwareY += (target.hardwareY - current.hardwareY) * alpha;

      writePose(current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [preloaderPhase]);

  return (
    <group>
      <group ref={wreathGroupRef}>
        <mesh geometry={outerWreathGeo} material={materials.primaryMetal} />
        <mesh geometry={innerWreathGeo} material={materials.accentMetal} />
      </group>

      <group ref={leavesGroupRef}>
        {leafPlacements.map((leaf, idx) => (
          <mesh
            key={idx}
            geometry={leafPetalGeo}
            material={leaf.accent ? materials.accentMetal : materials.primaryMetal}
            position={leaf.pos}
            rotation={leaf.rot}
            scale={leaf.scale}
          />
        ))}
      </group>

      <group ref={stonesGroupRef}>
        <ProngStone
          position={[-0.18, -0.25, 0.046]}
          rotation={[Math.PI / 2, 0, 0]}
          radius={0.105}
          height={0.088}
          cut="brilliant"
          prongCount={4}
          stoneMaterial={materials.centerStone}
          metalMaterial={materials.accentMetal}
        />

        <PaveRow
          placements={budPlacements}
          stoneMaterial={materials.accentStones}
          beadMaterial={materials.accentMetal}
        />
      </group>

      <group ref={hardwareGroupRef}>
        <SculptedBail
          variant="tapered"
          position={[0, 0.5, 0]}
          height={0.2}
          primaryMetal={materials.primaryMetal}
          accentMetal={materials.accentMetal}
        />

        <HallmarkPlaque
          position={[0.19, -0.26, -0.018]}
          rotation={[0, 0, Math.PI / 4]}
          scale={0.7}
          plaqueMaterial={materials.primaryMetal}
          engraveMaterial={materials.accentMetal}
        />

        <CableChainCurve
          material={materials.primaryMetal}
          bailPosition={[0, 0.57, 0]}
        />
      </group>
    </group>
  );
}

/**
 * 4. Everlasting Love — Sculpted open-heart silhouette studded with graduated hand-set
 * pave stones, lobe solitaire highlight, and hinged carabiner bail.
 */
function EverlastingLovePendant({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const heartCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.21, 0.012),
        new THREE.Vector3(0.14, 0.355, 0.018),
        new THREE.Vector3(0.32, 0.33, 0.016),
        new THREE.Vector3(0.425, 0.14, 0.014),
        new THREE.Vector3(0.33, -0.09, 0.008),
        new THREE.Vector3(0.15, -0.28, 0.004),
        new THREE.Vector3(0, -0.44, 0),
        new THREE.Vector3(-0.15, -0.28, 0.004),
        new THREE.Vector3(-0.33, -0.09, 0.008),
        new THREE.Vector3(-0.425, 0.14, 0.014),
        new THREE.Vector3(-0.32, 0.33, 0.016),
        new THREE.Vector3(-0.14, 0.355, 0.018),
      ],
      true,
      'centripetal',
    );
  }, []);

  const heartTubeGeo = useDisposableGeometry(() => {
    return createTaperedTubeGeometry(
      heartCurve,
      96,
      16,
      (u) => {
        const angle = u * Math.PI * 2;
        return 0.03 + 0.008 * Math.sin(angle * 2 - Math.PI / 2);
      },
      true,
      0.78,
    );
  }, [heartCurve]);

  const cleftBridgeGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.21, 0.01),
      new THREE.Vector3(0, 0.275, 0.005),
      new THREE.Vector3(0, 0.325, 0),
    ]);
    return createTaperedTubeGeometry(curve, 14, 10, () => 0.019, false, 0.85);
  }, []);

  const graduatedPavePlacements = useMemo<PavePlacement[]>(() => {
    const count = 19;
    const placements: PavePlacement[] = [];
    // Sweep from u = 0.035 (near cleft on right lobe) to u = 0.48 (near heart tip)
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      const u = THREE.MathUtils.lerp(0.035, 0.48, t);
      const pt = heartCurve.getPointAt(u);
      const gradScale = Math.sin(t * Math.PI);
      const radius = 0.018 + 0.016 * gradScale;
      placements.push({
        position: [pt.x, pt.y, pt.z + 0.028],
        normal: [0, 0, 1],
        radius,
      });
    }
    return placements;
  }, [heartCurve]);

  return (
    <group>
      <mesh geometry={heartTubeGeo} material={materials.primaryMetal} />
      <mesh geometry={cleftBridgeGeo} material={materials.accentMetal} />

      <PaveRow
        placements={graduatedPavePlacements}
        stoneMaterial={materials.accentStones}
        beadMaterial={materials.accentMetal}
      />

      {/* Focal left-lobe 4-prong brilliance accent */}
      <ProngStone
        position={[-0.23, 0.335, 0.042]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.072}
        height={0.06}
        cut="brilliant"
        prongCount={4}
        stoneMaterial={materials.centerStone}
        metalMaterial={materials.accentMetal}
      />

      <SculptedBail
        variant="carabiner"
        position={[0, 0.435, 0]}
        height={0.2}
        width={0.11}
        primaryMetal={materials.primaryMetal}
        accentMetal={materials.accentMetal}
      />

      <HallmarkPlaque
        position={[-0.22, -0.17, -0.022]}
        rotation={[0, 0, -0.78]}
        scale={0.72}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />

      <CableChainCurve
        material={materials.primaryMetal}
        bailPosition={[0, 0.51, 0]}
      />
    </group>
  );
}

/**
 * Builds the symmetric mirrored open-heart contour geometry for Pure Love.
 */
export function createPureLoveHeartGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.22);
  shape.bezierCurveTo(0.08, 0.37, 0.26, 0.41, 0.38, 0.28);
  shape.bezierCurveTo(0.49, 0.15, 0.42, -0.08, 0.22, -0.27);
  shape.bezierCurveTo(0.11, -0.37, 0.03, -0.43, 0, -0.47);
  shape.bezierCurveTo(-0.03, -0.43, -0.11, -0.37, -0.22, -0.27);
  shape.bezierCurveTo(-0.42, -0.08, -0.49, 0.15, -0.38, 0.28);
  shape.bezierCurveTo(-0.26, 0.41, -0.08, 0.37, 0, 0.22);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(0, 0.125);
  hole.bezierCurveTo(-0.06, 0.265, -0.2, 0.3, -0.295, 0.205);
  hole.bezierCurveTo(-0.375, 0.11, -0.32, -0.06, -0.16, -0.205);
  hole.bezierCurveTo(-0.08, -0.275, -0.02, -0.325, 0, -0.36);
  hole.bezierCurveTo(0.02, -0.325, 0.08, -0.275, 0.16, -0.205);
  hole.bezierCurveTo(0.32, -0.06, 0.375, 0.11, 0.295, 0.205);
  hole.bezierCurveTo(0.2, 0.3, 0.06, 0.265, 0, 0.125);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034,
    curveSegments: 48,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 5,
  });
  geo.translate(0, 0, -0.017);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * 5. Pure Love — Sleek mirrored beveled open-heart contour finished in high-polish metal
 * and suspended from an architectural 5-stone pave bail.
 */
function PureLovePendant({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const ribbonHeartGeo = useDisposableGeometry(
    () => createPureLoveHeartGeometry(),
    [],
  );

  const bailCollarGeo = useDisposableGeometry(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.215, 0),
      new THREE.Vector3(0, 0.265, 0),
    ]);
    return createTaperedTubeGeometry(curve, 10, 10, () => 0.022, false, 0.9);
  }, []);

  return (
    <group>
      <mesh geometry={ribbonHeartGeo} material={materials.primaryMetal} />
      <mesh geometry={bailCollarGeo} material={materials.accentMetal} />

      <SculptedBail
        variant="pave5"
        position={[0, 0.41, 0]}
        height={0.24}
        width={0.115}
        primaryMetal={materials.primaryMetal}
        accentMetal={materials.accentMetal}
        stoneMaterial={materials.accentStones}
        centerStoneMaterial={materials.centerStone}
      />

      <HallmarkPlaque
        position={[0.24, 0.22, -0.036]}
        rotation={[0, 0, -0.5]}
        scale={0.72}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />

      <CableChainCurve
        material={materials.primaryMetal}
        bailPosition={[0, 0.5, 0]}
      />
    </group>
  );
}

/**
 * 6. Eternal Heart — Asymmetric twin-arc sculptural heart pairing architectural
 * silver/vermeil arcs with a floating 4-prong centerpiece and curved pave accent arc.
 */
function EternalHeartPendant({
  materials,
}: VariantRenderProps): React.JSX.Element {
  const leftArcCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.01, 0.34, 0.005),
        new THREE.Vector3(-0.18, 0.365, 0.016),
        new THREE.Vector3(-0.39, 0.21, 0.016),
        new THREE.Vector3(-0.37, -0.05, 0.01),
        new THREE.Vector3(-0.17, -0.27, 0.004),
        new THREE.Vector3(0.09, -0.44, -0.004),
      ],
      false,
      'centripetal',
    );
  }, []);

  const rightArcCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.01, 0.33, -0.004),
        new THREE.Vector3(0.19, 0.36, 0.018),
        new THREE.Vector3(0.395, 0.18, 0.016),
        new THREE.Vector3(0.32, -0.08, 0.01),
        new THREE.Vector3(0.14, -0.26, 0.008),
        new THREE.Vector3(0.01, -0.34, 0.014),
      ],
      false,
      'centripetal',
    );
  }, []);

  const leftArcGeo = useDisposableGeometry(() => {
    return createTaperedTubeGeometry(
      leftArcCurve,
      72,
      14,
      (u) => {
        if (u > 0.85) {
          return 0.029 * (1 - ((u - 0.85) / 0.15) * 0.55);
        }
        return 0.022 + 0.012 * Math.sin(u * Math.PI);
      },
      false,
      0.72,
    );
  }, [leftArcCurve]);

  const rightArcGeo = useDisposableGeometry(() => {
    return createTaperedTubeGeometry(
      rightArcCurve,
      72,
      14,
      (u) => {
        if (u > 0.85) {
          return 0.024 * (1 - ((u - 0.85) / 0.15) * 0.55);
        }
        return 0.02 + 0.01 * Math.sin(u * Math.PI);
      },
      false,
      0.75,
    );
  }, [rightArcCurve]);

  const cradleArmGeos = useDisposableGeometries(() => {
    const leftArm = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, -0.03, 0.008),
      new THREE.Vector3(-0.18, -0.04, 0.018),
      new THREE.Vector3(-0.07, -0.05, 0.022),
    ]);
    const rightArm = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.3, -0.05, 0.008),
      new THREE.Vector3(0.15, -0.05, 0.018),
      new THREE.Vector3(0.04, -0.05, 0.022),
    ]);
    return [
      createTaperedTubeGeometry(leftArm, 16, 8, () => 0.011, false, 0.85),
      createTaperedTubeGeometry(rightArm, 16, 8, () => 0.011, false, 0.85),
    ];
  }, []);

  const rightArcPavePlacements = useMemo<PavePlacement[]>(() => {
    const count = 9;
    return Array.from({ length: count }, (_, idx) => {
      const t = idx / (count - 1);
      const u = THREE.MathUtils.lerp(0.14, 0.72, t);
      const pt = rightArcCurve.getPointAt(u);
      const r = 0.016 + 0.011 * Math.sin(t * Math.PI);
      return {
        position: [pt.x, pt.y, pt.z + 0.024],
        normal: [0, 0, 1],
        radius: r,
      };
    });
  }, [rightArcCurve]);

  return (
    <group>
      <mesh geometry={leftArcGeo} material={materials.primaryMetal} />
      <mesh geometry={rightArcGeo} material={materials.accentMetal} />

      {cradleArmGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={materials.accentMetal} />
      ))}

      <ProngStone
        position={[-0.015, -0.05, 0.036]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.115}
        height={0.095}
        cut="brilliant"
        prongCount={4}
        stoneMaterial={materials.centerStone}
        metalMaterial={materials.accentMetal}
      />

      <PaveRow
        placements={rightArcPavePlacements}
        stoneMaterial={materials.accentStones}
        beadMaterial={materials.accentMetal}
      />

      <SculptedBail
        variant="tapered"
        position={[0, 0.455, 0]}
        height={0.2}
        primaryMetal={materials.primaryMetal}
        accentMetal={materials.accentMetal}
      />

      <HallmarkPlaque
        position={[-0.25, -0.17, -0.022]}
        rotation={[0, 0, -0.68]}
        scale={0.72}
        plaqueMaterial={materials.primaryMetal}
        engraveMaterial={materials.accentMetal}
      />

      <CableChainCurve
        material={materials.primaryMetal}
        bailPosition={[0, 0.525, 0]}
      />
    </group>
  );
}

/**
 * Renders any of the 6 S JEWELL procedural sterling silver pendants with live
 * finish (925 silver, 18k gold vermeil, rose vermeil, two-tone) and gemstone shaders.
 */
export function PendantModel({
  variant,
  finishId,
  stoneId,
}: PendantModelProps): React.JSX.Element {
  const materials = useJewelryMaterials(finishId, stoneId);

  switch (variant) {
    case 'celeste_halo':
      return <CelesteHaloPendant materials={materials} />;
    case 'celeste_spark':
      return <CelesteSparkPendant materials={materials} />;
    case 'celestial_bloom':
      return <CelestialBloomPendant materials={materials} />;
    case 'everlasting_love':
      return <EverlastingLovePendant materials={materials} />;
    case 'pure_love':
      return <PureLovePendant materials={materials} />;
    case 'eternal_heart':
      return <EternalHeartPendant materials={materials} />;
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}
