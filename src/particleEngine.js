// ============================================================
// GPU-MORPHED 3D PARTICLE ENGINE (PHASE 2 CINEMATIC UPGRADE)
// Features:
//   - 5 distinct particle archetypes rendered in a single draw call:
//       0: Crisp incandescent core star
//       1: Soft volumetric bokeh halo orb
//       2: Metallic 4-point diamond spark glint
//       3: Elongated light-trail / flowing ribbon mote
//       4: Delicate stardust micro-speck
//   - 6 choreographed layered transition modes:
//       0: Spiral vortex | 1: Radial bloom | 2: Left-to-right calligraphy sweep
//       3: Gentle downward dissolve (soft settle toward ground)
//       4: Living Starry Night flowing current
//       5: Particle Rain Formation (particles rain from sky & settle into shape!)
//   - Controlled spring-like settle & cubic Bezier curved arcs
// ============================================================

import { createRNG, randRange } from './math.js';

const MAIN_VERT = `
attribute vec3 aSrcPos;
attribute vec3 aDstPos;
attribute vec3 aSrcColor;
attribute vec3 aDstColor;
attribute float aSrcSize;
attribute float aDstSize;
attribute float aPhase;
attribute float aSeed;
attribute float aKind;

uniform mat4 uViewProj;
uniform float uTime;
uniform float uProgress;      // 0..1 morph progress
uniform float uSwirl;         // Spiral / arc choreography intensity
uniform float uJitter;        // Gentle alive sway or pre-dissolve vibration
uniform float uPointScale;    // Global pixel scale (responsive + DPR)
uniform float uOpacity;       // Global visibility
uniform float uSweepX;        // World X position of light sweep (-12..12)
uniform float uSweepStrength; // 0..1 intensity of traveling gold highlight
uniform float uFallDrift;     // 0..1 peaceful downward drift
uniform float uTransMode;     // 0=spiral, 1=radial, 2=sweep, 3=rise, 4=starryFlow
uniform float uFlowAmp;       // Slow living flow intensity (e.g. Starry Night)

varying vec3 vColor;
varying float vAlpha;
varying float vKind;
varying float vPhase;
varying float vStreak;        // Velocity-like factor during mid-transition

// Smooth quintic easing for luxurious slow deceleration
float easeInOutQuint(float t) {
  return t < 0.5
    ? 16.0 * t * t * t * t * t
    : 1.0 - pow(-2.0 * t + 2.0, 5.0) / 2.0;
}

// Gentle controlled spring settle (tiny natural overshoot near end)
float springSettle(float t) {
  float base = easeInOutQuint(t);
  float over = sin(t * 3.14159265) * sin(t * 3.14159265) * (1.0 - t) * 0.045;
  return base + over * smoothstep(0.65, 0.92, t);
}

void main() {
  // Spatial stagger based on choreography mode so regions depart & arrive in waves
  float spatialFactor = 0.0;
  if (uTransMode < 0.5) {
    // 0: Organic spiral stagger
    spatialFactor = aSeed;
  } else if (uTransMode < 1.5) {
    // 1: Radial center-outward ripple
    float r = clamp(length(aSrcPos.xy) / 6.8, 0.0, 1.0);
    spatialFactor = mix(r, aSeed, 0.35);
  } else if (uTransMode < 2.5) {
    // 2: Left-to-right calligraphy sweep
    float sx = clamp((mix(aSrcPos.x, aDstPos.x, 0.55) + 6.8) / 13.6, 0.0, 1.0);
    spatialFactor = mix(sx, aSeed, 0.25);
  } else if (uTransMode < 3.5) {
    // 3: Soft top-to-bottom gentle falling dissolve (dust settling to ground)
    float sy = 1.0 - clamp((aSrcPos.y + 4.0) / 8.5, 0.0, 1.0);
    spatialFactor = mix(sy, aSeed, 0.32);
  } else if (uTransMode < 4.5) {
    // 4: Starry Night gentle flowing assembly
    float sx = clamp((aDstPos.x + 8.0) / 16.0, 0.0, 1.0);
    spatialFactor = mix(sx, aSeed, 0.42);
  } else {
    // 5: Particle Rain Formation — top particles arrive first, filling downward gently!
    float sy = clamp((aDstPos.y + 4.5) / 9.0, 0.0, 1.0);
    spatialFactor = mix(1.0 - sy, aSeed, 0.38);
  }

  // Wider per-particle stagger window (0.40) creates graceful layered waves
  float delay = clamp(spatialFactor, 0.0, 1.0) * 0.38;
  float localT = clamp((uProgress - delay) / 0.62, 0.0, 1.0);
  float eased = springSettle(localT);

  // Mid-transition energy envelope (peaks at localT = 0.5)
  float mid = sin(clamp(localT, 0.0, 1.0) * 3.14159265);
  float midSq = mid * mid;

  vec3 pos;
  if (uTransMode > 4.5) {
    // 5: Particle Rain Formation — starts high above sky & rains down gracefully with curved sway
    vec3 rainStart = vec3(
      aDstPos.x + sin(aPhase * 2.1 + aSeed * 6.28) * 1.45,
      aDstPos.y + 7.2 + aSeed * 4.8,
      aDstPos.z + cos(aPhase * 1.7) * 1.8
    );
    float damp = 1.0 - pow(1.0 - localT, 3.2); // Gentle velocity damping as particle lands
    pos = mix(rainStart, aDstPos, damp);
    pos.x += sin(uTime * 1.15 + aPhase + pos.y * 0.6) * (1.0 - damp) * 0.72;
  } else {
    // Quadratic Bezier curved path instead of robotic straight lerp
    vec3 midCtrl = mix(aSrcPos, aDstPos, 0.5);
    float angleBias = (aSeed - 0.5) * 6.28318;
    float arcLift = (0.75 + aSeed * 1.45) * uSwirl;
    if (uTransMode > 2.5 && uTransMode < 3.5) {
      // Gentle falling dust settling gracefully downward (never explosive!)
      midCtrl.y -= (0.9 + aSeed * 1.65) * uSwirl;
      midCtrl.x += sin(angleBias + aSrcPos.y * 0.6) * 0.65 * uSwirl;
      midCtrl.z += cos(angleBias) * 0.65 * uSwirl;
    } else {
      midCtrl.x += sin(angleBias) * arcLift;
      midCtrl.y += cos(angleBias * 0.7) * arcLift * 0.75;
      midCtrl.z += sin(angleBias + 1.57) * (1.2 + aSeed * 1.8) * uSwirl;
    }

    float inv = 1.0 - eased;
    pos = inv * inv * aSrcPos + 2.0 * inv * eased * midCtrl + eased * eased * aDstPos;

    // Subtle orbital vortex swirl during mid-flight (softer on downward dissolve)
    float swirlMul = (uTransMode > 2.5 && uTransMode < 3.5) ? 0.35 : 1.0;
    float swirlAngle = (aSeed - 0.5) * 3.0 * midSq * uSwirl * swirlMul;
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;
  }

  // Gentle breathing / pre-dissolve vibration
  if (uJitter > 0.0001) {
    pos.x += sin(uTime * (1.8 + aSeed * 3.2) + aPhase) * uJitter;
    pos.y += cos(uTime * (1.6 + aSeed * 2.8) + aPhase * 1.3) * uJitter * 0.85;
    pos.z += sin(uTime * (2.1 + aSeed * 2.5) + aPhase * 0.7) * uJitter;
  }

  // Slow poetic current flow (Starry Night swirling sky ribbons!)
  if (uFlowAmp > 0.0001) {
    float wave = sin(uTime * 0.55 + pos.x * 0.42 + aPhase * 0.5);
    float drift = cos(uTime * 0.42 + pos.y * 0.55 + aPhase * 0.4);
    pos.x += wave * uFlowAmp * 0.55;
    pos.y += drift * uFlowAmp * 0.28;
    pos.z += sin(uTime * 0.35 + pos.x * 0.3) * uFlowAmp * 0.18;
  }

  // Graceful peaceful snowfall drift when transitioning into ending
  if (uFallDrift > 0.0001) {
    float fall = mod(uTime * (0.22 + aSeed * 0.28) + aPhase * 2.2, 12.0);
    pos.y -= fall * uFallDrift;
    pos.x += sin(uTime * 0.48 + aPhase) * 0.52 * uFallDrift;
  }

  vec3 col = mix(aSrcColor, aDstColor, clamp(eased, 0.0, 1.0));

  // Subtle warm gold shift during mid-transition flight
  col = mix(col, mix(col, vec3(1.0, 0.88, 0.48), 0.35), mid * clamp(uSwirl * 0.65, 0.0, 1.0));

  // Traveling golden sheen sweep across formed text / 2027
  float sweepDist = abs(pos.x - uSweepX);
  float sweep = exp(-sweepDist * sweepDist * 0.42) * uSweepStrength;
  col = mix(col, vec3(1.0, 0.96, 0.82), sweep * 0.72);

  // Archetype-specific twinkle rhythm (diamond glints sparkle brighter)
  float twSpeed = aKind > 1.5 && aKind < 2.5 ? 4.2 : 2.1;
  float twRaw = sin(uTime * (twSpeed + aSeed * 2.5) + aPhase * 5.0);
  float twinkle = aKind > 1.5 && aKind < 2.5
    ? (0.55 + 0.45 * pow(max(0.0, twRaw), 2.0))
    : (0.80 + 0.20 * twRaw);

  // Archetype-specific base sizing
  float kindScale = 1.0;
  if (aKind < 0.5) kindScale = 0.88;       // Crisp tiny incandescent core
  else if (aKind < 1.5) kindScale = 1.28;  // Soft bokeh halo
  else if (aKind < 2.5) kindScale = 1.35;  // 4-point diamond spark
  else if (aKind < 3.5) kindScale = 1.18;  // Flowing ribbon / trail mote
  else kindScale = 0.68;                   // Fine stardust speck

  float size = mix(aSrcSize, aDstSize, clamp(eased, 0.0, 1.0))
    * kindScale
    * (1.0 + sweep * 0.30 + mid * 0.28 * clamp(uSwirl, 0.0, 1.0));

  vec4 clipPos = uViewProj * vec4(pos, 1.0);
  gl_Position = clipPos;
  float dist = max(1.2, clipPos.w);
  float pt = size * uPointScale * (12.2 / dist);
  gl_PointSize = clamp(pt, 1.0, 28.0);

  vColor = col * (0.88 + 0.26 * twinkle + sweep * 0.40);
  vAlpha = uOpacity * (0.74 + 0.26 * twinkle) * (aKind > 3.5 ? 0.82 : 1.0);
  vKind = aKind;
  vPhase = aPhase;
  vStreak = mid * clamp(uSwirl, 0.0, 1.0);
}
`;

