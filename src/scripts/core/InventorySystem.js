function normalizeItem(item) {
  if (!item || typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.description !== 'string') {
    throw new TypeError('An inventory item must provide an id, name, and description.');
  }
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    type: typeof item.type === 'string' ? item.type : 'object',
  };
}

export class InventorySystem {
  constructor(events) {
    this.events = events;
    this.items = new Map();
  }

  add(item) {
    const normalized = normalizeItem(item);
    if (this.items.has(normalized.id)) return false;
    this.items.set(normalized.id, normalized);
    this.events.emit('inventory:item-collected', normalized);
    this.publish();
    return true;
  }

  has(itemId) {
    return this.items.has(itemId);
  }

  get(itemId) {
    return this.items.get(itemId) ?? null;
  }

  list() {
    return [...this.items.values()];
  }

  inspect(itemId) {
    const item = this.get(itemId);
    if (item) this.events.emit('inventory:item-inspected', item);
    return item;
  }

  restore(items) {
    this.items.clear();
    for (const item of items) {
      const normalized = normalizeItem(item);
      this.items.set(normalized.id, normalized);
    }
    this.publish();
  }

  clear() {
    this.items.clear();
    this.publish();
  }

  publish() {
    this.events.emit('inventory:changed', this.list());
  }
}
