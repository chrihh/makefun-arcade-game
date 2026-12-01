// NEON SURGE — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  speed: 460,
  /** Seconds of mercy after a hit. */
  invulnerable: 2,
  /** Seconds between shots while firing. */
  fireInterval: 0.16,
  rapidInterval: 0.09,
  /** The ship may fly anywhere in this band (top of the field is enemy space). */
  topY: 120,
};

export const LIVES = 3;

/** Shard sizes: big splits into 2 medium, medium into 2 small, small pops. */
export const SHARD = {
  big: { radius: 42, speed: 70, points: 20, hp: 1 },
  medium: { radius: 26, speed: 110, points: 40, hp: 1 },
  small: { radius: 14, speed: 165, points: 80, hp: 1 },
  /** Extra downward speed each wave, and extra sideways drift. */
  speedPerWave: 12,
  spin: 1.6,
};

/** A wave is a batch of shards; clearing it pays a bonus and opens the next. */
export const WAVE = {
  /** Shards in wave 1, plus this many per wave after. */
  baseCount: 6,
  perWave: 3,
  /** Seconds between shard launches inside a wave. */
  spawnInterval: 0.7,
  /** Bonus for clearing a wave, times the wave number. */
  clearBonus: 250,
  /** Seconds the wave banner shows before shards start. */
  bannerSeconds: 1.6,
};

export const BOLT = { width: 5, height: 18, speed: 780 };

/** Pickups dropped by popped shards: cores score, spread/rapid/shield power the ship. */
export const PICKUP = {
  fallSpeed: 120,
  corePoints: 50,
  coreChance: 0.22,
  powerChance: 0.1,
  /** Seconds a weapon power-up lasts. */
  powerSeconds: 12,
};

export const COMBO = {
  /** Seconds between kills before the chain breaks. */
  window: 2.5,
  /** Multiplier cap. */
  max: 8,
};

/** How many bullets, shards, pickups and particles can exist at once; pools are allocated once. */
export const POOL = { bolts: 48, shards: 40, pickups: 16, particles: 256, stars: 90 };

export const PALETTE = {
  backdrop: '#070512',
  field: '#0b0620',
  grid: '#1a1140',
  ship: '#39e6ff',
  shipCore: '#e8feff',
  bolt: '#ffe14d',
  shardBig: '#ff4d6d',
  shardMedium: '#ff8a3d',
  shardSmall: '#ffd23d',
  core: '#7dff5e',
  power: '#c77dff',
  text: '#eef1ff',
  muted: '#9a94c7',
  danger: '#ff4d6d',
  panel: '#14102e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-surge.best';
