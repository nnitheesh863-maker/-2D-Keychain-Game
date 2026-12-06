import './styles/main.css';
import { Game } from './scripts/core/Game.js';

const game = new Game({
  canvas: document.querySelector('#game-canvas'),
  shell: document.querySelector('#game-shell'),
});

game.start();
