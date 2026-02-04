export type GameMode = "ready" | "playing" | "paused" | "gameover";

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  level: number;
  merged?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface Pulse {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}
