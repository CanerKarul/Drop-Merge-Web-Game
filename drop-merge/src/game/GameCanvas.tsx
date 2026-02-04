import { useEffect, useRef } from "react";
import { Game } from "./game";
import { WORLD_HEIGHT, WORLD_WIDTH } from "./constants";

export interface GameUIState {
  score: number;
  highScore: number;
  mode: "ready" | "playing" | "paused" | "gameover";
  nextLevel: number;
  dangerTime: number;
  soundOn: boolean;
  level: number;
  nextLevelScore: number | null;
  gameWon: boolean;
}

export interface GameControls {
  togglePause: () => void;
  restart: () => void;
  toggleSound: () => void;
}

interface GameCanvasProps {
  onState: (state: GameUIState) => void;
  onReady: (controls: GameControls) => void;
}

const FIXED_DT = 1 / 60;

export default function GameCanvas({ onState, onReady }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const animationRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  const accumulatorRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const game = new Game();
    gameRef.current = game;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      const pixelRatio = window.devicePixelRatio || 1;
      canvas.width = rect.width * pixelRatio;
      canvas.height = rect.height * pixelRatio;
      const scaleX = rect.width / WORLD_WIDTH;
      const scaleY = rect.height / WORLD_HEIGHT;
      const scale = Math.min(scaleX, scaleY);
      ctx.setTransform(scale * pixelRatio, 0, 0, scale * pixelRatio, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const updateState = () => {
      const snapshot = game.getSnapshot();
      onState({
        ...snapshot,
        gameWon: snapshot.gameWon,
      });
    };

    onReady({
      togglePause: () => {
        game.togglePause();
        updateState();
      },
      restart: () => {
        game.reset();
        updateState();
      },
      toggleSound: () => {
        game.toggleSound();
        updateState();
      },
    });

    const step = (dt: number) => {
      game.update(dt);
    };

    const render = () => {
      game.render(ctx);
    };

    const tick = (time: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = time;
      const delta = Math.min(0.05, (time - lastTimeRef.current) / 1000);
      lastTimeRef.current = time;
      accumulatorRef.current += delta;
      while (accumulatorRef.current >= FIXED_DT) {
        step(FIXED_DT);
        accumulatorRef.current -= FIXED_DT;
      }
      render();
      updateState();
      animationRef.current = requestAnimationFrame(tick);
    };

    animationRef.current = requestAnimationFrame(tick);

    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH;
      game.setAim(x);
    };

    const handlePointerDown = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId);
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH;
      game.setAim(x);
      game.dropBall();
      updateState();
    };

    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerdown", handlePointerDown);

    const handleKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "f") {
        if (!document.fullscreenElement) {
          wrapper.requestFullscreen().catch(() => undefined);
        } else {
          document.exitFullscreen().catch(() => undefined);
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    document.addEventListener("fullscreenchange", resize);

    (window as typeof window & { render_game_to_text?: () => string }).render_game_to_text =
      () => {
        const snapshot = game.getSnapshot();
        const payload = {
          coordinateSystem: "origin top-left; x right; y down; units px in 360x640 world",
          mode: snapshot.mode,
          score: snapshot.score,
          highScore: snapshot.highScore,
          nextLevel: snapshot.nextLevel,
          aimX: game.aimX,
          dangerTime: snapshot.dangerTime,
          soundOn: snapshot.soundOn,
          balls: game.balls.map((ball) => ({
            id: ball.id,
            x: ball.x,
            y: ball.y,
            r: ball.r,
            level: ball.level,
            vx: ball.vx,
            vy: ball.vy,
          })),
        };
        return JSON.stringify(payload);
      };

    (window as typeof window & { advanceTime?: (ms: number) => void }).advanceTime = (
      ms: number
    ) => {
      const steps = Math.max(1, Math.round(ms / (1000 / 60)));
      for (let i = 0; i < steps; i += 1) {
        step(FIXED_DT);
      }
      render();
      updateState();
    };

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKey);
      document.removeEventListener("fullscreenchange", resize);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [onReady, onState]);

  return (
    <div ref={wrapperRef} style={{ width: "100%", height: "100%" }}>
      <canvas ref={canvasRef} />
    </div>
  );
}
