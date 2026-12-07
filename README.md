# THE KEYCHAIN

A browser-based first-person puzzle adventure built with Vite and Three.js. Explore the atmospheric mansion entrance in the first playable chapter, find its brass key, and unlock the doors.

## Getting started

- `npm install`
- `npm run dev`
- `npm run build`

## Deploying to GitHub Pages

The GitHub Actions workflow builds the site and deploys `dist` when changes are pushed to `main` (or when the workflow is run manually). In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. After pushing to `main`, follow the workflow run under **Actions**; the published site URL appears when deployment completes.

## Project map

- `index.html` — game interface and root Vite module entry.
- `game.js` — root bootstrap and menu/settings UI wiring; delegates game lifecycle to `Game`.
- `style.css` — root stylesheet, importing the existing `src/styles/main.css` foundation.
- `src/scenes/` — Three.js scene modules and lifecycle.
- `src/levels/` — level registry and the Forgotten Entrance chapter.
- `src/scripts/core/` — game lifecycle, state, event, input, movement, interaction, and audio systems.
- `src/models/` — reusable procedural Three.js models.
- `src/main.js` — retained legacy entry module; the page now starts from root `game.js` only.
- `src/styles/` — existing reusable presentation styles.
- `public/assets/{models,textures,fonts,audio}/` — locations for future authored assets.

Desktop controls use WASD or arrow keys to move, mouse look, E to interact, and Escape to pause or resume. Touch devices use landscape orientation, an on-screen movement joystick, and drag-to-look. The Levels menu opens the first chapter; use Return to title to leave it.