const MAIN_FRAG = `
precision mediump float;

varying vec3 vColor;
varying float vAlpha;
varying float vKind;
varying float vPhase;
varying float vStreak;

void main() {
  if (vAlpha <= 0.004) discard;
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;

  float a = 0.0;
  vec3 outCol = vColor;

  if (vKind < 0.5) {
    // 0: Crisp tiny incandescent jewel core
    float core = smoothstep(0.20, 0.0, d);
    float ring = exp(-d * d * 20.0);
    a = (core * 0.88 + ring * 0.36) * vAlpha;
    outCol = mix(vColor, vec3(1.0, 0.98, 0.90), core * 0.45);
  } else if (vKind < 1.5) {
    // 1: Soft volumetric bokeh orb (keeps colors saturated, gentle edge)
    float soft = exp(-d * d * 9.5);
    float center = smoothstep(0.28, 0.0, d);
    a = (soft * 0.42 + center * 0.26) * vAlpha;
  } else if (vKind < 2.5) {
    // 2: Metallic 4-point diamond star glint (bling-bling!)
    vec2 p = abs(uv);
    float crossFlare = exp(-p.x * 28.0 - p.y * 5.2) + exp(-p.y * 28.0 - p.x * 5.2);
    float core = smoothstep(0.16, 0.0, d);
    a = (clamp(crossFlare, 0.0, 1.0) * 0.55 + core * 0.72) * vAlpha;
    outCol = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.60);
  } else if (vKind < 3.5) {
    // 3: Elongated flowing light trail mote (rotates with phase)
    float cs = cos(vPhase);
    float sn = sin(vPhase);
    vec2 ruv = mat2(cs, -sn, sn, cs) * uv;
    float stretch = mix(1.2, 2.9, vStreak);
    float ed = length(vec2(ruv.x / stretch, ruv.y * 1.45));
    float trail = exp(-ed * ed * 18.0);
    a = trail * 0.78 * vAlpha;
    outCol = mix(vColor, vec3(1.0, 0.96, 0.84), smoothstep(0.22, 0.0, ed) * 0.35);
  } else {
    // 4: Fine delicate stardust speck
    float dust = exp(-d * d * 17.0);
    a = dust * 0.65 * vAlpha;
  }

  // Premultiplied additive output preserves deep saturated gold / cobalt / emerald
  gl_FragColor = vec4(outCol * a, a);
}
`;

