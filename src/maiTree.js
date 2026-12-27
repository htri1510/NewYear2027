// ============================================================
// 3D GOLDEN APRICOT TREE (CÂY MAI VÀNG BONSAI) GENERATOR
// Creates a sculptural, natural multi-level branching tree
// with 3 distinct color groups:
//   1. Brown-Gold: gnarled roots, curved ancient trunk, branches
//   2. Natural Green: clusters of graceful oval leaves
//   3. Radiant Gold: clustered 5-petal mai blossoms & stamens
// ============================================================

import { PALETTES } from './config.js';
import { createRNG, lerp, randRange } from './math.js';

function normalize(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function buildBasis(dir) {
  const d = normalize(dir);
  const up = Math.abs(d[1]) > 0.88 ? [1, 0, 0] : [0, 1, 0];
  const right = normalize(cross(up, d));
  const forward = normalize(cross(d, right));
  return { right, forward, dir: d };
}

function pushColor(arr, idx, c, brightness = 1) {
  arr[idx] = Math.min(1, c[0] * brightness);
  arr[idx + 1] = Math.min(1, c[1] * brightness);
  arr[idx + 2] = Math.min(1, c[2] * brightness);
}

/**
 * Generates Float32Arrays for positions, colors, sizes, groups, and random seeds
 * representing a full 3D Golden Mai Tree centered around origin (y ~ -3.2 .. +4.3).
 */
export function generateMaiTreeData(totalParticles) {
  const rng = createRNG(20270206); // Deterministic beautiful silhouette

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  // Allocate proportions thoughtfully for lush golden canopy + crisp bonsai silhouette
  const rootCount = Math.floor(totalParticles * 0.07);
  const trunkCount = Math.floor(totalParticles * 0.22);
  const leafCount = Math.floor(totalParticles * 0.15);
  const groundAuraCount = Math.floor(totalParticles * 0.08);
  const blossomCount = totalParticles - rootCount - trunkCount - leafCount - groundAuraCount;

  // Build branching skeleton recursively
  const segments = []; // { a, b, r0, r1, depth }
  const flowerTips = []; // { pos, dir, scale }
  const leafTips = []; // { pos, dir, scale }

  // Sculptural S-curved main trunk (ancient bonsai feel)
  const trunkPts = [
    [0.00, -3.10, 0.00, 0.44],
    [-0.18, -2.35, 0.06, 0.37],
    [-0.36, -1.55, 0.14, 0.31],
    [-0.12, -0.70, 0.08, 0.26],
    [0.24,  0.10, -0.08, 0.22],
    [0.10,  0.95, -0.04, 0.18],
    [-0.16, 1.78, 0.06, 0.14],
    [-0.04, 2.55, 0.02, 0.095],
    [0.14,  3.22, -0.05, 0.055],
  ];

  for (let i = 0; i < trunkPts.length - 1; i++) {
    const p0 = trunkPts[i];
    const p1 = trunkPts[i + 1];
    segments.push({
      a: [p0[0], p0[1], p0[2]],
      b: [p1[0], p1[1], p1[2]],
      r0: p0[3],
      r1: p1[3],
      depth: 0,
      weight: (p0[3] + p1[3]) * 1.45,
    });
  }

  function growBranch(start, dir, length, radius, depth, maxDepth) {
    const steps = depth === 1 ? 3 : 2;
    let cur = start.slice();
    let curDir = normalize(dir);
    let curR = radius;

    for (let s = 0; s < steps; s++) {
      const segLen = (length / steps) * randRange(rng, 0.85, 1.15);
      // Organic upward reach mixed with graceful lateral spread
      const bend = [
        curDir[0] + randRange(rng, -0.22, 0.22),
        curDir[1] + randRange(rng, 0.03, 0.24) * (depth === 1 ? 0.65 : 1.0),
        curDir[2] + randRange(rng, -0.22, 0.22),
      ];
      curDir = normalize(bend);

      const next = [
        cur[0] + curDir[0] * segLen,
        cur[1] + curDir[1] * segLen,
        cur[2] + curDir[2] * segLen,
      ];
      const nextR = Math.max(0.018, curR * (depth === 1 ? 0.72 : 0.68));

      segments.push({
        a: cur,
        b: next,
        r0: curR,
        r1: nextR,
        depth,
        weight: (curR + nextR) * segLen * 1.2,
      });

      // Spawn twigs / flowers along intermediate nodes
      if (depth >= 1 && s >= 0) {
        if (depth >= 2 || rng() > 0.25) {
          flowerTips.push({ pos: next.slice(), dir: curDir.slice(), scale: randRange(rng, 0.85, 1.35) });
        }
        leafTips.push({ pos: next.slice(), dir: curDir.slice(), scale: randRange(rng, 0.8, 1.25) });
      }

      if (depth < maxDepth && s < steps - 1 && rng() > 0.3) {
        const sideYaw = randRange(rng, -1.0, 1.0);
        const sideDir = normalize([
          curDir[0] + Math.sin(sideYaw) * 0.62,
          curDir[1] + randRange(rng, 0.12, 0.38),
          curDir[2] + Math.cos(sideYaw) * 0.62,
        ]);
        growBranch(next, sideDir, segLen * randRange(rng, 1.05, 1.45), nextR * 0.82, depth + 1, maxDepth);
      }

      cur = next;
      curR = nextR;
    }

    // End tip always gets lush blossoms and leaves
    flowerTips.push({ pos: cur.slice(), dir: curDir.slice(), scale: randRange(rng, 1.05, 1.55) });
    leafTips.push({ pos: cur.slice(), dir: curDir.slice(), scale: randRange(rng, 0.9, 1.35) });

    if (depth < maxDepth) {
      const childCount = depth === 1 ? 3 : 2;
      for (let c = 0; c < childCount; c++) {
        const yaw = randRange(rng, 0, Math.PI * 2);
        const spread = depth === 1 ? randRange(rng, 0.45, 0.82) : randRange(rng, 0.42, 0.78);
        const childDir = normalize([
          curDir[0] * 0.65 + Math.cos(yaw) * spread,
          curDir[1] * 0.58 + randRange(rng, 0.18, 0.48),
          curDir[2] * 0.65 + Math.sin(yaw) * spread,
        ]);
        growBranch(
          cur,
          childDir,
          length * randRange(rng, 0.55, 0.76),
          curR * 0.82,
          depth + 1,
          maxDepth
        );
      }
    }
  }

  // Primary sculptural boughs arranged asymmetrically in 360° (iconic Mai Bonsai balance)
  const primaryBranches = [
    // Low sweeping left bough
    { idx: 2, dir: [-0.88, 0.28, 0.22], len: 2.35, r: 0.145 },
    // Low right-back bough
    { idx: 3, dir: [0.84, 0.34, -0.32], len: 2.25, r: 0.135 },
    // Mid front-right spreading bough
    { idx: 4, dir: [0.76, 0.46, 0.52], len: 2.15, r: 0.125 },
    // Mid back-left bough
    { idx: 4, dir: [-0.62, 0.42, -0.68], len: 2.05, r: 0.118 },
    // Mid-high left bough
    { idx: 5, dir: [-0.82, 0.52, -0.18], len: 1.85, r: 0.105 },
    // Mid-high right bough
    { idx: 5, dir: [0.68, 0.56, 0.42], len: 1.78, r: 0.098 },
    // Upper front-left
    { idx: 6, dir: [-0.46, 0.68, 0.58], len: 1.55, r: 0.088 },
    // Upper back-right
    { idx: 6, dir: [0.54, 0.72, -0.44], len: 1.48, r: 0.082 },
    // Crown branches
    { idx: 7, dir: [0.36, 0.84, 0.26], len: 1.18, r: 0.068 },
    { idx: 7, dir: [-0.40, 0.82, -0.22], len: 1.12, r: 0.065 },
    { idx: 8, dir: [0.06, 0.96, 0.04], len: 0.92, r: 0.052 },
  ];

  for (const b of primaryBranches) {
    const p = trunkPts[b.idx];
    growBranch([p[0], p[1], p[2]], b.dir, b.len, b.r, 1, 3);
  }

  // Extra mid-branch blossom density near the crown so top silhouette looks rich
  const topAnchor = trunkPts[trunkPts.length - 1];
  for (let i = 0; i < 14; i++) {
    const a = randRange(rng, 0, Math.PI * 2);
    const rr = randRange(rng, 0.15, 0.95);
    flowerTips.push({
      pos: [
        topAnchor[0] + Math.cos(a) * rr,
        topAnchor[1] + randRange(rng, -0.1, 0.85),
        topAnchor[2] + Math.sin(a) * rr,
      ],
      dir: [0, 1, 0],
      scale: randRange(rng, 0.9, 1.3),
    });
  }

  // Helper cursor
  let ptr = 0;

  // 1) Roots (flared ancient bonsai base gripping the dark golden soil disc)
  const rootBranches = 7;
  for (let i = 0; i < rootCount && ptr < totalParticles; i++, ptr++) {
    const ri = i % rootBranches;
    const baseAngle = (ri / rootBranches) * Math.PI * 2 + randRange(rng, -0.14, 0.14);
    const t = Math.pow(rng(), 0.78);
    const reach = lerp(0.18, 1.55, t);
    const angle = baseAngle + Math.sin(t * 4.5) * 0.16;
    const r = lerp(0.24, 0.045, t) * (0.45 + 0.55 * rng());
    const ringA = randRange(rng, 0, Math.PI * 2);

    const cx = Math.cos(angle) * reach;
    const cz = Math.sin(angle) * reach;
    const cy = -3.10 + Math.pow(1 - t, 1.8) * 0.52 - t * 0.08 + Math.sin(t * Math.PI) * 0.06;

    const pIdx = ptr * 3;
    positions[pIdx] = cx + Math.cos(ringA) * r;
    positions[pIdx + 1] = cy + Math.sin(ringA) * r * 0.55;
    positions[pIdx + 2] = cz + Math.sin(ringA) * r;

    const mix = rng();
    const c = mix < 0.55 ? PALETTES.trunkDark : mix < 0.88 ? PALETTES.trunkMid : PALETTES.trunkGold;
    pushColor(colors, pIdx, c, randRange(rng, 0.78, 1.15));
    sizes[ptr] = randRange(rng, 1.0, 2.0);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 2) Trunk & Branches (weighted by surface area so thick trunk stays solid & luminous)
  let totalWeight = 0;
  for (const seg of segments) totalWeight += seg.weight;
  const cdf = new Float32Array(segments.length);
  let acc = 0;
  for (let i = 0; i < segments.length; i++) {
    acc += segments[i].weight / totalWeight;
    cdf[i] = acc;
  }

  function pickSegment() {
    const u = rng();
    let lo = 0, hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }
    return segments[lo];
  }

  for (let i = 0; i < trunkCount && ptr < totalParticles; i++, ptr++) {
    const seg = pickSegment();
    const t = rng();
    const px = lerp(seg.a[0], seg.b[0], t);
    const py = lerp(seg.a[1], seg.b[1], t);
    const pz = lerp(seg.a[2], seg.b[2], t);
    const rad = lerp(seg.r0, seg.r1, t);

    const basis = buildBasis([seg.b[0] - seg.a[0], seg.b[1] - seg.a[1], seg.b[2] - seg.a[2]]);
    const a = randRange(rng, 0, Math.PI * 2);
    // Concentrate near bark surface with slight core fill for rich 3D volume
    const rr = rad * (0.65 + 0.35 * Math.sqrt(rng()));
    // Subtle bark twist texture
    const bark = 1 + 0.08 * Math.sin(a * 5 + py * 6);

    const pIdx = ptr * 3;
    positions[pIdx] = px + (basis.right[0] * Math.cos(a) + basis.forward[0] * Math.sin(a)) * rr * bark;
    positions[pIdx + 1] = py + (basis.right[1] * Math.cos(a) + basis.forward[1] * Math.sin(a)) * rr * bark;
    positions[pIdx + 2] = pz + (basis.right[2] * Math.cos(a) + basis.forward[2] * Math.sin(a)) * rr * bark;

    const goldHighlight = rng();
    let col;
    if (goldHighlight < 0.20) col = PALETTES.trunkGold;
    else if (goldHighlight < 0.62) col = PALETTES.trunkMid;
    else col = PALETTES.trunkDark;

    pushColor(colors, pIdx, col, randRange(rng, 0.85, 1.25));
    sizes[ptr] = seg.depth === 0 ? randRange(rng, 1.2, 2.3) : randRange(rng, 0.9, 1.8);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 3) Natural Green Leaves clustered around twigs
  for (let i = 0; i < leafCount && ptr < totalParticles; i++, ptr++) {
    const tip = leafTips[Math.floor(rng() * leafTips.length)];
    const yaw = randRange(rng, 0, Math.PI * 2);
    const pitch = randRange(rng, -0.45, 0.65);
    const offsetR = randRange(rng, 0.06, 0.42) * tip.scale;

    const ox = tip.pos[0] + Math.cos(yaw) * offsetR;
    const oy = tip.pos[1] + Math.sin(pitch) * offsetR * 0.55;
    const oz = tip.pos[2] + Math.sin(yaw) * offsetR;

    // Tiny elongated oval leaf blade
    const u = randRange(rng, -1, 1);
    const v = randRange(rng, -1, 1) * Math.sqrt(Math.max(0.01, 1 - u * u));
    const leafLen = 0.22 * tip.scale;
    const leafWid = 0.075 * tip.scale;
    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);

    const pIdx = ptr * 3;
    positions[pIdx] = ox + dx * u * leafLen - dz * v * leafWid;
    positions[pIdx + 1] = oy + u * leafLen * 0.25 + v * leafWid * 0.4;
    positions[pIdx + 2] = oz + dz * u * leafLen + dx * v * leafWid;

    const m = rng();
    const col = m < 0.35 ? PALETTES.leafDeep : m < 0.80 ? PALETTES.leafBright : PALETTES.leafYoung;
    pushColor(colors, pIdx, col, randRange(rng, 0.82, 1.18));
    sizes[ptr] = randRange(rng, 0.9, 1.75);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 4) Golden Ground Aura / Fallen Mai Petals pedestal
  for (let i = 0; i < groundAuraCount && ptr < totalParticles; i++, ptr++) {
    const isHalo = rng() < 0.32;
    const a = randRange(rng, 0, Math.PI * 2);
    const pIdx = ptr * 3;
    if (isHalo) {
      // Soft floating golden sparkles enveloping the tree canopy
      const h = randRange(rng, -2.5, 3.8);
      const r = randRange(rng, 1.8, 4.4) * (1 - Math.abs(h - 0.8) / 5.2);
      positions[pIdx] = Math.cos(a) * r;
      positions[pIdx + 1] = h;
      positions[pIdx + 2] = Math.sin(a) * r;
      pushColor(colors, pIdx, rng() < 0.5 ? PALETTES.blossomSoft : PALETTES.champagneWhite, randRange(rng, 0.7, 1.15));
      sizes[ptr] = randRange(rng, 0.65, 1.35);
    } else {
      // Graceful golden ring & fallen petals at the base of the ancient tree
      const r = Math.pow(rng(), 0.58) * 3.1;
      positions[pIdx] = Math.cos(a) * r;
      positions[pIdx + 1] = -3.14 + randRange(rng, -0.05, 0.14) + Math.sin(r * 2.5) * 0.03;
      positions[pIdx + 2] = Math.sin(a) * r;
      const isPetal = rng() < 0.45;
      pushColor(
        colors,
        pIdx,
        isPetal ? PALETTES.blossomBright : PALETTES.goldDeep,
        randRange(rng, 0.55, 1.05) * (1 - r / 3.9)
      );
      sizes[ptr] = isPetal ? randRange(rng, 1.1, 2.0) : randRange(rng, 0.7, 1.3);
    }
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 5) Radiant 5-Petal Mai Blossoms (Hoa Mai Vàng)
  // Group particles into miniature 5-petal flowers along every branch tip & cluster
  const flowerCount = Math.max(90, Math.floor(blossomCount / 22));
  const flowers = [];
  for (let f = 0; f < flowerCount; f++) {
    const tip = flowerTips[Math.floor(rng() * flowerTips.length)];
    const spreadA = randRange(rng, 0, Math.PI * 2);
    const spreadR = randRange(rng, 0.02, 0.52) * tip.scale;
    const fx = tip.pos[0] + Math.cos(spreadA) * spreadR;
    const fy = tip.pos[1] + randRange(rng, -0.22, 0.34) * tip.scale;
    const fz = tip.pos[2] + Math.sin(spreadA) * spreadR;
    const normal = normalize([
      Math.cos(spreadA) * 0.7 + randRange(rng, -0.35, 0.35),
      randRange(rng, 0.15, 0.95),
      Math.sin(spreadA) * 0.7 + randRange(rng, -0.35, 0.35),
    ]);
    const basis = buildBasis(normal);
    flowers.push({
      center: [fx, fy, fz],
      right: basis.right,
      forward: basis.forward,
      size: randRange(rng, 0.11, 0.25) * tip.scale,
      rot: randRange(rng, 0, Math.PI * 2),
    });
  }

  for (let i = 0; ptr < totalParticles; i++, ptr++) {
    const fl = flowers[i % flowers.length];
    const pIdx = ptr * 3;
    const isStamen = rng() < 0.16;

    if (isStamen) {
      // Warm orange-gold center stamen of Hoa Mai
      const sr = randRange(rng, 0, fl.size * 0.28);
      const sa = randRange(rng, 0, Math.PI * 2);
      const u = Math.cos(sa) * sr;
      const v = Math.sin(sa) * sr;
      positions[pIdx] = fl.center[0] + fl.right[0] * u + fl.forward[0] * v;
      positions[pIdx + 1] = fl.center[1] + fl.right[1] * u + fl.forward[1] * v;
      positions[pIdx + 2] = fl.center[2] + fl.right[2] * u + fl.forward[2] * v;
      pushColor(colors, pIdx, PALETTES.blossomStamen, randRange(rng, 1.0, 1.3));
      sizes[ptr] = randRange(rng, 1.1, 2.0);
    } else {
      // 5 distinct rounded golden petals
      const petal = Math.floor(rng() * 5);
      const pAngle = fl.rot + (petal / 5) * Math.PI * 2;
      const dist = Math.sqrt(rng()) * fl.size;
      const lobe = 0.55 + 0.45 * Math.sin(dist / fl.size * Math.PI);
      const spread = randRange(rng, -0.32, 0.32) * lobe;
      const u = Math.cos(pAngle + spread) * dist;
      const v = Math.sin(pAngle + spread) * dist;

      positions[pIdx] = fl.center[0] + fl.right[0] * u + fl.forward[0] * v;
      positions[pIdx + 1] = fl.center[1] + fl.right[1] * u + fl.forward[1] * v;
      positions[pIdx + 2] = fl.center[2] + fl.right[2] * u + fl.forward[2] * v;

      const m = rng();
      const col = m < 0.38 ? PALETTES.blossomCore : m < 0.80 ? PALETTES.blossomBright : PALETTES.blossomSoft;
      pushColor(colors, pIdx, col, randRange(rng, 0.98, 1.38));
      sizes[ptr] = randRange(rng, 1.15, 2.45);
    }
    phase[ptr] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}
