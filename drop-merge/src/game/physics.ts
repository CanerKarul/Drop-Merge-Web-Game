import { AIR_DRAG, GROUND_FRICTION, SOLVER_ITERATIONS } from "./constants";
import { Ball } from "./types";

export function integrate(ball: Ball, dt: number, gravity: number) {
  ball.vy += gravity * dt;
  ball.vx *= AIR_DRAG;
  ball.vy *= AIR_DRAG;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}

export function resolveBounds(ball: Ball, width: number, height: number, restitution: number) {
  if (ball.x - ball.r < 0) {
    ball.x = ball.r;
    ball.vx = Math.abs(ball.vx) * restitution;
  } else if (ball.x + ball.r > width) {
    ball.x = width - ball.r;
    ball.vx = -Math.abs(ball.vx) * restitution;
  }

  if (ball.y + ball.r > height) {
    ball.y = height - ball.r;
    if (ball.vy > 0) ball.vy = -ball.vy * restitution;
    ball.vx *= GROUND_FRICTION;
  }
}

export function solveCollisions(balls: Ball[], restitution: number) {
  const merges: [Ball, Ball][] = [];

  for (let iter = 0; iter < SOLVER_ITERATIONS; iter += 1) {
    for (let i = 0; i < balls.length; i += 1) {
      const a = balls[i];
      for (let j = i + 1; j < balls.length; j += 1) {
        const b = balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.r + b.r;
        if (distSq === 0 || distSq >= minDist * minDist) continue;

        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;

        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal < 0) {
          const impulse = -(1 + restitution) * velAlongNormal * 0.5;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;
          b.vx += impulse * nx;
          b.vy += impulse * ny;
        }

        if (!a.merged && !b.merged && a.level === b.level) {
          merges.push([a, b]);
        }
      }
    }
  }

  return merges;
}
