function normalizeClue(clue) {
  if (!clue || typeof clue.id !== 'string' || typeof clue.title !== 'string' || typeof clue.text !== 'string') {
    throw new TypeError('A journal clue must provide an id, title, and text.');
  }
  return { id: clue.id, title: clue.title, text: clue.text };
}

export class ClueJournal {
  constructor(events) {
    this.events = events;
    this.clues = new Map();
  }

  discover(clue) {
    const normalized = normalizeClue(clue);
    if (this.clues.has(normalized.id)) return false;
    this.clues.set(normalized.id, normalized);
    this.events.emit('journal:clue-discovered', normalized);
    this.publish();
    return true;
  }

  has(clueId) {
    return this.clues.has(clueId);
  }

  list() {
    return [...this.clues.values()];
  }

  restore(clues) {
    this.clues.clear();
    for (const clue of clues) {
      const normalized = normalizeClue(clue);
      this.clues.set(normalized.id, normalized);
    }
    this.publish();
  }

  clear() {
    this.clues.clear();
    this.publish();
  }

  publish() {
    this.events.emit('journal:changed', this.list());
  }
}
