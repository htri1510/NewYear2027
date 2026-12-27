// ============================================================
// MONA LISA & REFERENCE PORTRAIT 3D PARTICLE GENERATORS
// Zero static image overlays, zero flat textured quads!
//   1. Mona Lisa: 100% procedural Renaissance sfumato particle
//      sculpture with warm golden chiaroscuro depth relief.
//   2. Reference Portrait: reads assets/images/portrait.jpg
//      (or .png) locally via offscreen HTML5 Canvas 2D and
//      converts luminance/RGB strictly into 3D light particles.
//      Gracefully falls back to a luminous modern muse portrait
//      if no photo file is placed yet.
// ============================================================

import { createRNG, lerp, randRange } from './math.js';

function mixCol(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function writeCol(arr, idx, c, bright = 1.0) {
  arr[idx] = Math.min(1, c[0] * bright);
  arr[idx + 1] = Math.min(1, c[1] * bright);
  arr[idx + 2] = Math.min(1, c[2] * bright);
}

/**
 * Procedural 3D Particle Interpretation of Leonardo da Vinci's "Mona Lisa".
 * Uses authentic Renaissance palette: warm amber-ivory face, dark chestnut hair & veil,
 * olive-umber draped robe, crossed hands, and misty distant mountain river valley.
 */
export function generateMonaLisaData(totalParticles, aspect = 16 / 9) {
  const rng = createRNG(15030501);
  const scale = aspect < 0.92 ? 0.78 : 1.0;

  const skinWarm = [0.95, 0.78, 0.56];
  const skinLight = [1.00, 0.89, 0.70];
  const skinShadow = [0.64, 0.44, 0.28];
  const hairDark = [0.22, 0.14, 0.08];
  const hairChestnut = [0.42, 0.25, 0.13];
  const robeDark = [0.16, 0.14, 0.10];
  const robeOlive = [0.34, 0.29, 0.16];
  const goldTrim = [0.84, 0.64, 0.24];
  const bgMist = [0.26, 0.34, 0.28];
  const bgSky = [0.40, 0.50, 0.44];
  const bgValley = [0.20, 0.24, 0.18];

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  const bgCount = Math.floor(totalParticles * 0.26);
  const robeCount = Math.floor(totalParticles * 0.30);
  const hairCount = Math.floor(totalParticles * 0.18);
  const faceCount = Math.floor(totalParticles * 0.18);
  const handCount = totalParticles - bgCount - robeCount - hairCount - faceCount;

  let ptr = 0;

  // 1) Misty sfumato distant Tuscan landscape & arched frame
  for (let i = 0; i < bgCount && ptr < totalParticles; i++, ptr++) {
    const x = randRange(rng, -2.9, 2.9);
    const y = randRange(rng, -3.5, 3.6);
    const z = -1.25 + randRange(rng, -0.35, 0.15);
    const isUpper = y > 0.6;
    const isHill = Math.abs(Math.sin(x * 0.9 + 0.5) * 0.8 + 0.1 - y) < 0.85;
    const col = isUpper
      ? mixCol(bgMist, bgSky, (y - 0.6) / 3.0)
      : isHill
        ? bgValley
        : mixCol(bgValley, bgMist, rng() * 0.6);

    const pIdx = ptr * 3;
    positions[pIdx] = x * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = z * scale;
    writeCol(colors, pIdx, col, randRange(rng, 0.55, 0.95));
    sizes[ptr] = randRange(rng, 1.0, 1.9);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 2) Poised dark draped robe, shoulders & subtle golden brocade neckline
  for (let i = 0; i < robeCount && ptr < totalParticles; i++, ptr++) {
    const h = rng(); // 0 bottom .. 1 shoulder/neck
    const y = lerp(-3.4, 0.65, h);
    const halfW = lerp(2.25, 1.05, Math.pow(h, 1.15));
    const x = randRange(rng, -halfW, halfW);
    const z = Math.cos((x / Math.max(0.1, halfW)) * Math.PI * 0.5) * 0.55 - 0.15;

    const isTrim = h > 0.78 && Math.abs(x) < 0.85 && Math.abs(y - (0.35 - Math.abs(x) * 0.25)) < 0.12;
    const isChest = h > 0.76 && Math.abs(x) < 0.62 && y > 0.08;
    let col;
    if (isTrim) col = goldTrim;
    else if (isChest) col = mixCol(skinWarm, skinLight, rng() * 0.55);
    else col = mixCol(robeDark, robeOlive, Math.max(0, Math.cos(x * 1.4)) * 0.7 + rng() * 0.2);

    const pIdx = ptr * 3;
    positions[pIdx] = x * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = (isChest ? z + 0.18 : z) * scale;
    writeCol(colors, pIdx, col, isTrim ? 1.28 : isChest ? 1.08 : randRange(rng, 0.65, 1.05));
    sizes[ptr] = isTrim ? randRange(rng, 1.2, 2.0) : randRange(rng, 1.0, 2.0);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 3) Dark chestnut cascading veil & hair framing her face
  for (let i = 0; i < hairCount && ptr < totalParticles; i++, ptr++) {
    const side = rng() < 0.5 ? -1 : 1;
    const t = rng();
    const y = lerp(0.15, 2.65, t);
    const outer = 1.05 + Math.sin(t * Math.PI) * 0.35;
    const inner = y > 2.25 ? 0.0 : (0.66 - Math.max(0, (1.0 - t) * 0.12));
    const x = side * lerp(inner, outer, Math.pow(rng(), 0.7));
    const z = -0.15 + Math.cos(x * 1.2) * 0.32 + randRange(rng, -0.12, 0.12);

    const col = mixCol(hairDark, hairChestnut, rng() * 0.65);
    const pIdx = ptr * 3;
    positions[pIdx] = x * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = z * scale;
    writeCol(colors, pIdx, col, randRange(rng, 0.68, 1.08));
    sizes[ptr] = randRange(rng, 1.05, 2.1);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 4) Luminous chiaroscuro face with subtle iconic enigmatic smile
  for (let i = 0; i < faceCount && ptr < totalParticles; i++, ptr++) {
    let lx = 0, ly = 0;
    for (let k = 0; k < 8; k++) {
      lx = randRange(rng, -0.72, 0.72);
      ly = randRange(rng, -0.95, 0.95);
      if ((lx / 0.72) ** 2 + (ly / 0.95) ** 2 <= 1.0) break;
    }
    const r2 = (lx / 0.72) ** 2 + (ly / 0.95) ** 2;
    const lz = Math.sqrt(Math.max(0.0, 1 - r2)) * 0.68 + 0.15;

    // Gentle facial feature shading (eyes, nose bridge, subtle upturned smile)
    const isEye = Math.abs(ly - 0.18) < 0.09 && Math.abs(Math.abs(lx) - 0.28) < 0.14;
    const isBrow = Math.abs(ly - 0.36) < 0.05 && Math.abs(Math.abs(lx) - 0.28) < 0.18;
    const isSmile = Math.abs(ly + 0.36 - (lx * lx) * 0.55) < 0.05 && Math.abs(lx) < 0.24;
    const isNose = Math.abs(lx) < 0.09 && ly > -0.18 && ly < 0.18;

    let col;
    if (isEye || isBrow) col = hairDark;
    else if (isSmile) col = mixCol(skinShadow, [0.76, 0.38, 0.26], 0.55);
    else if (isNose) col = skinLight;
    else col = mixCol(skinShadow, skinLight, clamp01((1 - r2) * 0.78 + (0.2 - lx) * 0.3));

    const pIdx = ptr * 3;
    positions[pIdx] = lx * scale;
    positions[pIdx + 1] = (1.52 + ly) * scale;
    positions[pIdx + 2] = lz * scale;
    writeCol(colors, pIdx, col, isEye ? 0.78 : randRange(rng, 0.96, 1.32));
    sizes[ptr] = isEye || isSmile ? randRange(rng, 1.15, 2.0) : randRange(rng, 1.0, 1.95);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 5) Classic poised crossed hands resting at lower foreground
  for (let i = 0; ptr < totalParticles; i++, ptr++) {
    const t = rng();
    const x = lerp(-0.95, 0.85, t) + randRange(rng, -0.12, 0.12);
    const y = -2.25 + Math.sin(t * Math.PI) * 0.32 + randRange(rng, -0.18, 0.18);
    const z = 0.62 + Math.sin(t * Math.PI) * 0.18;

    const pIdx = ptr * 3;
    positions[pIdx] = x * scale;
    positions[pIdx + 1] = y * scale;
    positions[pIdx + 2] = z * scale;
    writeCol(colors, pIdx, mixCol(skinShadow, skinWarm, Math.sin(t * Math.PI)), randRange(rng, 0.92, 1.24));
    sizes[ptr] = randRange(rng, 1.05, 1.95);
    phase[ptr] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Fallback modern portrait particle silhouette (used when no local photo is present yet).
 */
export function generateFallbackModernPortrait(totalParticles, aspect = 16 / 9) {
  const rng = createRNG(20270808);
  const scale = aspect < 0.92 ? 0.78 : 1.0;

  const goldLight = [1.00, 0.90, 0.68];
  const roseGlow = [1.00, 0.66, 0.68];
  const hairSilk = [0.22, 0.18, 0.24];
  const glassRim = [1.00, 0.94, 0.78];
  const shirtIvory = [0.96, 0.92, 0.86];
  const haloBlue = [0.36, 0.56, 0.86];

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  for (let i = 0; i < totalParticles; i++) {
    const pIdx = i * 3;
    const u = rng();
    if (u < 0.16) {
      // Soft glowing circular halo behind modern portrait
      const a = randRange(rng, 0, Math.PI * 2);
      const r = randRange(rng, 2.2, 3.8);
      positions[pIdx] = Math.cos(a) * r * scale;
      positions[pIdx + 1] = (0.4 + Math.sin(a) * r * 0.92) * scale;
      positions[pIdx + 2] = -0.95 * scale;
      writeCol(colors, pIdx, mixCol(haloBlue, goldLight, rng() * 0.5), randRange(rng, 0.52, 0.92));
      sizes[i] = randRange(rng, 0.9, 1.8);
    } else if (u < 0.42) {
      // Modern shoulder / ivory blouse silhouette
      const h = rng();
      const y = lerp(-3.1, 0.35, h);
      const w = lerp(2.15, 0.95, h);
      const x = randRange(rng, -w, w);
      positions[pIdx] = x * scale;
      positions[pIdx + 1] = y * scale;
      positions[pIdx + 2] = Math.cos((x / w) * 1.4) * 0.42 * scale;
      writeCol(colors, pIdx, mixCol(shirtIvory, roseGlow, rng() * 0.25), randRange(rng, 0.78, 1.15));
      sizes[i] = randRange(rng, 1.0, 1.9);
    } else if (u < 0.68) {
      // Flowing modern hair silhouette
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng();
      const y = lerp(-0.4, 2.75, t);
      const x = side * lerp(0.68, 1.48, Math.pow(rng(), 0.7)) * (0.75 + 0.3 * Math.sin(t * Math.PI));
      positions[pIdx] = x * scale;
      positions[pIdx + 1] = y * scale;
      positions[pIdx + 2] = (-0.12 + randRange(rng, -0.18, 0.25)) * scale;
      writeCol(colors, pIdx, mixCol(hairSilk, goldLight, rng() * 0.22), randRange(rng, 0.75, 1.18));
      sizes[i] = randRange(rng, 1.05, 2.05);
    } else {
      // Warm luminous face with sleek round golden glasses & joyful smile
      let lx = 0, ly = 0;
      for (let k = 0; k < 8; k++) {
        lx = randRange(rng, -0.74, 0.74);
        ly = randRange(rng, -0.92, 0.92);
        if ((lx / 0.74) ** 2 + (ly / 0.92) ** 2 <= 1.0) break;
      }
      const r2 = (lx / 0.74) ** 2 + (ly / 0.92) ** 2;
      const isLeftGlass = Math.abs(Math.hypot(lx + 0.29, ly - 0.14) - 0.20) < 0.035;
      const isRightGlass = Math.abs(Math.hypot(lx - 0.29, ly - 0.14) - 0.20) < 0.035;
      const isBridge = Math.abs(ly - 0.15) < 0.025 && Math.abs(lx) < 0.11;
      const isSmile = Math.abs(ly + 0.34 - lx * lx * 1.1) < 0.048 && Math.abs(lx) < 0.26;

      let col;
      if (isLeftGlass || isRightGlass || isBridge) col = glassRim;
      else if (isSmile) col = roseGlow;
      else col = mixCol([0.86, 0.68, 0.56], goldLight, 1 - r2);

      positions[pIdx] = lx * scale;
      positions[pIdx + 1] = (1.42 + ly) * scale;
      positions[pIdx + 2] = (Math.sqrt(Math.max(0, 1 - r2)) * 0.68 + 0.2 + (isLeftGlass || isRightGlass ? 0.14 : 0)) * scale;
      writeCol(colors, pIdx, col, isLeftGlass || isRightGlass ? 1.4 : isSmile ? 1.28 : 1.05);
      sizes[i] = isLeftGlass || isRightGlass ? 1.85 : randRange(rng, 1.0, 1.95);
    }
    phase[i] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}

/**
 * Reusable local offscreen-Canvas image-to-3D-particle converter.
 * Supports optional normalized source crop rect { x, y, w, h } (0..1)
 * to cleanly strip phone UI bars or wooden picture frames without
 * needing external image libraries. Never renders raw flat images!
 */
export async function loadImageToParticles(url, totalParticles, options = {}) {
  const {
    aspect = 16 / 9,
    crop = { x: 0, y: 0, w: 1, h: 1 },
    worldHeight = 6.6,
    reliefDepth = 1.35,
    maxDim = 230,
    seed = 20270909,
    warmBoost = 1.05,
  } = options;

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Cannot load ${url}`));
    el.src = url;
  });

  const rng = createRNG(seed);
  const scale = aspect < 0.92 ? 0.76 : 1.0;

  const sx = Math.floor(img.width * crop.x);
  const sy = Math.floor(img.height * crop.y);
  const sw = Math.max(1, Math.floor(img.width * crop.w));
  const sh = Math.max(1, Math.floor(img.height * crop.h));
  const ratio = sw / sh;

  const cw = ratio >= 1 ? maxDim : Math.max(1, Math.floor(maxDim * ratio));
  const ch = ratio >= 1 ? Math.max(1, Math.floor(maxDim / ratio)) : maxDim;

  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
  const data = ctx.getImageData(0, 0, cw, ch).data;

  const pool = [];
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      const a = data[i + 3] / 255;
      if (a < 0.25) continue;
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Skip near-pure white blank canvas corners on illustrations while preserving highlights
      if (lum > 0.04) {
        pool.push({ x, y, r, g, b, lum });
      }
    }
  }
  if (pool.length < 80) throw new Error(`Too few pixels sampled from ${url}`);

  const worldH = worldHeight * scale;
  const worldW = Math.min(aspect < 0.92 ? 7.2 : 12.2, worldH * ratio);
  const finalH = worldW / ratio;

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  for (let i = 0; i < totalParticles; i++) {
    const p = pool[Math.floor(rng() * pool.length)];
    const pIdx = i * 3;
    positions[pIdx] = ((p.x / cw) - 0.5) * worldW;
    positions[pIdx + 1] = -((p.y / ch) - 0.5) * finalH;
    // Genuine 3D depth relief based on luminance + slight organic thickness
    positions[pIdx + 2] = (p.lum - 0.42) * reliefDepth * scale + randRange(rng, -0.07, 0.07);

    colors[pIdx] = Math.min(1, p.r * warmBoost + 0.02);
    colors[pIdx + 1] = Math.min(1, p.g * (warmBoost * 0.98) + 0.01);
    colors[pIdx + 2] = Math.min(1, p.b * 0.98);
    sizes[i] = 0.96 + p.lum * 1.18;
    phase[i] = rng() * Math.PI * 2;
  }

  console.info(`[NewYear2027 ParticleArt] Chuyển đổi thành công "${url}" thành ${totalParticles} hạt sáng 3D.`);
  return { positions, colors, sizes, phase, fromPhoto: true };
}

/**
 * Loads Mỹ Phúc's portrait locally (smart-cropping phone screenshot top/bottom UI bars!).
 */
export async function loadLocalPortraitParticles(totalParticles, aspect = 16 / 9) {
  const candidates = [
    { url: 'assets/images/portrait.jpg', crop: { x: 0, y: 0.145, w: 1, h: 0.64 } },
    { url: 'assets/images/portrait.png', crop: { x: 0, y: 0, w: 1, h: 1 } },
    { url: 'assets/images/portrait.jpeg', crop: { x: 0, y: 0, w: 1, h: 1 } },
  ];

  for (const item of candidates) {
    try {
      return await loadImageToParticles(item.url, totalParticles, {
        aspect,
        crop: item.crop,
        worldHeight: 6.8,
        reliefDepth: 1.45,
        seed: 20270909,
        warmBoost: 1.06,
      });
    } catch (_) {
      // Try next candidate
    }
  }

  console.warn('[NewYear2027 Portrait] Chưa tìm thấy ảnh tham chiếu tại assets/images/portrait.jpg.');
  return { ...generateFallbackModernPortrait(totalParticles, aspect), fromPhoto: false };
}
