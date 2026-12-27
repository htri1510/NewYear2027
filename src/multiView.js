// ============================================================
// MULTI-VIEW ANAMORPHIC PARTICLE ART ENGINE (PHASE 4)
// Real 3D optical forced-perspective arrangement:
//   - View A (front, camera along +Z): resolves cleanly into Shape A
//   - View B (side, camera along +X):  resolves cleanly into Shape B
// Pairing strategy: sort both clouds vertically by Y so each particle
// shares a matched horizontal plane (y_mid = (yA + yB)/2), keeping
// both orthographic/perspective projections sharp & recognizable!
// ============================================================

import { createRNG, randRange } from './math.js';

/**
 * Generates an anamorphic 3D typography dataset for "CHÚC MỸ PHÚC":
 *   - From front camera (0°): crystal-clear 3D Vietnamese text "CHÚC MỸ PHÚC"
 *   - From side oblique angle (~68°–85°): a sculptural vertical lantern/star
 *     constellation pillar with swirling golden depth offsets!
 */
export function buildAnamorphicTextData(textData, totalParticles, seed = 20279) {
  const rng = createRNG(seed);
  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  for (let i = 0; i < totalParticles; i++) {
    const idx = i * 3;
    const tx = textData.positions[idx];
    const ty = textData.positions[idx + 1];

    // Distribute depth along Z so from the side it forms a graceful diamond/lantern column!
    // Front view (camera at x=0, z=+D) sees EXACT (tx, ty) unaffected by Z!
    const normY = Math.max(-1, Math.min(1, ty / 2.2));
    const envelope = Math.sqrt(Math.max(0.08, 1 - normY * normY * 0.72));
    const angle = (i * 2.399963) + normY * 2.5;
    const tz = Math.sin(angle) * envelope * 2.85 + randRange(rng, -0.35, 0.35);

    positions[idx] = tx;
    positions[idx + 1] = ty;
    positions[idx + 2] = tz;

    colors[idx] = textData.colors[idx];
    colors[idx + 1] = textData.colors[idx + 1];
    colors[idx + 2] = textData.colors[idx + 2];

    sizes[i] = textData.sizes[i];
    phase[i] = textData.phase[i];
  }

  return { positions, colors, sizes, phase };
}

/**
 * Combines two 3D datasets into a single TRUE multi-view point cloud:
 *   - Camera at front (+Z, angle 0°):  projects (x_A, y_avg) -> Artwork A
 *   - Camera at side  (+X, angle 90°): projects (-z_B, y_avg) -> Artwork B
 * Uses bucketed Y-matching so vertical silhouettes stay faithful from BOTH angles!
 */
export function buildDualViewPointCloud(dataA, dataB, totalParticles) {
  const idxA = new Int32Array(totalParticles);
  const idxB = new Int32Array(totalParticles);
  for (let i = 0; i < totalParticles; i++) {
    idxA[i] = i;
    idxB[i] = i;
  }

  // Sort both particle sets by Y so paired particles share nearly identical heights
  idxA.sort((a, b) => dataA.positions[a * 3 + 1] - dataA.positions[b * 3 + 1]);
  idxB.sort((a, b) => dataB.positions[a * 3 + 1] - dataB.positions[b * 3 + 1]);

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  for (let k = 0; k < totalParticles; k++) {
    const iA = idxA[k];
    const iB = idxB[k];
    const pA = iA * 3;
    const pB = iB * 3;
    const out = k * 3;

    // Front view sees (X, Y) -> Artwork A; Right side view (+X) sees (-Z, Y) -> Artwork B
    positions[out] = dataA.positions[pA];
    positions[out + 1] = (dataA.positions[pA + 1] + dataB.positions[pB + 1]) * 0.5;
    positions[out + 2] = -dataB.positions[pB];

    // Blend A's primary palette softly with B's highlights for harmonious duality
    colors[out] = dataA.colors[pA] * 0.65 + dataB.colors[pB] * 0.35;
    colors[out + 1] = dataA.colors[pA + 1] * 0.65 + dataB.colors[pB + 1] * 0.35;
    colors[out + 2] = dataA.colors[pA + 2] * 0.65 + dataB.colors[pB + 2] * 0.35;

    sizes[k] = (dataA.sizes[iA] + dataB.sizes[iB]) * 0.5;
    phase[k] = dataA.phase[iA];
  }

  return { positions, colors, sizes, phase };
}
