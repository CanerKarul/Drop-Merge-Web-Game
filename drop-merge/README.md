# Drop & Merge

A Suika-style mini game built with Vite, React, TypeScript, and HTML5 Canvas.

## Controls

- Move your mouse/finger to aim the drop position.
- Click/tap to drop a ball.
- `F` toggles fullscreen (Esc exits).
- Buttons: Pause/Resume, Restart, Sound toggle (off by default), How to play.

## Rules

- Balls fall with gravity and bounce.
- When two balls of the same level touch, they merge into the next level and increase your score.
- If any ball stays above the danger line for 3 seconds, the game ends.
- High score is saved in `localStorage`.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy (Netlify)

1. Push the repo to GitHub/GitLab.
2. Create a new Netlify site from the repo.
3. Set build command to `npm run build`.
4. Set publish directory to `dist`.
5. Deploy.
