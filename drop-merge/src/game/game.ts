import {
  BIG_MERGE_LEVEL,
  DANGER_LINE_Y,
  DANGER_TIME,
  DROP_COOLDOWN,
  DROP_Y,
  LEVEL_COLORS,
  LEVEL_RADII,
  LEVEL_SCORE_BASE,
  LEVEL_SCORE_MULTIPLIER,
  MAX_DT,
  PARTICLE_COUNT,
  PARTICLE_LIFE,
  PULSE_LIFE,
  SCORE_VALUES,
  SHAKE_DURATION,
  SHAKE_INTENSITY,
  WIN_LEVEL,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  BASE_GRAVITY,
  BASE_RESTITUTION,
} from "./constants";
import { solveCollisions, integrate, resolveBounds } from "./physics";
import { Ball, GameMode, Particle, Pulse } from "./types";
import { SoundManager } from "./sound";

interface MergePair {
  a: Ball;
  b: Ball;
}

interface LevelConfig {
  minScore: number;
  gravity: number;
  restitution: number;
}

export interface GameSnapshot {
  score: number;
  highScore: number;
  mode: GameMode;
  nextLevel: number;
  dangerTime: number;
  soundOn: boolean;
  level: number;
  nextLevelScore: number | null;
  gameWon: boolean;
}

export class Game {
  width = WORLD_WIDTH;
  height = WORLD_HEIGHT;
  balls: Ball[] = [];
  particles: Particle[] = [];
  pulses: Pulse[] = [];
  mode: GameMode = "ready";
  score = 0;
  highScore = 0;
  nextLevel = 0;
  aimX = WORLD_WIDTH / 2;
  dangerTimer = 0;
  dropCooldown = 0;
  shakeTime = 0;
  sound = new SoundManager();

  private idCounter = 1;
  private maxLevel = LEVEL_RADII.length - 1;
  private currentLevelIndex = 0;

  constructor() {
    this.loadHighScore();
    this.reset();
  }

  reset() {
    this.balls = [];
    this.particles = [];
    this.pulses = [];
    this.score = 0;
    this.nextLevel = this.randomLevel();
    this.aimX = this.width / 2;
    this.mode = "ready";
    this.dangerTimer = 0;
    this.dropCooldown = 0;
    this.shakeTime = 0;
    this.currentLevelIndex = 0;
  }

  togglePause() {
    if (this.mode === "gameover") return;
    this.mode = this.mode === "paused" ? "playing" : "paused";
  }

  setSound(enabled: boolean) {
    this.sound.setEnabled(enabled);
  }

  toggleSound() {
    this.sound.setEnabled(!this.sound.getEnabled());
  }

  private getLevelConfig(levelIndex: number): LevelConfig {
    const level = levelIndex + 1;
    // Dynamic difficulty: Gravity increases, restitution changes
    const gravity = Math.min(BASE_GRAVITY + (level - 1) * 150, 6000);
    const restitution = Math.min(BASE_RESTITUTION + (level - 1) * 0.02, 0.7);

    return {
      minScore: 0,
      gravity,
      restitution,
    };
  }

  private getNextLevelScore(levelIndex: number): number {
    // Cumulative geometric series or simple iterative sum
    // We want the score threshold to START level (levelIndex + 2)
    // levelIndex 0 = Level 1. Threshold to reach Level 2 (index 1) is Base.
    // Threshold to reach Level N+1 is sum of all previous levels?
    // No, usually it's "Total Score >= X".

    // Let's say:
    // Level 1: 0 - 1500
    // Level 2: 1500 - (1500 + 1500*1.15)

    let required = 0;
    for (let i = 0; i <= levelIndex; i++) {
      required += LEVEL_SCORE_BASE * Math.pow(LEVEL_SCORE_MULTIPLIER, i);
    }
    return Math.floor(required);
  }

  getSnapshot(): GameSnapshot {
    const nextScore = this.getNextLevelScore(this.currentLevelIndex);
    return {
      score: this.score,
      highScore: this.highScore,
      mode: this.mode,
      nextLevel: this.nextLevel,
      dangerTime: this.dangerTimer,
      soundOn: this.sound.getEnabled(),
      level: this.currentLevelIndex + 1,
      nextLevelScore: nextScore,
      gameWon: this.currentLevelIndex + 1 >= WIN_LEVEL,
    };
  }

  setAim(x: number) {
    const radius = LEVEL_RADII[this.nextLevel];
    this.aimX = Math.max(radius, Math.min(this.width - radius, x));
  }

