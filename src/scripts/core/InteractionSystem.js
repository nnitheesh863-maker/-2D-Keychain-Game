import * as THREE from 'three';

export class InteractionSystem {
  constructor(camera, events, maxDistance = 2.5) {
    this.camera = camera;
    this.events = events;
    this.maxDistance = maxDistance;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = maxDistance;
    this.interactables = new Map();
    this.focusedObject = null;
    this.enabled = false;

    this.events.on('input:interact', () => this.interact());
  }

  register(object, handler, prompt = object.userData.interactionPrompt ?? 'E  ·  Interact') {
    this.interactables.set(object, { handler, prompt });
    return () => {
      this.interactables.delete(object);
      if (this.focusedObject === object) this.setFocus(null);
    };
  }

  setPrompt(object, prompt) {
    const interaction = this.interactables.get(object);
    if (!interaction) throw new Error('Cannot update the prompt for an unregistered object.');
    interaction.prompt = prompt;
    if (this.focusedObject === object) this.setFocus(object, true);
  }

  update() {
    if (!this.enabled || this.interactables.size === 0) {
      this.setFocus(null);
      return;
    }

    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const objects = [...this.interactables.keys()];
    const hit = this.raycaster.intersectObjects(objects, true)[0];
    let target = hit?.distance <= this.maxDistance ? hit.object : null;
    while (target && !this.interactables.has(target)) target = target.parent;
    this.setFocus(target);
  }

  interact() {
    if (!this.enabled || !this.focusedObject) return false;
    const hit = this.interactables.get(this.focusedObject);
    if (!hit) return false;
    hit.handler({ object: this.focusedObject });
    return true;
  }

  setFocus(object, force = false) {
    if (this.focusedObject === object && !force) return;
    this.focusedObject = object;
    const interaction = object ? this.interactables.get(object) : null;
    this.events.emit('interaction:focus', { object, prompt: interaction?.prompt ?? '' });
  }

  clear() {
    this.interactables.clear();
    this.setFocus(null);
  }
}
