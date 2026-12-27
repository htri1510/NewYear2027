// ============================================================
// 3D UNICODE & VIETNAMESE TEXT PARTICLE SAMPLER
// Samples crisp text with full diacritics onto an offscreen
// Canvas and lifts pixels into a 3D layered particle cloud
// with front/back depth, edge highlights, and optional halo.
// ============================================================

import { PALETTES } from './config.js';
import { createRNG, lerp, randRange } from './math.js';

function mixColor(a, b, t) {
  return [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t),
  ];
}

/**
 * Splits long Vietnamese greeting text gracefully onto 2 lines on narrow screens
 * while keeping balanced typographic rhythm on desktop.
 */
function layoutLines(text, isPortrait, isLargeYear) {
  if (isLargeYear) return [text];
  if (text === 'HAPPY NEW YEAR') {
    return isPortrait ? ['HAPPY', 'NEW YEAR'] : ['HAPPY NEW YEAR'];
  }
  if (isPortrait) {
    if (text === 'AN KHANG THỊNH VƯỢNG') return ['AN KHANG', 'THỊNH VƯỢNG'];
    if (text === 'NĂM MỚI VUI VẺ') return ['NĂM MỚI', 'VUI VẺ'];
    if (text === 'CHÚC MỸ PHÚC') return ['CHÚC', 'MỸ PHÚC'];
    if (text === 'VẠN SỰ NHƯ Ý') return ['VẠN SỰ', 'NHƯ Ý'];
  }
  return [text];
}

/**
 * Generates Float32Arrays (positions, colors, sizes, phase) forming a 3D text sculpture.
 */
