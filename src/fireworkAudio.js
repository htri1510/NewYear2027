// ============================================================
// ULTRA-REALISTIC 3D PROCEDURAL FIREWORKS AUDIO ENGINE (PHASE 3)
// Pure Web Audio API — Zero external downloads, zero latency.
// Acoustic layers:
//   1. Realistic Launch Whistle: 6 distinct variants (soaring,
//      husky, warbling, darting, long, airy) synced precisely
//      to each rocket's actual flight duration & height fade.
//   2. Multi-Layer Burst Explosion: mortar shock-crack + deep
//      sub-bass thump + warm rolling sky thunder + outdoor echo.
//   3. Falling Tails: authentic willow golden sizzle, glitter
//      crackles, waterfall curtain & delicate harmonic rings.
//   4. 3D Spatial Audio: StereoPanner + distance LPF + speed-of-
//      sound micro-delay + DynamicsCompressor anti-clip bus.
// ============================================================

import { clamp } from './math.js';

export class FireworkAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.dryGain = null;
    this.reverbSend = null;
    this.compressor = null;
    this.noiseBuffer = null;

    this.volume = 0.65;
    this.muted = false;
    this.unlocked = false;

    this.activeVoices = 0;
    this.maxVoices = 18;
    this.lastBurstTime = 0;
    this.lastLaunchTime = 0;
    this.onStateChange = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          console.warn('[NewYear2027 SFX] Trình duyệt không hỗ trợ Web Audio API.');
          return false;
        }
        this.ctx = new AudioCtx();
        this._buildGraph();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      return true;
    } catch (err) {
      console.warn('[NewYear2027 SFX] Không thể khởi tạo âm thanh pháo hoa:', err?.message || err);
      return false;
    }
  }

  _buildGraph() {
    const ctx = this.ctx;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -15;
    this.compressor.knee.value = 20;
    this.compressor.ratio.value = 4.2;
    this.compressor.attack.value = 0.006;
    this.compressor.release.value = 0.22;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.80;

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.44;

    // Spacious outdoor night-sky reverb (2.8s warm distant decay)
    const reverb = ctx.createConvolver();
    reverb.buffer = this._createOutdoorReverb(2.8, 2.5);

    this.dryGain.connect(this.compressor);
    this.reverbSend.connect(reverb);
    reverb.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Shared 3.0s white noise buffer
    this.noiseBuffer = this._createNoiseBuffer(3.0);
  }

  _createNoiseBuffer(durationSec) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _createOutdoorReverb(durationSec, decay) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay) * (0.45 + 0.55 * Math.sin(Math.min(1, t * 14) * Math.PI * 0.5));
        // Gentle 1-pole low-pass gives natural distant sky warmth
        const n = Math.random() * 2 - 1;
        prev = prev * 0.62 + n * 0.38;
        data[i] = prev * env * 0.65;
      }
    }
    return buf;
  }

  _isReady() {
    return this.unlocked && this.ctx && this.ctx.state === 'running' && !this.muted && this.volume > 0.005;
  }

  _createSpatialBus(worldX = 0, dist = 12, baseGain = 1.0) {
    const ctx = this.ctx;
    const outGain = ctx.createGain();
    const distAtten = clamp(1.0 - (dist - 8) / 30, 0.34, 1.0);
    outGain.gain.value = baseGain * distAtten;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = clamp(5800 - (dist - 8) * 195, 920, 5800);
    filter.Q.value = 0.65;

    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = clamp(worldX / 11.5, -0.88, 0.88);
      outGain.connect(filter);
      filter.connect(pan);
      pan.connect(this.dryGain);
      pan.connect(this.reverbSend);
    } else {
      outGain.connect(filter);
      filter.connect(this.dryGain);
      filter.connect(this.reverbSend);
    }
    return outGain;
  }

  _trackVoice(durationSec) {
    this.activeVoices++;
    setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, Math.ceil(durationSec * 1000) + 50);
  }

  setVolume(val) {
    this.volume = clamp(val, 0, 1);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.04);
    }
    if (typeof this.onStateChange === 'function') this.onStateChange();
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.04);
    }
    if (typeof this.onStateChange === 'function') this.onStateChange();
  }

  /**
   * 1) Realistic Multi-Variant Rocket Launch Whistle
   * Synced directly to the rocket's computed flight duration (flightSec).
   */
  playLaunch(worldX = 0, dist = 12, intensity = 1.0, flightSec = 0.95) {
    if (!this._isReady()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastLaunchTime < 0.075 || this.activeVoices >= this.maxVoices) return;
    this.lastLaunchTime = now;

    const dur = clamp(flightSec * 0.92, 0.55, 1.55);
    this._trackVoice(dur + 0.1);

    const variant = Math.floor(Math.random() * 6);
    const bus = this._createSpatialBus(worldX, dist, 0.18 * intensity);

    // Layer A: Initial mortar tube "THOOMP" pop
    const thoomp = ctx.createOscillator();
    thoomp.type = 'sine';
    thoomp.frequency.setValueAtTime(145, now);
    thoomp.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.55, now + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thoomp.connect(tg);
    tg.connect(bus);
    thoomp.start(now);
    thoomp.stop(now + 0.16);

    // Layer B: Rising propellant rush (filtered noise sweeps up & fades as rocket climbs away)
    const rush = ctx.createBufferSource();
    rush.buffer = this.noiseBuffer;
    const rbp = ctx.createBiquadFilter();
    rbp.type = 'bandpass';
    rbp.Q.value = variant === 1 ? 2.4 : 1.5;
    rbp.frequency.setValueAtTime(variant === 1 ? 420 : 620, now);
    rbp.frequency.exponentialRampToValueAtTime(variant === 0 ? 2900 : 1950, now + dur * 0.85);

    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.82, now + 0.05);
    // Natural attenuation as rocket climbs higher away from listener
    rg.gain.exponentialRampToValueAtTime(0.24, now + dur * 0.65);
    rg.gain.exponentialRampToValueAtTime(0.001, now + dur);

    rush.connect(rbp);
    rbp.connect(rg);
    rg.connect(bus);
    rush.start(now, Math.random() * 1.2, dur);

    // Layer C: Authentic Fireworks Whistle (6 expressive pitch/vibrato variants!)
    // Variant 5 is an airy non-whistle rocket for natural variety
    if (variant < 5) {
      const wOsc = ctx.createOscillator();
      wOsc.type = variant === 2 ? 'triangle' : 'sine';

      let startF = 1120;
      let endF = 2480;
      let peakGain = 0.24;

      if (variant === 0) { startF = 1480; endF = 3250; peakGain = 0.22; } // High soaring shriek
      else if (variant === 1) { startF = 720; endF = 1520; peakGain = 0.25; } // Low husky whistle
      else if (variant === 2) { startF = 1050; endF = 2150; peakGain = 0.20; } // Warm warbling whistle
      else if (variant === 3) { startF = 1850; endF = 2780; peakGain = 0.16; } // Quick sharp zip
      else if (variant === 4) { startF = 1320; endF = 1020; peakGain = 0.18; } // Doppler arc whistle!

      wOsc.frequency.setValueAtTime(startF, now);
      if (variant === 4) {
        // Rise slightly then fall like a real Doppler arc at apex
        wOsc.frequency.exponentialRampToValueAtTime(startF * 1.48, now + dur * 0.42);
        wOsc.frequency.exponentialRampToValueAtTime(endF, now + dur * 0.96);
      } else {
        wOsc.frequency.exponentialRampToValueAtTime(endF, now + dur * 0.94);
      }

      // Expressive rapid flutter / vibrato like real pyrotechnic whistle tubes
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = variant === 2 ? 24 : 17 + Math.random() * 10;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = variant === 2 ? 95 : 42;
      lfo.connect(lfoGain);
      lfoGain.connect(wOsc.frequency);

      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.001, now);
      wg.gain.linearRampToValueAtTime(peakGain, now + 0.045);
      wg.gain.exponentialRampToValueAtTime(peakGain * 0.35, now + dur * 0.72);
      wg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.98);

      // Slight breathy bandpass over the whistle so it feels acoustic, never digital beep
      const wFilter = ctx.createBiquadFilter();
      wFilter.type = 'bandpass';
      wFilter.frequency.setValueAtTime((startF + endF) * 0.5, now);
      wFilter.Q.value = 1.6;

      wOsc.connect(wFilter);
      wFilter.connect(wg);
      wg.connect(bus);

      lfo.start(now);
      wOsc.start(now);
      lfo.stop(now + dur);
      wOsc.stop(now + dur);
    }
  }

  playComet(dir = 1) {
    if (!this._isReady() || this.activeVoices >= this.maxVoices) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 1.7;
    this._trackVoice(dur);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.6;
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(2250, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(480, now + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.20, now + dur * 0.40);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(env);

    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(-dir * 0.88, now);
      pan.pan.linearRampToValueAtTime(dir * 0.88, now + dur);
      env.connect(pan);
      pan.connect(this.dryGain);
      pan.connect(this.reverbSend);
    } else {
      env.connect(this.dryGain);
      env.connect(this.reverbSend);
    }
    src.start(now, Math.random() * 0.8, dur);
  }

  playWaterfall() {
    if (!this._isReady()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 3.8;
    this._trackVoice(dur);

    const bus = this._createSpatialBus(0, 14, 0.28);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3000, now);
    bp.frequency.exponentialRampToValueAtTime(1400, now + dur);
    bp.Q.value = 0.85;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.68, now + 0.35);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(bus);
    src.start(now, 0, dur);

    this._scheduleCrackles(now + 0.22, 14, 2.7, 0.11, bus);
  }

  /**
   * 2) Multi-Layer Acoustic Burst Explosion + Type-Specific Falling Tail
   */
  playBurst(kind = 'chrysanthemum', scale = 1.0, intensity = 1.0, worldX = 0, dist = 12) {
    if (!this._isReady()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastBurstTime < 0.042 || this.activeVoices >= this.maxVoices) return;
    this.lastBurstTime = now;

    // Slight realistic distance delay for massive sky depth
    const startOffset = clamp((dist - 10) * 0.008, 0, 0.085);
    const t0 = now + startOffset;

    const isSecondary = scale < 0.72;
    const tailDur = kind === 'willow' ? 2.6 : kind === 'glitter' ? 1.85 : isSecondary ? 0.95 : 1.7;
    this._trackVoice(tailDur + startOffset);

    const gainMul = clamp((0.30 + scale * 0.26) * intensity, 0.15, 0.68);
    const bus = this._createSpatialBus(worldX, dist, gainMul);

    // Layer A: Deep punchy sub-bass chest thump (varied by burst size)
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    const startFreq = isSecondary ? 165 : (98 + Math.random() * 28);
    const endFreq = isSecondary ? 50 : 28;
    sub.frequency.setValueAtTime(startFreq, t0);
    sub.frequency.exponentialRampToValueAtTime(endFreq, t0 + (isSecondary ? 0.20 : 0.42));

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, t0);
    subGain.gain.linearRampToValueAtTime(isSecondary ? 0.52 : 0.96, t0 + 0.010);
    subGain.gain.exponentialRampToValueAtTime(0.001, t0 + (isSecondary ? 0.28 : 0.58));

    sub.connect(subGain);
    subGain.connect(bus);
    sub.start(t0);
    sub.stop(t0 + (isSecondary ? 0.32 : 0.62));

    // Layer B: Sharp initial shock-front crack (gives real outdoor snap!)
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const cFilter = ctx.createBiquadFilter();
    cFilter.type = 'bandpass';
    cFilter.frequency.value = isSecondary ? 2600 : 1850 + Math.random() * 750;
    cFilter.Q.value = 0.8;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.001, t0);
    cGain.gain.linearRampToValueAtTime(isSecondary ? 0.62 : 0.95, t0 + 0.004);
    cGain.gain.exponentialRampToValueAtTime(0.001, t0 + (isSecondary ? 0.09 : 0.16));
    crack.connect(cFilter);
    cFilter.connect(cGain);
    cGain.connect(bus);
    crack.start(t0, Math.random() * 1.4, 0.2);

    // Layer C: Warm rolling night-sky thunder body
    const rumble = ctx.createBufferSource();
    rumble.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const peakCut = kind === 'glitter' ? 3200 : kind === 'willow' ? 2100 : 2800;
    lp.frequency.setValueAtTime(peakCut, t0);
    lp.frequency.exponentialRampToValueAtTime(220, t0 + tailDur * 0.92);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, t0);
    nGain.gain.linearRampToValueAtTime(0.88, t0 + 0.014);
    nGain.gain.exponentialRampToValueAtTime(0.001, t0 + tailDur);
    rumble.connect(lp);
    lp.connect(nGain);
    nGain.connect(bus);
    rumble.start(t0, Math.random() * 0.8, tailDur);

    // Layer D: Type-specific poetic falling sparkle / crackle / harmonic shimmer
    if (kind === 'glitter' || kind === 'double' || kind === 'heart' || kind === 'maiBlossom') {
      this._scheduleCrackles(t0 + 0.14, isSecondary ? 4 : 8, isSecondary ? 0.55 : 1.35, 0.24, bus);
    }
    if (kind === 'willow') {
      const siz = ctx.createBufferSource();
      siz.buffer = this.noiseBuffer;
      const sbp = ctx.createBiquadFilter();
      sbp.type = 'bandpass';
      sbp.frequency.setValueAtTime(2600, t0 + 0.18);
      sbp.frequency.exponentialRampToValueAtTime(860, t0 + 2.4);
      sbp.Q.value = 1.0;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, t0 + 0.14);
      sg.gain.linearRampToValueAtTime(0.28, t0 + 0.36);
      sg.gain.exponentialRampToValueAtTime(0.001, t0 + 2.5);
      siz.connect(sbp);
      sbp.connect(sg);
      sg.connect(bus);
      siz.start(t0 + 0.14, Math.random() * 0.4, 2.5);
    }
    if (kind === 'ring' || kind === 'spiral' || kind === 'maiBlossom') {
      const chime = ctx.createOscillator();
      chime.type = 'triangle';
      const note = kind === 'maiBlossom' ? 783.99 : kind === 'ring' ? 587.33 : 659.25;
      chime.frequency.setValueAtTime(note, t0);
      chime.frequency.exponentialRampToValueAtTime(note * 0.88, t0 + 0.85);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, t0);
      cg.gain.linearRampToValueAtTime(0.065, t0 + 0.04);
      cg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.92);
      chime.connect(cg);
      cg.connect(bus);
      chime.start(t0);
      chime.stop(t0 + 0.95);
    }
  }

  _scheduleCrackles(startTime, count, spanSec, amp, bus) {
    const ctx = this.ctx;
    for (let i = 0; i < count; i++) {
      const ct = startTime + Math.random() * spanSec;
      const cSrc = ctx.createBufferSource();
      cSrc.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3400 + Math.random() * 2600;

      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, ct);
      cg.gain.linearRampToValueAtTime(amp * (0.6 + Math.random() * 0.65), ct + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.001, ct + 0.028 + Math.random() * 0.026);

      cSrc.connect(hp);
      hp.connect(cg);
      cg.connect(bus);
      cSrc.start(ct, Math.random() * 2.0, 0.065);
    }
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
