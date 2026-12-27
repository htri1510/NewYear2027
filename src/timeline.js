// ============================================================
// UNIFIED CINEMATIC TIMELINE & STATE MACHINE
// Zero loose timeouts — strictly driven by delta time.
// ============================================================

import { STATES, STATE_DURATIONS } from './config.js';

const SEQUENCE = [
  STATES.INTRO_ENVELOPE,
  STATES.ENVELOPE_OPENING,
  STATES.PARTICLE_EXPLOSION,
  STATES.MAI_TREE_FORMING,
  STATES.MAI_TREE_CAMERA_ORBIT,
  STATES.MAI_TREE_DISSOLVE,
  STATES.HAPPY_NEW_YEAR_FORMING,
  STATES.YEAR_2027_FORMING,
  STATES.GREETING_1,
  STATES.GREETING_2,
  STATES.GREETING_3,
  STATES.GREETING_4,
  STATES.DRONE_SHOW,
  STATES.FIREWORKS_FINALE,
  STATES.STARRY_NIGHT,
  STATES.VAN_GOGH_MULTIVIEW,
  STATES.SUNFLOWERS_SKY,
  STATES.WHEATFIELD,
  STATES.MONA_LISA,
  STATES.PORTRAIT_REVEAL,
  STATES.ALBUM_1,
  STATES.ALBUM_2,
  STATES.ALBUM_3,
  STATES.ALBUM_4,
  STATES.CREDIT_1,
  STATES.CREDIT_2,
  STATES.CREDIT_3,
  STATES.REPLAY,
];

export class TimelineController {
  constructor(onEnterState) {
    this.onEnterState = onEnterState;
    this.state = STATES.INTRO_ENVELOPE;
    this.stateTime = 0;
    this.totalTime = 0;
    this.isPlaying = false;
  }

  get duration() {
    return STATE_DURATIONS[this.state] ?? 0;
  }

  get progress() {
    const d = this.duration;
    if (d <= 0) return 0;
    return Math.min(1, Math.max(0, this.stateTime / d));
  }

  start() {
    if (this.state === STATES.INTRO_ENVELOPE) {
      this.isPlaying = true;
      this.setState(STATES.ENVELOPE_OPENING);
    }
  }

  reset() {
    this.isPlaying = false;
    this.totalTime = 0;
    this.setState(STATES.INTRO_ENVELOPE);
  }

  setState(nextState) {
    this.state = nextState;
    this.stateTime = 0;
    if (typeof this.onEnterState === 'function') {
      this.onEnterState(nextState);
    }
  }

  advanceNext() {
    const idx = SEQUENCE.indexOf(this.state);
    if (idx >= 0 && idx < SEQUENCE.length - 1) {
      this.setState(SEQUENCE[idx + 1]);
    }
  }

  update(dt) {
    this.totalTime += dt;
    if (!this.isPlaying) return;

    this.stateTime += dt;
    const d = this.duration;
    if (d > 0 && this.stateTime >= d) {
      this.advanceNext();
    }
  }
}
