import './style.css';
import { Game } from './src/scripts/core/Game.js';

const game = new Game({
  canvas: document.querySelector('#game-canvas'),
  shell: document.querySelector('#game-shell'),
});

game.start();

const controlsDialog = document.querySelector('#controls-dialog');
const levelsDialog = document.querySelector('#levels-dialog');
const settingsDialog = document.querySelector('#settings-dialog');
const creditsDialog = document.querySelector('#credits-dialog');
const newGameDialog = document.querySelector('#new-game-dialog');
const soundToggle = document.querySelector('#sound-toggle');
const soundSetting = document.querySelector('#sound-setting');
const motionSetting = document.querySelector('#motion-setting');
const levelsList = document.querySelector('#levels-list');

let activeDialog = null;
let returnFocusTarget = null;

function openDialog(dialog, opener) {
  if (activeDialog && activeDialog !== dialog) closeDialog(activeDialog, false);
  activeDialog = dialog;
  returnFocusTarget = opener;
  dialog.hidden = false;
  if (dialog === newGameDialog) game.interaction.enabled = false;
  dialog.querySelector('.dialog-close')?.focus();
}

function closeDialog(dialog, restoreFocus = true) {
  dialog.hidden = true;
  if (activeDialog === dialog) activeDialog = null;
  if (dialog === newGameDialog) {
    game.interaction.enabled = game.state.phase === 'archive' && !game.isPaused;
  }
  if (restoreFocus) returnFocusTarget?.focus();
}

function renderLevels() {
  levelsList.replaceChildren();
  const levels = game.levels.list();

  if (levels.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'levels-empty';
    const mark = document.createElement('span');
    mark.className = 'empty-key-mark';
    mark.setAttribute('aria-hidden', 'true');
    const message = document.createElement('strong');
    message.textContent = 'No chambers indexed yet.';
    const detail = document.createElement('span');
    detail.textContent = 'The archive is waiting for its first room.';
    emptyState.append(mark, message, detail);
    levelsList.append(emptyState);
    return;
  }

  for (const [index, level] of levels.entries()) {
    const button = document.createElement('button');
    button.className = 'level-entry';
    button.type = 'button';

    const number = document.createElement('span');
    number.className = 'level-number';
    number.textContent = String(index + 1).padStart(2, '0');

    const name = document.createElement('span');
    name.className = 'level-name';
    name.textContent = level.title ?? level.name ?? level.id;

    const difficulty = document.createElement('span');
    difficulty.className = 'level-difficulty';
    difficulty.textContent = level.difficulty ?? 'STANDARD';

    const arrow = document.createElement('span');
    arrow.className = 'menu-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';

    button.append(number, name, difficulty, arrow);
    button.addEventListener('click', () => {
      closeDialog(levelsDialog);
      game.loadLevel(level.id);
      game.input.requestPointerLock();
    });
    levelsList.append(button);
  }

  const secondChapter = document.createElement('div');
  secondChapter.className = 'level-entry level-entry-status';
  secondChapter.setAttribute('role', 'status');
  const secondNumber = document.createElement('span');
  secondNumber.className = 'level-number';
  secondNumber.textContent = '02';
  const secondName = document.createElement('span');
  secondName.className = 'level-name';
  secondName.textContent = 'The West Gallery';
  const secondStatus = document.createElement('span');
  secondStatus.className = `level-unlock-status${game.save.getFlag('level-2-unlocked') ? ' is-unlocked' : ''}`;
  const secondDetail = document.createElement('span');
  secondDetail.className = 'level-unlock-detail';
  const levelTwoUnlocked = game.save.getFlag('level-2-unlocked');
  secondStatus.textContent = levelTwoUnlocked ? 'UNLOCKED' : 'LOCKED';
  secondDetail.textContent = levelTwoUnlocked
    ? 'Chapter II added to the archive'
    : 'Complete The Forgotten Entrance to unlock';
  secondChapter.append(secondNumber, secondName, secondStatus, secondDetail);
  levelsList.append(secondChapter);
}

document.querySelector('#levels-button').addEventListener('click', (event) => {
  renderLevels();
  openDialog(levelsDialog, event.currentTarget);
});

document.querySelector('#settings-button').addEventListener('click', (event) => {
  soundSetting.checked = !game.audio.muted;
  openDialog(settingsDialog, event.currentTarget);
});

document.querySelector('#credits-button').addEventListener('click', (event) => {
  openDialog(creditsDialog, event.currentTarget);
});

document.querySelectorAll('[data-new-game]').forEach((button) => {
  button.addEventListener('click', (event) => openDialog(newGameDialog, event.currentTarget));
});

document.querySelector('#cancel-new-game').addEventListener('click', () => closeDialog(newGameDialog));
document.querySelector('#confirm-new-game').addEventListener('click', () => {
  closeDialog(newGameDialog, false);
  game.startNewGame();
});
newGameDialog.querySelector('[data-new-game-close]').addEventListener('click', () => closeDialog(newGameDialog));
newGameDialog.addEventListener('click', (event) => {
  if (event.target === newGameDialog) closeDialog(newGameDialog);
});

document.querySelector('#controls-button').addEventListener('click', (event) => {
  openDialog(controlsDialog, event.currentTarget);
});

document.querySelector('#close-controls').addEventListener('click', () => {
  closeDialog(controlsDialog);
});

controlsDialog.addEventListener('click', (event) => {
  if (event.target === controlsDialog) closeDialog(controlsDialog);
});

document.querySelectorAll('[data-dialog]').forEach((dialog) => {
  dialog.querySelector('[data-dialog-close]').addEventListener('click', () => closeDialog(dialog));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (activeDialog) {
    event.preventDefault();
    closeDialog(activeDialog);
  }
});

function syncSoundControl() {
  soundSetting.checked = !game.audio.muted;
  soundToggle.classList.toggle('is-muted', game.audio.muted);
  soundToggle.setAttribute('aria-label', game.audio.muted ? 'Turn sound on' : 'Turn sound off');
}

soundSetting.addEventListener('change', () => {
  game.audio.setMuted(!soundSetting.checked);
  syncSoundControl();
  if (soundSetting.checked) game.audio.playConfirm();
});

soundToggle.addEventListener('click', () => {
  syncSoundControl();
});

motionSetting.addEventListener('change', () => {
  document.querySelector('#game-shell').classList.toggle('reduce-motion', motionSetting.checked);
});