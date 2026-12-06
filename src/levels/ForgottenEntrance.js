import * as THREE from 'three';
import { createKeychainArtifact } from '../models/KeychainArtifact.js';

const ROOM = Object.freeze({ width: 18, depth: 24, height: 8 });

function box(scene, size, position, material, { castShadow = true, receiveShadow = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  scene.add(mesh);
  return mesh;
}

function cylinder(scene, radiusTop, radiusBottom, height, position, material, radialSegments = 16) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments),
    material,
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function makePlankTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  context.fillStyle = '#21130f';
  context.fillRect(0, 0, canvas.width, canvas.height);

  const plankHeight = 64;
  for (let row = 0; row < 8; row += 1) {
    let x = row % 2 === 0 ? 0 : -64;
    while (x < canvas.width) {
      const width = 128 + Math.floor(Math.random() * 96);
      const shade = 27 + Math.floor(Math.random() * 20);
      context.fillStyle = `rgb(${shade + 15}, ${shade - 6}, ${shade - 12})`;
      context.fillRect(x + 1, row * plankHeight + 1, width - 2, plankHeight - 2);
      context.strokeStyle = 'rgba(177, 123, 73, .12)';
      context.lineWidth = 1;
      for (let grain = 0; grain < 3; grain += 1) {
        const grainY = row * plankHeight + 10 + Math.random() * (plankHeight - 20);
        context.beginPath();
        context.moveTo(x + 5, grainY);
        context.bezierCurveTo(x + width * 0.3, grainY - 5, x + width * 0.7, grainY + 5, x + width - 5, grainY);
        context.stroke();
      }
      x += width;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 5);
  return texture;
}

function addColumn(scene, materials, x, z, colliders) {
  const baseY = 0;
  cylinder(scene, 0.62, 0.68, 0.28, [x, baseY + 0.14, z], materials.marble);
  cylinder(scene, 0.48, 0.48, 6.3, [x, 3.43, z], materials.plaster, 20);
  cylinder(scene, 0.67, 0.58, 0.34, [x, 6.75, z], materials.marble);
  box(scene, [1.32, 0.18, 1.32], [x, 6.98, z], materials.marble);
  for (let flute = 0; flute < 8; flute += 1) {
    const angle = (flute / 8) * Math.PI * 2;
    cylinder(
      scene,
      0.025,
      0.025,
      5.8,
      [x + Math.sin(angle) * 0.475, 3.4, z + Math.cos(angle) * 0.475],
      materials.trim,
      8,
    );
  }
  colliders.push({ minX: x - 0.72, maxX: x + 0.72, minZ: z - 0.72, maxZ: z + 0.72 });
}

function addSconce(scene, materials, x, z, facing, lights) {
  const back = box(scene, [0.34, 0.54, 0.1], [x, 3.35, z], materials.darkWood);
  back.rotation.y = facing;
  const arm = cylinder(scene, 0.045, 0.045, 0.36, [x, 3.3, z], materials.brass, 10);
  arm.rotation.z = Math.PI / 2;
  const candle = cylinder(scene, 0.055, 0.065, 0.38, [x, 3.62, z], materials.candle, 10);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    materials.flame,
  );
  flame.position.set(x, 3.88, z);
  scene.add(flame);
  const light = new THREE.PointLight(0xffbb68, 24, 8, 2);
  light.position.set(x, 3.92, z);
  scene.add(light);
  light.userData.baseIntensity = light.intensity;
  lights.push(light);
  back.userData.static = true;
  arm.userData.static = true;
  candle.userData.static = true;
}

export class ForgottenEntrance {
  constructor() {
    this.id = 'forgotten-entrance';
    this.title = 'The Forgotten Entrance';
    this.name = this.title;
  }

  create(game) {
    this.game = game;
    this.colliders = [];
    this.unregisterInteractions = [];
    this.lights = [];
    this.doorProgress = 0;
    this.doorTarget = 0;
    this.hasKey = false;
    this.completed = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x100b09);
    this.scene.fog = new THREE.FogExp2(0x100b09, 0.022);

