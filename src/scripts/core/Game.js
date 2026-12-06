import * as THREE from 'three';
import { GAME_CONFIG, GAME_PHASES } from '../config.js';
import { AudioManager } from './AudioManager.js';
import { EventBus } from './EventBus.js';
import { GameState } from './GameState.js';
import { InputSystem } from './InputSystem.js';
import { InteractionSystem } from './InteractionSystem.js';
import { InventorySystem } from './InventorySystem.js';
import { ClueJournal } from './ClueJournal.js';
import { PlayerController } from './PlayerController.js';
import { SaveSystem } from './SaveSystem.js';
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
    this.save = new SaveSystem(this.events);
    this.inventory = new InventorySystem(this.events);
    this.journal = new ClueJournal(this.events);
    this.inventory.restore(this.save.data.inventory);
    this.journal.restore(this.save.data.clues);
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
    this.collectionTimer = null;
    this.activePuzzle = null;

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
    this.onInventoryChanged = this.onInventoryChanged.bind(this);
    this.onInventoryItemCollected = this.onInventoryItemCollected.bind(this);
    this.onInventoryItemInspected = this.onInventoryItemInspected.bind(this);
    this.onJournalChanged = this.onJournalChanged.bind(this);
    this.onJournalClueDiscovered = this.onJournalClueDiscovered.bind(this);
    this.onProgressChanged = this.onProgressChanged.bind(this);
    this.onSaveError = this.onSaveError.bind(this);
    this.onPuzzleCodeRequest = this.onPuzzleCodeRequest.bind(this);
    this.onCodeSubmit = this.onCodeSubmit.bind(this);
    this.onJournalOpenClue = this.onJournalOpenClue.bind(this);
    this.onInventoryToggle = this.onInventoryToggle.bind(this);
    this.onJournalToggle = this.onJournalToggle.bind(this);
    this.onHintRequest = this.onHintRequest.bind(this);
    this.onLevelMilestone = this.onLevelMilestone.bind(this);
    this.onLevelComplete = this.onLevelComplete.bind(this);
    this.onLevelCompleteReturn = this.onLevelCompleteReturn.bind(this);
    this.onInteractButton = this.onInteractButton.bind(this);
    this.onPanelClose = this.onPanelClose.bind(this);
    this.onCodeClose = this.onCodeClose.bind(this);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    this.events.on('phase:changed', this.onPhaseChange);
    this.events.on('input:pause', this.onPauseToggle);
    this.events.on('interaction:focus', this.onInteractionFocus);
    this.events.on('interaction:message', this.onInteractionMessage);
    this.events.on('objective:update', this.onObjectiveUpdate);
    this.events.on('inventory:changed', this.onInventoryChanged);
    this.events.on('inventory:item-collected', this.onInventoryItemCollected);
    this.events.on('inventory:item-inspected', this.onInventoryItemInspected);
    this.events.on('journal:changed', this.onJournalChanged);
    this.events.on('journal:clue-discovered', this.onJournalClueDiscovered);
    this.events.on('progress:changed', this.onProgressChanged);
    this.events.on('save:error', this.onSaveError);
    this.events.on('puzzle:code-request', this.onPuzzleCodeRequest);
    this.events.on('journal:open-clue', this.onJournalOpenClue);
    this.events.on('input:inventory', this.onInventoryToggle);
    this.events.on('input:journal', this.onJournalToggle);
    this.events.on('level:milestone', this.onLevelMilestone);
    this.events.on('level:complete', this.onLevelComplete);
    this.canvas.addEventListener('click', this.onCanvasClick);
    document.querySelector('#enter-button').addEventListener('click', this.onEnter);
    document.querySelector('#return-button').addEventListener('click', this.onReturn);
    document.querySelector('#pause-resume').addEventListener('click', this.onResume);
    document.querySelector('#pause-return').addEventListener('click', this.onReturn);
    document.querySelector('#interact-button').addEventListener('click', this.onInteractButton);
    document.querySelector('#inventory-toggle').addEventListener('click', this.onInventoryToggle);
    document.querySelector('#journal-toggle').addEventListener('click', this.onJournalToggle);
    document.querySelector('#hint-button').addEventListener('click', this.onHintRequest);
    document.querySelectorAll('[data-request-hint]').forEach((button) => {
      button.addEventListener('click', this.onHintRequest);
    });
    document.querySelector('#code-form').addEventListener('submit', this.onCodeSubmit);
    document.querySelector('#code-dialog [data-code-close]').addEventListener('click', this.onCodeClose);
    document.querySelector('#complete-return').addEventListener('click', this.onLevelCompleteReturn);
    document.querySelectorAll('[data-open-inventory]').forEach((button) => {
      button.addEventListener('click', this.onInventoryToggle);
    });
    document.querySelectorAll('[data-open-journal]').forEach((button) => {
      button.addEventListener('click', this.onJournalToggle);
    });
    document.querySelectorAll('[data-panel-close]').forEach((button) => {
      button.addEventListener('click', this.onPanelClose);
    });
    document.querySelector('#sound-toggle').addEventListener('click', this.onSoundToggle);

    this.setScene(new TitleScene());
    this.renderInventory();
    this.renderJournal();
    if (this.save.lastError) this.onSaveError(this.save.lastError);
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

    const blockingPanel = !document.querySelector('#inventory-panel').hidden
      || !document.querySelector('#journal-panel').hidden
      || !document.querySelector('#code-dialog').hidden
      || !document.querySelector('#new-game-dialog').hidden
      || !document.querySelector('#level-complete-dialog').hidden;
    if (this.state.phase === GAME_PHASES.ARCHIVE && !this.isPaused && !blockingPanel) {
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
    this.interaction.enabled = false;
    this.input.clearMovement();
    this.player.reset();
    if (!(this.sceneModule instanceof TitleScene)) this.setScene(new TitleScene());
    this.state.setPhase(GAME_PHASES.TITLE);
    document.querySelector('#pause-menu').hidden = true;
    document.querySelector('#inventory-panel').hidden = true;
    document.querySelector('#journal-panel').hidden = true;
    document.querySelector('#code-dialog').hidden = true;
    document.querySelector('#level-complete-dialog').hidden = true;
    this.activePuzzle = null;
    this.shell.classList.remove('is-paused');
    this.shell.classList.remove('is-level-complete');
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
    document.querySelector('#inventory-panel').hidden = true;
    document.querySelector('#journal-panel').hidden = true;
    document.querySelector('#code-dialog').hidden = true;
    document.querySelector('#level-complete-dialog').hidden = true;
    this.activePuzzle = null;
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
    if (!document.querySelector('#level-complete-dialog').hidden) return;
    const codeDialog = document.querySelector('#code-dialog');
    if (!codeDialog.hidden) {
      codeDialog.hidden = true;
      this.activePuzzle = null;
      this.interaction.enabled = true;
      return;
    }
    const inventoryPanel = document.querySelector('#inventory-panel');
    const journalPanel = document.querySelector('#journal-panel');
    if (!inventoryPanel.hidden || !journalPanel.hidden) {
      inventoryPanel.hidden = true;
      journalPanel.hidden = true;
      this.interaction.enabled = true;
      return;
    }
    if (!document.querySelector('#new-game-dialog').hidden) return;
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
    if (paused) {
      document.querySelector('#inventory-panel').hidden = true;
      document.querySelector('#journal-panel').hidden = true;
    }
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
    const button = document.querySelector('#interact-button');
    element.textContent = prompt;
    element.hidden = !prompt;
    button.textContent = prompt.replace(/^E\s*·\s*/, '');
    button.hidden = !prompt;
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

  onHintRequest() {
    if (this.state.phase !== GAME_PHASES.ARCHIVE || this.isPaused) return;
    const hint = this.sceneModule.getHint?.();
    if (hint) this.onInteractionMessage(`Hint: ${hint}`);
  }

  onLevelMilestone({ title, detail }) {
    const notification = document.querySelector('#level-progress-notification');
    document.querySelector('#level-progress-title').textContent = title;
    document.querySelector('#level-progress-detail').textContent = detail;
    notification.hidden = false;
    notification.classList.remove('is-visible');
    requestAnimationFrame(() => notification.classList.add('is-visible'));
    window.clearTimeout(this.levelProgressTimer);
    this.levelProgressTimer = window.setTimeout(() => {
      notification.classList.remove('is-visible');
      window.setTimeout(() => {
        notification.hidden = true;
      }, 350);
    }, 3200);
  }

  onLevelComplete({ title, difficulty }) {
    if (this.state.phase !== GAME_PHASES.ARCHIVE) return;
    this.save.setFlag('level-2-unlocked', true);
    this.input.clearMovement();
    this.interaction.enabled = false;
    this.isPaused = false;
    document.exitPointerLock?.();
    document.querySelector('#pause-menu').hidden = true;
    document.querySelector('#inventory-panel').hidden = true;
    document.querySelector('#journal-panel').hidden = true;
    document.querySelector('#code-dialog').hidden = true;
    document.querySelector('#level-complete-title').textContent = `${title}.`;
    document.querySelector('.completion-reward small').textContent = `Difficulty · ${difficulty}`;
    document.querySelector('#level-complete-dialog').hidden = false;
    this.shell.classList.add('is-level-complete');
    document.querySelector('#complete-return').focus();
  }

  onLevelCompleteReturn() {
    this.onReturn();
  }

  onInventoryChanged(items) {
    this.save.setInventory(items);
    this.renderInventory(items);
  }

  onInventoryItemCollected(item) {
    this.save.markCollected(item.id);
    this.audio.playCollect();
    const notification = document.querySelector('#collection-notification');
    notification.querySelector('.collection-name').textContent = item.name;
    notification.hidden = false;
    notification.classList.remove('is-visible');
    requestAnimationFrame(() => notification.classList.add('is-visible'));
    window.clearTimeout(this.collectionTimer);
    this.collectionTimer = window.setTimeout(() => {
      notification.classList.remove('is-visible');
      window.setTimeout(() => {
        notification.hidden = true;
      }, 350);
    }, 2400);
  }

  onInventoryItemInspected(item) {
    document.querySelector('#inventory-item-name').textContent = item.name;
    document.querySelector('#inventory-item-description').textContent = item.description;
    document.querySelector('#inventory-item-type').textContent = item.type.toUpperCase();
  }

  onJournalChanged(clues) {
    this.save.setClues(clues);
    this.renderJournal(clues);
  }

  onJournalClueDiscovered(clue) {
    this.audio.playConfirm();
    this.onInteractionMessage(`Clue added to journal: ${clue.title}`);
  }

  onProgressChanged({ name, value }) {
    this.save.setFlag(name, value);
  }

  onSaveError(message) {
    this.onInteractionMessage(`Save warning: ${message}`);
  }

  onPuzzleCodeRequest({ title, hint, submit }) {
    this.activePuzzle = { submit };
    document.querySelector('#code-title').textContent = title;
    document.querySelector('#code-hint').textContent = hint;
    const dialog = document.querySelector('#code-dialog');
    dialog.hidden = false;
    this.interaction.enabled = false;
    this.input.clearMovement();
    document.exitPointerLock?.();
    const input = document.querySelector('#code-value');
    input.value = '';
    input.removeAttribute('aria-invalid');
    input.focus();
  }

  onCodeSubmit(event) {
    event.preventDefault();
    if (!this.activePuzzle) return;
    const input = document.querySelector('#code-value');
    const solved = this.activePuzzle.submit(input.value.trim());
    if (solved) {
      document.querySelector('#code-dialog').hidden = true;
      this.activePuzzle = null;
      this.interaction.enabled = true;
      this.input.requestPointerLock();
      return;
    }
    input.setAttribute('aria-invalid', 'true');
    input.select();
  }

  onCodeClose() {
    document.querySelector('#code-dialog').hidden = true;
    this.activePuzzle = null;
    this.interaction.enabled = true;
    this.input.requestPointerLock();
  }

  onInventoryToggle() {
    if (this.state.phase !== GAME_PHASES.ARCHIVE || this.isPaused) return;
    const panel = document.querySelector('#inventory-panel');
    const opening = panel.hidden;
    panel.hidden = !opening;
    if (opening) document.querySelector('#journal-panel').hidden = true;
    this.interaction.enabled = !opening;
  }

  onJournalToggle() {
    if (this.state.phase !== GAME_PHASES.ARCHIVE || this.isPaused) return;
    const panel = document.querySelector('#journal-panel');
    const opening = panel.hidden;
    panel.hidden = !opening;
    if (opening) document.querySelector('#inventory-panel').hidden = true;
    this.interaction.enabled = !opening;
  }

  onInteractButton() {
    if (!this.isPaused) this.interaction.interact();
  }

  onPanelClose(event) {
    event.currentTarget.closest('.collection-backdrop').hidden = true;
    this.interaction.enabled = this.state.phase === GAME_PHASES.ARCHIVE && !this.isPaused;
  }

  onJournalOpenClue(clueId) {
    if (this.state.phase !== GAME_PHASES.ARCHIVE || this.isPaused) return;
    const clue = this.journal.list().find((entry) => entry.id === clueId);
    if (!clue) return;
    document.querySelector('#journal-panel').hidden = false;
    document.querySelector('#inventory-panel').hidden = true;
    this.interaction.enabled = false;
    document.querySelector('#journal-clue-title').textContent = clue.title;
    document.querySelector('#journal-clue-text').textContent = clue.text;
  }

  renderInventory(items = this.inventory.list()) {
    const list = document.querySelector('#inventory-items');
    list.replaceChildren();
    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'collection-empty';
      empty.textContent = 'Nothing has been collected yet.';
      list.append(empty);
      this.onInventoryItemInspected({
        name: 'No item selected',
        type: 'Inventory',
        description: 'Collected keys and important objects will be kept here.',
      });
      return;
    }
    for (const item of items) {
      const button = document.createElement('button');
      button.className = 'inventory-entry';
      button.type = 'button';
      const mark = document.createElement('span');
      mark.className = `inventory-item-mark is-${item.type}`;
      mark.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = item.name;
      button.append(mark, name);
      button.addEventListener('click', () => this.inventory.inspect(item.id));
      list.append(button);
    }
    this.inventory.inspect(items[0].id);
  }

  renderJournal(clues = this.journal.list()) {
    const list = document.querySelector('#journal-entries');
    list.replaceChildren();
    if (clues.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'collection-empty';
      empty.textContent = 'No clues have been recorded yet.';
      list.append(empty);
      document.querySelector('#journal-clue-title').textContent = 'No clue selected';
      document.querySelector('#journal-clue-text').textContent = 'Examine notes, books, and unusual objects to record their secrets.';
      return;
    }
    for (const clue of clues) {
      const button = document.createElement('button');
      button.className = 'journal-entry';
      button.type = 'button';
      button.textContent = clue.title;
      button.addEventListener('click', () => {
        document.querySelector('#journal-clue-title').textContent = clue.title;
        document.querySelector('#journal-clue-text').textContent = clue.text;
      });
      list.append(button);
    }
    document.querySelector('#journal-clue-title').textContent = clues[0].title;
    document.querySelector('#journal-clue-text').textContent = clues[0].text;
  }

  startNewGame() {
    this.save.clear();
    this.inventory.clear();
    this.journal.clear();
    this.input.clearMovement();
    this.isPaused = false;
    this.activePuzzle = null;
    document.querySelector('#pause-menu').hidden = true;
    document.querySelector('#inventory-panel').hidden = true;
    document.querySelector('#journal-panel').hidden = true;
    document.querySelector('#code-dialog').hidden = true;
    document.querySelector('#level-complete-dialog').hidden = true;
    document.querySelector('#level-progress-notification').hidden = true;
    this.shell.classList.remove('is-paused');
    this.shell.classList.remove('is-level-complete');

    const firstLevel = this.levels.get('forgotten-entrance');
    if (!firstLevel) throw new Error('The Forgotten Entrance level is not registered.');
    if (this.state.phase === GAME_PHASES.ARCHIVE) {
      this.setScene(firstLevel);
      this.interaction.enabled = true;
    } else {
      this.loadLevel(firstLevel.id);
    }
    this.input.requestPointerLock();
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
    document.querySelector('#interact-button').removeEventListener('click', this.onInteractButton);
    document.querySelector('#inventory-toggle').removeEventListener('click', this.onInventoryToggle);
    document.querySelector('#journal-toggle').removeEventListener('click', this.onJournalToggle);
    document.querySelector('#hint-button').removeEventListener('click', this.onHintRequest);
    document.querySelectorAll('[data-request-hint]').forEach((button) => {
      button.removeEventListener('click', this.onHintRequest);
    });
    document.querySelector('#code-form').removeEventListener('submit', this.onCodeSubmit);
    document.querySelector('#code-dialog [data-code-close]').removeEventListener('click', this.onCodeClose);
    document.querySelector('#complete-return').removeEventListener('click', this.onLevelCompleteReturn);
    document.querySelectorAll('[data-open-inventory]').forEach((button) => {
      button.removeEventListener('click', this.onInventoryToggle);
    });
    document.querySelectorAll('[data-open-journal]').forEach((button) => {
      button.removeEventListener('click', this.onJournalToggle);
    });
    document.querySelectorAll('[data-panel-close]').forEach((button) => {
      button.removeEventListener('click', this.onPanelClose);
    });
    document.querySelector('#sound-toggle').removeEventListener('click', this.onSoundToggle);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    window.clearTimeout(this.transitionTimer);
    window.clearTimeout(this.messageTimer);
    window.clearTimeout(this.collectionTimer);
    window.clearTimeout(this.levelProgressTimer);
  }
}
