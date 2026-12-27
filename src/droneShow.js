// ============================================================
// 3D AERIAL LED DRONE SHOW FORMATION GENERATOR
// Simulates thousands of synchronized glowing sky drones arranged
// in a majestic 3D Golden Mai Blossom & Celestial Ring Mandala.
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
 * Generates Float32Arrays forming a symmetrical 3D Drone Light Show mandala:
 *   - Outer counter-rotating celestial LED rings with pulsing nodes
 *   - Giant 5-petal Golden Mai Blossom emblem floating in 3D space
 *   - Warm orange-gold glowing stamen core + inner orbiting halo stars
 *   - Crisp grid-like drone LED spacing feel (ordered, not messy cloud!)
 */
export function generateDroneShowData(totalParticles, aspect = 16 / 9) {
  const rng = createRNG(20270303);
  const scale = aspect < 0.92 ? 0.72 : 1.0;

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  const petalCount = Math.floor(totalParticles * 0.44);
  const coreCount = Math.floor(totalParticles * 0.14);
  const ringCount = Math.floor(totalParticles * 0.28);
  const crownStarCount = totalParticles - petalCount - coreCount - ringCount;

  let ptr = 0;

  // 1) Giant 5-Petal Sculptural Drone Mai Blossom
  const petals = 5;
  for (let i = 0; i < petalCount && ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const petal = i % petals;
    const baseAngle = (petal / petals) * Math.PI * 2 + Math.PI / 2;
    // Structured polar grid sampling mimics real choreographed LED drones
    const u = Math.pow(rng(), 0.62);
    const v = randRange(rng, -1, 1);
    const r = lerp(0.55, 3.65, u) * scale;
    const widthProfile = Math.sin(u * Math.PI) * 0.56;
    const angle = baseAngle + v * widthProfile;

    // Gentle cupped 3D blossom curvature
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    const z = Math.pow(u, 1.4) * 0.85 * scale - (v * v) * 0.35 * scale;

    positions[pIdx] = x;
    positions[pIdx + 1] = y;
    positions[pIdx + 2] = z;

    const isEdge = Math.abs(v) > 0.78 || u > 0.90;
    const col = isEdge
      ? mixCol(PALETTES.champagneWhite, PALETTES.goldBright, 0.35)
      : mixCol(PALETTES.blossomCore, PALETTES.blossomBright, u);
    writeCol(colors, pIdx, col, isEdge ? 1.38 : randRange(rng, 0.95, 1.25));
    sizes[ptr] = isEdge ? 1.85 : randRange(rng, 1.15, 1.85);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 2) Luminous Orange-Gold Drone Stamen Core & Radiating Filaments
  const rays = 15;
  for (let i = 0; i < coreCount && ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const isTip = i % 3 === 0;
    const ray = i % rays;
    const a = (ray / rays) * Math.PI * 2;
    const t = isTip ? 1.0 : rng();
    const r = t * 1.15 * scale;

    positions[pIdx] = Math.cos(a) * r;
    positions[pIdx + 1] = Math.sin(a) * r;
    positions[pIdx + 2] = (isTip ? 0.55 : t * 0.35) * scale + randRange(rng, -0.06, 0.06);

    const col = isTip ? PALETTES.champagneWhite : mixCol(PALETTES.blossomStamen, PALETTES.goldBright, t * 0.5);
    writeCol(colors, pIdx, col, isTip ? 1.4 : 1.12);
    sizes[ptr] = isTip ? 2.15 : 1.25;
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 3) Synchronized Outer 3D Celestial LED Rings (2 tilted orbital halos)
  for (let i = 0; i < ringCount && ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const ringIdx = i % 2;
    const slots = Math.floor(ringCount / 2);
    const k = Math.floor(i / 2);
    const a = (k / slots) * Math.PI * 2;
    const radius = (ringIdx === 0 ? 4.45 : 5.15) * scale;
    const lx = Math.cos(a) * radius;
    const ly = Math.sin(a) * radius;
    const lz = Math.sin(a * 6) * 0.25 * scale;

    // Slight orbital tilt gives clear 3D depth as camera drifts
    const tilt = ringIdx === 0 ? 0.24 : -0.28;
    positions[pIdx] = lx;
    positions[pIdx + 1] = ly * Math.cos(tilt) - lz * Math.sin(tilt);
    positions[pIdx + 2] = ly * Math.sin(tilt) + lz * Math.cos(tilt);

    const isAccent = k % 16 === 0;
    const col = isAccent
      ? PALETTES.fwBlue
      : ringIdx === 0
        ? mixCol(PALETTES.goldBright, PALETTES.champagneWhite, 0.45)
        : mixCol(PALETTES.snCyanMist, PALETTES.champagneWhite, 0.45);
    writeCol(colors, pIdx, col, isAccent ? 1.38 : 1.05);
    sizes[ptr] = isAccent ? 2.1 : 1.15;
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 4) 10 Floating Accent Drone Star Nodes framing the blossom
  const starNodes = 10;
  for (let i = 0; ptr < totalParticles; i++, ptr++) {
    const pIdx = ptr * 3;
    const node = i % starNodes;
    const a = (node / starNodes) * Math.PI * 2;
    const r = (node % 2 === 0 ? 5.6 : 4.0) * scale;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    const sz = Math.sin(a * 2) * 0.8 * scale;

    // Miniature 4-point LED diamond cluster per drone star
    const localR = Math.pow(rng(), 0.7) * 0.26 * scale;
    const la = randRange(rng, 0, Math.PI * 2);
    positions[pIdx] = sx + Math.cos(la) * localR;
    positions[pIdx + 1] = sy + Math.sin(la) * localR;
    positions[pIdx + 2] = sz + randRange(rng, -0.1, 0.1);

    const col = node % 2 === 0 ? PALETTES.champagneWhite : PALETTES.goldBright;
    writeCol(colors, pIdx, col, randRange(rng, 1.0, 1.35));
    sizes[ptr] = randRange(rng, 1.0, 1.9);
    phase[ptr] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}
