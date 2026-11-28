// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 668 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 20,
  runSpeed: 265,
  dashSpeed: 640,
  dashTime: 0.32,
  dashCooldown: 3.0,
  invulnerable: 1.6,
  hideRadius: 46,
};

export const FARMER = {
  radius: 24,
  patrolSpeed: 118,
  chaseSpeed: 238,
  searchSpeed: 165,
  sightRange: 330,
  sightHalfAngle: 0.62, // radians either side of facing
  hearRange: 150, // dashing turkey is heard this far
  catchRadius: 30,
  loseSightTime: 1.1, // seconds without seeing the turkey before giving up the chase
  searchTime: 4.5, // seconds spent searching the last known spot
  cornerBonus: 14, // extra chase speed once the turkey is past the midline
};

export const LIVES = 3;

/** Seconds on the stage clock; when it runs out the farmer gets enraged (faster). */
export const STAGE_TIME = 75;

export const CORN_POINTS = 10;
export const STAGE_BONUS = 250;
export const GATE_BONUS_PER_SECOND = 4;

export const STAGES = [
  {
    name: 'Stage 1 — The Farmyard',
    subtitle: 'Dodge the farmer, grab the corn, reach the barn gate.',
    farmerSpeed: 1.0,
    knifeCount: 3,
    ovenCount: 0,
    cornCount: 9,
    hayCount: 3,
    featherCount: 1,
    palette: 'farmyard',
  },
  {
    name: 'Stage 2 — The Barn',
    subtitle: 'Tighter corners, more knives, and the oven is lit.',
    farmerSpeed: 1.12,
    knifeCount: 5,
    ovenCount: 1,
    cornCount: 10,
    hayCount: 3,
    featherCount: 1,
    palette: 'barn',
  },
  {
    name: 'Stage 3 — The Kitchen',
    subtitle: 'The oven roars and the knives are everywhere. Reach the back door!',
    farmerSpeed: 1.24,
    knifeCount: 6,
    ovenCount: 2,
    cornCount: 11,
    hayCount: 2,
    featherCount: 2,
    palette: 'kitchen',
  },
];

export const PALETTES = {
  farmyard: {
    skyTop: '#f7c873', skyBottom: '#f2a65a', ground: '#8a6b3f', groundDark: '#755a33',
    fence: '#a9804f', wall: '#c98f4e', accent: '#d97b2f', text: '#3a2410', panel: '#fff3d6',
  },
  barn: {
    skyTop: '#e8a35c', skyBottom: '#c97e3e', ground: '#6e5230', groundDark: '#5d4427',
    fence: '#8a5a2e', wall: '#7a4a22', accent: '#b85c1e', text: '#2e1c0c', panel: '#ffe9bd',
  },
  kitchen: {
    skyTop: '#d98a4e', skyBottom: '#a85a30', ground: '#7d5a44', groundDark: '#6a4a38',
    fence: '#9c6a42', wall: '#b0703f', accent: '#c23b22', text: '#2a150a', panel: '#ffe3c2',
  },
};

export const COLORS = {
  turkeyBody: '#8a5a30', turkeyDark: '#6b4423', turkeyTail: ['#c96a2e', '#e8a33c', '#a34d1f'],
  turkeyHead: '#e8dcc8', wattle: '#e5534b', beak: '#f2a93b',
  farmerShirt: '#3f6fb5', farmerOveralls: '#2e4a7a', farmerSkin: '#e8b98a', farmerHat: '#d9b23c',
  corn: '#f2c94c', cornHusk: '#5da24a', feather: '#f5efe0',
  knifeBlade: '#dfe5ec', knifeHandle: '#4a2e1a', ovenBody: '#3a3f46', ovenGlow: '#ff7a2f',
  hay: '#e8c25a', hayDark: '#c9a13e', gate: '#5da24a', gateGlow: '#8fe388',
  hudBg: 'rgba(40, 22, 8, 0.72)', hudText: '#fff3d6', alert: '#ff5340', safe: '#8fe388',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** localStorage key for the best score (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
