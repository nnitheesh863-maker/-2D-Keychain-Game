import * as THREE from 'three';
import { createKeychainArtifact } from '../models/KeychainArtifact.js';

export class TitleScene {
  create(game) {
    this.game = game;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111312);
    this.scene.fog = new THREE.FogExp2(0x111312, 0.014);

    game.camera.position.set(0, 1.65, 0);
    game.camera.rotation.set(0, 0, 0);

    this.ambientLight = new THREE.HemisphereLight(0xc9d2c8, 0x171816, 1.3);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.PointLight(0xd5a45d, 70, 18, 2);
    this.keyLight.position.set(2.2, 4.2, -5.2);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0x79918a, 34, 20, 2);
    this.rimLight.position.set(-4, 1, -8);
    this.scene.add(this.rimLight);

    this.artifact = createKeychainArtifact();
    this.artifact.position.set(2.1, 1.75, -7);
    this.artifact.rotation.set(0.1, -0.3, -0.08);
    this.scene.add(this.artifact);

    this.stars = this.createStars();
    this.scene.add(this.stars);
  }

  createStars() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const offset = index * 3;
      positions[offset] = (Math.random() - 0.5) * 70;
      positions[offset + 1] = (Math.random() - 0.5) * 38;
      positions[offset + 2] = -Math.random() * 45 - 4;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0x9ca49a,
      size: 0.025,
      transparent: true,
      opacity: 0.48,
      sizeAttenuation: true,
    });
    return new THREE.Points(geometry, material);
  }

  update(deltaTime, elapsedTime) {
    if (!this.artifact) return;
    this.artifact.rotation.y += deltaTime * 0.12;
    this.artifact.position.y = 1.75 + Math.sin(elapsedTime * 0.7) * 0.12;
    this.keyLight.intensity = 68 + Math.sin(elapsedTime * 0.5) * 5;
  }

  dispose() {
    this.scene?.traverse((object) => {
      object.geometry?.dispose();
      if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
      else object.material?.dispose();
    });
    this.scene = null;
  }
}
