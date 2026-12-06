# THE KEYCHAIN

A browser-based first-person puzzle-adventure foundation built with Vite and Three.js. This repository provides the responsive game shell and reusable systems only; the level registry is empty and no playable chambers are included.

## Getting started

- `npm install`
- `npm run dev`
- `npm run build`

## Project map

- `index.html` — game interface and root Vite module entry.
- `game.js` — root bootstrap and menu/settings UI wiring; delegates game lifecycle to `Game`.
- `style.css` — root stylesheet, importing the existing `src/styles/main.css` foundation.
- `src/scenes/` — Three.js scene modules and lifecycle.
- `src/levels/` — empty level registry, ready for future chamber modules.
- `src/scripts/core/` — game lifecycle, state, event, input, movement, interaction, and audio systems.
- `src/models/` — reusable procedural Three.js models.
- `src/main.js` — retained legacy entry module; the page now starts from root `game.js` only.
- `src/styles/` — existing reusable presentation styles.
- `public/assets/{models,textures,fonts,audio}/` — locations for future authored assets.

Desktop controls use WASD/arrows, mouse look, E to interact, and Escape to release the pointer. Touch devices use landscape orientation, an on-screen movement pad, and drag-to-look.
