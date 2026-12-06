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
import { ForgottenEntrance } from '../../levels/ForgottenEntrance.js';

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
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
    if (!this.levels.get('forgotten-entrance')) {
      this.levels.register(new ForgottenEntrance());
    }
    this.sceneModule = null;
    this.frameId = null;
    this.isRunning = false;
    this.isPaused = false;
    this.lastResize = 0;
    this.messageTimer = null;

    this.onResize = this.onResize.bind(this);
    this.frame = this.frame.bind(this);
    this.onPhaseChange = this.onPhaseChange.bind(this);
    this.onSoundToggle = this.onSoundToggle.bind(this);
    this.onEnter = this.onEnter.bind(this);
    this.onReturn = this.onReturn.bind(this);
    this.onPauseToggle = this.onPauseToggle.bind(this);
    this.onResume = this.onResume.bind(this);
    this.onCanvasClick = this.onCanvasClick.bind(this);
    this.onInteractionFocus = this.onInteractionFocus.bind(this);
    this.onInteractionMessage = this.onInteractionMessage.bind(this);
    this.onObjectiveUpdate = this.onObjectiveUpdate.bind(this);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    this.events.on('phase:changed', this.onPhaseChange);
    this.events.on('input:pause', this.onPauseToggle);
    this.events.on('interaction:focus', this.onInteractionFocus);
    this.events.on('interaction:message', this.onInteractionMessage);
    this.events.on('objective:update', this.onObjectiveUpdate);
    this.canvas.addEventListener('click', this.onCanvasClick);
    document.querySelector('#enter-button').addEventListener('click', this.onEnter);
    document.querySelector('#return-button').addEventListener('click', this.onReturn);
    document.querySelector('#pause-resume').addEventListener('click', this.onResume);
    document.querySelector('#pause-return').addEventListener('click', this.onReturn);
    document.querySelector('#sound-toggle').addEventListener('click', this.onSoundToggle);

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

    if (this.state.phase === GAME_PHASES.ARCHIVE && !this.isPaused) {
      this.player.update(deltaTime, this.sceneModule.collisionWorld);
      this.interaction.update();
    }

    if (!this.isPaused || this.state.phase !== GAME_PHASES.ARCHIVE) {
      this.sceneModule.update?.(deltaTime, elapsedTime);
    }
    this.renderer.render(this.sceneModule.scene, this.camera);
  }

  onEnter() {
    const level = this.levels.list()[0];
    if (!level) throw new Error('No playable levels are registered.');
    this.loadLevel(level.id);
    this.input.requestPointerLock();
  }

  onReturn() {
    this.isPaused = false;
    this.input.clearMovement();
    this.player.reset();
    if (!(this.sceneModule instanceof TitleScene)) this.setScene(new TitleScene());
    this.state.setPhase(GAME_PHASES.TITLE);
    document.querySelector('#pause-menu').hidden = true;
    this.shell.classList.remove('is-paused');
    document.exitPointerLock?.();
  }

  onPhaseChange({ phase }) {
    const inArchive = phase === GAME_PHASES.ARCHIVE;
    if (inArchive) {
      document.querySelector('.hud-location').textContent = this.sceneModule.title?.toUpperCase() ?? 'UNINDEXED SPACE';
    }
    const titleScreen = document.querySelector('#title-screen');
    window.clearTimeout(this.transitionTimer);
    if (inArchive) {
      titleScreen.hidden = false;
      titleScreen.classList.add('is-leaving');
      this.transitionTimer = window.setTimeout(() => {
        if (this.state.phase === GAME_PHASES.ARCHIVE) {
          titleScreen.hidden = true;
          titleScreen.classList.remove('is-leaving');
        }
      }, 520);
    } else {
      titleScreen.hidden = false;
      titleScreen.classList.remove('is-leaving');
    }
    document.querySelector('.artifact-caption').hidden = inArchive;
    document.querySelector('#game-hud').hidden = !inArchive;
    document.querySelector('#pause-menu').hidden = true;
    this.isPaused = false;
    this.interaction.enabled = inArchive;
    this.shell.classList.toggle('is-playing', inArchive);
    this.shell.classList.remove('is-paused');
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

  onPauseToggle() {
    if (this.state.phase !== GAME_PHASES.ARCHIVE) return;
    this.setPaused(!this.isPaused);
  }

  onResume() {
    if (this.state.phase === GAME_PHASES.ARCHIVE) this.setPaused(false);
  }

  setPaused(paused) {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    this.interaction.enabled = !paused;
    this.input.clearMovement();
    this.shell.classList.toggle('is-paused', paused);
    document.querySelector('#pause-menu').hidden = !paused;
    if (paused) {
      document.exitPointerLock?.();
      document.querySelector('#pause-resume').focus();
    } else {
      this.input.requestPointerLock();
      this.canvas.focus?.();
    }
  }

  onCanvasClick() {
    if (this.state.phase === GAME_PHASES.ARCHIVE && !this.isPaused) {
      this.input.requestPointerLock();
    }
  }

  onInteractionFocus({ prompt }) {
    const element = document.querySelector('#interaction-prompt');
    element.textContent = prompt;
    element.hidden = !prompt;
  }

  onInteractionMessage(message) {
    const element = document.querySelector('#interaction-message');
    element.textContent = message;
    element.hidden = false;
    window.clearTimeout(this.messageTimer);
    this.messageTimer = window.setTimeout(() => {
      element.hidden = true;
    }, 2600);
  }

  onObjectiveUpdate(objective) {
    document.querySelector('#objective-text').textContent = objective;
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
    document.querySelector('#pause-resume').removeEventListener('click', this.onResume);
    document.querySelector('#pause-return').removeEventListener('click', this.onReturn);
    document.querySelector('#sound-toggle').removeEventListener('click', this.onSoundToggle);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    window.clearTimeout(this.transitionTimer);
    window.clearTimeout(this.messageTimer);
  }
}
