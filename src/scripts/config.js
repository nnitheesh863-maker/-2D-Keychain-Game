export const GAME_CONFIG = Object.freeze({
  title: 'THE KEYCHAIN',
  camera: Object.freeze({
    fieldOfView: 52,
    near: 0.1,
    far: 100,
    eyeHeight: 1.65,
    lookSensitivity: 0.002,
    moveSpeed: 3.2,
    maxPitch: Math.PI * 0.48,
  }),
  renderer: Object.freeze({
    maxPixelRatio: 1.75,
    clearColor: 0x111312,
  }),
});

export const GAME_PHASES = Object.freeze({
  TITLE: 'title',
  ARCHIVE: 'archive',
});

export const KEY_BINDINGS = Object.freeze({
  forward: ['KeyW', 'ArrowUp'],
  backward: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  interact: ['KeyE'],
  inventory: ['KeyI'],
  journal: ['KeyJ'],
});
