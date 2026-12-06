import * as THREE from 'three';
import { GAME_CONFIG } from '../config.js';

export class PlayerController {
  constructor(camera, input) {
    this.camera = camera;
    this.input = input;
    this.yaw = camera.rotation.y;
    this.pitch = camera.rotation.x;
    this.direction = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.right = new THREE.Vector3();
  }

  reset() {
    this.yaw = 0;
    this.pitch = 0;
    this.camera.position.set(0, GAME_CONFIG.camera.eyeHeight, 0);
    this.camera.rotation.set(0, 0, 0, 'YXZ');
    this.input.consumeLookDelta();
  }

  update(deltaTime) {
    const { camera: settings } = GAME_CONFIG;
    const look = this.input.consumeLookDelta();
    this.yaw -= look.x * settings.lookSensitivity;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - look.y * settings.lookSensitivity,
      -settings.maxPitch,
      settings.maxPitch,
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    this.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.direction.set(0, 0, 0);

    if (this.input.isActionPressed('forward')) this.direction.add(this.forward);
    if (this.input.isActionPressed('backward')) this.direction.sub(this.forward);
    if (this.input.isActionPressed('right')) this.direction.add(this.right);
    if (this.input.isActionPressed('left')) this.direction.sub(this.right);

    if (this.direction.lengthSq() > 0) {
      this.direction.normalize();
      this.camera.position.addScaledVector(this.direction, settings.moveSpeed * deltaTime);
    }
  }
}
