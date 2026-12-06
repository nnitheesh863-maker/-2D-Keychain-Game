export class LevelRegistry {
  #levels = new Map();

  register(level) {
    if (!level?.id || typeof level.create !== 'function') {
      throw new TypeError('A level must provide an id and a create(game) function.');
    }
    if (this.#levels.has(level.id)) {
      throw new Error(`A level with id "${level.id}" is already registered.`);
    }
    this.#levels.set(level.id, level);
  }

  get(id) {
    return this.#levels.get(id) ?? null;
  }

  list() {
    return [...this.#levels.values()];
  }
}

export const levelRegistry = new LevelRegistry();