const AMBIENT_VERT = `
attribute vec3 aBasePos;
attribute float aSpeed;
attribute float aSize;
attribute float aPhase;

uniform mat4 uViewProj;
uniform float uTime;
uniform float uPixelRatio;
uniform float uFallMode;   // 0 = gentle float, 1 = peaceful falling snow of gold
uniform float uOpacity;

varying float vAlpha;
varying float vWarmth;

void main() {
  vec3 pos = aBasePos;
  if (uFallMode > 0.5) {
    pos.y = 6.5 - mod(uTime * aSpeed * 0.72 + aPhase * 3.0, 13.0);
    pos.x += sin(uTime * 0.42 + aPhase) * 0.55;
    pos.z += cos(uTime * 0.32 + aPhase * 1.4) * 0.35;
  } else {
    pos.y += sin(uTime * aSpeed * 0.42 + aPhase) * 0.42;
    pos.x += cos(uTime * aSpeed * 0.30 + aPhase * 1.2) * 0.36;
  }

  vec4 clipPos = uViewProj * vec4(pos, 1.0);
  gl_Position = clipPos;
  float dist = max(1.0, clipPos.w);
  gl_PointSize = clamp(aSize * uPixelRatio * (112.0 / dist), 1.0, 13.0);

  float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.0 + aSpeed * 1.5) + aPhase * 4.0), 2.0);
  vAlpha = uOpacity * tw;
  vWarmth = fract(aPhase * 1.73);
}
`;

