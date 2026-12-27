// ============================================================
// NEW YEAR 2027 — MAIN CINEMATIC ORCHESTRATOR (PHASE 2)
// Slow-paced cinematic choreography with:
//   - Multi-archetype GPU particles & Bezier layered transitions
//   - Sculptural 3D Golden Mai Tree with slow 360° orbit & dolly
//   - Calligraphy-sweep text formations & radiant 2027
//   - Directed Act-by-Act 9-style Fireworks Grand Finale
//   - 3D Starry Night particle art scene
//   - Heartfelt letter-by-light ending & leak-free Replay
// ============================================================

import { STATES, TEXT_SCENES, ENDING_MESSAGES, detectQualityTier } from './config.js';
import {
  clamp,
  easeInOutCubic,
  easeInOutSine,
  easeOutCubic,
  lerp,
  mat4Create,
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
} from './math.js';
import { AudioManager } from './audio.js';
import { FireworkAudioEngine } from './fireworkAudio.js';
import { generateMaiTreeData } from './maiTree.js';
import { generateTextParticles, generateWrappedParticleText } from './textParticles.js';
import { generateStarryNightData } from './starryNight.js';
import { generateDroneShowData } from './droneShow.js';
import { generateSunflowersData, generateCafeTerraceData } from './vanGoghArt.js';
import { buildDualViewPointCloud } from './multiView.js';
import {
  generateMonaLisaData,
  generateFallbackModernPortrait,
  loadLocalPortraitParticles,
  loadImageToParticles,
} from './portraits.js';
import {
  ParticleEngine,
  generateEnvelopeOrigin,
  generateExplosionCloud,
} from './particleEngine.js';
import { FireworksEngine } from './fireworks.js';
import { TimelineController } from './timeline.js';

class NewYear2027App {
  constructor() {
    this.canvas = document.getElementById('sceneCanvas');
    this.introBackdrop = document.getElementById('introBackdrop');
    this.flashOverlay = document.getElementById('flashOverlay');
    this.stageCaption = document.getElementById('stageCaption');

    this.envelopeOverlay = document.getElementById('envelopeOverlay');
    this.envelopeCard = document.getElementById('envelopeCard');
    this.openEnvelopeBtn = document.getElementById('openEnvelopeBtn');

    this.endingOverlay = document.getElementById('endingOverlay');
    this.endMsg1 = document.getElementById('endMsg1');
    this.endMsg2 = document.getElementById('endMsg2');
    this.endMsg3 = document.getElementById('endMsg3');
    this.endDivider = document.getElementById('endDivider');
    this.replayBtn = document.getElementById('replayBtn');

    this.muteBtn = document.getElementById('muteBtn');
    this.iconSoundOn = document.getElementById('iconSoundOn');
    this.iconSoundOff = document.getElementById('iconSoundOff');
    this.volumeSlider = document.getElementById('volumeSlider');
    this.sfxSlider = document.getElementById('sfxSlider');
    this.webglFallback = document.getElementById('webglFallback');

    this.quality = detectQualityTier();
    this.audio = new AudioManager();
    this.fwAudio = new FireworkAudioEngine();

    this.projMat = mat4Create();
    this.viewMat = mat4Create();
    this.viewProj = mat4Create();

    this.cameraEye = [0, 0.2, 13.0];
    this.cameraTarget = [0, 0.1, 0];
    this.pixelRatio = 1;
    this.aspect = 16 / 9;

    this.rafId = null;
    this.lastFrameTime = 0;
    this.elapsedTime = 0;
    this.hasBuiltForAspect = null;
    this.resizeTimer = null;

    this.timeline = new TimelineController((state) => this.onEnterState(state));
    this._init();
  }

