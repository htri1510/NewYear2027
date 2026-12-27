// ============================================================
// NEW YEAR 2027 — CENTRAL CONFIGURATION
// ============================================================

export const STATES = {
  INTRO_ENVELOPE: 'INTRO_ENVELOPE',
  ENVELOPE_OPENING: 'ENVELOPE_OPENING',
  PARTICLE_EXPLOSION: 'PARTICLE_EXPLOSION',
  MAI_TREE_FORMING: 'MAI_TREE_FORMING',
  MAI_TREE_CAMERA_ORBIT: 'MAI_TREE_CAMERA_ORBIT',
  MAI_TREE_DISSOLVE: 'MAI_TREE_DISSOLVE',
  HAPPY_NEW_YEAR_FORMING: 'HAPPY_NEW_YEAR_FORMING',
  YEAR_2027_FORMING: 'YEAR_2027_FORMING',
  GREETING_1: 'GREETING_1',
  GREETING_2: 'GREETING_2',
  GREETING_3: 'GREETING_3',
  GREETING_4: 'GREETING_4',
  DRONE_SHOW: 'DRONE_SHOW',
  FIREWORKS_FINALE: 'FIREWORKS_FINALE',
  STARRY_NIGHT: 'STARRY_NIGHT',
  VAN_GOGH_MULTIVIEW: 'VAN_GOGH_MULTIVIEW',
  SUNFLOWERS_SKY: 'SUNFLOWERS_SKY',
  WHEATFIELD: 'WHEATFIELD',
  MONA_LISA: 'MONA_LISA',
  PORTRAIT_REVEAL: 'PORTRAIT_REVEAL',
  ALBUM_1: 'ALBUM_1',
  ALBUM_2: 'ALBUM_2',
  ALBUM_3: 'ALBUM_3',
  ALBUM_4: 'ALBUM_4',
  CREDIT_1: 'CREDIT_1',
  CREDIT_2: 'CREDIT_2',
  CREDIT_3: 'CREDIT_3',
  REPLAY: 'REPLAY',
};

// Cinematic calm drone-show pacing (seconds)
export const STATE_DURATIONS = {
  [STATES.ENVELOPE_OPENING]: 2.8,
  [STATES.PARTICLE_EXPLOSION]: 3.2,
  [STATES.MAI_TREE_FORMING]: 7.2,
  [STATES.MAI_TREE_CAMERA_ORBIT]: 26.0,
  [STATES.MAI_TREE_DISSOLVE]: 6.8,
  [STATES.HAPPY_NEW_YEAR_FORMING]: 11.0,
  [STATES.YEAR_2027_FORMING]: 11.5,
  [STATES.GREETING_1]: 10.5, // "CHÚC MỸ PHÚC" — crisp drone formation
  [STATES.GREETING_2]: 10.5, // "NĂM MỚI VUI VẺ"
  [STATES.GREETING_3]: 11.0, // "AN KHANG THỊNH VƯỢNG"
  [STATES.GREETING_4]: 11.0, // "VẠN SỰ NHƯ Ý"
  [STATES.DRONE_SHOW]: 15.0,
  [STATES.FIREWORKS_FINALE]: 38.0,
  [STATES.STARRY_NIGHT]: 15.5,
  [STATES.VAN_GOGH_MULTIVIEW]: 15.5,
  [STATES.SUNFLOWERS_SKY]: 15.5,
  [STATES.WHEATFIELD]: 15.0,
  [STATES.MONA_LISA]: 15.5,
  [STATES.PORTRAIT_REVEAL]: 13.5, // Mỹ Phúc photo 1 (100% 3D light particles)
  [STATES.ALBUM_1]: 12.5,         // Mỹ Phúc photo 2 (100% 3D light particles)
  [STATES.ALBUM_2]: 12.5,         // Mỹ Phúc photo 3 (100% 3D light particles)
  [STATES.ALBUM_3]: 12.5,         // Mỹ Phúc photo 4 (100% 3D light particles)
  [STATES.ALBUM_4]: 13.5,         // Mỹ Phúc photo 5 (100% 3D light particles)
  [STATES.CREDIT_1]: 11.5,
  [STATES.CREDIT_2]: 13.5,
  [STATES.CREDIT_3]: 11.5,
};

