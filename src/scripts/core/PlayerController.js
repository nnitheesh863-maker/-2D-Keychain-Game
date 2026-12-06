import * as THREE from 'three';
import { GAME_CONFIG } from '../config.js';

export class PlayerController {
  constructor(camera, input) {
    this.camera = camera;
    this.input = input;
    this.yaw = camera.rotation.y;
    this.pitch = camera.rotation.x;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.direction = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.right = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.radius = 0.28;
  }

  reset({ x = 0, z = 0, yaw = 0 } = {}) {
    this.yaw = yaw;
    this.pitch = 0;
    this.targetYaw = yaw;
    this.targetPitch = 0;
    this.velocity.set(0, 0, 0);
    this.camera.position.set(x, GAME_CONFIG.camera.eyeHeight, z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.input.consumeLookDelta();
  }

  update(deltaTime, collisionWorld) {
    const { camera: settings } = GAME_CONFIG;
    const look = this.input.consumeLookDelta();
    this.targetYaw -= look.x * settings.lookSensitivity;
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch - look.y * settings.lookSensitivity,
      -settings.maxPitch,
      settings.maxPitch,
    );
    this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 20, deltaTime);
    this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 20, deltaTime);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    this.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.direction.set(0, 0, 0);

    if (this.input.isActionPressed('forward')) this.direction.add(this.forward);
    if (this.input.isActionPressed('backward')) this.direction.sub(this.forward);
    if (this.input.isActionPressed('right')) this.direction.add(this.right);
    if (this.input.isActionPressed('left')) this.direction.sub(this.right);

    if (this.direction.lengthSq() > 0) this.direction.normalize();
    this.velocity.x = THREE.MathUtils.damp(
      this.velocity.x,
      this.direction.x * settings.moveSpeed,
      14,
      deltaTime,
    );
    this.velocity.z = THREE.MathUtils.damp(
      this.velocity.z,
      this.direction.z * settings.moveSpeed,
      14,
      deltaTime,
    );

    const movementX = this.velocity.x * deltaTime;
    const movementZ = this.velocity.z * deltaTime;
    if (!this.isBlocked(this.camera.position.x + movementX, this.camera.position.z, collisionWorld)) {
      this.camera.position.x += movementX;
    } else {
      this.velocity.x = 0;
    }
    if (!this.isBlocked(this.camera.position.x, this.camera.position.z + movementZ, collisionWorld)) {
      this.camera.position.z += movementZ;
    } else {
      this.velocity.z = 0;
    }
  }

  isBlocked(x, z, collisionWorld) {
    if (!collisionWorld) return false;
    const { bounds, colliders } = collisionWorld;
    if (
      x - this.radius < bounds.minX
      || x + this.radius > bounds.maxX
      || z - this.radius < bounds.minZ
      || z + this.radius > bounds.maxZ
    ) return true;

    return colliders.some((collider) => collider.enabled !== false
      && x + this.radius > collider.minX
      && x - this.radius < collider.maxX
      && z + this.radius > collider.minZ
      && z - this.radius < collider.maxZ);
  }
}