  _init() {
    const gl = this.canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    }) || this.canvas.getContext('experimental-webgl');

    if (!gl) {
      this.webglFallback.classList.remove('hidden');
      this.envelopeOverlay.classList.add('hidden-overlay');
      return;
    }

    this.gl = gl;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);

    this.particles = new ParticleEngine(
      gl,
      this.quality.particleCount,
      this.quality.ambientCount
    );
    this.fireworks = new FireworksEngine(gl, this.quality.maxFireworkParticles, this.fwAudio);

    this._resize();
    this._buildDatasets();
    this._bindEvents();
    this._setupIntroState();

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this._loop(now));
  }

  _buildDatasets() {
    const n = this.quality.particleCount;
    const isPortrait = this.aspect < 0.92;
    this.hasBuiltForAspect = isPortrait ? 'portrait' : 'landscape';

    const greeting1Base = generateTextParticles(TEXT_SCENES.GREETING_1, n, {
      style: 'ivoryGold',
      aspect: this.aspect,
      seed: 20273,
      worldWidth: 10.6,
      depth: 0.30,
      haloRatio: 0.08,
    });
    const starryNight = generateStarryNightData(n, this.aspect);
    const sunflowers = generateSunflowersData(n, this.aspect);

    this.data = {
      envelopeOrigin: generateEnvelopeOrigin(n, 1024),
      explosion: generateExplosionCloud(n, 2.8, 7.6, 9091),
      maiTree: generateMaiTreeData(n),
      dissolveCloud: generateExplosionCloud(n, 3.8, 9.0, 4042),
      happyNewYear: generateTextParticles(TEXT_SCENES.HAPPY_NEW_YEAR, n, {
        style: 'gold',
        aspect: this.aspect,
        seed: 20271,
        worldWidth: 11.4,
        depth: 0.34,
        haloRatio: 0.08,
      }),
      year2027: generateTextParticles(TEXT_SCENES.YEAR_2027, n, {
        style: 'year2027',
        aspect: this.aspect,
        seed: 20272,
        worldWidth: 9.8,
        depth: 0.52,
        haloRatio: 0.14,
      }),
      // Crisp 3D drone-show text for "CHÚC MỸ PHÚC" (no Z-smearing!)
      greeting1: greeting1Base,
      greeting2: generateTextParticles(TEXT_SCENES.GREETING_2, n, {
        style: 'gold',
        aspect: this.aspect,
        seed: 20274,
        worldWidth: 11.2,
        depth: 0.24,
        haloRatio: 0.06,
      }),
      greeting3: generateTextParticles(TEXT_SCENES.GREETING_3, n, {
        style: 'redGold',
        aspect: this.aspect,
        seed: 20275,
        worldWidth: 11.8,
        depth: 0.24,
        haloRatio: 0.06,
      }),
      greeting4: generateTextParticles(TEXT_SCENES.GREETING_4, n, {
        style: 'gold',
        aspect: this.aspect,
        seed: 20276,
        worldWidth: 11.0,
        depth: 0.26,
        haloRatio: 0.07,
      }),
      droneShow: generateDroneShowData(n, this.aspect),
      starryNight,
      sunflowers,
      vanGoghDualView: buildDualViewPointCloud(starryNight, sunflowers, n),
      sunflowersSky: sunflowers,
      wheatfield: generateCafeTerraceData(n, this.aspect),
      cafeTerrace: generateCafeTerraceData(n, this.aspect),
      monaLisa: generateMonaLisaData(n, this.aspect),
      portrait: generateFallbackModernPortrait(n, this.aspect),
      album1: generateFallbackModernPortrait(n, this.aspect),
      album2: generateFallbackModernPortrait(n, this.aspect),
      album3: generateFallbackModernPortrait(n, this.aspect),
      album4: generateFallbackModernPortrait(n, this.aspect),
      // Phase 4 Real 3D Particle After-Credits (exact Vietnamese strings!)
      credit1: generateWrappedParticleText(ENDING_MESSAGES[0], n, { aspect: this.aspect, seed: 3001 }),
      credit2: generateWrappedParticleText(ENDING_MESSAGES[1], n, { aspect: this.aspect, seed: 3002, maxWorldW: 11.2, maxWorldH: 5.0 }),
      credit3: generateWrappedParticleText(ENDING_MESSAGES[2], n, { aspect: this.aspect, seed: 3003 }),
      fallingEmbers: generateExplosionCloud(n, 2.5, 9.8, 7711),
    };

    // Asynchronously load user's 4 uploaded reference artworks locally via offscreen Canvas (pure 3D particles!)
    loadImageToParticles('assets/images/mona_lisa.jpg', n, {
      aspect: this.aspect,
      // Smart-crop away the white outer frame border around Mona Lisa!
      crop: { x: 0.075, y: 0.045, w: 0.85, h: 0.90 },
      worldHeight: 6.9,
      reliefDepth: 1.55,
      maxDim: 245,
      seed: 150305,
      warmBoost: 1.08,
    }).then((loaded) => {
      if (loaded && this.data) this.data.monaLisa = loaded;
    }).catch(() => {});
    loadLocalPortraitParticles(n, this.aspect).then((loaded) => {
      if (loaded && loaded.fromPhoto && this.data) {
        this.data.portrait = loaded;
      }
    });
    // Convert ALL 4 additional Mỹ Phúc photos into pure 3D drone-show particle art!
    [
      { key: 'album1', url: 'assets/images/album_1.jpg', seed: 4101 },
      { key: 'album2', url: 'assets/images/album_2.jpg', seed: 4102 },
      { key: 'album3', url: 'assets/images/album_3.jpg', seed: 4103 },
      { key: 'album4', url: 'assets/images/album_4.jpg', seed: 4104 },
    ].forEach((item) => {
      loadImageToParticles(item.url, n, {
        aspect: this.aspect,
        crop: { x: 0, y: 0, w: 1, h: 1 },
        worldHeight: 6.8,
        reliefDepth: 1.4,
        maxDim: 245,
        seed: item.seed,
        warmBoost: 1.06,
      }).then((loaded) => {
        if (loaded && this.data) this.data[item.key] = loaded;
      }).catch(() => {});
    });
    loadImageToParticles('assets/images/painting_sunflowers_sky.jpg', n, {
      aspect: this.aspect,
      crop: { x: 0, y: 0, w: 1, h: 1 },
      worldHeight: 7.0,
      reliefDepth: 1.5,
      seed: 188907,
      warmBoost: 1.06,
    }).then((loaded) => {
      if (loaded && this.data) this.data.sunflowersSky = loaded;
    }).catch(() => {});
    loadImageToParticles('assets/images/painting_wheatfield.jpg', n, {
      aspect: this.aspect,
      // Smart-crop away the dark wooden frame around the harvest painting!
      crop: { x: 0.075, y: 0.115, w: 0.85, h: 0.76 },
      worldHeight: 6.4,
      reliefDepth: 1.25,
      seed: 189007,
      warmBoost: 1.05,
    }).then((loaded) => {
      if (loaded && this.data) this.data.wheatfield = loaded;
    }).catch(() => {});
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this._resize();
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        const nextMode = this.aspect < 0.92 ? 'portrait' : 'landscape';
        if (nextMode !== this.hasBuiltForAspect) {
          this._buildDatasets();
          if (this.timeline.state === STATES.INTRO_ENVELOPE) {
            this.particles.setTransition(this.data.envelopeOrigin, this.data.envelopeOrigin, 0);
            this.particles.progress = 1;
          }
        }
      }, 220);
    });

    this.openEnvelopeBtn.addEventListener('click', () => {
      if (this.timeline.state !== STATES.INTRO_ENVELOPE) return;
      this.fwAudio.unlock();
      this.audio.start();
      this.timeline.start();
    });

    this.replayBtn.addEventListener('click', () => {
      this._resetForReplay();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.fwAudio.setMuted(muted);
      this._syncAudioIcons();
    });

    this.volumeSlider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      this.audio.setVolume(val);
      this._syncAudioIcons();
    });

    if (this.sfxSlider) {
      this.sfxSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        this.fwAudio.unlock();
        this.fwAudio.setVolume(val);
        this._syncAudioIcons();
      });
    }

    this.audio.onStateChange = () => this._syncAudioIcons();

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.lastFrameTime = performance.now();
      }
    });
  }

  _syncAudioIcons() {
    const allMuted = (this.audio.muted || this.audio.targetVolume <= 0.001)
      && (this.fwAudio.muted || this.fwAudio.volume <= 0.001);
    this.iconSoundOn.classList.toggle('hidden', allMuted);
    this.iconSoundOff.classList.toggle('hidden', !allMuted);
  }

  _resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.quality.maxPixelRatio);
    this.aspect = w / h;

    this.canvas.width = Math.floor(w * this.pixelRatio);
    this.canvas.height = Math.floor(h * this.pixelRatio);
    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
    const fov = this.aspect < 0.92 ? (52 * Math.PI) / 180 : (45 * Math.PI) / 180;
    mat4Perspective(this.projMat, fov, this.aspect, 0.2, 88);
  }

  _clearEndingClasses() {
    this.endingOverlay.classList.remove('active');
    [this.endMsg1, this.endMsg2, this.endMsg3].forEach((el) => {
      el.classList.remove('visible', 'settled', 'sheen-run');
    });
    this.endDivider.classList.remove('visible');
    this.replayBtn.classList.remove('visible');
  }

  _setupIntroState() {
    this.introBackdrop.classList.remove('hidden-bg');
    this.envelopeOverlay.classList.remove('hidden-overlay');
    this.envelopeCard.classList.remove('opening', 'dissolving');
    this.openEnvelopeBtn.classList.remove('fade-out');
    this.stageCaption.classList.remove('visible');
    this._clearEndingClasses();

    this.fireworks.reset();
    this.particles.setTransition(this.data.envelopeOrigin, this.data.envelopeOrigin, 0);
    this.particles.progress = 1.0;
    this.particles.opacity = 0.0;
    this.particles.swirl = 0.0;
    this.particles.jitter = 0.0;
    this.particles.sweepStrength = 0.0;
    this.particles.fallDrift = 0.0;
    this.particles.flowAmp = 0.0;
    this.particles.ambientFallMode = 0.0;
    this.particles.ambientOpacity = 0.45;

    this.cameraEye = [0, 0.2, 12.6];
    this.cameraTarget = [0, 0, 0];
  }

  _resetForReplay() {
    this.fireworks.reset();
    this.timeline.reset();
    this._setupIntroState();
  }

  onEnterState(state) {
    this.particles.flowAmp = 0.0;
    this.particles.fallDrift = 0.0;

    switch (state) {
      case STATES.INTRO_ENVELOPE:
        this._setupIntroState();
        break;

      case STATES.ENVELOPE_OPENING:
        this.openEnvelopeBtn.classList.add('fade-out');
        this.envelopeCard.classList.add('opening');
        this.introBackdrop.classList.add('hidden-bg');
        // 1 = radial center-outward bloom
        this.particles.setTransition(this.data.envelopeOrigin, this.data.explosion, 1);
        this.particles.swirl = 0.95;
        break;

      case STATES.PARTICLE_EXPLOSION:
        this.envelopeCard.classList.add('dissolving');
        this.envelopeOverlay.classList.add('hidden-overlay');
        this.stageCaption.classList.add('visible');
        this.fireworks.burst(0, 0.7, -4.0, [1.0, 0.84, 0.30], 1.15, 'peony', 0.95);
        break;

      case STATES.MAI_TREE_FORMING:
        // 0 = graceful spiral vortex convergence
        this.particles.setTransition(this.data.explosion, this.data.maiTree, 0);
        this.particles.swirl = 1.35;
        this.particles.sweepStrength = 0.0;
        break;

      case STATES.MAI_TREE_CAMERA_ORBIT:
        this.particles.setTransition(this.data.maiTree, this.data.maiTree, 0);
        this.particles.progress = 1.0;
        this.particles.swirl = 0.0;
        this.particles.ambientOpacity = 0.32;
        this.fireworks.burst(-5.8, 3.3, -14.0, [1.0, 0.84, 0.32], 1.08, 'willow', 0.94);
        this.fireworks.burst(5.6, 2.7, -14.5, [1.0, 0.30, 0.24], 0.98, 'double', 0.90);
        this.fireworks.spawnTimer = 0.9;
        break;

      case STATES.MAI_TREE_DISSOLVE:
        // 3 = gentle downward falling dust settling toward ground (never explosive!)
        this.particles.setTransition(this.data.maiTree, this.data.dissolveCloud, 3);
        this.particles.swirl = 0.68;
        break;

      case STATES.HAPPY_NEW_YEAR_FORMING:
        // Gentle calm drone-show morph (matching the silky painting transitions!)
        this.particles.setTransition(this.data.dissolveCloud, this.data.happyNewYear, 0);
        this.particles.swirl = 0.72;
        break;

      case STATES.YEAR_2027_FORMING:
        this.particles.setTransition(this.data.happyNewYear, this.data.year2027, 0);
        this.particles.swirl = 0.78;
        this.fireworks.burst(-4.8, 2.3, -7.8, [1.0, 0.84, 0.32], 1.08, 'willow', 0.92);
        this.fireworks.burst(4.8, 2.6, -8.2, [1.0, 0.34, 0.24], 1.02, 'multiStage', 0.90);
        break;

      case STATES.GREETING_1:
        this.particles.setTransition(this.data.year2027, this.data.greeting1, 0);
        this.particles.swirl = 0.68;
        break;

      case STATES.GREETING_2:
        this.particles.setTransition(this.data.greeting1, this.data.greeting2, 0);
        this.particles.swirl = 0.68;
        break;

      case STATES.GREETING_3:
        this.particles.setTransition(this.data.greeting2, this.data.greeting3, 0);
        this.particles.swirl = 0.68;
        break;

      case STATES.GREETING_4:
        this.particles.setTransition(this.data.greeting3, this.data.greeting4, 0);
        this.particles.swirl = 0.68;
        break;

      case STATES.DRONE_SHOW:
        // Synchronized aerial LED drone fleet forming giant 3D Golden Mai Mandala
        this.particles.setTransition(this.data.greeting4, this.data.droneShow, 1);
        this.particles.swirl = 0.85;
        this.particles.ambientOpacity = 0.30;
        this.fireworks.burst(-5.6, 2.8, -11.5, [1.0, 0.84, 0.32], 0.95, 'maiBlossom', 0.85);
        this.fireworks.burst(5.6, 2.8, -11.5, [1.0, 0.52, 0.68], 0.95, 'heart', 0.85);
        break;

      case STATES.FIREWORKS_FINALE:
        this.particles.setTransition(this.data.droneShow, this.data.fallingEmbers, 3);
        this.particles.swirl = 1.4;
        this.particles.sweepStrength = 0.0;
        this.fireworks.waterfallTriggered = false;
        this.fireworks.spawnTimer = 0.4;
        this.fireworks.cometTimer = 1.2;
        this.fireworks.salvoTimer = 0.6;
        break;

      case STATES.STARRY_NIGHT:
        // 4 = living swirling cobalt & gold sky current formation
        this.particles.setTransition(this.data.fallingEmbers, this.data.starryNight, 4);
        this.particles.swirl = 1.1;
        this.particles.ambientOpacity = 0.28;
        this.particles.ambientFallMode = 0.0;
        break;

      case STATES.VAN_GOGH_MULTIVIEW:
        // Settle softly into the Dual-View Point Cloud, then orbit 90° to reveal Sunflowers!
        this.particles.setTransition(this.data.starryNight, this.data.vanGoghDualView, 0);
        this.particles.swirl = 0.55;
        this.particles.ambientOpacity = 0.26;
        break;

      case STATES.SUNFLOWERS_SKY:
        // Rain Formation into Violinist in Golden Sunflower Field under Swirling Blue Sky!
        this.particles.setTransition(this.data.vanGoghDualView, this.data.sunflowersSky, 5);
        this.particles.swirl = 0.55;
        this.particles.ambientOpacity = 0.26;
        break;

      case STATES.WHEATFIELD:
        // Gentle swirling transition into the Golden Harvest Wheatfield painting
        this.particles.setTransition(this.data.sunflowersSky, this.data.wheatfield, 2);
        this.particles.swirl = 0.85;
        this.particles.ambientOpacity = 0.26;
        break;

      case STATES.MONA_LISA:
        // Real Mona Lisa painting particles emerge softly directly from the golden Wheatfield!
        this.particles.setTransition(this.data.wheatfield, this.data.monaLisa, 0);
        this.particles.swirl = 0.78;
        this.particles.ambientOpacity = 0.26;
        break;

      case STATES.PORTRAIT_REVEAL:
        // Calm gentle drone-show transition: Mona Lisa -> Mỹ Phúc Photo 1
        this.particles.setTransition(this.data.monaLisa, this.data.portrait, 0);
        this.particles.swirl = 0.72;
        this.particles.ambientOpacity = 0.28;
        break;

      case STATES.ALBUM_1:
        this.particles.setTransition(this.data.portrait, this.data.album1, 0);
        this.particles.swirl = 0.68;
        this.particles.ambientOpacity = 0.28;
        break;

      case STATES.ALBUM_2:
        this.particles.setTransition(this.data.album1, this.data.album2, 0);
        this.particles.swirl = 0.68;
        this.particles.ambientOpacity = 0.28;
        break;

      case STATES.ALBUM_3:
        this.particles.setTransition(this.data.album2, this.data.album3, 0);
        this.particles.swirl = 0.68;
        this.particles.ambientOpacity = 0.28;
        break;

      case STATES.ALBUM_4:
        this.particles.setTransition(this.data.album3, this.data.album4, 0);
        this.particles.swirl = 0.68;
        this.particles.ambientOpacity = 0.28;
        break;

      case STATES.CREDIT_1:
        this.endingOverlay.classList.remove('active');
        this.particles.setTransition(this.data.album4, this.data.credit1, 0);
        this.particles.swirl = 0.65;
        this.particles.ambientFallMode = 1.0;
        this.particles.ambientOpacity = 0.42;
        break;

      case STATES.CREDIT_2:
        this.particles.setTransition(this.data.credit1, this.data.credit2, 3);
        this.particles.swirl = 0.8;
        this.particles.ambientFallMode = 1.0;
        this.particles.ambientOpacity = 0.45;
        break;

      case STATES.CREDIT_3:
        this.particles.setTransition(this.data.credit2, this.data.credit3, 3);
        this.particles.swirl = 0.8;
        this.particles.ambientFallMode = 1.0;
        this.particles.ambientOpacity = 0.50;
        break;

      case STATES.REPLAY:
        this.particles.setTransition(this.data.credit3, this.data.fallingEmbers, 3);
        this.particles.swirl = 0.7;
        this.particles.ambientFallMode = 1.0;
        this.particles.ambientOpacity = 0.58;
        this.endingOverlay.classList.add('active');
        // Keep DOM paragraphs hidden since credits were already rendered in 3D particles!
        this.endMsg1.classList.remove('visible');
        this.endMsg2.classList.remove('visible');
        this.endMsg3.classList.remove('visible');
        this.endDivider.classList.add('visible');
        this.replayBtn.classList.add('visible');
        break;
    }
  }

  _updateTextBeat(p, isYear = false) {
    // Rhythmic cinematic phases within each text scene:
    // 0.00..0.08: Anticipation (gentle shimmer pause)
    // 0.08..0.44: Formation (choreographed sweep/spiral drawing)
    // 0.44..0.82: Completion + Hold (golden light sheen traveling across letters)
    // 0.82..1.00: Subtle pre-dissolve vibration (anticipation for next scene)
    const formT = clamp((p - 0.06) / 0.38, 0, 1);
    this.particles.progress = formT;
    this.particles.opacity = 1.0;

    if (formT < 1) {
      this.particles.jitter = 0.016;
    } else if (p > 0.84) {
      this.particles.jitter = lerp(0.005, 0.042, (p - 0.84) / 0.16);
    } else {
      this.particles.jitter = 0.005;
    }

    if (p > 0.42 && p < 0.84) {
      const sp = (p - 0.42) / 0.42;
      this.particles.sweepX = lerp(-8.5, 8.5, easeInOutSine(sp));
      this.particles.sweepStrength = Math.sin(sp * Math.PI) * (isYear ? 1.0 : 0.88);
    } else {
      this.particles.sweepStrength = 0.0;
    }
  }

  _updateScene(dt) {
    const state = this.timeline.state;
    const p = this.timeline.progress;
    const t = this.elapsedTime;
    const isPortrait = this.aspect < 0.92;

    let eyeX = 0;
    let eyeY = 0.2;
    let eyeZ = isPortrait ? 13.8 : 11.4;
    let targetX = 0;
    let targetY = 0.1;
    let targetZ = 0;
    let fwMode = 'none';

    switch (state) {
      case STATES.INTRO_ENVELOPE:
        this.particles.opacity = 0.0;
        this.particles.ambientOpacity = 0.45;
        this.particles.ambientFallMode = 0.0;
        eyeX = Math.sin(t * 0.22) * 0.4;
        eyeY = 0.2 + Math.cos(t * 0.18) * 0.2;
        break;

      case STATES.ENVELOPE_OPENING: {
        if (p > 0.42 && !this.envelopeCard.classList.contains('dissolving')) {
          this.envelopeCard.classList.add('dissolving');
        }
        const burstP = clamp((p - 0.20) / 0.80, 0, 1);
        this.particles.progress = easeOutCubic(burstP) * 0.65;
        this.particles.opacity = clamp((p - 0.14) / 0.42, 0, 1);
        this.particles.jitter = 0.025;
        this.particles.ambientOpacity = lerp(0.45, 0.72, p);
        break;
      }

      case STATES.PARTICLE_EXPLOSION:
        this.particles.progress = lerp(0.65, 1.0, easeOutCubic(p));
        this.particles.opacity = 1.0;
        this.particles.jitter = lerp(0.032, 0.014, p);
        eyeZ = (isPortrait ? 14.4 : 12.6) - easeOutCubic(p) * 0.6;
        break;

      case STATES.MAI_TREE_FORMING: {
        this.particles.progress = clamp(p * 1.05, 0, 1);
        this.particles.opacity = 1.0;
        this.particles.jitter = lerp(0.022, 0.011, p);
        this.particles.ambientOpacity = lerp(0.55, 0.32, p);
        const orbitR = Math.max(14.0, 15.8 / Math.min(1.18, Math.max(0.75, this.aspect)));
        const startA = -0.35 + easeInOutCubic(p) * 0.35;
        eyeX = Math.sin(startA) * orbitR;
        eyeZ = Math.cos(startA) * orbitR;
        eyeY = lerp(1.5, 0.72, easeInOutCubic(p));
        targetY = 0.62;
        fwMode = p > 0.72 ? 'treeBackdrop' : 'none';
        break;
      }

      case STATES.MAI_TREE_CAMERA_ORBIT: {
        this.particles.progress = 1.0;
        this.particles.opacity = 1.0;
        this.particles.jitter = 0.014;
        this.particles.ambientOpacity = 0.32;
        // Slow graceful 360° orbit with subtle cinematic dolly-in breathing
        const baseR = Math.max(14.0, 15.8 / Math.min(1.18, Math.max(0.75, this.aspect)));
        const orbitR = baseR - Math.sin(p * Math.PI) * 1.15;
        const angle = p * Math.PI * 2;
        eyeX = Math.sin(angle) * orbitR;
        eyeZ = Math.cos(angle) * orbitR;
        eyeY = 0.88 + Math.sin(angle * 2) * 0.62;
        targetY = 0.62;
        fwMode = 'treeBackdrop';
        break;
      }

      case STATES.MAI_TREE_DISSOLVE: {
        // Long poetic anticipation vibration (0..0.28), then slow ember release upward
        const vib = p < 0.28 ? lerp(0.014, 0.075, p / 0.28) : 0.018;
        const disP = clamp((p - 0.20) / 0.80, 0, 1);
        this.particles.progress = disP;
        this.particles.jitter = vib;
        this.particles.opacity = lerp(1.0, 0.86, disP);
        eyeZ = Math.max(13.8, 15.2 / Math.min(1.18, Math.max(0.75, this.aspect)));
        eyeY = 0.6 - disP * 0.35;
        targetY = lerp(0.62, 0.1, disP);
        fwMode = 'textBackdrop';
        break;
      }

      case STATES.HAPPY_NEW_YEAR_FORMING:
      case STATES.GREETING_1:
      case STATES.GREETING_2:
      case STATES.GREETING_3:
      case STATES.GREETING_4: {
        // Calm, serene drone-show text presentation — matching the gentle painting transitions!
        // Always crisp, centered & 100% readable with delicate slow parallax drift.
        this._updateTextBeat(p, false);
        const baseZ = isPortrait ? 13.8 : 11.4;
        eyeX = Math.sin((p - 0.5) * 0.9) * 1.15;
        eyeZ = baseZ - easeInOutSine(clamp(p / 0.85, 0, 1)) * 0.75;
        eyeY = 0.08 + Math.cos(p * Math.PI) * 0.14;
        targetY = 0.0;
        fwMode = 'textBackdrop';
        break;
      }

      case STATES.YEAR_2027_FORMING: {
        this._updateTextBeat(p, true);
        const baseZ = isPortrait ? 14.0 : 11.8;
        eyeX = Math.sin((p - 0.5) * 0.9) * 1.15;
        eyeZ = baseZ - easeInOutSine(clamp(p / 0.88, 0, 1)) * 1.2;
        eyeY = 0.08 + Math.cos(p * Math.PI) * 0.14;
        targetY = 0.0;
        fwMode = 'year2027';
        break;
      }

      case STATES.DRONE_SHOW: {
        const formT = clamp(p / 0.36, 0, 1);
        this.particles.progress = formT;
        this.particles.opacity = 1.0;
        this.particles.jitter = 0.008;
        this.particles.sweepStrength = 0.0;
        this.particles.ambientOpacity = 0.30;
        // Gentle orbital drone-show viewing sweep around the giant 3D blossom mandala
        const orbitR = isPortrait ? 14.2 : 12.2;
        const angle = (p - 0.5) * 1.15;
        eyeX = Math.sin(angle) * orbitR;
        eyeZ = Math.cos(angle) * orbitR;
        eyeY = 0.35 + Math.sin(p * Math.PI * 2) * 0.55;
        targetY = 0.0;
        fwMode = p > 0.38 ? 'textBackdrop' : 'none';
        break;
      }

      case STATES.FIREWORKS_FINALE: {
        this.particles.progress = clamp(p / 0.20, 0, 1);
        this.particles.opacity = lerp(0.86, 0.0, clamp(p / 0.24, 0, 1));
        this.particles.fallDrift = clamp((p - 0.16) / 0.4, 0, 1);
        this.particles.ambientOpacity = lerp(0.45, 0.68, p);
        this.particles.ambientFallMode = p > 0.84 ? 1.0 : 0.0;
        // Slight dolly-out to frame the wide panoramic finale sky
        const baseZ = isPortrait ? 14.6 : 12.8;
        eyeZ = baseZ + easeInOutSine(clamp(p / 0.65, 0, 1)) * 1.4;
        eyeX = Math.sin(t * 0.14) * 0.55;
        eyeY = -0.25 + Math.cos(t * 0.12) * 0.22;
        targetY = 0.85;
        fwMode = 'finale';
        break;
      }

      case STATES.STARRY_NIGHT: {
        const formT = clamp(p / 0.38, 0, 1);
        this.particles.progress = formT;
        this.particles.opacity = 1.0;
        this.particles.jitter = p > 0.88 ? lerp(0.008, 0.032, (p - 0.88) / 0.12) : 0.008;
        this.particles.sweepStrength = 0.0;
        this.particles.flowAmp = formT > 0.5 ? lerp(0.0, 0.55, clamp((p - 0.22) / 0.22, 0, 1)) : 0.0;
        this.particles.fallDrift = 0.0;
        this.particles.ambientOpacity = 0.26;
        const baseZ = isPortrait ? 14.6 : 12.4;
        eyeZ = baseZ - easeInOutSine(clamp(p / 0.82, 0, 1)) * 1.1;
        eyeX = Math.sin(p * Math.PI * 1.4) * 1.1;
        eyeY = 0.25 + Math.cos(p * Math.PI) * 0.28;
        targetY = 0.1;
        fwMode = 'none';
        break;
      }

      case STATES.VAN_GOGH_MULTIVIEW: {
        // Real 90° camera orbit: 0° (Starry Night) -> 90° (Sunflowers) inside a single 3D point cloud!
        this.particles.progress = clamp(p / 0.22, 0, 1);
        this.particles.opacity = 1.0;
        this.particles.jitter = 0.006;
        this.particles.sweepStrength = 0.0;
        this.particles.flowAmp = 0.06;
        const orbitT = easeInOutCubic(clamp((p - 0.15) / 0.65, 0, 1));
        const angle = orbitT * (Math.PI * 0.5);
        const dist = isPortrait ? 15.0 : 12.6;
        eyeX = Math.sin(angle) * dist;
        eyeZ = Math.cos(angle) * dist;
        eyeY = 0.15 + Math.sin(orbitT * Math.PI) * 0.65;
        targetY = 0.0;
        fwMode = 'none';
        break;
      }

      case STATES.SUNFLOWERS_SKY:
      case STATES.WHEATFIELD: {
        const formT = clamp(p / 0.36, 0, 1);
        this.particles.progress = formT;
        this.particles.opacity = 1.0;
        this.particles.jitter = 0.006;
        this.particles.sweepStrength = 0.0;
        this.particles.flowAmp = formT > 0.65 ? 0.08 : 0.0;
        const baseZ = isPortrait ? 14.0 : 11.4;
        eyeX = Math.sin((p - 0.5) * 1.1) * 1.4;
        eyeZ = baseZ - easeInOutSine(clamp(p / 0.85, 0, 1)) * 0.85;
        eyeY = 0.12 + Math.cos(p * Math.PI) * 0.18;
        targetY = 0.0;
        fwMode = 'none';
        break;
      }

      case STATES.MONA_LISA: {
        const formT = clamp(p / 0.36, 0, 1);
        this.particles.progress = formT;
        this.particles.opacity = 1.0;
        this.particles.jitter = 0.006;
        this.particles.flowAmp = 0.0;
        const baseZ = isPortrait ? 13.8 : 11.0;
        eyeX = Math.sin((p - 0.5) * 0.9) * 1.0;
        eyeZ = baseZ - easeInOutSine(clamp(p / 0.85, 0, 1)) * 0.95;
        eyeY = 0.25;
        targetY = 0.1;
        fwMode = 'none';
        break;
      }

      case STATES.PORTRAIT_REVEAL:
      case STATES.ALBUM_1:
      case STATES.ALBUM_2:
      case STATES.ALBUM_3:
      case STATES.ALBUM_4: {
        // Serene, gentle drone-show presentation for ALL 5 particle portraits of Mỹ Phúc!
        const formT = clamp(p / 0.36, 0, 1);
        this.particles.progress = formT;
        this.particles.opacity = 1.0;
        this.particles.jitter = formT < 1 ? 0.010 : 0.004;
        this.particles.sweepStrength = 0.0;
        this.particles.flowAmp = 0.0;
        const baseZ = isPortrait ? 13.8 : 11.0;
        eyeX = Math.sin((p - 0.5) * 0.85) * 1.1;
        eyeZ = baseZ - easeInOutSine(clamp(p / 0.86, 0, 1)) * 0.7;
        eyeY = 0.16 + Math.cos(p * Math.PI) * 0.14;
        targetY = 0.1;
        fwMode = 'none';
        break;
      }

      case STATES.CREDIT_1:
      case STATES.CREDIT_2:
      case STATES.CREDIT_3: {
        const formT = clamp(p / 0.34, 0, 1);
        this.particles.progress = formT;
        this.particles.opacity = p > 0.86 ? lerp(1.0, 0.28, (p - 0.86) / 0.14) : 1.0;
        this.particles.jitter = 0.004;
        this.particles.sweepStrength = 0.0;
        this.particles.flowAmp = 0.0;
        this.particles.ambientFallMode = 1.0;
        this.particles.ambientOpacity = 0.48;
        eyeX = 0;
        eyeZ = isPortrait ? 13.4 : 10.8;
        eyeY = lerp(-0.55, 0.35, easeInOutSine(p));
        targetY = lerp(-0.35, 0.15, easeInOutSine(p));
        fwMode = 'none';
        break;
      }

      case STATES.REPLAY:
        this.particles.progress = clamp(p / 0.3, 0, 1);
        this.particles.opacity = 0.0;
        this.particles.ambientFallMode = 1.0;
        this.particles.ambientOpacity = 0.58;
        eyeX = 0;
        eyeY = 0;
        eyeZ = 12.0;
        fwMode = 'none';
        break;
    }

    const camLerp = 1 - Math.exp(-dt * 3.0);
    this.cameraEye[0] = lerp(this.cameraEye[0], eyeX, camLerp);
    this.cameraEye[1] = lerp(this.cameraEye[1], eyeY, camLerp);
    this.cameraEye[2] = lerp(this.cameraEye[2], eyeZ, camLerp);
    this.cameraTarget[0] = lerp(this.cameraTarget[0], targetX, camLerp);
    this.cameraTarget[1] = lerp(this.cameraTarget[1], targetY, camLerp);
    this.cameraTarget[2] = lerp(this.cameraTarget[2], targetZ, camLerp);

    mat4LookAt(this.viewMat, this.cameraEye, this.cameraTarget, [0, 1, 0]);
    mat4Multiply(this.viewProj, this.projMat, this.viewMat);

    this.fireworks.updateSceneSpawns(dt, fwMode, p, this.cameraEye);
    this.fireworks.update(dt, t);
    this.flashOverlay.style.opacity = this.fireworks.flashIntensity.toFixed(3);
  }

  _loop(now) {
    const rawDt = Math.max(0.001, (now - this.lastFrameTime) / 1000);
    const timelineDt = Math.min(0.25, rawDt);
    const physicsDt = Math.min(0.05, rawDt);
    this.lastFrameTime = now;
    this.elapsedTime += timelineDt;

    this.timeline.update(timelineDt);
    this._updateScene(physicsDt);

    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const scaleFactor = this.quality.tier === 'high' ? 0.92 : this.quality.tier === 'medium' ? 1.08 : 1.2;
    this.fireworks.render(this.viewProj, this.pixelRatio);
    this.particles.render(this.viewProj, this.elapsedTime, this.pixelRatio, scaleFactor);

    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__NY2027__ = new NewYear2027App();
});