export const TEXT_SCENES = {
  HAPPY_NEW_YEAR: 'HAPPY NEW YEAR',
  YEAR_2027: '2027',
  GREETING_1: 'CHÚC MỸ PHÚC',
  GREETING_2: 'NĂM MỚI VUI VẺ',
  GREETING_3: 'AN KHANG THỊNH VƯỢNG',
  GREETING_4: 'VẠN SỰ NHƯ Ý',
};

export const ENDING_MESSAGES = [
  'Thời gian vẫn luôn trôi và tôi tin rằng bạn cũng vẫn luôn nỗ lực, cố gắng',
  'Tin tôi đi, bạn rất giỏi và tuyệt vời, một ngày nào đó bạn sẽ hoàn thành được tất cả những ước mong cùng những hoài bão của riêng bản thân bạn',
  'Hãy luôn mỉm cười để cuộc sống được tô điểm màu hồng từ đôi môi của bạn',
];

export const AUDIO_CONFIG = {
  src: 'assets/audio/music.mp3',
  defaultVolume: 0.65,
  fadeInSeconds: 2.8,
  fadeOutSeconds: 1.8,
  loop: true,
};

// Color palettes (normalized RGB 0..1)
export const PALETTES = {
  // Mai tree 3 natural groups
  trunkDark: [0.36, 0.21, 0.10],
  trunkMid: [0.55, 0.34, 0.15],
  trunkGold: [0.76, 0.54, 0.22],
  leafDeep: [0.14, 0.44, 0.18],
  leafBright: [0.30, 0.66, 0.26],
  leafYoung: [0.52, 0.72, 0.22],
  blossomCore: [1.00, 0.72, 0.08],
  blossomBright: [1.00, 0.87, 0.24],
  blossomSoft: [1.00, 0.94, 0.56],
  blossomStamen: [0.95, 0.42, 0.10],

  // Cinematic Gold / New Year
  goldDeep: [0.85, 0.58, 0.14],
  goldBright: [1.00, 0.84, 0.34],
  champagneWhite: [1.00, 0.96, 0.84],
  warmIvory: [0.98, 0.94, 0.86],
  festiveRed: [0.96, 0.24, 0.18],
  crimsonGold: [0.98, 0.40, 0.16],

  // Fireworks palette
  fwGold: [1.00, 0.82, 0.30],
  fwRed: [1.00, 0.26, 0.22],
  fwWhite: [1.00, 0.97, 0.88],
  fwOrange: [1.00, 0.54, 0.16],
  fwGreen: [0.34, 0.96, 0.52],
  fwBlue: [0.38, 0.72, 1.00],
  fwRose: [1.00, 0.52, 0.68],

  // Starry Night palette (cobalt, ultramarine, swirling sky blue & radiant gold)
  snDeepNight: [0.06, 0.11, 0.32],
  snCobalt: [0.12, 0.28, 0.68],
  snCerulean: [0.22, 0.50, 0.86],
  snCyanMist: [0.44, 0.74, 0.94],
  snStarGold: [1.00, 0.86, 0.34],
  snMoonCream: [1.00, 0.96, 0.74],
  snCypressDark: [0.06, 0.12, 0.10],
  snCypressEdge: [0.14, 0.26, 0.22],
  snHillBlue: [0.08, 0.16, 0.36],
  snVillageGold: [1.00, 0.76, 0.28],
};

// Adaptive quality tier based on device hardware / viewport
export function detectQualityTier() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || Math.min(w, h) < 620;
  const cores = navigator.hardwareConcurrency || 4;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion) {
    return {
      tier: 'low',
      particleCount: 11000,
      ambientCount: 600,
      maxFireworkParticles: 3500,
      maxPixelRatio: 1.25,
      reducedMotion: true,
    };
  }
  if (isMobile || cores <= 4) {
    return {
      tier: 'medium',
      particleCount: 18000,
      ambientCount: 900,
      maxFireworkParticles: 6000,
      maxPixelRatio: 1.5,
      reducedMotion: false,
    };
  }
  return {
    tier: 'high',
    particleCount: 30000,
    ambientCount: 1500,
    maxFireworkParticles: 11000,
    maxPixelRatio: 2.0,
    reducedMotion: false,
  };
}
