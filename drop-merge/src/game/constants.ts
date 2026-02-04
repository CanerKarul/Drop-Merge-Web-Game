export const WORLD_WIDTH = 360;
export const WORLD_HEIGHT = 640;

export const GRAVITY = 1800;
export const RESTITUTION = 0.2;
export const GROUND_FRICTION = 0.8;
export const AIR_DRAG = 0.998;
export const SOLVER_ITERATIONS = 6;
export const MAX_DT = 1 / 30;

export const DROP_Y = 72;
export const DROP_COOLDOWN = 0.55;

export const DANGER_LINE_Y = 140;
export const DANGER_TIME = 3;

export const LEVEL_RADII = [18, 22, 27, 33, 40, 48, 58, 70, 84];
export const LEVEL_COLORS = [
  "#ffb169",
  "#ffa24b",
  "#ff8a52",
  "#ff6f61",
  "#ff4d6d",
  "#d453ff",
  "#7e5bff",
  "#2e7dff",
  "#00b3ff",
];

export const SCORE_VALUES = [
  4, 10, 22, 40, 70, 120, 200, 320, 520,
];

export const BIG_MERGE_LEVEL = 5;
export const WIN_LEVEL = 100;
export const SHAKE_DURATION = 0.25;
export const SHAKE_INTENSITY = 6;

export const PARTICLE_COUNT = 12;
export const PARTICLE_LIFE = 0.6;

export const PULSE_LIFE = 0.35;

export const LEVEL_SCORE_BASE = 1500;
export const LEVEL_SCORE_MULTIPLIER = 1.15;

export interface LevelConfig {
  minScore: number;
  gravity: number;
  restitution: number;
}

// LEVEL_CONFIGS is now dynamic, we keep this for initial reference or remove if not needed.
// But we will use a function in game.ts instead.
export const BASE_GRAVITY = 1800;
export const BASE_RESTITUTION = 0.2;
