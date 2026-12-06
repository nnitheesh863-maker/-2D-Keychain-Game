const STORAGE_KEY = 'the-keychain.progress.v1';

function createEmptyProgress() {
  return {
    version: 1,
    inventory: [],
    collectedObjects: [],
    clues: [],
    flags: {},
  };
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateProgress(value) {
  if (!isRecord(value) || value.version !== 1) {
    throw new TypeError('The saved progress has an unsupported format.');
  }
  if (!Array.isArray(value.inventory) || !Array.isArray(value.collectedObjects)
    || !Array.isArray(value.clues) || !isRecord(value.flags)) {
    throw new TypeError('The saved progress is incomplete.');
  }

  const inventory = value.inventory.map((item) => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.name !== 'string'
      || typeof item.description !== 'string') {
      throw new TypeError('A saved inventory item is invalid.');
    }
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      type: typeof item.type === 'string' ? item.type : 'object',
    };
  });
  const clues = value.clues.map((clue) => {
    if (!isRecord(clue) || typeof clue.id !== 'string' || typeof clue.title !== 'string'
      || typeof clue.text !== 'string') {
      throw new TypeError('A saved journal clue is invalid.');
    }
    return { id: clue.id, title: clue.title, text: clue.text };
  });
  if (!value.collectedObjects.every((id) => typeof id === 'string')) {
    throw new TypeError('The saved collected-object list is invalid.');
  }
  if (Object.values(value.flags).some((flag) => !['boolean', 'number', 'string'].includes(typeof flag))) {
    throw new TypeError('A saved progress flag is invalid.');
  }

  return {
    version: 1,
    inventory,
    collectedObjects: [...new Set(value.collectedObjects)],
    clues,
    flags: { ...value.flags },
  };
}

export class SaveSystem {
  constructor(events, storage) {
    this.events = events;
    this.storageKey = STORAGE_KEY;
    this.data = createEmptyProgress();
    this.lastError = null;
    this.storage = storage;
    if (this.storage === undefined) {
      try {
        this.storage = globalThis.localStorage;
      } catch (error) {
        this.reportError('Browser storage is unavailable; progress will not persist.', error);
      }
    }
    this.load();
  }

  load() {
    if (!this.storage) {
      this.reportError('Browser storage is unavailable; progress will not persist.');
      return this.data;
    }
    try {
      const saved = this.storage.getItem(this.storageKey);
      if (saved !== null) this.data = validateProgress(JSON.parse(saved));
    } catch (error) {
      this.reportError('Saved progress could not be loaded.', error);
    }
    return this.data;
  }

  hasCollected(objectId) {
    return this.data.collectedObjects.includes(objectId);
  }

  getFlag(name, fallback = false) {
    return Object.prototype.hasOwnProperty.call(this.data.flags, name)
      ? this.data.flags[name]
      : fallback;
  }

  setInventory(items) {
    this.data.inventory = items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      type: item.type,
    }));
    this.persist();
  }

  setClues(clues) {
    this.data.clues = clues.map((clue) => ({
      id: clue.id,
      title: clue.title,
      text: clue.text,
    }));
    this.persist();
  }

  markCollected(objectId) {
    if (this.hasCollected(objectId)) return;
    this.data.collectedObjects.push(objectId);
    this.persist();
  }

  setFlag(name, value) {
    if (this.data.flags[name] === value) return;
    this.data.flags[name] = value;
    this.persist();
  }

  clear() {
    this.data = createEmptyProgress();
    this.persist();
  }

  persist() {
    if (!this.storage) {
      this.reportError('Browser storage is unavailable; progress will not persist.');
      return false;
    }
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(this.data));
      this.lastError = null;
      this.events.emit('save:complete');
      return true;
    } catch (error) {
      this.reportError('Progress could not be saved.', error);
      return false;
    }
  }

  reportError(message, error) {
    this.lastError = message;
    if (error) console.error(message, error);
    this.events.emit('save:error', message);
  }
}
