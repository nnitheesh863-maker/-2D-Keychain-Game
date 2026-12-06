import { GAME_PHASES } from '../config.js';

export class GameState {
  constructor(events) {
    this.events = events;
    this.phase = GAME_PHASES.TITLE;
  }

  setPhase(phase) {
    if (!Object.values(GAME_PHASES).includes(phase) || phase === this.phase) return;

    const previousPhase = this.phase;
    this.phase = phase;
    this.events.emit('phase:changed', { phase, previousPhase });
  }
}
