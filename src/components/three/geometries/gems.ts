import * as THREE from 'three';

interface GemTierSpec {
  scale: number;
  yRatio: number;
  exponent: number;
}

interface GemProfileOptions {
  halfSize: number;
  height: number;
  table: GemTierSpec;
  star: GemTierSpec;
  girdleTop: GemTierSpec;
  girdleBottom: GemTierSpec;
  pavilionMid: GemTierSpec;
}

const SEGMENTS = 16;
const HALF_SEGMENTS = SEGMENTS / 2;

function positiveOrDefault(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return value;
}

function sampleGemPoint(
  theta: number,
  halfSize: number,
  height: number,
  tier: GemTierSpec,
): THREE.Vector3 {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const denom = Math.pow(
    Math.pow(Math.abs(cos), tier.exponent) +
      Math.pow(Math.abs(sin), tier.exponent),
    1 / tier.exponent,
  );
  const radialScale = (halfSize * tier.scale) / denom;
  return new THREE.Vector3(
    radialScale * cos,
    height * tier.yRatio,
    -radialScale * sin,
  );
}

function pushOutwardTriangle(
  positions: number[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
): void {
  const ab = new THREE.Vector3().subVectors(b, a);
  const ac = new THREE.Vector3().subVectors(c, a);
  const normal = new THREE.Vector3().crossVectors(ab, ac);
  const centroid = new THREE.Vector3()
    .copy(a)
    .add(b)
    .add(c)
    .divideScalar(3);

  const flip = normal.dot(centroid) < 0;
  const p1 = a;
  const p2 = flip ? c : b;
  const p3 = flip ? b : c;

  positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
}

function buildMultiTierGemGeometry(
  options: GemProfileOptions,
): THREE.BufferGeometry {
  const {
    halfSize,
    height,
    table,
    star,
    girdleTop,
    girdleBottom,
    pavilionMid,
  } = options;

  const tableCenter = new THREE.Vector3(0, height * table.yRatio, 0);
  const culet = new THREE.Vector3(0, -height * 0.5, 0);

  const tableRing: THREE.Vector3[] = [];
  const starRing: THREE.Vector3[] = [];
  const girdleTopRing: THREE.Vector3[] = [];
  const girdleBottomRing: THREE.Vector3[] = [];
  const pavilionRing: THREE.Vector3[] = [];

  for (let k = 0; k < HALF_SEGMENTS; k += 1) {
    const evenTheta = (2 * k * Math.PI * 2) / SEGMENTS;
    const oddTheta = ((2 * k + 1) * Math.PI * 2) / SEGMENTS;
    tableRing.push(sampleGemPoint(evenTheta, halfSize, height, table));
    starRing.push(sampleGemPoint(oddTheta, halfSize, height, star));
    pavilionRing.push(sampleGemPoint(evenTheta, halfSize, height, pavilionMid));
  }

  for (let i = 0; i < SEGMENTS; i += 1) {
    const theta = (i * Math.PI * 2) / SEGMENTS;
    girdleTopRing.push(sampleGemPoint(theta, halfSize, height, girdleTop));
    girdleBottomRing.push(
      sampleGemPoint(theta, halfSize, height, girdleBottom),
    );
  }

  const positions: number[] = [];

  // Crown: table facets, star facets, bezel facets, and upper girdle facets
  for (let k = 0; k < HALF_SEGMENTS; k += 1) {
    const nextK = (k + 1) % HALF_SEGMENTS;
    const a = 2 * k;
    const b = (2 * k + 1) % SEGMENTS;
    const c = (2 * k + 2) % SEGMENTS;

    const t0 = tableRing[k];
    const t1 = tableRing[nextK];
    const s = starRing[k];
    const gtA = girdleTopRing[a];
    const gtB = girdleTopRing[b];
    const gtC = girdleTopRing[c];

    pushOutwardTriangle(positions, tableCenter, t0, t1);
    pushOutwardTriangle(positions, t0, t1, s);
    pushOutwardTriangle(positions, t0, s, gtA);
    pushOutwardTriangle(positions, s, gtB, gtA);
    pushOutwardTriangle(positions, s, gtC, gtB);
    pushOutwardTriangle(positions, t1, gtC, s);
  }

  // Thin faceted girdle
  for (let i = 0; i < SEGMENTS; i += 1) {
    const nextI = (i + 1) % SEGMENTS;
    const gt0 = girdleTopRing[i];
    const gt1 = girdleTopRing[nextI];
    const gb0 = girdleBottomRing[i];
    const gb1 = girdleBottomRing[nextI];

    pushOutwardTriangle(positions, gt0, gb0, gt1);
    pushOutwardTriangle(positions, gt1, gb0, gb1);
  }

  // Pavilion: lower girdle facets, mid-pavilion tier, and pavilion mains to culet
  for (let k = 0; k < HALF_SEGMENTS; k += 1) {
    const nextK = (k + 1) % HALF_SEGMENTS;
    const a = 2 * k;
    const b = (2 * k + 1) % SEGMENTS;
    const c = (2 * k + 2) % SEGMENTS;

    const gbA = girdleBottomRing[a];
    const gbB = girdleBottomRing[b];
    const gbC = girdleBottomRing[c];
    const p0 = pavilionRing[k];
    const p1 = pavilionRing[nextK];

    pushOutwardTriangle(positions, gbA, p0, gbB);
    pushOutwardTriangle(positions, gbB, p1, gbC);
    pushOutwardTriangle(positions, gbB, p0, p1);
    pushOutwardTriangle(positions, p0, culet, p1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

/**
 * Builds a multi-tier round brilliant-cut gemstone BufferGeometry centered around (0, 0, 0)
 * with flat facet normals (table, star, bezel, upper/lower girdle, pavilion mains, and culet).
 */
export function createBrilliantCutGeometry(
  radius = 0.22,
  height = 0.18,
): THREE.BufferGeometry {
  const safeRadius = positiveOrDefault(radius, 0.22);
  const safeHeight = positiveOrDefault(height, 0.18);

  return buildMultiTierGemGeometry({
    halfSize: safeRadius,
    height: safeHeight,
    table: { scale: 0.56, yRatio: 0.5, exponent: 2 },
    star: { scale: 0.78, yRatio: 0.3, exponent: 2 },
    girdleTop: { scale: 1.0, yRatio: 0.05, exponent: 2 },
    girdleBottom: { scale: 1.0, yRatio: -0.01, exponent: 2 },
    pavilionMid: { scale: 0.44, yRatio: -0.27, exponent: 2 },
  });
}

/**
 * Builds a multi-tier cushion-cut gemstone BufferGeometry with a superelliptical squircle
 * silhouette, softly rounded corners, thin girdle, and faceted pavilion.
 */
export function createCushionCutGeometry(
  size = 0.28,
  height = 0.2,
): THREE.BufferGeometry {
  const safeSize = positiveOrDefault(size, 0.28);
  const safeHeight = positiveOrDefault(height, 0.2);

  return buildMultiTierGemGeometry({
    halfSize: safeSize * 0.5,
    height: safeHeight,
    table: { scale: 0.58, yRatio: 0.5, exponent: 3.2 },
    star: { scale: 0.8, yRatio: 0.3, exponent: 3.1 },
    girdleTop: { scale: 1.0, yRatio: 0.05, exponent: 3.1 },
    girdleBottom: { scale: 1.0, yRatio: -0.01, exponent: 3.1 },
    pavilionMid: { scale: 0.46, yRatio: -0.27, exponent: 2.5 },
  });
}
