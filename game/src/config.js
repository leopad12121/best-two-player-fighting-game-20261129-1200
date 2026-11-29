// Ember Clash — shared constants for the arena, the fighters and the match.
// One logical stage: 1280 by 720, the floor at y = 620. Everything in the game
// (physics, hitboxes, HUD) is measured in these pixels, and the canvas scales
// to fit the browser window.
export const STAGE = {
  width: 1280,
  height: 720,
  floorY: 620,
  leftWall: 60,
  rightWall: 1220,
  gravity: 2400,
};

export const MATCH = {
  roundsToWin: 2,
  roundSeconds: 60,
  roundIntroFrames: 90,
  fightBannerFrames: 45,
  koSlowFrames: 70,
  roundEndFrames: 150,
  matchEndFrames: 240,
  maxMeter: 100,
  specialCost: 50,
  chipDamage: 1,
};

// How long a hit freezes both fighters, in frames, by the move that landed.
export const HITSTOP = { light: 4, medium: 6, heavy: 9, special: 8 };

// Knockback (px/s) and stun (frames) applied to the fighter who gets hit.
export const HIT = {
  light: { damage: 5, stun: 14, push: 180 },
  medium: { damage: 8, stun: 18, push: 260 },
  heavy: { damage: 10, stun: 22, push: 340 },
  upper: { damage: 12, stun: 24, push: 200, launch: 620 },
  fireball: { damage: 12, stun: 20, push: 300 },
};

// How long a blocked hit locks the defender, in frames, by the move blocked.
export const BLOCKSTUN = { light: 8, medium: 11, heavy: 15, upper: 15, fireball: 13 };

// Colours for the two fighters and the arena, kept in one place so the look
// stays consistent between the HUD, the fighters and the effects.
export const PALETTE = {
  kaze: {
    main: '#e8492f',
    dark: '#8f1f12',
    light: '#ffb347',
    glow: '#ff7a3c',
    skin: '#f2c9a0',
  },
  sable: {
    main: '#1fa8a0',
    dark: '#0d4f4a',
    light: '#8be8d8',
    glow: '#3fd9c8',
    skin: '#e8d9b8',
  },
  arena: {
    skyTop: '#1b1035',
    skyMid: '#3a1c4d',
    skyLow: '#7a2e3f',
    moon: '#ffe9b0',
    floor: '#4a2c1c',
    floorLine: '#6b4226',
    lantern: '#ff5a3c',
  },
};
