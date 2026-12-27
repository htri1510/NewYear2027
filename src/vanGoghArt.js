// ============================================================
// VAN GOGH "SUNFLOWERS" — 3D LIGHT PAINTING GENERATOR
// Procedural 3D particle interpretation inspired by Van Gogh's
// iconic "Sunflowers":
//   - Soft luminous cerulean-cream & pale gold studio backdrop
//   - Sculptural ochre & teal glazed ceramic vase with rim sheen
//   - 9 radiant layered sunflowers (warm amber centers, spiraling
//     golden petals, expressive thick impasto stroke particles)
//   - Curved dark olive-emerald stems and curling leaves
// ============================================================

import { PALETTES } from './config.js';
import { createRNG, lerp, randRange } from './math.js';

function mixCol(a, b, t) {
  return [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t),
  ];
}

function writeCol(arr, idx, c, bright = 1.0) {
  arr[idx] = Math.min(1, c[0] * bright);
  arr[idx + 1] = Math.min(1, c[1] * bright);
  arr[idx + 2] = Math.min(1, c[2] * bright);
}

export function generateSunflowersData(totalParticles, aspect = 16 / 9) {
  const rng = createRNG(18880815);
  const scale = aspect < 0.92 ? 0.78 : 1.0;

  const sfGoldDeep = [0.92, 0.58, 0.08];
  const sfGoldBright = [1.00, 0.82, 0.20];
  const sfLemon = [1.00, 0.94, 0.44];
  const sfAmber = [0.76, 0.36, 0.06];
  const sfSeedDark = [0.38, 0.20, 0.05];
  const sfStem = [0.22, 0.44, 0.16];
  const sfStemLight = [0.42, 0.62, 0.22];
  const sfVaseTop = [0.96, 0.86, 0.50];
  const sfVaseBottom = [0.80, 0.52, 0.14];
  const sfVaseBand = [0.16, 0.44, 0.50];
  const sfBgTeal = [0.16, 0.34, 0.44];
  const sfBgGold = [0.38, 0.34, 0.18];

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  const flowerCount = Math.floor(totalParticles * 0.52);
  const stemCount = Math.floor(totalParticles * 0.14);
  const vaseCount = Math.floor(totalParticles * 0.22);
  const auraCount = totalParticles - flowerCount - stemCount - vaseCount;

  // 9 expressive sunflower heads arranged asymmetrically above the vase
  const blooms = [
    { x:  0.00, y:  2.75, z:  0.20, r: 0.96, tiltX:  0.10, tiltY:  0.00, petals: 18 },
    { x: -1.42, y:  1.95, z:  0.35, r: 0.92, tiltX:  0.08, tiltY: -0.35, petals: 16 },
    { x:  1.35, y:  2.05, z:  0.15, r: 0.88, tiltX:  0.06, tiltY:  0.32, petals: 16 },
    { x: -0.32, y:  1.32, z:  0.55, r: 1.05, tiltX:  0.12, tiltY: -0.10, petals: 20 },
    { x:  0.98, y:  0.88, z:  0.48, r: 0.86, tiltX:  0.16, tiltY:  0.28, petals: 16 },
    { x: -1.95, y:  0.72, z:  0.05, r: 0.82, tiltX:  0.22, tiltY: -0.46, petals: 14 },
    { x:  1.98, y:  0.82, z: -0.10, r: 0.78, tiltX:  0.18, tiltY:  0.48, petals: 14 },
    { x: -0.92, y:  0.38, z:  0.65, r: 0.84, tiltX:  0.20, tiltY: -0.22, petals: 16 },
    { x:  0.34, y:  0.18, z:  0.70, r: 0.82, tiltX:  0.24, tiltY:  0.14, petals: 15 },
  ];

  let ptr = 0;

  // 1) Radiant Layered Sunflower Heads
  for (let i = 0; i < flowerCount && ptr < totalParticles; i++, ptr++) {
    const b = blooms[i % blooms.length];
    const pIdx = ptr * 3;
    const isCenter = rng() < 0.34;
    let lx = 0, ly = 0, lz = 0;

    if (isCenter) {
      // Fibonacci spiral sunflower seed disc!
      const idx = (i % 120) / 120;
      const r = Math.sqrt(idx) * b.r * 0.44;
      const a = i * 2.3999632; // Golden angle
      lx = Math.cos(a) * r;
      ly = Math.sin(a) * r;
      lz = (1 - idx) * 0.22;
      const col = rng() < 0.42
        ? sfSeedDark
        : mixCol(sfAmber, sfGoldDeep, idx * 0.75 + rng() * 0.25);
      writeCol(colors, pIdx, col, randRange(rng, 0.90, 1.25));
      sizes[ptr] = randRange(rng, 1.15, 2.15);
    } else {
      // Expressive impasto flame-yellow petals radiating in 2 layered rings
      const petal = Math.floor(rng() * b.petals);
      const layer = rng() < 0.5 ? 0 : 1;
      const pa = ((petal + layer * 0.5) / b.petals) * Math.PI * 2;
      const t = Math.pow(rng(), 0.72);
      const r = lerp(b.r * 0.38, b.r * (layer === 0 ? 1.14 : 0.98), t);
      const spread = randRange(rng, -0.14, 0.14) * Math.sin(t * Math.PI);
      lx = Math.cos(pa + spread) * r;
      ly = Math.sin(pa + spread) * r;
      lz = Math.sin(t * Math.PI) * 0.12 - layer * 0.08;
      const col = t > 0.72
        ? mixCol(sfGoldBright, sfLemon, rng())
        : mixCol(sfGoldDeep, sfGoldBright, t);
      writeCol(colors, pIdx, col, randRange(rng, 0.96, 1.34));
      sizes[ptr] = randRange(rng, 1.15, 2.3);
    }

    // Apply subtle 3D bloom tilt
    const rx = lx * Math.cos(b.tiltY) + lz * Math.sin(b.tiltY);
    const rz = -lx * Math.sin(b.tiltY) + lz * Math.cos(b.tiltY);
    const ry = ly * Math.cos(b.tiltX) - rz * Math.sin(b.tiltX);
    const finalZ = ly * Math.sin(b.tiltX) + rz * Math.cos(b.tiltX);

    positions[pIdx] = (b.x + rx) * scale;
    positions[pIdx + 1] = (b.y + ry) * scale;
    positions[pIdx + 2] = (b.z + finalZ) * scale;
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 2) Curved Olive-Emerald Stems & Curling Leaves connecting blooms into the vase
  for (let i = 0; i < stemCount && ptr < totalParticles; i++, ptr++) {
    const b = blooms[i % blooms.length];
    const t = rng();
    const anchorX = b.x * 0.28;
    const anchorY = -0.35;
    const cx = lerp(anchorX, b.x, t) + Math.sin(t * Math.PI) * (b.x * 0.12);
    const cy = lerp(anchorY, b.y, t);
    const cz = lerp(0.0, b.z, t) - 0.12;
    const spread = randRange(rng, -0.10, 0.10);

    const pIdx = ptr * 3;
    positions[pIdx] = (cx + spread) * scale;
    positions[pIdx + 1] = cy * scale;
    positions[pIdx + 2] = cz * scale;
    writeCol(colors, pIdx, mixCol(sfStem, sfStemLight, rng()), randRange(rng, 0.88, 1.24));
    sizes[ptr] = randRange(rng, 1.0, 1.9);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 3) Sculptural Glazed Ochre Ceramic Vase (3D revolved surface)
  for (let i = 0; i < vaseCount && ptr < totalParticles; i++, ptr++) {
    const h = rng(); // 0 bottom .. 1 rim
    const y = lerp(-3.25, -0.22, h);
    // Classic rounded Van Gogh amphora profile
    const r = 0.72 + Math.sin(h * Math.PI) * 0.62 - (h > 0.78 ? (h - 0.78) * 0.9 : 0);
    const a = randRange(rng, 0, Math.PI * 2);

    const pIdx = ptr * 3;
    positions[pIdx] = Math.cos(a) * r * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = Math.sin(a) * r * scale;

    // Iconic horizontal teal-blue ceramic stripe around middle of vase!
    const isBand = h > 0.48 && h < 0.54;
    const col = isBand
      ? sfVaseBand
      : mixCol(sfVaseBottom, sfVaseTop, h * (0.65 + 0.35 * Math.max(0, Math.cos(a - 0.7))));
    writeCol(colors, pIdx, col, isBand ? 1.15 : randRange(rng, 0.86, 1.22));
    sizes[ptr] = randRange(rng, 1.05, 2.05);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 4) Soft Impressionist Backdrop Halo & Horizon Table Line
  for (let i = 0; ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const isTable = rng() < 0.25;
    if (isTable) {
      positions[pIdx] = randRange(rng, -5.2, 5.2) * scale;
      positions[pIdx + 1] = randRange(rng, -3.55, -2.95) * scale;
      positions[pIdx + 2] = randRange(rng, -1.2, 0.8) * scale;
      writeCol(colors, pIdx, mixCol(sfGoldDeep, sfVaseTop, rng() * 0.4), randRange(rng, 0.55, 0.90));
    } else {
      const a = randRange(rng, 0, Math.PI * 2);
      const r = randRange(rng, 2.8, 6.2) * scale;
      positions[pIdx] = Math.cos(a) * r * 1.18;
      positions[pIdx + 1] = (Math.sin(a) * r * 0.76 + 0.5);
      positions[pIdx + 2] = randRange(rng, -2.6, -1.2) * scale;
      const col = rng() < 0.55 ? sfBgTeal : sfBgGold;
      writeCol(colors, pIdx, col, randRange(rng, 0.55, 0.92));
    }
    sizes[ptr] = randRange(rng, 0.95, 1.9);
    phase[ptr] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}

/**
 * Van Gogh "Café Terrace at Night" — 3D Light Painting Generator
 * Warm saffron-gold glowing café terrace & awning on the left, deep cobalt
 * starry night sky above, perspective cobblestone street & distant lanterns.
 */
export function generateCafeTerraceData(totalParticles, aspect = 16 / 9) {
  const rng = createRNG(18880916);
  const scale = aspect < 0.92 ? 0.78 : 1.0;

  const awningGold = [1.00, 0.84, 0.22];
  const cafeAmber = [0.98, 0.60, 0.12];
  const wallWarm = [0.88, 0.56, 0.18];
  const skyDeep = [0.06, 0.12, 0.36];
  const skyCobalt = [0.14, 0.30, 0.72];
  const streetBlue = [0.14, 0.18, 0.34];
  const streetGold = [0.82, 0.64, 0.28];
  const buildingDark = [0.12, 0.15, 0.24];
  const starWhite = [1.00, 0.96, 0.76];

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  const cafeCount = Math.floor(totalParticles * 0.34);
  const skyCount = Math.floor(totalParticles * 0.28);
  const streetCount = Math.floor(totalParticles * 0.24);
  const rightCount = totalParticles - cafeCount - skyCount - streetCount;

  let ptr = 0;

  // 1) Radiant golden-amber café façade, awning & warm terrace lantern on the left
  for (let i = 0; i < cafeCount && ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const isAwning = rng() < 0.28;
    const isLamp = rng() < 0.12;
    if (isLamp) {
      const a = randRange(rng, 0, Math.PI * 2);
      const r = Math.pow(rng(), 0.7) * 0.42;
      positions[pIdx] = (-1.15 + Math.cos(a) * r) * scale;
      positions[pIdx + 1] = (0.45 + Math.sin(a) * r) * scale;
      positions[pIdx + 2] = 0.65 * scale;
      writeCol(colors, pIdx, starWhite, 1.4);
      sizes[ptr] = randRange(rng, 1.35, 2.5);
    } else if (isAwning) {
      const u = rng();
      const v = rng();
      positions[pIdx] = lerp(-4.8, -0.8, u) * scale;
      positions[pIdx + 1] = (lerp(1.45, 0.75, v) + (1 - u) * 0.25) * scale;
      positions[pIdx + 2] = (lerp(-0.2, 0.8, v)) * scale;
      writeCol(colors, pIdx, mixCol(awningGold, cafeAmber, v * 0.55), randRange(rng, 1.0, 1.36));
      sizes[ptr] = randRange(rng, 1.1, 2.1);
    } else {
      const x = randRange(rng, -4.9, -1.0);
      const y = randRange(rng, -2.5, 3.2);
      const z = lerp(-0.8, 0.4, (x + 4.9) / 3.9);
      const isLit = y < 1.2;
      positions[pIdx] = x * scale;
      positions[pIdx + 1] = y * scale;
      positions[pIdx + 2] = z * scale;
      const col = isLit ? mixCol(cafeAmber, wallWarm, rng()) : mixCol(wallWarm, buildingDark, 0.42);
      writeCol(colors, pIdx, col, isLit ? randRange(rng, 0.92, 1.28) : randRange(rng, 0.72, 1.02));
      sizes[ptr] = randRange(rng, 1.0, 2.0);
    }
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 2) Deep cobalt starry sky wedged above the narrow cobblestone lane
  for (let i = 0; i < skyCount && ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const isStar = rng() < 0.09;
    const x = randRange(rng, -1.6, 3.8);
    const y = randRange(rng, 0.6, 3.6);
    const z = -1.65 + randRange(rng, -0.35, 0.25);
    positions[pIdx] = x * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = z * scale;
    if (isStar) {
      writeCol(colors, pIdx, starWhite, randRange(rng, 1.15, 1.42));
      sizes[ptr] = randRange(rng, 1.6, 2.8);
    } else {
      writeCol(colors, pIdx, mixCol(skyDeep, skyCobalt, rng()), randRange(rng, 0.80, 1.22));
      sizes[ptr] = randRange(rng, 1.0, 2.1);
    }
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 3) Perspective cobblestone street radiating from horizon with golden reflections
  for (let i = 0; i < streetCount && ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const depthT = rng(); // 0 horizon .. 1 foreground
    const y = lerp(-0.55, -3.55, depthT);
    const halfSpan = lerp(0.95, 5.2, depthT);
    const x = lerp(-halfSpan, halfSpan, rng());
    const z = lerp(-1.5, 1.2, depthT);
    const isReflect = x < lerp(0.4, 1.6, depthT) && rng() < 0.58;
    positions[pIdx] = x * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = z * scale;
    const col = isReflect
      ? mixCol(streetGold, awningGold, rng() * 0.55)
      : mixCol(streetBlue, streetGold, rng() * 0.25);
    writeCol(colors, pIdx, col, isReflect ? randRange(rng, 0.88, 1.22) : randRange(rng, 0.65, 0.98));
    sizes[ptr] = randRange(rng, 1.0, 2.0);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 4) Dark silhouetted right-side street buildings with tiny glowing windows
  for (let i = 0; ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const x = randRange(rng, 1.6, 5.1);
    const y = randRange(rng, -2.5, 3.1);
    const z = lerp(-0.9, 0.6, (x - 1.6) / 3.5);
    const isWin = Math.abs(Math.sin(x * 2.5)) > 0.82 && Math.abs(Math.sin(y * 1.9)) > 0.78 && y < 2.2;
    positions[pIdx] = x * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = z * scale;
    writeCol(colors, pIdx, isWin ? awningGold : buildingDark, isWin ? 1.25 : randRange(rng, 0.62, 0.92));
    sizes[ptr] = isWin ? randRange(rng, 1.4, 2.3) : randRange(rng, 1.0, 1.9);
    phase[ptr] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}
