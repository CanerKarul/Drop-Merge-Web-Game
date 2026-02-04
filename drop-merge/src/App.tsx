import { useMemo, useState } from "react";
import GameCanvas, { GameControls, GameUIState } from "./game/GameCanvas";

const HOW_TO_PLAY = [
  "Move your finger or mouse to choose where the next ball will drop.",
  "Tap or click to drop the ball. Match two of the same size to merge them.",
  "Merged balls grow, score increases, and the stack creeps up.",
  "If any ball stays above the danger line for 3 seconds, the game ends.",
];

export default function App() {
  const [uiState, setUiState] = useState<GameUIState>({
    score: 0,
    highScore: 0,
    mode: "ready",
    nextLevel: 0,
    dangerTime: 0,
    soundOn: false,
    level: 1,
    nextLevelScore: 1000,
    gameWon: false,
  });
  const [showHelp, setShowHelp] = useState(false);
  const [controls, setControls] = useState<GameControls | null>(null);

  const statusText = useMemo(() => {
    if (uiState.gameWon) return "Victory!";
    if (uiState.mode === "paused") return "Paused";
    if (uiState.mode === "gameover") return "Game Over";
    return "";
  }, [uiState.mode, uiState.gameWon]);

  return (
    <div className="app">
      <div className="game-shell">
        <div className="top-bar">
          <div className="score-card">
            <div>
              <div className="score-label">Score</div>
              <div className="score-value">{uiState.score}</div>
            </div>
            <div>
              <div className="score-label">Level</div>
              <div className="score-value">{uiState.level}</div>
            </div>
            <div>
              <div className="score-label">Best</div>
              <div className="score-value">{uiState.highScore}</div>
            </div>
            {uiState.nextLevelScore !== null && (
              <div>
                <div className="score-label">Next Lv</div>
                <div className="score-value">{Math.max(0, uiState.nextLevelScore - uiState.score)}</div>
              </div>
            )}
          </div>
          <div className="controls">
            <button
              className="btn"
              onClick={() => setShowHelp(true)}
              aria-label="How to play"
            >
              How
            </button>
            <button
              className="btn"
              onClick={() => controls?.toggleSound()}
              aria-label="Toggle sound"
            >
              Sound {uiState.soundOn ? "On" : "Off"}
            </button>
          </div>
        </div>

        <div className="canvas-wrap">
          <GameCanvas onState={setUiState} onReady={setControls} />
          {statusText && <div className={`badge ${uiState.gameWon ? 'victory' : ''}`}>{statusText}</div>}
        </div>

        <div className="controls">
          <button className="btn" onClick={() => controls?.togglePause()}>
            {uiState.mode === "paused" ? "Resume" : "Pause"}
          </button>
          <button className="btn primary" onClick={() => controls?.restart()}>
            Restart
          </button>
        </div>

        <div className="footer">
          Drag to aim · Tap/Click to drop · Press F for fullscreen
        </div>
      </div>

      {uiState.gameWon && (
        <div className="modal-backdrop" onClick={() => controls?.restart()}>
          <div className="modal victory-modal" onClick={(e) => e.stopPropagation()}>
            <h2>🎉 CONGRATULATIONS! 🎉</h2>
            <p>You reached Level 100!</p>
            <p>Final Score: {uiState.score}</p>
            <button className="btn primary" onClick={() => controls?.restart()}>Play Again</button>
          </div>
        </div>
      )}

      {showHelp && (
        <div className="modal-backdrop" onClick={() => setShowHelp(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <h2>How to play</h2>
            <ul>
              {HOW_TO_PLAY.map((item) => (
                <li key={item}>{item}</li>
              ))}
              <li><strong>New:</strong> Reach Level 100 to win!</li>
              <li><strong>New:</strong> Largest balls disappear when merged!</li>
            </ul>
            <button className="btn primary" onClick={() => setShowHelp(false)}>
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
