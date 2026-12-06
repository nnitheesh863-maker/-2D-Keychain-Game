import * as THREE from 'three';

export class InteractionSystem {
  constructor(camera, events, maxDistance = 2.5) {
    this.camera = camera;
    this.events = events;
    this.maxDistance = maxDistance;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = maxDistance;
    this.interactables = new Map();

    this.events.on('input:interact', () => this.interact());
  }

  register(object, handler) {
    this.interactables.set(object, handler);
    return () => this.interactables.delete(object);
  }

  interact() {
    const objects = [...this.interactables.keys()];
    if (objects.length === 0) return false;

    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hit = this.raycaster.intersectObjects(objects, true)[0];
    if (!hit || hit.distance > this.maxDistance) return false;

    let target = hit.object;
    while (target && !this.interactables.has(target)) target = target.parent;
    const handler = this.interactables.get(target);
    if (!handler) return false;

    handler({ object: target, point: hit.point, distance: hit.distance });
    return true;
  }
}
