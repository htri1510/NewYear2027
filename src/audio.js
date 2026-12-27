// ============================================================
// SAFE BACKGROUND AUDIO MANAGER
// Path: assets/audio/music.mp3
// Features: fade-in/out, mute/volume control, no double-play,
// graceful fallback when file is missing.
// ============================================================

import { AUDIO_CONFIG } from './config.js';
import { clamp } from './math.js';

export class AudioManager {
  constructor() {
    this.src = AUDIO_CONFIG.src;
    this.targetVolume = AUDIO_CONFIG.defaultVolume;
    this.muted = false;
    this.isAvailable = true;
    this.isStarted = false;
    this.fadeRaf = null;
    this.missingWarned = false;
    this.audio = null;
    this.onStateChange = null;

    this._initAudioElement();
  }

  _initAudioElement() {
    const audio = new Audio();
    audio.src = this.src;
    audio.loop = AUDIO_CONFIG.loop;
    audio.preload = 'auto';
    audio.volume = 0;

    audio.addEventListener('error', () => {
      this.isAvailable = false;
      if (!this.missingWarned) {
        this.missingWarned = true;
        console.warn(
          `[NewYear2027 Audio] Không tìm thấy file nhạc nền tại "${this.src}". ` +
          `Website vẫn hoạt động bình thường. Hãy thêm file nhạc MP3 vào thư mục assets/audio/music.mp3.`
        );
      }
      this._emitChange();
    });

    audio.addEventListener('canplay', () => {
      this.isAvailable = true;
      this._emitChange();
    });

    this.audio = audio;
  }

  _emitChange() {
    if (typeof this.onStateChange === 'function') {
      this.onStateChange({
        muted: this.muted,
        volume: this.targetVolume,
        available: this.isAvailable,
        playing: this.audio ? !this.audio.paused : false,
      });
    }
  }

  _cancelFade() {
    if (this.fadeRaf !== null) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
  }

  fadeTo(goalVolume, durationSec = AUDIO_CONFIG.fadeInSeconds, onDone = null) {
    if (!this.audio || !this.isAvailable) {
      if (onDone) onDone();
      return;
    }
    this._cancelFade();
    const startVolume = this.audio.volume;
    const endVolume = this.muted ? 0 : clamp(goalVolume, 0, 1);
    const startTime = performance.now();
    const durationMs = Math.max(50, durationSec * 1000);

    const step = (now) => {
      const t = clamp((now - startTime) / durationMs, 0, 1);
      // Smooth ease-in-out curve for natural volume transition
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      try {
        this.audio.volume = startVolume + (endVolume - startVolume) * eased;
      } catch (_) {
        // Ignore transient audio state errors
      }
      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        if (onDone) onDone();
      }
    };
    this.fadeRaf = requestAnimationFrame(step);
  }

  // Starts playback on user interaction ("MỞ LÌ XÌ"), never double-plays
  async start() {
    if (!this.audio || !this.isAvailable) return false;

    // If already playing smoothly (e.g. during replay), keep flowing without overlapping
    if (!this.audio.paused && this.isStarted) {
      if (!this.muted) {
        this.fadeTo(this.targetVolume, 1.2);
      }
      this._emitChange();
      return true;
    }

    try {
      this.audio.volume = 0;
      const playPromise = this.audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise;
      }
      this.isStarted = true;
      this.fadeTo(this.targetVolume, AUDIO_CONFIG.fadeInSeconds);
      this._emitChange();
      return true;
    } catch (err) {
      // Browser autoplay restriction or missing file
      console.warn('[NewYear2027 Audio] Chưa thể phát nhạc nền:', err?.message || err);
      this._emitChange();
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.audio) return this.muted;
    if (this.muted) {
      this.fadeTo(0, 0.35);
    } else if (this.isAvailable) {
      if (this.audio.paused && this.isStarted) {
        this.audio.play().catch(() => {});
      }
      this.fadeTo(this.targetVolume, 0.5);
    }
    this._emitChange();
    return this.muted;
  }

  setVolume(val) {
    this.targetVolume = clamp(val, 0, 1);
    if (this.targetVolume > 0 && this.muted) {
      this.muted = false;
    }
    if (this.audio && !this.audio.paused) {
      this._cancelFade();
      this.audio.volume = this.muted ? 0 : this.targetVolume;
    }
    this._emitChange();
  }

  // Optional gentle fade when leaving or resetting
  softDuckForReplay() {
    if (!this.audio || this.audio.paused || this.muted) return;
    this.fadeTo(this.targetVolume * 0.45, 0.9);
  }

  dispose() {
    this._cancelFade();
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
    }
  }
}
