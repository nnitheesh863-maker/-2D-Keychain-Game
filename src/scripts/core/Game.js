import * as THREE from 'three';
import { GAME_CONFIG, GAME_PHASES } from '../config.js';
import { AudioManager } from './AudioManager.js';
import { EventBus } from './EventBus.js';
import { GameState } from './GameState.js';
import { InputSystem } from './InputSystem.js';
import { InteractionSystem } from './InteractionSystem.js';
import { PlayerController } from './PlayerController.js';
import { TitleScene } from '../../scenes/TitleScene.js';
import { levelRegistry } from '../../levels/LevelRegistry.js';

export class Game {
  constructor({ canvas, shell }) {
    if (!canvas || !shell) throw new Error('Game requires a canvas and a shell element.');

    this.canvas = canvas;
    this.shell = shell;
    this.events = new EventBus();
    this.state = new GameState(this.events);
    this.audio = new AudioManager();
    this.clock = new THREE.Clock();
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, GAME_CONFIG.renderer.maxPixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(GAME_CONFIG.renderer.clearColor);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.camera = new THREE.PerspectiveCamera(
      GAME_CONFIG.camera.fieldOfView,
      window.innerWidth / window.innerHeight,
      GAME_CONFIG.camera.near,
      GAME_CONFIG.camera.far,
    );
    this.camera.position.set(0, GAME_CONFIG.camera.eyeHeight, 0);
    this.input = new InputSystem(canvas, this.events);
    this.player = new PlayerController(this.camera, this.input);
    this.interaction = new InteractionSystem(this.camera, this.events);
    this.levels = levelRegistry;
    this.sceneModule = null;
    this.frameId = null;
    this.isRunning = false;
    this.lastResize = 0;

    this.onResize = this.onResize.bind(this);
    this.frame = this.frame.bind(this);
    this.onPhaseChange = this.onPhaseChange.bind(this);
    this.onSoundToggle = this.onSoundToggle.bind(this);
    this.onEnter = this.onEnter.bind(this);
    this.onReturn = this.onReturn.bind(this);
    this.onControlsToggle = this.onControlsToggle.bind(this);
    this.onDialogBackdropClick = this.onDialogBackdropClick.bind(this);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    this.events.on('phase:changed', this.onPhaseChange);
    document.querySelector('#enter-button').addEventListener('click', this.onEnter);
    document.querySelector('#return-button').addEventListener('click', this.onReturn);
    document.querySelector('#sound-toggle').addEventListener('click', this.onSoundToggle);
    document.querySelector('#controls-button').addEventListener('click', this.onControlsToggle);
    document.querySelector('#close-controls').addEventListener('click', this.onControlsToggle);
    document.querySelector('#controls-dialog').addEventListener('click', this.onDialogBackdropClick);

    this.setScene(new TitleScene());
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clock.start();
    this.frameId = requestAnimationFrame(this.frame);
  }

  setScene(sceneModule) {
    this.sceneModule?.dispose?.();
    this.sceneModule = sceneModule;
    this.sceneModule.create(this);
  }

  loadLevel(levelId) {
    const level = this.levels.get(levelId);
    if (!level) throw new Error(`No level is registered with id "${levelId}".`);

    this.setScene(level);
    this.state.setPhase(GAME_PHASES.ARCHIVE);
  }

  frame() {
    if (!this.isRunning) return;
    this.frameId = requestAnimationFrame(this.frame);
    const deltaTime = Math.min(this.clock.getDelta(), 0.05);
    const elapsedTime = this.clock.elapsedTime;

    if (this.state.phase === GAME_PHASES.ARCHIVE) {
      this.player.update(deltaTime);
    }

    this.sceneModule.update?.(deltaTime, elapsedTime);
    this.renderer.render(this.sceneModule.scene, this.camera);
  }

  onEnter() {
    this.state.setPhase(GAME_PHASES.ARCHIVE);
    this.input.requestPointerLock();
  }

  onReturn() {
    this.input.clearMovement();
    this.player.reset();
    if (!(this.sceneModule instanceof TitleScene)) this.setScene(new TitleScene());
    this.state.setPhase(GAME_PHASES.TITLE);
    document.exitPointerLock?.();
  }

  onPhaseChange({ phase }) {
    const inArchive = phase === GAME_PHASES.ARCHIVE;
    document.querySelector('#title-screen').hidden = inArchive;
    document.querySelector('.artifact-caption').hidden = inArchive;
    document.querySelector('#game-hud').hidden = !inArchive;
    this.shell.classList.toggle('is-playing', inArchive);
    if (inArchive) this.audio.playConfirm();
  }

  onSoundToggle() {
    const button = document.querySelector('#sound-toggle');
    const muted = !this.audio.muted;
    this.audio.setMuted(muted);
    button.classList.toggle('is-muted', muted);
    button.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    if (!muted) this.audio.playConfirm();
  }

  onControlsToggle() {
    const dialog = document.querySelector('#controls-dialog');
    const isOpening = dialog.hidden;
    dialog.hidden = !isOpening;
    if (isOpening) document.querySelector('#close-controls').focus();
    else document.querySelector('#controls-button').focus();
  }

  onDialogBackdropClick(event) {
    if (event.target === event.currentTarget) this.onControlsToggle();
  }

  onResize() {
    const now = performance.now();
    if (now - this.lastResize < 80) return;
    this.lastResize = now;
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, GAME_CONFIG.renderer.maxPixelRatio));
    this.renderer.setSize(width, height);
  }

  dispose() {
    this.isRunning = false;
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.sceneModule?.dispose?.();
    this.input.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    this.events.clear();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    document.querySelector('#enter-button').removeEventListener('click', this.onEnter);
    document.querySelector('#return-button').removeEventListener('click', this.onReturn);
    document.querySelector('#sound-toggle').removeEventListener('click', this.onSoundToggle);
    document.querySelector('#controls-button').removeEventListener('click', this.onControlsToggle);
    document.querySelector('#close-controls').removeEventListener('click', this.onControlsToggle);
    document.querySelector('#controls-dialog').removeEventListener('click', this.onDialogBackdropClick);
  }
}
