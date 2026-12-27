// ============================================================
// STARRY NIGHT — 3D PARTICLE ART GENERATOR
// Original procedural particle interpretation inspired by
// Van Gogh's "The Starry Night":
//   - Deep indigo, cobalt & cerulean swirling sky ribbons
//   - Iconic glowing central wind vortices
//   - Radiant crescent moon with warm concentric halo
//   - Golden glowing haloed stars across the night sky
//   - Foreground flame-shaped dark cypress tree silhouette
//   - Rolling hills & warm amber village lights along horizon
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

/**
 * Generates Float32Arrays forming a panoramic 3D Starry Night canvas in world space.
 */
export function generateStarryNightData(totalParticles, aspect = 16 / 9) {
  const rng = createRNG(18890601);
  const isPortrait = aspect < 0.92;

  const spanW = isPortrait ? 8.2 : 14.8;
  const spanH = isPortrait ? 8.4 : 7.8;
  const halfW = spanW * 0.5;
  const halfH = spanH * 0.5;

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  // Layer allocations
  const skyStreamCount = Math.floor(totalParticles * 0.42);
  const vortexCount = Math.floor(totalParticles * 0.18);
  const starCount = Math.floor(totalParticles * 0.14);
  const moonCount = Math.floor(totalParticles * 0.08);
  const cypressCount = Math.floor(totalParticles * 0.10);
  const hillCount = totalParticles - skyStreamCount - vortexCount - starCount - moonCount - cypressCount;

  let ptr = 0;

  // 1) Flowing cobalt / ultramarine / cerulean sky ribbons
  const ribbonCount = 26;
  for (let i = 0; i < skyStreamCount && ptr < totalParticles; i++, ptr++) {
    const rIdx = i % ribbonCount;
    const baseY = lerp(-halfH * 0.25, halfH * 0.95, rIdx / (ribbonCount - 1));
    const u = rng();
    const x = lerp(-halfW, halfW, u);
    const waveFreq = 0.65 + (rIdx % 4) * 0.16;
    const wavePhase = rIdx * 0.72;
    const y = baseY
      + Math.sin(x * waveFreq + wavePhase) * 0.52
      + Math.cos(x * 0.35 - wavePhase * 0.5) * 0.34
      + randRange(rng, -0.18, 0.18);
    // Gentle curved amphitheater Z-depth so camera feels immersed
    const z = -1.6 + (x / halfW) * (x / halfW) * 0.95 + Math.sin(y * 0.6) * 0.35 + randRange(rng, -0.25, 0.25);

    const pIdx = ptr * 3;
    positions[pIdx] = x;
    positions[pIdx + 1] = y;
    positions[pIdx + 2] = z;

    const band = Math.abs(Math.sin(x * 0.4 + rIdx * 0.55));
    let col;
    if (band < 0.35) col = mixCol(PALETTES.snDeepNight, PALETTES.snCobalt, rng());
    else if (band < 0.78) col = mixCol(PALETTES.snCobalt, PALETTES.snCerulean, rng());
    else col = mixCol(PALETTES.snCerulean, PALETTES.snCyanMist, rng() * 0.85);

    // Subtle golden shimmer woven into the upper sky currents
    if (rng() < 0.08) col = mixCol(col, PALETTES.snStarGold, 0.65);

    writeCol(colors, pIdx, col, randRange(rng, 0.82, 1.24));
    sizes[ptr] = randRange(rng, 1.05, 2.25);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 2) Iconic central swirling wind vortices
  const vortices = [
    { cx: -halfW * 0.12, cy: halfH * 0.26, rMax: spanH * 0.26, turns: 3.1, dir: 1 },
    { cx:  halfW * 0.24, cy: halfH * 0.10, rMax: spanH * 0.18, turns: 2.6, dir: -1 },
  ];
  for (let i = 0; i < vortexCount && ptr < totalParticles; i++, ptr++) {
    const v = vortices[i % vortices.length];
    const arm = i % 3;
    const t = Math.pow(rng(), 0.75);
    const angle = v.dir * (t * v.turns * Math.PI * 2 + (arm * Math.PI * 2) / 3);
    const radius = lerp(0.18, v.rMax, t) + randRange(rng, -0.10, 0.10);
    const x = v.cx + Math.cos(angle) * radius * 1.28;
    const y = v.cy + Math.sin(angle) * radius * 0.86;
    const z = -0.85 + Math.sin(angle) * 0.22 + randRange(rng, -0.12, 0.12);

    const pIdx = ptr * 3;
    positions[pIdx] = x;
    positions[pIdx + 1] = y;
    positions[pIdx + 2] = z;

    const mix = rng();
    let col;
    if (mix < 0.42) col = mixCol(PALETTES.snCobalt, PALETTES.snCyanMist, 0.55 + t * 0.35);
    else if (mix < 0.78) col = mixCol(PALETTES.snCerulean, PALETTES.snStarGold, 0.35 + (1 - t) * 0.35);
    else col = mixCol(PALETTES.snStarGold, PALETTES.snMoonCream, 0.55);

    writeCol(colors, pIdx, col, randRange(rng, 0.92, 1.35));
    sizes[ptr] = randRange(rng, 1.0, 2.3);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 3) Radiant haloed golden stars across the sky
  const stars = [
    { x: -halfW * 0.66, y: halfH * 0.62, r: 0.68 },
    { x: -halfW * 0.44, y: halfH * 0.76, r: 0.46 },
    { x: -halfW * 0.24, y: halfH * 0.64, r: 0.55 },
    { x:  halfW * 0.04, y: halfH * 0.72, r: 0.52 },
    { x:  halfW * 0.32, y: halfH * 0.60, r: 0.48 },
    { x: -halfW * 0.38, y: halfH * 0.30, r: 0.44 },
    { x:  halfW * 0.06, y: halfH * 0.02, r: 0.58 }, // Bright Venus star near horizon
    { x:  halfW * 0.46, y: halfH * 0.26, r: 0.42 },
    { x: -halfW * 0.56, y: halfH * 0.14, r: 0.36 },
  ];
  for (let i = 0; i < starCount && ptr < totalParticles; i++, ptr++) {
    const s = stars[i % stars.length];
    const ring = rng();
    const a = randRange(rng, 0, Math.PI * 2);
    // Dense glowing core + concentric Van Gogh golden halo rings
    let r;
    if (ring < 0.34) r = Math.pow(rng(), 0.7) * s.r * 0.32;
    else if (ring < 0.70) r = s.r * (0.48 + (rng() - 0.5) * 0.14);
    else r = s.r * (0.82 + (rng() - 0.5) * 0.18);

    const pIdx = ptr * 3;
    positions[pIdx] = s.x + Math.cos(a) * r;
    positions[pIdx + 1] = s.y + Math.sin(a) * r;
    positions[pIdx + 2] = -0.35 + randRange(rng, -0.1, 0.15);

    const col = ring < 0.45
      ? mixCol(PALETTES.snStarGold, PALETTES.snMoonCream, 0.75)
      : mixCol(PALETTES.snStarGold, PALETTES.goldDeep, rng() * 0.4);
    writeCol(colors, pIdx, col, ring < 0.4 ? 1.38 : randRange(rng, 0.92, 1.26));
    sizes[ptr] = ring < 0.35 ? randRange(rng, 1.6, 2.9) : randRange(rng, 1.0, 2.0);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 4) Luminous golden crescent moon (upper right) with warm halo
  const moonX = halfW * 0.68;
  const moonY = halfH * 0.60;
  const moonR = isPortrait ? 0.82 : 0.96;
  for (let i = 0; i < moonCount && ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const isHalo = rng() < 0.45;
    if (isHalo) {
      const a = randRange(rng, 0, Math.PI * 2);
      const r = moonR * randRange(rng, 1.15, 2.15);
      positions[pIdx] = moonX + Math.cos(a) * r;
      positions[pIdx + 1] = moonY + Math.sin(a) * r;
      positions[pIdx + 2] = -0.45 + randRange(rng, -0.12, 0.12);
      const col = mixCol(PALETTES.snStarGold, PALETTES.fwOrange, rng() * 0.45);
      writeCol(colors, pIdx, col, randRange(rng, 0.72, 1.15));
      sizes[ptr] = randRange(rng, 0.95, 2.0);
    } else {
      // Crescent body via rejection sampling
      let lx = 0, ly = 0;
      for (let k = 0; k < 10; k++) {
        lx = randRange(rng, -1, 1);
        ly = randRange(rng, -1, 1);
        const dMain = lx * lx + ly * ly;
        const dCut = (lx + 0.34) * (lx + 0.34) + (ly - 0.10) * (ly - 0.10);
        if (dMain <= 1.0 && dCut >= 0.64) break;
      }
      positions[pIdx] = moonX + lx * moonR;
      positions[pIdx + 1] = moonY + ly * moonR;
      positions[pIdx + 2] = -0.20 + randRange(rng, -0.06, 0.10);
      writeCol(colors, pIdx, mixCol(PALETTES.snStarGold, PALETTES.snMoonCream, 0.65), randRange(rng, 1.05, 1.38));
      sizes[ptr] = randRange(rng, 1.25, 2.45);
    }
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 5) Iconic foreground flame-shaped dark cypress tree silhouette (left foreground)
  const cypX = -halfW * 0.66;
  const cypBaseY = -halfH * 0.98;
  const cypHeight = spanH * 0.92;
  for (let i = 0; i < cypressCount && ptr < totalParticles; i++, ptr++) {
    const h = Math.pow(rng(), 0.85); // 0 bottom .. 1 tip
    const widthProfile = Math.sin(h * Math.PI) * (1 - h * 0.48) * (isPortrait ? 0.62 : 0.78);
    const sway = Math.sin(h * Math.PI * 2.2) * 0.34 + h * 0.25;
    const x = cypX + sway + randRange(rng, -widthProfile, widthProfile);
    const y = cypBaseY + h * cypHeight;
    const z = 0.85 + randRange(rng, -0.25, 0.35);

    const pIdx = ptr * 3;
    positions[pIdx] = x;
    positions[pIdx + 1] = y;
    positions[pIdx + 2] = z;

    const isRim = Math.abs(x - (cypX + sway)) > widthProfile * 0.65;
    const col = isRim
      ? mixCol(PALETTES.snCypressEdge, PALETTES.snCerulean, 0.25)
      : PALETTES.snCypressDark;
    writeCol(colors, pIdx, col, isRim ? 1.1 : randRange(rng, 0.7, 1.0));
    sizes[ptr] = randRange(rng, 1.2, 2.4);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 6) Rolling midnight horizon hills & tiny warm amber village windows
  for (let i = 0; ptr < totalParticles; i++, ptr++) {
    const isWindow = rng() < 0.14;
    const pIdx = ptr * 3;
    if (isWindow) {
      const x = randRange(rng, -halfW * 0.25, halfW * 0.85);
      const y = lerp(-halfH * 0.84, -halfH * 0.56, rng());
      positions[pIdx] = x;
      positions[pIdx + 1] = y;
      positions[pIdx + 2] = 0.25 + randRange(rng, -0.1, 0.15);
      writeCol(colors, pIdx, PALETTES.snVillageGold, randRange(rng, 1.0, 1.38));
      sizes[ptr] = randRange(rng, 1.3, 2.35);
    } else {
      const x = randRange(rng, -halfW, halfW);
      const hillTop = -halfH * 0.42
        + Math.sin(x * 0.45 + 0.6) * 0.52
        + Math.cos(x * 0.22) * 0.34;
      const y = lerp(-halfH * 0.98, hillTop, Math.pow(rng(), 0.75));
      positions[pIdx] = x;
      positions[pIdx + 1] = y;
      positions[pIdx + 2] = 0.10 + randRange(rng, -0.3, 0.25);
      const col = mixCol(PALETTES.snHillBlue, PALETTES.snDeepNight, rng() * 0.7);
      writeCol(colors, pIdx, col, randRange(rng, 0.78, 1.15));
      sizes[ptr] = randRange(rng, 1.1, 2.1);
    }
    phase[ptr] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}