    const plasterTextureCanvas = document.createElement('canvas');
    plasterTextureCanvas.width = 256;
    plasterTextureCanvas.height = 256;
    const plasterContext = plasterTextureCanvas.getContext('2d');
    plasterContext.fillStyle = '#65564a';
    plasterContext.fillRect(0, 0, 256, 256);
    for (let index = 0; index < 2800; index += 1) {
      const shade = 75 + Math.floor(Math.random() * 45);
      plasterContext.fillStyle = `rgba(${shade}, ${shade - 8}, ${shade - 18}, .12)`;
      plasterContext.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    this.plasterTexture = new THREE.CanvasTexture(plasterTextureCanvas);
    this.plasterTexture.colorSpace = THREE.SRGBColorSpace;
    this.plasterTexture.wrapS = THREE.RepeatWrapping;
    this.plasterTexture.wrapT = THREE.RepeatWrapping;
    this.plasterTexture.repeat.set(2, 1);

    const plankTexture = makePlankTexture();
    const materials = {
      floor: new THREE.MeshStandardMaterial({ map: plankTexture, roughness: 0.58, metalness: 0.06 }),
      plaster: new THREE.MeshStandardMaterial({
        map: this.plasterTexture,
        color: 0xaaa091,
        roughness: 0.96,
      }),
      darkPlaster: new THREE.MeshStandardMaterial({ color: 0x3c3029, roughness: 0.94 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x382119, roughness: 0.46 }),
      darkWood: new THREE.MeshStandardMaterial({ color: 0x211511, roughness: 0.42 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x68472c, roughness: 0.45 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xb38a4d, metalness: 0.78, roughness: 0.3 }),
      marble: new THREE.MeshStandardMaterial({ color: 0x64584a, roughness: 0.68 }),
      velvet: new THREE.MeshStandardMaterial({ color: 0x452a2b, roughness: 0.88 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x263230,
        roughness: 0.2,
        metalness: 0.2,
        emissive: 0x171b18,
      }),
      candle: new THREE.MeshStandardMaterial({ color: 0xe7d2a4, roughness: 0.75 }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffc36e }),
      rug: new THREE.MeshStandardMaterial({ color: 0x472426, roughness: 1 }),
    };

