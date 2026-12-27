// ============================================================
// CINEMATIC 3D FIREWORKS ENGINE (PHASE 2 DIRECTED UPGRADE)
// 9 Distinct Firework Styles:
//   chrysanthemum | peony | willow | ring | spiral
//   multiStage | glitter | waterfall | comet
// Directed Act-by-Act Finale Choreography with dramatic pause
// and panoramic synchronized climax salvo.
// ============================================================

import { PALETTES } from './config.js';

const FW_VERT = `
attribute vec3 aPosition;
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;

uniform mat4 uViewProj;
uniform float uPixelRatio;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 clipPos = uViewProj * vec4(aPosition, 1.0);
  gl_Position = clipPos;
  float dist = max(1.0, clipPos.w);
  float pt = aSize * uPixelRatio * (210.0 / dist);
  gl_PointSize = clamp(pt, 0.9, 40.0);
  vColor = aColor;
  vAlpha = aAlpha;
}
`;

const FW_FRAG = `
precision mediump float;

varying vec3 vColor;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.005) discard;
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;

  // Bright incandescent jewel core + multi-level soft halo
  float core = smoothstep(0.22, 0.0, d);
  float inner = exp(-d * d * 18.0);
  float outer = exp(-d * d * 7.5);
  float alpha = (core * 0.78 + inner * 0.45 + outer * 0.24) * vAlpha;
  vec3 col = mix(vColor, vec3(1.0, 0.97, 0.88), core * 0.58);

  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('Fireworks shader error:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

const COLOR_POOL = [
  PALETTES.fwGold,
  PALETTES.fwRed,
  PALETTES.fwWhite,
  PALETTES.fwOrange,
  PALETTES.fwGreen,
  PALETTES.fwBlue,
  PALETTES.fwRose,
];

export class FireworksEngine {
  constructor(gl, maxParticles = 12000, sfx = null) {
    this.gl = gl;
    this.maxParticles = maxParticles;
    this.sfx = sfx;
    this.cameraRef = [0, 0, 12];
    this.writeCursor = 0;

    this.px = new Float32Array(maxParticles);
    this.py = new Float32Array(maxParticles);
    this.pz = new Float32Array(maxParticles);
    this.vx = new Float32Array(maxParticles);
    this.vy = new Float32Array(maxParticles);
    this.vz = new Float32Array(maxParticles);
    this.life = new Float32Array(maxParticles);
    this.maxLife = new Float32Array(maxParticles);
    this.drag = new Float32Array(maxParticles);
    this.gravity = new Float32Array(maxParticles);
    this.twinkle = new Float32Array(maxParticles);

    this.posBufData = new Float32Array(maxParticles * 3);
    this.colBufData = new Float32Array(maxParticles * 3);
    this.sizeBufData = new Float32Array(maxParticles);
    this.alphaBufData = new Float32Array(maxParticles);

    this.rockets = [];
    this.comets = [];
    this.pendingBursts = []; // Delayed secondary explosions for multi-stage shells!
    this.flashIntensity = 0;
    this.spawnTimer = 0;
    this.salvoTimer = 0;
    this.cometTimer = 0;
    this.waterfallTriggered = false;
    this.hasActiveParticles = false;

    this._initGL();
  }

  _initGL() {
    const gl = this.gl;
    const vs = compileShader(gl, gl.VERTEX_SHADER, FW_VERT);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FW_FRAG);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    this.program = prog;

    this.locs = {
      aPosition: gl.getAttribLocation(prog, 'aPosition'),
      aColor: gl.getAttribLocation(prog, 'aColor'),
      aSize: gl.getAttribLocation(prog, 'aSize'),
      aAlpha: gl.getAttribLocation(prog, 'aAlpha'),
      uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
      uPixelRatio: gl.getUniformLocation(prog, 'uPixelRatio'),
    };

    this.posBuf = gl.createBuffer();
    this.colBuf = gl.createBuffer();
    this.sizeBuf = gl.createBuffer();
    this.alphaBuf = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.posBufData, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.colBufData, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sizeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.sizeBufData, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.alphaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.alphaBufData, gl.DYNAMIC_DRAW);
  }

  _spawnParticle(x, y, z, vx, vy, vz, color, size, life, drag = 0.968, gravity = -1.55, twinkle = 0) {
    const i = this.writeCursor;
    this.writeCursor = (this.writeCursor + 1) % this.maxParticles;

    this.px[i] = x;
    this.py[i] = y;
    this.pz[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.drag[i] = drag;
    this.gravity[i] = gravity;
    this.twinkle[i] = twinkle;

    const cIdx = i * 3;
    this.colBufData[cIdx] = color[0];
    this.colBufData[cIdx + 1] = color[1];
    this.colBufData[cIdx + 2] = color[2];
    this.sizeBufData[i] = size;
  }

  _calcSpatial(x, y, z) {
    const cx = this.cameraRef[0] || 0;
    const cy = this.cameraRef[1] || 0;
    const cz = this.cameraRef[2] || 12;
    const dist = Math.hypot(x - cx, y - cy, z - cz);
    // Project lateral offset loosely relative to camera angle
    const fl = Math.hypot(cx, cz) || 1;
    const rightX = cz / fl;
    const rightZ = -cx / fl;
    const lateral = (x - cx) * rightX + (z - cz) * rightZ;
    return { lateral, dist };
  }

  launchRocket(x, y, z, targetY, color, options = {}) {
    const vy = Math.sqrt(Math.max(1, 2 * 6.5 * (targetY - y)));
    const flightSec = vy / 6.5;
    const intensity = options.intensity ?? 1.0;
    this.rockets.push({
      x, y, z,
      vx: (Math.random() - 0.5) * 0.55,
      vy,
      vz: (Math.random() - 0.5) * 0.4,
      targetY,
      color: color || COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)],
      scale: options.scale ?? 1.0,
      kind: options.kind || null,
      intensity,
      trailAccum: 0,
    });
    if (this.sfx) {
      const sp = this._calcSpatial(x, y, z);
      this.sfx.playLaunch(sp.lateral, sp.dist, intensity, flightSec);
    }
  }

  // Sweeping golden comet shooting gracefully across the sky
  launchComet(dir = 1) {
    const startX = -dir * (10.5 + Math.random() * 2.5);
    const startY = -0.5 + Math.random() * 4.2;
    const z = -6.5 - Math.random() * 4.5;
    this.comets.push({
      x: startX,
      y: startY,
      z,
      vx: dir * (7.2 + Math.random() * 2.4),
      vy: 1.5 + Math.random() * 1.4,
      life: 2.3,
      color: Math.random() < 0.7 ? PALETTES.fwGold : PALETTES.fwWhite,
      trailAccum: 0,
    });
    if (this.sfx) this.sfx.playComet(dir);
  }

  // Iconic cascading Golden Waterfall curtain
  triggerWaterfall(yTop = 4.6, z = -9.5) {
    if (this.sfx) this.sfx.playWaterfall();
    const cols = 14;
    for (let c = 0; c < cols; c++) {
      const frac = c / (cols - 1) - 0.5;
      const x = frac * 15.5;
      for (let k = 0; k < 22; k++) {
        this._spawnParticle(
          x + (Math.random() - 0.5) * 0.55,
          yTop + Math.random() * 0.5,
          z + (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 0.28,
          -0.2 - Math.random() * 0.4,
          (Math.random() - 0.5) * 0.2,
          Math.random() < 0.35 ? PALETTES.fwWhite : PALETTES.fwGold,
          1.2 + Math.random() * 1.1,
          3.4 + Math.random() * 1.8,
          0.985,
          -1.05,
          1
        );
      }
    }
    this.flashIntensity = Math.min(0.24, this.flashIntensity + 0.12);
  }

  burst(x, y, z, color, scale = 1.0, kind = null, intensity = 1.0) {
    const types = ['chrysanthemum', 'willow', 'double', 'ring', 'peony', 'spiral', 'glitter', 'multiStage', 'heart', 'maiBlossom'];
    const shape = kind || types[Math.floor(Math.random() * types.length)];
    const secondaryColor = COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)];

    if (this.sfx) {
      const sp = this._calcSpatial(x, y, z);
      this.sfx.playBurst(shape, scale, intensity, sp.lateral, sp.dist);
    }

    if (scale >= 1.15) {
      this.flashIntensity = Math.min(0.28, this.flashIntensity + 0.075 * scale * intensity);
    }

    if (shape === 'heart') {
      const count = Math.floor(165 * scale);
      const col = color === PALETTES.fwGreen ? PALETTES.fwRose : color;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const sp = (0.21 + (Math.random() - 0.5) * 0.025) * scale;
        this._spawnParticle(
          x, y, z,
          hx * sp, hy * sp, (Math.random() - 0.5) * 0.65,
          i % 4 === 0 ? PALETTES.fwWhite : col,
          (1.35 + Math.random() * 0.9) * intensity,
          2.05 + Math.random() * 0.55,
          0.968, -0.95, 2
        );
      }
      return;
    }

    if (shape === 'maiBlossom') {
      const petals = 5;
      const count = Math.floor(175 * scale);
      for (let i = 0; i < count; i++) {
        const isCore = i < Math.floor(count * 0.16);
        if (isCore) {
          const a = Math.random() * Math.PI * 2;
          const sp = (0.5 + Math.random() * 0.7) * scale;
          this._spawnParticle(
            x, y, z, Math.cos(a) * sp, Math.sin(a) * sp, (Math.random() - 0.5) * 0.4,
            PALETTES.fwOrange, 1.45 * intensity, 1.85, 0.966, -0.95, 2
          );
        } else {
          const t = (i / count) * Math.PI * 2;
          // 5-petal golden mai blossom polar rose curve
          const r = 1.65 + 1.45 * Math.abs(Math.sin(petals * t * 0.5));
          const sp = (1.1 + (Math.random() - 0.5) * 0.18) * scale;
          this._spawnParticle(
            x, y, z,
            Math.cos(t) * r * sp, Math.sin(t) * r * sp, (Math.random() - 0.5) * 0.55,
            i % 3 === 0 ? PALETTES.fwWhite : PALETTES.fwGold,
            (1.32 + Math.random() * 0.95) * intensity,
            2.15 + Math.random() * 0.5,
            0.968, -0.92, 2
          );
        }
      }
      return;
    }

    if (shape === 'willow') {
      const count = Math.floor(170 * scale);
      const col = Math.random() < 0.72 ? PALETTES.fwGold : color;
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (2.1 + Math.random() * 2.4) * scale;
        this._spawnParticle(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed * 0.85 + 0.9,
          Math.sin(phi) * Math.sin(theta) * speed,
          col,
          (1.25 + Math.random() * 1.15) * intensity,
          2.6 + Math.random() * 1.3,
          0.962, -2.05, 1
        );
      }
      return;
    }

    if (shape === 'spiral') {
      const arms = 3;
      const count = Math.floor(165 * scale);
      for (let i = 0; i < count; i++) {
        const arm = i % arms;
        const t = i / count;
        const angle = (arm * Math.PI * 2) / arms + t * Math.PI * 4.5;
        const speed = (1.6 + t * 3.0) * scale;
        this._spawnParticle(
          x, y, z,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          (Math.random() - 0.5) * speed * 0.35,
          t > 0.65 ? PALETTES.fwWhite : color,
          (1.3 + Math.random() * 0.95) * intensity,
          1.85 + Math.random() * 0.55,
          0.968, -1.15, 1
        );
      }
      return;
    }

    if (shape === 'multiStage') {
      const count = Math.floor(110 * scale);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (2.8 + Math.random() * 1.5) * scale;
        this._spawnParticle(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          color,
          1.3 * intensity,
          1.15 + Math.random() * 0.4,
          0.966, -1.45, 0
        );
      }
      // Schedule 4 delayed secondary star bursts radiating outward!
      const nodes = 4;
      for (let k = 0; k < nodes; k++) {
        const a = (k / nodes) * Math.PI * 2 + Math.random() * 0.4;
        const r = 2.0 * scale;
        this.pendingBursts.push({
          delay: 0.48 + k * 0.08,
          x: x + Math.cos(a) * r,
          y: y + Math.sin(a) * r * 0.72,
          z: z + (Math.random() - 0.5) * 1.1,
          color: secondaryColor,
          scale: 0.58 * scale,
          kind: 'glitter',
          intensity,
        });
      }
      return;
    }

    if (shape === 'glitter') {
      const count = Math.floor(145 * scale);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (1.9 + Math.random() * 2.5) * scale;
        this._spawnParticle(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          i % 2 === 0 ? PALETTES.fwWhite : color,
          (1.1 + Math.random() * 1.25) * intensity,
          2.2 + Math.random() * 1.2,
          0.963, -1.25, 2 // Fast golden glitter twinkle
        );
      }
      return;
    }

    if (shape === 'ring') {
      const count = Math.floor(125 * scale);
      const tiltX = (Math.random() - 0.5) * 0.85;
      const tiltZ = (Math.random() - 0.5) * 0.85;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
        const speed = (3.5 + (Math.random() - 0.5) * 0.42) * scale;
        this._spawnParticle(
          x, y, z,
          Math.cos(a) * speed,
          Math.sin(a) * speed * Math.cos(tiltX),
          Math.sin(a) * speed * Math.sin(tiltX) + Math.cos(a) * speed * tiltZ * 0.3,
          i % 3 === 0 ? PALETTES.fwWhite : color,
          (1.35 + Math.random() * 0.95) * intensity,
          1.6 + Math.random() * 0.45,
          0.968, -1.2, 1
        );
      }
      return;
    }

    if (shape === 'double') {
      const outer = Math.floor(140 * scale);
      const inner = Math.floor(70 * scale);
      for (let i = 0; i < outer; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (3.3 + Math.random() * 1.6) * scale;
        this._spawnParticle(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          color,
          (1.3 + Math.random() * 1.0) * intensity,
          1.75 + Math.random() * 0.7,
          0.966, -1.5, 1
        );
      }
      for (let i = 0; i < inner; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (1.5 + Math.random() * 1.1) * scale;
        this._spawnParticle(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          secondaryColor,
          (1.35 + Math.random() * 0.9) * intensity,
          1.45 + Math.random() * 0.5,
          0.960, -1.15, 2
        );
      }
      return;
    }

    // Chrysanthemum / Peony
    const isPeony = shape === 'peony';
    const count = Math.floor((isPeony ? 125 : 165) * scale);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = (isPeony ? 2.4 + Math.random() * 2.1 : 3.1 + Math.random() * 1.45) * scale;
      const c = Math.random() < 0.24 ? PALETTES.fwWhite : color;
      this._spawnParticle(
        x, y, z,
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
        c,
        (1.2 + Math.random() * 1.15) * intensity,
        1.6 + Math.random() * 0.75,
        0.967, isPeony ? -1.35 : -1.65, Math.random() < 0.5 ? 1 : 0
      );
    }
  }

  triggerSalvo(count = 5) {
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
      const x = frac * 12.5 + (Math.random() - 0.5) * 1.4;
      const y = 0.8 + Math.random() * 3.8;
      const z = -6.0 - Math.random() * 5.2;
      const col = COLOR_POOL[(i * 2 + Math.floor(Math.random() * 3)) % COLOR_POOL.length];
      const kind = i % 3 === 0 ? 'multiStage' : i % 3 === 1 ? 'willow' : 'double';
      this.burst(x, y, z, col, 1.18 + Math.random() * 0.5, kind, 1.18);
    }
    this.flashIntensity = Math.min(0.32, this.flashIntensity + 0.16);
  }

  updateSceneSpawns(dt, mode, progress, cameraEye = [0, 0, 12]) {
    this.cameraRef = cameraEye;
    if (mode === 'none') return;

    this.spawnTimer -= dt;
    if (mode === 'treeBackdrop') {
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 1.35 + Math.random() * 1.1;
        const fx = -cameraEye[0];
        const fz = -cameraEye[2];
        const fl = Math.hypot(fx, fz) || 1;
        const dirX = fx / fl;
        const dirZ = fz / fl;
        const rightX = -dirZ;
        const rightZ = dirX;

        const backDist = 11.8 + Math.random() * 6.0;
        const lateral = (Math.random() - 0.5) * 14.5;
        const x = dirX * backDist + rightX * lateral;
        const z = dirZ * backDist + rightZ * lateral;
        const c = Math.random() < 0.45 ? PALETTES.fwGold : COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)];
        this.launchRocket(x, -2.2, z, 1.6 + Math.random() * 4.4, c, {
          scale: 0.88 + Math.random() * 0.35,
          intensity: 0.92,
        });
      }
      return;
    }

    if (mode === 'textBackdrop') {
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 2.1 + Math.random() * 1.5;
        const side = Math.random() < 0.5 ? -1 : 1;
        const x = side * (4.8 + Math.random() * 4.2);
        const z = -7.2 - Math.random() * 6.0;
        const c = Math.random() < 0.55 ? PALETTES.fwGold : PALETTES.fwRed;
        this.launchRocket(x, -4.5, z, 1.2 + Math.random() * 3.0, c, {
          scale: 0.78 + Math.random() * 0.28,
          intensity: 0.78,
        });
      }
      return;
    }

    if (mode === 'year2027') {
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 0.95 + Math.random() * 0.65;
        const x = (Math.random() - 0.5) * 14.5;
        const z = -6.5 - Math.random() * 6.5;
        const c = Math.random() < 0.62 ? PALETTES.fwGold : COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)];
        this.launchRocket(x, -4.8, z, 0.5 + Math.random() * 4.0, c, {
          scale: 0.95 + Math.random() * 0.38,
          intensity: 0.92,
          kind: Math.random() < 0.3 ? 'willow' : null,
        });
      }
      return;
    }

    if (mode === 'finale') {
      // Directed Act-by-Act Choreography (26s)
      if (progress < 0.18) {
        // Act 1: Gentle distant openers
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 1.25;
          this.launchRocket((Math.random() - 0.5) * 11, -5.0, -10.5 - Math.random() * 3.0, 1.5 + Math.random() * 3.0, PALETTES.fwGold, {
            scale: 0.75, kind: 'peony', intensity: 0.85,
          });
        }
      } else if (progress < 0.36) {
        // Act 2: Larger bursts + sweeping golden comet trails
        this.cometTimer -= dt;
        if (this.cometTimer <= 0) {
          this.cometTimer = 1.8;
          this.launchComet(Math.random() < 0.5 ? 1 : -1);
        }
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 0.78;
          this.launchRocket((Math.random() - 0.5) * 13, -5.0, -6.5 - Math.random() * 5.0, 1.0 + Math.random() * 3.5, COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)], {
            scale: 0.98 + Math.random() * 0.25, intensity: 0.98,
          });
        }
      } else if (progress < 0.52) {
        // Act 3: Multi-stage, rings, spiral, heart & golden mai blossom bursts
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 0.72;
          const kinds = ['multiStage', 'ring', 'spiral', 'maiBlossom', 'heart', 'double'];
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          const col = kind === 'heart' ? PALETTES.fwRose : kind === 'maiBlossom' ? PALETTES.fwGold : COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)];
          this.launchRocket((Math.random() - 0.5) * 13.5, -5.0, -5.8 - Math.random() * 4.8, 1.0 + Math.random() * 3.6, col, {
            scale: 1.08 + Math.random() * 0.30,
            kind,
            intensity: 1.08,
          });
        }
      } else if (progress < 0.65) {
        // Act 4: Grand Golden Waterfall curtain!
        if (!this.waterfallTriggered) {
          this.waterfallTriggered = true;
          this.triggerWaterfall(4.8, -9.0);
        }
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 1.1;
          this.launchRocket((Math.random() - 0.5) * 12, -5.0, -8.5, 2.2 + Math.random() * 2.5, PALETTES.fwGold, {
            scale: 1.05, kind: 'willow', intensity: 1.0,
          });
        }
      } else if (progress < 0.70) {
        // Act 5: Brief dramatic anticipation pause (no new launches!)
        return;
      } else if (progress < 0.88) {
        // Act 6: PANORAMIC GRAND CLIMAX SALVO!
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 0.28 + Math.random() * 0.2;
          this.launchRocket((Math.random() - 0.5) * 15.5, -5.2, -4.0 - Math.random() * 8.0, 0.2 + Math.random() * 4.5, COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)], {
            scale: 1.12 + Math.random() * 0.45, intensity: 1.12,
          });
        }
        this.salvoTimer -= dt;
        if (this.salvoTimer <= 0) {
          this.salvoTimer = 2.0;
          this.triggerSalvo(5);
        }
      } else {
        // Act 7: Gentle glittering taper into Starry Night
        return;
      }
    }
  }

  update(dt, time) {
    this.flashIntensity = Math.max(0, this.flashIntensity - dt * 0.48);

    // Delayed secondary bursts (multi-stage shells)
    for (let i = this.pendingBursts.length - 1; i >= 0; i--) {
      const b = this.pendingBursts[i];
      b.delay -= dt;
      if (b.delay <= 0) {
        this.burst(b.x, b.y, b.z, b.color, b.scale, b.kind, b.intensity);
        this.pendingBursts.splice(i, 1);
      }
    }

    // Sweeping comets
    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy -= 1.2 * dt;
      c.trailAccum += dt;
      if (c.trailAccum >= 0.014) {
        c.trailAccum = 0;
        for (let k = 0; k < 2; k++) {
          this._spawnParticle(
            c.x + (Math.random() - 0.5) * 0.14,
            c.y + (Math.random() - 0.5) * 0.14,
            c.z,
            -c.vx * 0.08 + (Math.random() - 0.5) * 0.4,
            -0.3 - Math.random() * 0.5,
            (Math.random() - 0.5) * 0.2,
            k === 0 ? PALETTES.fwWhite : c.color,
            1.25 - k * 0.35,
            0.75 + Math.random() * 0.4,
            0.96, -0.5, 1
          );
        }
      }
      if (c.life <= 0) this.comets.splice(i, 1);
    }

    // Rising rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vy -= 6.5 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;

      r.trailAccum += dt;
      if (r.trailAccum >= 0.015) {
        r.trailAccum = 0;
        this._spawnParticle(
          r.x + (Math.random() - 0.5) * 0.06,
          r.y,
          r.z + (Math.random() - 0.5) * 0.06,
          (Math.random() - 0.5) * 0.18,
          -0.8 - Math.random() * 0.5,
          (Math.random() - 0.5) * 0.18,
          PALETTES.fwGold,
          1.05 * r.intensity,
          0.42 + Math.random() * 0.20,
          0.95, -0.6, 0
        );
      }

      if (r.y >= r.targetY || r.vy <= 0.4) {
        this.burst(r.x, r.y, r.z, r.color, r.scale, r.kind, r.intensity);
        this.rockets.splice(i, 1);
      }
    }

    const dtFrame = dt * 60;
    const n = this.maxParticles;
    this.hasActiveParticles = this.rockets.length > 0 || this.comets.length > 0 || this.pendingBursts.length > 0;

    for (let i = 0; i < n; i++) {
      let l = this.life[i];
      if (l <= 0) {
        this.alphaBufData[i] = 0;
        continue;
      }
      this.hasActiveParticles = true;
      l -= dt;
      this.life[i] = l;
      if (l <= 0) {
        this.alphaBufData[i] = 0;
        continue;
      }

      const dFactor = Math.pow(this.drag[i], dtFrame);
      this.vx[i] *= dFactor;
      this.vy[i] = this.vy[i] * dFactor + this.gravity[i] * dt;
      this.vz[i] *= dFactor;

      this.px[i] += this.vx[i] * dt;
      this.py[i] += this.vy[i] * dt;
      this.pz[i] += this.vz[i] * dt;

      const pIdx = i * 3;
      this.posBufData[pIdx] = this.px[i];
      this.posBufData[pIdx + 1] = this.py[i];
      this.posBufData[pIdx + 2] = this.pz[i];

      const norm = l / this.maxLife[i];
      let alpha = norm < 0.22 ? norm / 0.22 : Math.pow(norm, 0.85);
      const tw = this.twinkle[i];
      if (tw > 0 && norm < 0.72) {
        const freq = tw > 1.5 ? 24 : 16;
        alpha *= 0.56 + 0.44 * Math.sin(time * freq + i * 3.17);
      }
      this.alphaBufData[i] = alpha * 0.98;
    }
  }

  render(viewProj, pixelRatio) {
    if (!this.hasActiveParticles) return;
    const gl = this.gl;
    gl.useProgram(this.program);

    gl.uniformMatrix4fv(this.locs.uViewProj, false, viewProj);
    gl.uniform1f(this.locs.uPixelRatio, pixelRatio);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.posBufData);
    gl.enableVertexAttribArray(this.locs.aPosition);
    gl.vertexAttribPointer(this.locs.aPosition, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.colBufData);
    gl.enableVertexAttribArray(this.locs.aColor);
    gl.vertexAttribPointer(this.locs.aColor, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.sizeBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sizeBufData);
    gl.enableVertexAttribArray(this.locs.aSize);
    gl.vertexAttribPointer(this.locs.aSize, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.alphaBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.alphaBufData);
    gl.enableVertexAttribArray(this.locs.aAlpha);
    gl.vertexAttribPointer(this.locs.aAlpha, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, this.maxParticles);
  }

  reset() {
    this.rockets.length = 0;
    this.comets.length = 0;
    this.pendingBursts.length = 0;
    this.life.fill(0);
    this.alphaBufData.fill(0);
    this.flashIntensity = 0;
    this.spawnTimer = 0;
    this.salvoTimer = 0;
    this.cometTimer = 0;
    this.waterfallTriggered = false;
    this.hasActiveParticles = false;
  }

  dispose() {
    const gl = this.gl;
    gl.deleteBuffer(this.posBuf);
    gl.deleteBuffer(this.colBuf);
    gl.deleteBuffer(this.sizeBuf);
    gl.deleteBuffer(this.alphaBuf);
    gl.deleteProgram(this.program);
  }
}