export function generateTextParticles(text, totalParticles, options = {}) {
  const {
    style = 'gold',         // 'gold' | 'year2027' | 'redGold' | 'ivoryGold'
    aspect = 16 / 9,
    seed = 2027,
    worldWidth = 10.5,
    depth = 0.36,
    haloRatio = 0.08,
  } = options;

  const rng = createRNG(seed);
  const isPortrait = aspect < 0.92;
  const isYear = style === 'year2027';

  // High-res offscreen canvas for sharp Vietnamese diacritics
  const canvasW = isPortrait ? 900 : 1600;
  const canvasH = isPortrait ? 680 : 540;
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = layoutLines(text, isPortrait, isYear);

  // Use luxurious serif/sans stack with 100% native Vietnamese Unicode support
  const fontFamily = isYear
    ? '"Playfair Display", "Cinzel", "Georgia", "Times New Roman", serif'
    : '"Be Vietnam Pro", "Segoe UI", "Montserrat", "Roboto", system-ui, sans-serif';
  const fontWeight = isYear ? '800' : '700';

  // Auto-fit font size with comfortable margins so nothing ever clips
  const maxAllowedW = canvasW * 0.86;
  const maxAllowedH = canvasH * 0.72;
  let fontSize = isYear ? (isPortrait ? 310 : 340) : (isPortrait ? 132 : 138);

  const measureFits = (sz) => {
    ctx.font = `${fontWeight} ${sz}px ${fontFamily}`;
    let maxW = 0;
    for (const line of lines) {
      const m = ctx.measureText(line);
      if (m.width > maxW) maxW = m.width;
    }
    const totalH = lines.length * sz * 1.24;
    return maxW <= maxAllowedW && totalH <= maxAllowedH;
  };

  while (fontSize > 42 && !measureFits(fontSize)) {
    fontSize -= 4;
  }

  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  const lineH = fontSize * 1.26;
  const startY = canvasH / 2 - ((lines.length - 1) * lineH) / 2;

  for (let i = 0; i < lines.length; i++) {
    // Slightly thicken small diacritics cleanly without blurring them
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(2, fontSize * 0.024);
    ctx.strokeText(lines[i], canvasW / 2, startY + i * lineH);
    ctx.fillText(lines[i], canvasW / 2, startY + i * lineH);
  }

  const imgData = ctx.getImageData(0, 0, canvasW, canvasH).data;

  // Sample filled pixels & detect subtle edges for luxurious rim sparkle
  const step = isPortrait ? 3 : 3;
  const samples = [];
  const edgeSamples = [];

  for (let y = 2; y < canvasH - 2; y += step) {
    for (let x = 2; x < canvasW - 2; x += step) {
      const alpha = imgData[(y * canvasW + x) * 4 + 3];
      if (alpha > 110) {
        const left = imgData[(y * canvasW + (x - step)) * 4 + 3];
        const right = imgData[(y * canvasW + (x + step)) * 4 + 3];
        const up = imgData[((y - step) * canvasW + x) * 4 + 3];
        const down = imgData[((y + step) * canvasW + x) * 4 + 3];
        const isEdge = left < 100 || right < 100 || up < 100 || down < 100;

        samples.push({ x, y, a: alpha / 255, isEdge });
        if (isEdge) edgeSamples.push({ x, y, a: alpha / 255, isEdge: true });
      }
    }
  }

  // Fallback guard (should never hit)
  if (samples.length === 0) {
    samples.push({ x: canvasW / 2, y: canvasH / 2, a: 1, isEdge: true });
  }

  // Compute bounding box to center and scale cleanly into 3D world space
  let minX = canvasW, maxX = 0, minY = canvasH, maxY = 0;
  for (const s of samples) {
    if (s.x < minX) minX = s.x;
    if (s.x > maxX) maxX = s.x;
    if (s.y < minY) minY = s.y;
    if (s.y > maxY) maxY = s.y;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const targetWorldW = isPortrait
    ? Math.min(worldWidth * 0.72, 6.2)
    : Math.min(worldWidth, isYear ? 9.6 : 11.4);
  const maxWorldH = isPortrait ? 5.2 : 4.2;
  const scale = Math.min(targetWorldW / spanX, maxWorldH / spanY);

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  const haloCount = Math.floor(totalParticles * haloRatio);
  const rimCount = isYear ? Math.floor(totalParticles * 0.22) : Math.floor(totalParticles * 0.14);
  const bodyCount = totalParticles - haloCount - rimCount;

  let ptr = 0;

  // Color picker by style
  function pickTextColor(normY, isEdge, isHalo) {
    if (isHalo) {
      return style === 'redGold'
        ? mixColor(PALETTES.crimsonGold, PALETTES.goldBright, rng())
        : mixColor(PALETTES.goldDeep, PALETTES.champagneWhite, rng());
    }
    if (style === 'year2027') {
      if (isEdge) return mixColor(PALETTES.goldBright, PALETTES.champagneWhite, 0.72);
      return mixColor(PALETTES.goldDeep, PALETTES.champagneWhite, clamp01(0.25 + normY * 0.72 + randRange(rng, -0.1, 0.18)));
    }
    if (style === 'redGold') {
      if (isEdge) return mixColor(PALETTES.goldBright, PALETTES.champagneWhite, 0.55);
      return rng() < 0.34
        ? mixColor(PALETTES.festiveRed, PALETTES.crimsonGold, rng())
        : mixColor(PALETTES.goldDeep, PALETTES.goldBright, rng());
    }
    if (style === 'ivoryGold') {
      if (isEdge) return PALETTES.champagneWhite;
      return mixColor(PALETTES.goldBright, PALETTES.warmIvory, clamp01(0.28 + normY * 0.65));
    }
    // Default luxury gold + champagne white
    if (isEdge) return mixColor(PALETTES.goldBright, PALETTES.champagneWhite, 0.65);
    return mixColor(PALETTES.goldDeep, PALETTES.champagneWhite, clamp01(0.20 + normY * 0.76 + randRange(rng, -0.08, 0.16)));
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  // 1) Solid 3D body particles
  for (let i = 0; i < bodyCount && ptr < totalParticles; i++, ptr++) {
    const s = samples[Math.floor(rng() * samples.length)];
    const jitter = step * 0.45;
    const x = (s.x - midX + randRange(rng, -jitter, jitter)) * scale;
    const y = -(s.y - midY + randRange(rng, -jitter, jitter)) * scale;
    // Slight convex 3D extrusion for luxury sculptural depth
    const z = (rng() - 0.5) * depth * (isYear ? 1.45 : 1.0);
    const normY = clamp01((maxY - s.y) / spanY);

    const pIdx = ptr * 3;
    positions[pIdx] = x;
    positions[pIdx + 1] = y;
    positions[pIdx + 2] = z;

    const c = pickTextColor(normY, false, false);
    const bright = randRange(rng, 0.88, 1.28);
    colors[pIdx] = Math.min(1, c[0] * bright);
    colors[pIdx + 1] = Math.min(1, c[1] * bright);
    colors[pIdx + 2] = Math.min(1, c[2] * bright);
    sizes[ptr] = isYear ? randRange(rng, 1.15, 2.35) : randRange(rng, 1.0, 1.95);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 2) Crisp front rim highlight particles (makes Vietnamese diacritics razor sharp)
  const rimPool = edgeSamples.length > 0 ? edgeSamples : samples;
  for (let i = 0; i < rimCount && ptr < totalParticles; i++, ptr++) {
    const s = rimPool[Math.floor(rng() * rimPool.length)];
    const x = (s.x - midX + randRange(rng, -0.8, 0.8)) * scale;
    const y = -(s.y - midY + randRange(rng, -0.8, 0.8)) * scale;
    const z = depth * (isYear ? 0.78 : 0.56) + randRange(rng, -0.05, 0.08);
    const normY = clamp01((maxY - s.y) / spanY);

    const pIdx = ptr * 3;
    positions[pIdx] = x;
    positions[pIdx + 1] = y;
    positions[pIdx + 2] = z;

    const c = pickTextColor(normY, true, false);
    const bright = randRange(rng, 1.05, 1.42);
    colors[pIdx] = Math.min(1, c[0] * bright);
    colors[pIdx + 1] = Math.min(1, c[1] * bright);
    colors[pIdx + 2] = Math.min(1, c[2] * bright);
    sizes[ptr] = isYear ? randRange(rng, 1.25, 2.55) : randRange(rng, 1.05, 2.05);
    phase[ptr] = rng() * Math.PI * 2;
  }

  // 3) Subtle floating golden halo / bling-bling sparkles surrounding the letters
  for (let i = 0; ptr < totalParticles; i++, ptr++) {
    const s = rimPool[Math.floor(rng() * rimPool.length)];
    const a = randRange(rng, 0, Math.PI * 2);
    const r = randRange(rng, 0.12, isYear ? 1.55 : 1.05);
    const x = (s.x - midX) * scale + Math.cos(a) * r;
    const y = -(s.y - midY) * scale + Math.sin(a) * r * 0.78;
    const z = randRange(rng, -1.6, 1.2);

    const pIdx = ptr * 3;
    positions[pIdx] = x;
    positions[pIdx + 1] = y;
    positions[pIdx + 2] = z;

    const c = pickTextColor(0.7, false, true);
    const bright = randRange(rng, 0.65, 1.18);
    colors[pIdx] = Math.min(1, c[0] * bright);
    colors[pIdx + 1] = Math.min(1, c[1] * bright);
    colors[pIdx + 2] = Math.min(1, c[2] * bright);
    sizes[ptr] = randRange(rng, 0.6, 1.45);
    phase[ptr] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}

/**
 * Generates multi-line wrapped 3D particle typography for the cinematic
 * particle after-credits ending messages (full crisp Vietnamese Unicode!).
 */
export function generateWrappedParticleText(text, totalParticles, options = {}) {
  const {
    aspect = 16 / 9,
    seed = 202799,
    maxWorldW = 10.2,
    maxWorldH = 4.6,
  } = options;

  const rng = createRNG(seed);
  const isPortrait = aspect < 0.92;
  const canvasW = isPortrait ? 920 : 1640;
  const canvasH = isPortrait ? 860 : 680;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const fontFamily = '"Playfair Display", "Be Vietnam Pro", "Segoe UI", Georgia, serif';
  let fontSize = isPortrait ? 66 : 74;

  function wrapLines(sz) {
    ctx.font = `500 ${sz}px ${fontFamily}`;
    const words = text.split(/\s+/);
    const maxW = canvasW * 0.86;
    const out = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW && cur) {
        out.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  let lines = wrapLines(fontSize);
  while (fontSize > 34 && lines.length * fontSize * 1.42 > canvasH * 0.80) {
    fontSize -= 3;
    lines = wrapLines(fontSize);
  }

  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.font = `500 ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = Math.max(1.8, fontSize * 0.025);

  const lineH = fontSize * 1.44;
  const startY = canvasH / 2 - ((lines.length - 1) * lineH) / 2;
  for (let i = 0; i < lines.length; i++) {
    ctx.strokeText(lines[i], canvasW / 2, startY + i * lineH);
    ctx.fillText(lines[i], canvasW / 2, startY + i * lineH);
  }

  const imgData = ctx.getImageData(0, 0, canvasW, canvasH).data;
  const step = 3;
  const samples = [];
  for (let y = 2; y < canvasH - 2; y += step) {
    for (let x = 2; x < canvasW - 2; x += step) {
      if (imgData[(y * canvasW + x) * 4 + 3] > 105) {
        samples.push({ x, y });
      }
    }
  }
  if (samples.length === 0) samples.push({ x: canvasW / 2, y: canvasH / 2 });

  let minX = canvasW, maxX = 0, minY = canvasH, maxY = 0;
  for (const s of samples) {
    if (s.x < minX) minX = s.x;
    if (s.x > maxX) maxX = s.x;
    if (s.y < minY) minY = s.y;
    if (s.y > maxY) maxY = s.y;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const targetW = isPortrait ? 6.4 : maxWorldW;
  const scale = Math.min(targetW / spanX, maxWorldH / spanY);

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  for (let i = 0; i < totalParticles; i++) {
    const isHalo = rng() < 0.06;
    const s = samples[Math.floor(rng() * samples.length)];
    const pIdx = i * 3;
    if (isHalo) {
      const a = randRange(rng, 0, Math.PI * 2);
      const r = randRange(rng, 0.15, 0.85);
      positions[pIdx] = (s.x - midX) * scale + Math.cos(a) * r;
      positions[pIdx + 1] = -(s.y - midY) * scale + Math.sin(a) * r * 0.6;
      positions[pIdx + 2] = randRange(rng, -0.9, 0.8);
      colors[pIdx] = 1.0; colors[pIdx + 1] = 0.88; colors[pIdx + 2] = 0.52;
      sizes[i] = randRange(rng, 0.55, 1.15);
    } else {
      positions[pIdx] = (s.x - midX + randRange(rng, -1.0, 1.0)) * scale;
      positions[pIdx + 1] = -(s.y - midY + randRange(rng, -1.0, 1.0)) * scale;
      positions[pIdx + 2] = randRange(rng, -0.14, 0.16);
      // Warm soft ivory & pale champagne gold for heartfelt emotional readability
      const m = rng();
      const c = mixColor(PALETTES.warmIvory, PALETTES.goldBright, m * 0.35);
      colors[pIdx] = c[0]; colors[pIdx + 1] = c[1]; colors[pIdx + 2] = c[2];
      sizes[i] = randRange(rng, 0.88, 1.55);
    }
    phase[i] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}