    const ambient = new THREE.HemisphereLight(0xe4cfa9, 0x20140f, 1.05);
    this.scene.add(ambient);
    const moonlight = new THREE.DirectionalLight(0x85918a, 1.2);
    moonlight.position.set(-5, 8, 3);
    moonlight.castShadow = true;
    moonlight.shadow.mapSize.set(2048, 2048);
    moonlight.shadow.camera.left = -12;
    moonlight.shadow.camera.right = 12;
    moonlight.shadow.camera.top = 12;
    moonlight.shadow.camera.bottom = -12;
    moonlight.shadow.bias = -0.0004;
    this.scene.add(moonlight);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.depth), materials.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const ceiling = box(
      this.scene,
      [ROOM.width, 0.35, ROOM.depth],
      [0, ROOM.height, 0],
      materials.darkWood,
      { castShadow: false },
    );
    ceiling.receiveShadow = true;

    this.buildWalls(materials);
    this.buildDoor(materials);
    this.buildFurniture(materials);
    this.buildChandelier(materials);

    const dust = this.createDust();
    this.scene.add(dust);
    this.dust = dust;

    this.collisionWorld = {
      bounds: { minX: -8.38, maxX: 8.38, minZ: -11.2, maxZ: 11.2 },
      colliders: this.colliders,
    };
    game.player.reset({ x: 0, z: 8.4 });
    game.events.emit('objective:update', 'Find the brass key near the reading table.');
    game.events.emit('interaction:focus', { prompt: '' });
  }

  buildWalls(materials) {
    const halfWidth = ROOM.width / 2;
    const halfDepth = ROOM.depth / 2;
    const wallHeight = ROOM.height;
    const wallThickness = 0.5;

    for (const x of [-halfWidth, halfWidth]) {
      box(this.scene, [wallThickness, wallHeight, ROOM.depth], [x, wallHeight / 2, 0], materials.plaster);
      box(this.scene, [0.62, 1.65, ROOM.depth], [x, 0.98, 0], materials.darkWood);
      box(this.scene, [0.66, 0.12, ROOM.depth], [x, 1.86, 0], materials.trim);
      box(this.scene, [0.66, 0.1, ROOM.depth], [x, 0.12, 0], materials.trim);
    }

    const doorWidth = 3.4;
    const sideWidth = (ROOM.width - doorWidth) / 2;
    for (const sign of [-1, 1]) {
      const x = sign * (doorWidth / 2 + sideWidth / 2);
      box(this.scene, [sideWidth, wallHeight, wallThickness], [x, wallHeight / 2, -halfDepth], materials.plaster);
      box(this.scene, [sideWidth, 1.65, 0.62], [x, 0.98, -halfDepth], materials.darkWood);
      box(this.scene, [sideWidth, 0.12, 0.66], [x, 1.86, -halfDepth], materials.trim);
      box(this.scene, [sideWidth, 0.1, 0.66], [x, 0.12, -halfDepth], materials.trim);
    }
    box(
      this.scene,
      [doorWidth, wallHeight - 5.7, wallThickness],
      [0, 5.7 + (wallHeight - 5.7) / 2, -halfDepth],
      materials.plaster,
    );
    box(this.scene, [ROOM.width, wallHeight, wallThickness], [0, wallHeight / 2, halfDepth], materials.plaster);
    box(this.scene, [ROOM.width, 1.65, 0.62], [0, 0.98, halfDepth], materials.darkWood);
    box(this.scene, [ROOM.width, 0.12, 0.66], [0, 1.86, halfDepth], materials.trim);

    for (const z of [-halfDepth + 0.2, halfDepth - 0.2]) {
      box(this.scene, [ROOM.width, 0.22, 0.22], [0, 7.72, z], materials.trim);
    }
    for (const x of [-halfWidth + 0.2, halfWidth - 0.2]) {
      box(this.scene, [0.22, 0.22, ROOM.depth], [x, 7.72, 0], materials.trim);
    }

    for (const x of [-7.3, 7.3]) {
      for (const z of [-8.1, 8.1]) addColumn(this.scene, materials, x, z, this.colliders);
    }

    this.addWallPanels(materials);
    this.addSconces(materials);
    this.addWindows(materials);
  }

  addWallPanels(materials) {
    for (const side of [-1, 1]) {
      const x = side * 8.68;
      for (let index = -4; index <= 4; index += 1) {
        const z = index * 2.2;
        const panel = box(this.scene, [0.08, 1.12, 1.75], [x, 1.02, z], materials.wood);
        panel.material = materials.wood;
        box(this.scene, [0.1, 0.06, 1.84], [x - side * 0.06, 1.64, z], materials.trim);
      }
    }
    for (const x of [-7.6, -5.3, -3, 3, 5.3, 7.6]) {
      box(this.scene, [1.95, 1.12, 0.08], [x, 1.02, 11.68], materials.wood);
    }
  }

  addSconces(materials) {
    for (const side of [-1, 1]) {
      for (const z of [-5.2, 0, 5.2]) {
        addSconce(this.scene, materials, side * 8.68, z, side * Math.PI / 2, this.lights);
      }
    }
    for (const x of [-5.3, 5.3]) {
      addSconce(this.scene, materials, x, -11.68, 0, this.lights);
    }
  }

  addWindows(materials) {
    for (const side of [-1, 1]) {
      const x = side * 8.72;
      for (const z of [-3.1, 3.1]) {
        box(this.scene, [0.12, 2.3, 1.5], [x, 4.65, z], materials.darkWood);
        box(this.scene, [0.08, 1.95, 1.16], [x - side * 0.07, 4.65, z], materials.glass);
        box(this.scene, [0.16, 0.09, 1.28], [x - side * 0.12, 4.65, z], materials.brass);
        box(this.scene, [0.16, 1.95, 0.08], [x - side * 0.12, 4.65, z], materials.brass);
        const moonGlow = new THREE.PointLight(0x84938b, 5, 5, 2);
        moonGlow.position.set(-side * 7.8, 4.7, z);
        this.scene.add(moonGlow);
      }
    }
  }

  buildDoor(materials) {
    const archShape = new THREE.Shape();
    archShape.moveTo(-1.72, 0);
    archShape.lineTo(-1.72, 5.05);
    archShape.quadraticCurveTo(0, 6.55, 1.72, 5.05);
    archShape.lineTo(1.72, 0);
    archShape.lineTo(-1.72, 0);
    const arch = new THREE.Mesh(
      new THREE.ExtrudeGeometry(archShape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 }),
      materials.trim,
    );
    arch.position.set(0, 0.05, -11.68);
    arch.castShadow = true;
    this.scene.add(arch);

    this.doorPivots = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.04, 0, -11.48);
      this.scene.add(pivot);
      const leaf = new THREE.Group();
      leaf.position.x = side < 0 ? -0.05 : 0.05;
      pivot.add(leaf);
      box(leaf, [1.52, 5.15, 0.22], [side * 0.76, 2.62, 0], materials.wood);
      box(leaf, [1.16, 3.65, 0.08], [side * 0.76, 2.85, 0.16], materials.darkWood);
      box(leaf, [0.94, 1.32, 0.09], [side * 0.76, 2.28, 0.22], materials.wood);
      box(leaf, [0.94, 1.34, 0.09], [side * 0.76, 4.02, 0.22], materials.wood);
      for (const y of [0.65, 4.9]) {
        box(leaf, [0.12, 0.5, 0.11], [side < 0 ? -1.34 : 1.34, y, 0.15], materials.brass);
      }
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), materials.brass);
      handle.position.set(side < 0 ? -0.22 : 0.22, 2.65, 0.28);
      leaf.add(handle);
      this.doorPivots.push(pivot);
    }

    this.doorCollider = { minX: -1.6, maxX: 1.6, minZ: -11.88, maxZ: -11.08, enabled: true };
    this.colliders.push(this.doorCollider);
    this.doorPrompt = this.doorPivots[0];
    this.doorPrompt.userData.interactionPrompt = 'E  ·  Try the entrance';
    this.unregisterInteractions.push(gameSafeRegister(this.game, this.doorPrompt, () => {
      if (!this.hasKey) {
        this.game.audio.playDenied();
        this.game.events.emit('interaction:message', 'The lock is cold. A brass key is missing.');
        return;
      }
      if (this.completed) return;
      this.completed = true;
      this.doorTarget = 1;
      this.doorCollider.enabled = false;
      this.game.audio.playConfirm();
      this.game.events.emit('objective:update', 'The entrance is open. The first chamber awaits.');
      this.game.events.emit('interaction:message', 'The key turns. The old doors slowly give way.');
    }));
  }

  buildFurniture(materials) {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 8.5), materials.rug);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.012, 1.15);
    rug.receiveShadow = true;
    this.scene.add(rug);
    box(this.scene, [6.25, 0.025, 0.08], [0, 0.025, -3.1], materials.brass, { castShadow: false });
    box(this.scene, [6.25, 0.025, 0.08], [0, 0.025, 5.4], materials.brass, { castShadow: false });

    const deskX = -2.55;
    const deskZ = 2.5;
    box(this.scene, [2.05, 0.17, 1.12], [deskX, 1.02, deskZ], materials.wood);
    for (const xOffset of [-0.82, 0.82]) {
      for (const zOffset of [-0.38, 0.38]) {
        box(this.scene, [0.14, 1, 0.14], [deskX + xOffset, 0.51, deskZ + zOffset], materials.darkWood);
      }
    }
    box(this.scene, [1.74, 0.62, 0.1], [deskX, 0.56, deskZ + 0.48], materials.darkWood);
    this.colliders.push({ minX: deskX - 1.12, maxX: deskX + 1.12, minZ: deskZ - 0.68, maxZ: deskZ + 0.68 });

    this.keyArtifact = createKeychainArtifact();
    this.keyArtifact.scale.setScalar(0.24);
    this.keyArtifact.position.set(deskX - 0.12, 1.2, deskZ - 0.04);
    this.keyArtifact.rotation.z = -0.12;
    this.keyArtifact.userData.interactionPrompt = 'E  ·  Pick up the brass key';
    this.scene.add(this.keyArtifact);
    const unregisterKey = gameSafeRegister(this.game, this.keyArtifact, () => {
      if (this.hasKey) return;
      this.hasKey = true;
      this.scene.remove(this.keyArtifact);
      unregisterKey();
      this.game.audio.playConfirm();
      this.game.events.emit('objective:update', 'Use the brass key on the entrance doors.');
      this.game.events.emit('interaction:message', 'The brass key is yours.');
    });
    this.unregisterInteractions.push(unregisterKey);

    this.buildBookcase(materials, -8.15, -1.3);
    this.buildSideTable(materials, 7.2, 1.8);
    this.buildSofa(materials, 5.2, 6.3);
    this.buildVases(materials);
  }

  buildBookcase(materials, x, z) {
    box(this.scene, [1.25, 4.1, 3.4], [x, 2.1, z], materials.darkWood);
    for (const y of [0.25, 1.35, 2.45, 3.55, 4.05]) {
      box(this.scene, [1.38, 0.12, 3.52], [x, y, z], materials.trim);
    }
    for (let shelf = 0; shelf < 3; shelf += 1) {
      for (let book = 0; book < 7; book += 1) {
        const height = 0.48 + ((book + shelf) % 3) * 0.12;
        const spine = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, height, 0.13),
          [materials.wood, materials.velvet, materials.marble][(book + shelf) % 3],
        );
        spine.position.set(x + 0.12, 0.35 + shelf * 1.1 + height / 2, z - 1.42 + book * 0.45);
        spine.rotation.x = ((book % 3) - 1) * 0.035;
        spine.castShadow = true;
        this.scene.add(spine);
      }
    }
    this.colliders.push({ minX: x - 0.8, maxX: x + 0.8, minZ: z - 1.8, maxZ: z + 1.8 });
  }

  buildSideTable(materials, x, z) {
    box(this.scene, [1.6, 0.15, 1.5], [x, 0.92, z], materials.wood);
    for (const xOffset of [-0.58, 0.58]) {
      for (const zOffset of [-0.52, 0.52]) {
        box(this.scene, [0.12, 0.88, 0.12], [x + xOffset, 0.46, z + zOffset], materials.darkWood);
      }
    }
    this.colliders.push({ minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.85, maxZ: z + 0.85 });
    const lampBase = cylinder(this.scene, 0.22, 0.25, 0.12, [x, 1.08, z], materials.brass);
    const lampStem = cylinder(this.scene, 0.035, 0.045, 0.72, [x, 1.48, z], materials.brass, 10);
    lampStem.castShadow = true;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.52, 16, 1, true), materials.velvet);
    shade.position.set(x, 1.96, z);
    shade.rotation.x = Math.PI;
    shade.castShadow = true;
    this.scene.add(shade);
    const light = new THREE.PointLight(0xffbd70, 18, 7, 2);
    light.position.set(x, 1.9, z);
    this.scene.add(light);
    light.userData.baseIntensity = light.intensity;
    this.lights.push(light);
    lampBase.castShadow = true;
  }

  buildSofa(materials, x, z) {
    box(this.scene, [3.4, 0.5, 1.25], [x, 0.62, z], materials.velvet);
    box(this.scene, [3.4, 1.2, 0.34], [x, 1.25, z + 0.49], materials.velvet);
    for (const side of [-1, 1]) {
      box(this.scene, [0.42, 0.86, 1.3], [x + side * 1.49, 0.9, z], materials.wood);
      box(this.scene, [0.34, 0.28, 1.05], [x + side * 1.49, 1.42, z], materials.velvet);
    }
    this.colliders.push({ minX: x - 1.9, maxX: x + 1.9, minZ: z - 0.75, maxZ: z + 0.8 });
  }

  buildVases(materials) {
    for (const [x, z] of [[-5.8, -5.4], [6.3, -5.2]]) {
      cylinder(this.scene, 0.27, 0.42, 0.72, [x, 0.38, z], materials.marble, 16);
      const branch = cylinder(this.scene, 0.025, 0.035, 1.35, [x, 1.24, z], materials.trim, 8);
      branch.rotation.z = -0.1;
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), materials.glass);
        leaf.scale.set(0.7, 0.16, 0.36);
        leaf.position.set(x + side * 0.2, 1.7 + side * 0.13, z);
        leaf.rotation.z = side * 0.35;
        this.scene.add(leaf);
      }
      this.colliders.push({ minX: x - 0.46, maxX: x + 0.46, minZ: z - 0.46, maxZ: z + 0.46 });
    }
  }

  buildChandelier(materials) {
    const chain = cylinder(this.scene, 0.035, 0.035, 1.15, [0, 7.03, 0], materials.brass, 10);
    chain.castShadow = false;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 12, 48), materials.brass);
    ring.position.set(0, 6.3, 0);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = true;
    this.scene.add(ring);
    const center = cylinder(this.scene, 0.3, 0.45, 0.55, [0, 6.3, 0], materials.brass);
    for (let index = 0; index < 8; index += 1) {
      const angle = index * Math.PI / 4;
      const x = Math.cos(angle) * 1.08;
      const z = Math.sin(angle) * 1.08;
      const arm = cylinder(this.scene, 0.035, 0.045, 0.72, [x * 0.62, 6.26, z * 0.62], materials.brass, 10);
      arm.rotation.z = Math.atan2(x, 0.65);
      arm.rotation.x = Math.atan2(z, 0.65);
      cylinder(this.scene, 0.07, 0.08, 0.28, [x, 6.28, z], materials.candle, 10);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), materials.flame);
      flame.position.set(x, 6.48, z);
      this.scene.add(flame);
    }
    const glow = new THREE.PointLight(0xffc47a, 55, 18, 2);
    glow.position.set(0, 6, 0);
    this.scene.add(glow);
    glow.userData.baseIntensity = glow.intensity;
    this.lights.push(glow);
    center.castShadow = true;
  }

  createDust() {
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 15;
      positions[index * 3 + 1] = 0.4 + Math.random() * 6.8;
      positions[index * 3 + 2] = (Math.random() - 0.5) * 21;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xe3c996,
      size: 0.035,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.dustPositions = positions;
    return new THREE.Points(geometry, material);
  }

  update(deltaTime, elapsedTime) {
    if (this.doorProgress !== this.doorTarget) {
      this.doorProgress = THREE.MathUtils.damp(this.doorProgress, this.doorTarget, 1.6, deltaTime);
      if (Math.abs(this.doorTarget - this.doorProgress) < 0.002) this.doorProgress = this.doorTarget;
      this.doorPivots[0].rotation.y = THREE.MathUtils.degToRad(78) * this.doorProgress;
      this.doorPivots[1].rotation.y = -THREE.MathUtils.degToRad(78) * this.doorProgress;
    }
    const positions = this.dust.geometry.attributes.position.array;
    for (let index = 0; index < positions.length; index += 3) {
      positions[index + 1] += Math.sin(elapsedTime + index) * deltaTime * 0.018;
      if (positions[index + 1] > 7.2) positions[index + 1] = 0.35;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;
    this.lights.forEach((light, index) => {
      light.intensity = light.userData.baseIntensity * (1 + Math.sin(elapsedTime * 2.1 + index * 1.7) * 0.035);
    });
  }

  dispose() {
    for (const unregister of this.unregisterInteractions) unregister();
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    this.scene?.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of objectMaterials) {
        if (!material) continue;
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value?.isTexture) textures.add(value);
        }
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
    this.scene = null;
  }
}

function gameSafeRegister(game, object, handler) {
  return game.interaction.register(object, handler);
}