const AMBIENT_FRAG = `
precision mediump float;
varying float vAlpha;
varying float vWarmth;

void main() {
  if (vAlpha <= 0.005) discard;
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float glow = exp(-d * d * 13.5);
  vec3 col = mix(vec3(1.0, 0.80, 0.30), vec3(1.0, 0.96, 0.84), vWarmth);
  float a = glow * vAlpha;
  gl_FragColor = vec4(col * a, a);
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('Particle shader error:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(gl, vsSrc, fsSrc) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(prog));
  }
  return prog;
}

export function generateExplosionCloud(totalParticles, radiusMin = 2.6, radiusMax = 7.4, seed = 9091) {
  const rng = createRNG(seed);
  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  for (let i = 0; i < totalParticles; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = radiusMin + Math.pow(rng(), 0.72) * (radiusMax - radiusMin);
    const idx = i * 3;
    positions[idx] = Math.sin(phi) * Math.cos(theta) * r;
    positions[idx + 1] = Math.cos(phi) * r * 0.78;
    positions[idx + 2] = Math.sin(phi) * Math.sin(theta) * r;

    const m = rng();
    if (m < 0.55) {
      colors[idx] = 1.0; colors[idx + 1] = 0.84; colors[idx + 2] = 0.30;
    } else if (m < 0.82) {
      colors[idx] = 1.0; colors[idx + 1] = 0.96; colors[idx + 2] = 0.82;
    } else {
      colors[idx] = 0.98; colors[idx + 1] = 0.36; colors[idx + 2] = 0.18;
    }
    sizes[i] = randRange(rng, 0.8, 2.2);
    phase[i] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}

export function generateEnvelopeOrigin(totalParticles, seed = 1024) {
  const rng = createRNG(seed);
  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phase = new Float32Array(totalParticles);

  for (let i = 0; i < totalParticles; i++) {
    const idx = i * 3;
    positions[idx] = randRange(rng, -0.75, 0.75);
    positions[idx + 1] = randRange(rng, -1.05, 1.05);
    positions[idx + 2] = randRange(rng, -0.18, 0.18);

    if (rng() < 0.36) {
      colors[idx] = 0.96; colors[idx + 1] = 0.22; colors[idx + 2] = 0.16;
    } else {
      colors[idx] = 1.0; colors[idx + 1] = 0.86; colors[idx + 2] = 0.34;
    }
    sizes[i] = randRange(rng, 0.9, 2.1);
    phase[i] = rng() * Math.PI * 2;
  }

  return { positions, colors, sizes, phase };
}

export class ParticleEngine {
  constructor(gl, count, ambientCount = 1200) {
    this.gl = gl;
    this.count = count;
    this.ambientCount = ambientCount;

    this.currentSrc = null;
    this.currentDst = null;

    // Uniform state
    this.progress = 1.0;
    this.swirl = 1.0;
    this.jitter = 0.0;
    this.opacity = 1.0;
    this.sweepX = -15.0;
    this.sweepStrength = 0.0;
    this.fallDrift = 0.0;
    this.transMode = 0.0;
    this.flowAmp = 0.0;
    this.ambientFallMode = 0.0;
    this.ambientOpacity = 0.50;

    this._initMain();
    this._initAmbient();
  }

  _initMain() {
    const gl = this.gl;
    this.mainProg = createProgram(gl, MAIN_VERT, MAIN_FRAG);

    this.mLoc = {
      aSrcPos: gl.getAttribLocation(this.mainProg, 'aSrcPos'),
      aDstPos: gl.getAttribLocation(this.mainProg, 'aDstPos'),
      aSrcColor: gl.getAttribLocation(this.mainProg, 'aSrcColor'),
      aDstColor: gl.getAttribLocation(this.mainProg, 'aDstColor'),
      aSrcSize: gl.getAttribLocation(this.mainProg, 'aSrcSize'),
      aDstSize: gl.getAttribLocation(this.mainProg, 'aDstSize'),
      aPhase: gl.getAttribLocation(this.mainProg, 'aPhase'),
      aSeed: gl.getAttribLocation(this.mainProg, 'aSeed'),
      aKind: gl.getAttribLocation(this.mainProg, 'aKind'),
      uViewProj: gl.getUniformLocation(this.mainProg, 'uViewProj'),
      uTime: gl.getUniformLocation(this.mainProg, 'uTime'),
      uProgress: gl.getUniformLocation(this.mainProg, 'uProgress'),
      uSwirl: gl.getUniformLocation(this.mainProg, 'uSwirl'),
      uJitter: gl.getUniformLocation(this.mainProg, 'uJitter'),
      uPointScale: gl.getUniformLocation(this.mainProg, 'uPointScale'),
      uOpacity: gl.getUniformLocation(this.mainProg, 'uOpacity'),
      uSweepX: gl.getUniformLocation(this.mainProg, 'uSweepX'),
      uSweepStrength: gl.getUniformLocation(this.mainProg, 'uSweepStrength'),
      uFallDrift: gl.getUniformLocation(this.mainProg, 'uFallDrift'),
      uTransMode: gl.getUniformLocation(this.mainProg, 'uTransMode'),
      uFlowAmp: gl.getUniformLocation(this.mainProg, 'uFlowAmp'),
    };

    const rng = createRNG(2027);
    const seedArr = new Float32Array(this.count);
    const phaseArr = new Float32Array(this.count);
    const kindArr = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      seedArr[i] = rng();
      phaseArr[i] = rng() * Math.PI * 2;
      // Rich artistic particle distribution
      const k = rng();
      if (k < 0.36) kindArr[i] = 0;       // 36% crisp incandescent core
      else if (k < 0.62) kindArr[i] = 1;  // 26% soft volumetric bokeh orb
      else if (k < 0.74) kindArr[i] = 2;  // 12% 4-point diamond glint spark
      else if (k < 0.88) kindArr[i] = 3;  // 14% elongated light-trail mote
      else kindArr[i] = 4;                // 12% delicate stardust speck
    }

    this.bufSrcPos = gl.createBuffer();
    this.bufDstPos = gl.createBuffer();
    this.bufSrcCol = gl.createBuffer();
    this.bufDstCol = gl.createBuffer();
    this.bufSrcSize = gl.createBuffer();
    this.bufDstSize = gl.createBuffer();
    this.bufPhase = gl.createBuffer();
    this.bufSeed = gl.createBuffer();
    this.bufKind = gl.createBuffer();

    const empty3 = new Float32Array(this.count * 3);
    const empty1 = new Float32Array(this.count);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcPos);
    gl.bufferData(gl.ARRAY_BUFFER, empty3, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstPos);
    gl.bufferData(gl.ARRAY_BUFFER, empty3, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcCol);
    gl.bufferData(gl.ARRAY_BUFFER, empty3, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstCol);
    gl.bufferData(gl.ARRAY_BUFFER, empty3, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcSize);
    gl.bufferData(gl.ARRAY_BUFFER, empty1, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstSize);
    gl.bufferData(gl.ARRAY_BUFFER, empty1, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPhase);
    gl.bufferData(gl.ARRAY_BUFFER, phaseArr, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSeed);
    gl.bufferData(gl.ARRAY_BUFFER, seedArr, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufKind);
    gl.bufferData(gl.ARRAY_BUFFER, kindArr, gl.STATIC_DRAW);
  }

  _initAmbient() {
    const gl = this.gl;
    this.ambProg = createProgram(gl, AMBIENT_VERT, AMBIENT_FRAG);
    this.aLoc = {
      aBasePos: gl.getAttribLocation(this.ambProg, 'aBasePos'),
      aSpeed: gl.getAttribLocation(this.ambProg, 'aSpeed'),
      aSize: gl.getAttribLocation(this.ambProg, 'aSize'),
      aPhase: gl.getAttribLocation(this.ambProg, 'aPhase'),
      uViewProj: gl.getUniformLocation(this.ambProg, 'uViewProj'),
      uTime: gl.getUniformLocation(this.ambProg, 'uTime'),
      uPixelRatio: gl.getUniformLocation(this.ambProg, 'uPixelRatio'),
      uFallMode: gl.getUniformLocation(this.ambProg, 'uFallMode'),
      uOpacity: gl.getUniformLocation(this.ambProg, 'uOpacity'),
    };

    const rng = createRNG(7788);
    const basePos = new Float32Array(this.ambientCount * 3);
    const speed = new Float32Array(this.ambientCount);
    const size = new Float32Array(this.ambientCount);
    const phase = new Float32Array(this.ambientCount);

    for (let i = 0; i < this.ambientCount; i++) {
      const idx = i * 3;
      basePos[idx] = randRange(rng, -14, 14);
      basePos[idx + 1] = randRange(rng, -6.8, 6.8);
      basePos[idx + 2] = randRange(rng, -15, 5);
      speed[i] = randRange(rng, 0.35, 1.35);
      size[i] = randRange(rng, 0.65, 1.85);
      phase[i] = rng() * Math.PI * 2;
    }

    this.bufAmbPos = gl.createBuffer();
    this.bufAmbSpeed = gl.createBuffer();
    this.bufAmbSize = gl.createBuffer();
    this.bufAmbPhase = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbPos);
    gl.bufferData(gl.ARRAY_BUFFER, basePos, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbSpeed);
    gl.bufferData(gl.ARRAY_BUFFER, speed, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbSize);
    gl.bufferData(gl.ARRAY_BUFFER, size, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbPhase);
    gl.bufferData(gl.ARRAY_BUFFER, phase, gl.STATIC_DRAW);
  }

  _uploadSource(data) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcPos);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.positions);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcCol);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.colors);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcSize);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.sizes);
    this.currentSrc = data;
  }

  _uploadDest(data) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstPos);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.positions);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstCol);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.colors);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstSize);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.sizes);
    this.currentDst = data;
  }

  setTransition(srcData, dstData, transMode = 0) {
    if (srcData !== this.currentSrc) this._uploadSource(srcData);
    if (dstData !== this.currentDst) this._uploadDest(dstData);
    this.progress = 0;
    this.transMode = transMode;
  }

  render(viewProj, time, pixelRatio, pointScaleFactor = 1.0) {
    const gl = this.gl;

    if (this.ambientOpacity > 0.01) {
      gl.useProgram(this.ambProg);
      gl.uniformMatrix4fv(this.aLoc.uViewProj, false, viewProj);
      gl.uniform1f(this.aLoc.uTime, time);
      gl.uniform1f(this.aLoc.uPixelRatio, pixelRatio);
      gl.uniform1f(this.aLoc.uFallMode, this.ambientFallMode);
      gl.uniform1f(this.aLoc.uOpacity, this.ambientOpacity);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbPos);
      gl.enableVertexAttribArray(this.aLoc.aBasePos);
      gl.vertexAttribPointer(this.aLoc.aBasePos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbSpeed);
      gl.enableVertexAttribArray(this.aLoc.aSpeed);
      gl.vertexAttribPointer(this.aLoc.aSpeed, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbSize);
      gl.enableVertexAttribArray(this.aLoc.aSize);
      gl.vertexAttribPointer(this.aLoc.aSize, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufAmbPhase);
      gl.enableVertexAttribArray(this.aLoc.aPhase);
      gl.vertexAttribPointer(this.aLoc.aPhase, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, this.ambientCount);
    }

    if (this.opacity > 0.01) {
      gl.useProgram(this.mainProg);
      gl.uniformMatrix4fv(this.mLoc.uViewProj, false, viewProj);
      gl.uniform1f(this.mLoc.uTime, time);
      gl.uniform1f(this.mLoc.uProgress, this.progress);
      gl.uniform1f(this.mLoc.uSwirl, this.swirl);
      gl.uniform1f(this.mLoc.uJitter, this.jitter);
      gl.uniform1f(this.mLoc.uPointScale, pixelRatio * 2.85 * pointScaleFactor);
      gl.uniform1f(this.mLoc.uOpacity, this.opacity);
      gl.uniform1f(this.mLoc.uSweepX, this.sweepX);
      gl.uniform1f(this.mLoc.uSweepStrength, this.sweepStrength);
      gl.uniform1f(this.mLoc.uFallDrift, this.fallDrift);
      gl.uniform1f(this.mLoc.uTransMode, this.transMode);
      gl.uniform1f(this.mLoc.uFlowAmp, this.flowAmp);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcPos);
      gl.enableVertexAttribArray(this.mLoc.aSrcPos);
      gl.vertexAttribPointer(this.mLoc.aSrcPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstPos);
      gl.enableVertexAttribArray(this.mLoc.aDstPos);
      gl.vertexAttribPointer(this.mLoc.aDstPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcCol);
      gl.enableVertexAttribArray(this.mLoc.aSrcColor);
      gl.vertexAttribPointer(this.mLoc.aSrcColor, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstCol);
      gl.enableVertexAttribArray(this.mLoc.aDstColor);
      gl.vertexAttribPointer(this.mLoc.aDstColor, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSrcSize);
      gl.enableVertexAttribArray(this.mLoc.aSrcSize);
      gl.vertexAttribPointer(this.mLoc.aSrcSize, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufDstSize);
      gl.enableVertexAttribArray(this.mLoc.aDstSize);
      gl.vertexAttribPointer(this.mLoc.aDstSize, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPhase);
      gl.enableVertexAttribArray(this.mLoc.aPhase);
      gl.vertexAttribPointer(this.mLoc.aPhase, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSeed);
      gl.enableVertexAttribArray(this.mLoc.aSeed);
      gl.vertexAttribPointer(this.mLoc.aSeed, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufKind);
      gl.enableVertexAttribArray(this.mLoc.aKind);
      gl.vertexAttribPointer(this.mLoc.aKind, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, this.count);
    }
  }

  dispose() {
    const gl = this.gl;
    [
      this.bufSrcPos, this.bufDstPos, this.bufSrcCol, this.bufDstCol,
      this.bufSrcSize, this.bufDstSize, this.bufPhase, this.bufSeed, this.bufKind,
      this.bufAmbPos, this.bufAmbSpeed, this.bufAmbSize, this.bufAmbPhase,
    ].forEach((b) => gl.deleteBuffer(b));
    gl.deleteProgram(this.mainProg);
    gl.deleteProgram(this.ambProg);
  }
}