  dropBall() {
    if (this.mode === "paused" || this.mode === "gameover") return;
    if (this.dropCooldown > 0) return;

    if (this.mode === "ready") {
      this.mode = "playing";
    }

    const level = this.nextLevel;
    const radius = LEVEL_RADII[level];
    const ball: Ball = {
      id: this.idCounter++,
      x: this.aimX,
      y: DROP_Y,
      vx: 0,
      vy: 0,
      r: radius,
      level,
    };
    this.balls.push(ball);
    this.nextLevel = this.randomLevel();

    // Use dynamic drop cooldown if we wanted, but for now fixed is fine
    // Or we could move DROP_COOLDOWN to config if we want it to verify per level
    this.dropCooldown = DROP_COOLDOWN;

    this.sound.playDrop();
  }

  update(dt: number) {
    if (this.mode === "paused" || this.mode === "gameover") {
      return;
    }

    const clamped = Math.min(dt, MAX_DT);
    if (this.dropCooldown > 0) {
      this.dropCooldown = Math.max(0, this.dropCooldown - clamped);
    }

    // Dynamic level config
    const config = this.getLevelConfig(this.currentLevelIndex);

    for (const ball of this.balls) {
      integrate(ball, clamped, config.gravity);
      resolveBounds(ball, this.width, this.height, config.restitution);
    }

    const merges = solveCollisions(this.balls, config.restitution);
    if (merges.length > 0) {
      this.processMerges(merges);
    }

    this.updateParticles(clamped);
    this.updatePulses(clamped);

    this.updateDanger(clamped);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - clamped);
    }
  }

  private updateDanger(dt: number) {
    const inDanger = this.balls.some((ball) => ball.y - ball.r < DANGER_LINE_Y);
    if (inDanger) {
      this.dangerTimer = Math.min(DANGER_TIME, this.dangerTimer + dt);
    } else {
      this.dangerTimer = Math.max(0, this.dangerTimer - dt * 1.5);
    }

    if (this.dangerTimer >= DANGER_TIME) {
      this.mode = "gameover";
      this.sound.playGameOver();
    }
  }

  private updateParticles(dt: number) {
    this.particles = this.particles
      .map((particle) => ({
        ...particle,
        x: particle.x + particle.vx * dt,
        y: particle.y + particle.vy * dt,
        life: particle.life - dt,
        vy: particle.vy + 420 * dt,
      }))
      .filter((particle) => particle.life > 0);
  }

  private updatePulses(dt: number) {
    this.pulses = this.pulses
      .map((pulse) => ({
        ...pulse,
        r: pulse.r + 60 * dt,
        life: pulse.life - dt,
      }))
      .filter((pulse) => pulse.life > 0);
  }

  private processMerges(merges: [Ball, Ball][]) {
    const mergedIds = new Set<number>();
    const toCreate: MergePair[] = [];

    for (const [a, b] of merges) {
      if (mergedIds.has(a.id) || mergedIds.has(b.id)) continue;
      if (a.level !== b.level) continue;
      if (a.level >= this.maxLevel) continue;

      mergedIds.add(a.id);
      mergedIds.add(b.id);
      a.merged = true;
      b.merged = true;
      toCreate.push({ a, b });
    }

    if (toCreate.length === 0) return;

    this.balls = this.balls.filter((ball) => !mergedIds.has(ball.id));

    for (const pair of toCreate) {
      const nextLevel = pair.a.level + 1;
      const radius = LEVEL_RADII[nextLevel];
      const x = (pair.a.x + pair.b.x) / 2;
      const y = (pair.a.y + pair.b.y) / 2;
      const vx = (pair.a.vx + pair.b.vx) / 2;
      const vy = (pair.a.vy + pair.b.vy) / 2;

      const newBall: Ball = {
        id: this.idCounter++,
        x,
        y,
        vx,
        vy,
        r: radius,
        level: nextLevel,
      };

      // Fix double vy assignment from original code if present, ensuring cleaner code
      newBall.vy = vy;

      this.balls.push(newBall);
      this.score += SCORE_VALUES[pair.a.level];
      this.updateHighScore();
      this.spawnPulse(x, y, nextLevel);
      this.spawnParticles(x, y, nextLevel);
      this.sound.playMerge(nextLevel);

      // Level check
      this.checkLevelUp();

      if (nextLevel >= BIG_MERGE_LEVEL) {
        this.shakeTime = SHAKE_DURATION;
        this.sound.playBigMerge();
      }
    }
  }

  private checkLevelUp() {
    const nextScore = this.getNextLevelScore(this.currentLevelIndex);
    if (this.score >= nextScore) {
      this.currentLevelIndex++;
      this.shakeTime = SHAKE_DURATION * 2;
    }
  }

  private spawnParticles(x: number, y: number, level: number) {
    const color = LEVEL_COLORS[level];
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const angle = (Math.PI * 2 * i) / PARTICLE_COUNT;
      const speed = 120 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: PARTICLE_LIFE,
        maxLife: PARTICLE_LIFE,
        size: 3 + Math.random() * 3,
        color,
      });
    }
  }

  private spawnPulse(x: number, y: number, level: number) {
    this.pulses.push({
      x,
      y,
      r: LEVEL_RADII[level] * 0.6,
      life: PULSE_LIFE,
      maxLife: PULSE_LIFE,
      color: LEVEL_COLORS[level],
    });
  }

  private updateHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem("dropMergeHighScore", this.highScore.toString());
    }
  }

  private loadHighScore() {
    const stored = localStorage.getItem("dropMergeHighScore");
    if (stored) {
      const value = Number(stored);
      if (!Number.isNaN(value)) this.highScore = value;
    }
  }

  private randomLevel() {
    return Math.floor(Math.random() * 3);
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);

    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, "#fff1dd");
    gradient.addColorStop(1, "#f6d8b9");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(40 + i * 60, 120 + (i % 2) * 30, 60, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    if (this.shakeTime > 0) {
      const shake = (this.shakeTime / SHAKE_DURATION) * SHAKE_INTENSITY;
      ctx.translate(
        (Math.random() - 0.5) * shake,
        (Math.random() - 0.5) * shake
      );
    }

    this.drawDangerLine(ctx);
    this.drawAim(ctx);
    this.drawBalls(ctx);
    this.drawPulses(ctx);
    this.drawParticles(ctx);

    ctx.restore();

    this.drawOverlay(ctx);
    ctx.restore();
  }

  private drawDangerLine(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 77, 77, ${0.35 + 0.4 * (this.dangerTimer / DANGER_TIME)})`;
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, DANGER_LINE_Y);
    ctx.lineTo(this.width, DANGER_LINE_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255, 77, 77, 0.7)";
    ctx.font = "12px Avenir Next";
    ctx.fillText("Danger", 12, DANGER_LINE_Y - 8);
    ctx.restore();
  }

  private drawAim(ctx: CanvasRenderingContext2D) {
    const radius = LEVEL_RADII[this.nextLevel];
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = LEVEL_COLORS[this.nextLevel];
    ctx.beginPath();
    ctx.arc(this.aimX, DROP_Y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBalls(ctx: CanvasRenderingContext2D) {
    for (const ball of this.balls) {
      ctx.save();
      const color = LEVEL_COLORS[ball.level];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.35;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(ball.x - ball.r * 0.3, ball.y - ball.r * 0.3, ball.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const particle of this.particles) {
      const alpha = particle.life / particle.maxLife;
      ctx.fillStyle = `${particle.color}${Math.floor(alpha * 255)
        .toString(16)
        .padStart(2, "0")}`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPulses(ctx: CanvasRenderingContext2D) {
    for (const pulse of this.pulses) {
      const alpha = pulse.life / pulse.maxLife;
      ctx.strokeStyle = `${pulse.color}${Math.floor(alpha * 255)
        .toString(16)
        .padStart(2, "0")}`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawOverlay(ctx: CanvasRenderingContext2D) {
    if (this.mode === "ready") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      ctx.fillRect(40, 250, this.width - 80, 140);
      ctx.fillStyle = "#2b1c11";
      ctx.font = "20px Avenir Next";
      ctx.fillText("Drop & Merge", 90, 300);
      ctx.font = "14px Avenir Next";
      ctx.fillText("Tap or click to drop your first ball", 70, 330);
    }

    if (this.mode === "paused") {
      ctx.fillStyle = "rgba(17, 10, 4, 0.4)";
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#fff";
      ctx.font = "24px Avenir Next";
      ctx.fillText("Paused", 140, 320);
    }

    if (this.mode === "gameover") {
      ctx.fillStyle = "rgba(17, 10, 4, 0.45)";
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#fff";
      ctx.font = "24px Avenir Next";
      ctx.fillText("Game Over", 120, 300);
      ctx.font = "14px Avenir Next";
      ctx.fillText("Press Restart to try again", 108, 330);
    }
  }
}
