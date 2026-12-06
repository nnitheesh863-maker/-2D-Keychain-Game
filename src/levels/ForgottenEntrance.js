import * as THREE from 'three';
import { createKeychainArtifact } from '../models/KeychainArtifact.js';

const ROOM = Object.freeze({ width: 18, depth: 24, height: 8 });
const ITEMS = Object.freeze({
  'brass-entrance-key': {
    id: 'brass-entrance-key',
    name: 'Worn brass key',
    description: 'A heavy, warm brass key with the house crest on its bow. It fits the front entrance lock.',
    type: 'key',
  },
  'library-key': {
    id: 'library-key',
    name: 'Clock-compartment key',
    description: 'A small brass key hidden behind the antique clock face. It fits the locked lower desk drawer.',
    type: 'key',
  },
  'iron-chest-key': {
    id: 'iron-chest-key',
    name: 'Black iron key',
    description: 'A dark iron key kept inside the cabinet. It belongs to the walnut chest.',
    type: 'key',
  },
  'wax-sealed-letter': {
    id: 'wax-sealed-letter',
    name: 'Wax-sealed letter',
    description: 'A letter addressed to the last resident. Its seal bears the same crest as the entrance key.',
    type: 'document',
  },
  'family-locket': {
    id: 'family-locket',
    name: 'Silver family locket',
    description: 'A tarnished locket containing a faded portrait of the family who lived here.',
    type: 'relic',
  },
  'hidden-photograph': {
    id: 'hidden-photograph',
    name: 'Hidden photograph',
    description: 'A small photograph tucked behind the portrait. Someone has circled a date on its reverse.',
    type: 'document',
  },
});

function createKeyModel(color, scale = 1) {
  const group = new THREE.Group();
  group.userData.ownsMaterials = true;
  const material = new THREE.MeshStandardMaterial({ color, metalness: 0.78, roughness: 0.28 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 28), material);
  ring.position.x = -0.38;
  group.add(ring);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.75, 12), material);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.12;
  group.add(shaft);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.1), material);
  tooth.position.set(0.36, -0.12, 0);
  group.add(tooth);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 8, 16), material);
  collar.position.x = -0.12;
  collar.rotation.y = Math.PI / 2;
  group.add(collar);
  group.scale.setScalar(scale);
  group.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = true;
      part.receiveShadow = true;
    }
  });
  return group;
}

function createKeepsakeModel(material, shape = 'box') {
  const group = new THREE.Group();
  const mesh = shape === 'sphere'
    ? new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), material)
    : new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.12), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}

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
    this.difficulty = 'EASY';
  }

  create(game) {
    this.game = game;
    this.colliders = [];
    this.unregisterInteractions = [];
    this.collectionAnimations = [];
    this.interactionAnimations = [];
    this.drawers = [];
    this.lights = [];
    this.levelCompleted = game.save.getFlag('forgotten-entrance.level-completed');
    this.clockSolved = game.save.getFlag('forgotten-entrance.clock-solved');
    this.doorUnlocked = this.levelCompleted;
    this.doorProgress = this.levelCompleted ? 1 : 0;
    this.doorTarget = this.doorProgress;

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
    this.materials = materials;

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
    game.events.emit('objective:update', this.getObjective());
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
    this.doorGroup = new THREE.Group();
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.04, 0, -11.48);
      this.doorGroup.add(pivot);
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
    const centerStile = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 5.12, 0.12),
      materials.darkWood,
    );
    centerStile.position.set(0.04, 2.62, 0.14);
    this.doorPivots[0].add(centerStile);
    const lockPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.38, 0.07),
      materials.brass,
    );
    lockPlate.position.set(0.04, 2.67, 0.22);
    this.doorPivots[0].add(lockPlate);
    const doorKeyhole = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 18), materials.darkWood);
    doorKeyhole.position.set(0.04, 2.7, 0.26);
    this.doorPivots[0].add(doorKeyhole);
    this.scene.add(this.doorGroup);

    this.doorCollider = { minX: -1.6, maxX: 1.6, minZ: -11.88, maxZ: -11.08, enabled: true };
    this.colliders.push(this.doorCollider);
    this.doorPrompt = this.doorGroup;
    this.doorCollider.enabled = !this.levelCompleted;
    this.doorPivots[0].rotation.y = THREE.MathUtils.degToRad(78) * this.doorProgress;
    this.doorPivots[1].rotation.y = -THREE.MathUtils.degToRad(78) * this.doorProgress;
    this.doorPrompt.userData.interactionPrompt = this.getDoorPrompt();
    this.unregisterInteractions.push(this.game.interaction.register(this.doorPrompt, () => {
      if (this.levelCompleted || this.doorUnlocked) {
        this.game.events.emit('interaction:message', 'The entrance is open.');
        return;
      }
      const lowerDrawer = this.drawers.find((drawer) => drawer.name === 'lower');
      const puzzleChainSolved = this.clockSolved
        && lowerDrawer?.unlocked
        && this.game.journal.has('cabinet-combination')
        && this.cabinetOpen;
      if (!puzzleChainSolved || !this.game.inventory.has('brass-entrance-key')) {
        this.game.audio.playDenied();
        this.game.events.emit('interaction:message', 'The entrance lock bears the house crest. Find its key in the display cabinet.');
        return;
      }
      this.doorUnlocked = true;
      this.doorTarget = 1;
      this.game.events.emit('progress:changed', { name: 'forgotten-entrance.door-open', value: true });
      this.game.interaction.setPrompt(this.doorPrompt, this.getDoorPrompt());
      this.game.audio.playConfirm();
      this.game.events.emit('objective:update', 'The grand entrance is opening. Step through to complete the level.');
      this.game.events.emit('interaction:message', 'The crest key turns. The old doors slowly give way.');
      this.milestone('The entrance is unlocked', 'The grand doors are opening.');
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
    box(this.scene, [0.14, 0.62, 0.1], [deskX - 0.8, 0.56, deskZ + 0.48], materials.darkWood);
    box(this.scene, [0.14, 0.62, 0.1], [deskX + 0.8, 0.56, deskZ + 0.48], materials.darkWood);
    box(this.scene, [1.48, 0.07, 0.1], [deskX, 0.28, deskZ + 0.48], materials.darkWood);
    box(this.scene, [1.48, 0.07, 0.1], [deskX, 0.88, deskZ + 0.48], materials.darkWood);
    this.colliders.push({ minX: deskX - 1.12, maxX: deskX + 1.12, minZ: deskZ - 0.68, maxZ: deskZ + 0.68 });

    this.buildDeskDrawers(materials, deskX, deskZ);
    this.buildDeskNote(materials, deskX, deskZ);
    this.buildClock(materials, 7.45, -4.7);
    this.buildPaintings(materials);

    this.buildBookcase(materials, -8.15, -1.3);
    this.buildSideTable(materials, 7.2, 1.8);
    this.buildLockbox(materials, 7.2, 1.8);
    this.buildCabinet(materials, 7.55, -2.6);
    this.buildChest(materials, 4.5, -6.2);
    this.buildPortrait(materials, -8.35, -6.1);
    this.buildSofa(materials, 5.2, 6.3);
    this.buildVases(materials);
    this.setInteractionPrompt(this.doorPrompt, this.getDoorPrompt());
  }

  registerInteraction(object, prompt, handler) {
    object.userData.interactionPrompt = prompt;
    const unregister = this.game.interaction.register(object, handler);
    this.unregisterInteractions.push(unregister);
    return unregister;
  }

  setInteractionPrompt(object, prompt) {
    this.game.interaction.setPrompt(object, prompt);
  }

  saveFlag(name, value) {
    this.game.events.emit('progress:changed', { name: `forgotten-entrance.${name}`, value });
  }

  milestone(title, detail) {
    this.game.events.emit('level:milestone', { title, detail });
  }

  createCollectible(object, itemId, prompt, parent = this.scene, position = null) {
    if (this.game.inventory.has(itemId) || this.game.save.hasCollected(itemId)) return null;
    if (position) object.position.set(...position);
    object.userData.collectibleId = itemId;
    parent.add(object);
    this.registerCollectible(object, itemId, prompt);
    return object;
  }

  registerCollectible(object, itemId, prompt) {
    if (object.userData.unregisterInteraction) return;
    const unregister = this.registerInteraction(object, prompt, () => this.collectObject(object, itemId));
    object.userData.unregisterInteraction = unregister;
  }

  unregisterCollectible(object) {
    object?.userData.unregisterInteraction?.();
    if (object) object.userData.unregisterInteraction = null;
  }

  collectObject(object, itemId) {
    const item = ITEMS[itemId];
    if (!item || !this.game.inventory.add(item)) return;
    this.unregisterCollectible(object);
    this.collectionAnimations.push({
      object,
      parent: object.parent,
      startPosition: object.position.clone(),
      startScale: object.scale.clone(),
      elapsed: 0,
    });
    if (itemId === 'brass-entrance-key') {
      this.setInteractionPrompt(this.cabinet, 'E  ·  Examine open cabinet');
      this.setInteractionPrompt(this.doorPrompt, this.getDoorPrompt());
      this.milestone('The house key found', 'The crest matches the grand entrance lock.');
    } else if (itemId === 'library-key') {
      const drawer = this.drawers.find((entry) => entry.name === 'lower');
      if (drawer) this.setInteractionPrompt(drawer.group, drawer.prompt());
      this.milestone('A key hidden in the clock', 'It fits the lower desk drawer.');
    } else if (itemId === 'iron-chest-key') {
      this.setInteractionPrompt(this.chest, 'E  ·  Unlock walnut chest');
    }
    this.game.events.emit('objective:update', this.getObjective());
  }

  registerExaminable(object, prompt, clue) {
    return this.registerInteraction(object, prompt, () => {
      this.interactionAnimations.push({ object, startScale: object.scale.clone(), elapsed: 0 });
      const clues = Array.isArray(clue) ? clue : [clue];
      const discovered = clues.map((entry) => this.game.journal.discover(entry));
      const newlyDiscovered = clues.filter((entry, index) => discovered[index]);
      if (clues.some((entry) => entry.id === 'portrait-compartment-clue') && this.portrait) {
        this.setInteractionPrompt(this.portrait, this.getPortraitPrompt());
      }
      this.game.events.emit('journal:open-clue', clues[0].id);
      if (newlyDiscovered.some((entry) => entry.id === 'clock-time')) {
        this.milestone('A clockmaker’s note recorded', 'The antique clock is set to 08:20.');
      }
      if (newlyDiscovered.some((entry) => entry.id === 'cabinet-combination')) {
        this.setInteractionPrompt(this.cabinet, 'E  ·  Enter the display cabinet code');
        this.milestone('A drawer clue recorded', 'The display cabinet combination is in your journal.');
      }
      if (newlyDiscovered.length === 0) {
        this.game.events.emit('interaction:message', `${clues[0].title} is already in your journal.`);
      }
      this.game.events.emit('objective:update', this.getObjective());
    });
  }

  getObjective() {
    if (this.levelCompleted) return 'Level complete. The West Gallery is now unlocked.';
    if (!this.game.journal.has('clock-time')) return 'Find and read the housekeeper’s note on the desk.';
    if (!this.clockSolved) return 'Set the antique clock to 08:20.';
    if (!this.game.inventory.has('library-key')) return 'Take the key from the clock’s hidden compartment.';
    const lowerDrawer = this.drawers.find((entry) => entry.name === 'lower');
    if (!lowerDrawer?.open) return 'Use the clock key to unlock the lower desk drawer.';
    if (!this.game.journal.has('cabinet-combination')) return 'Read the note inside the lower desk drawer.';
    if (!this.cabinetOpen) return 'Use the three-digit clue to unlock the display cabinet.';
    if (!this.game.inventory.has('brass-entrance-key')) return 'Collect the house-crest key from the display cabinet.';
    return 'Unlock the grand entrance with the house-crest key.';
  }

  getHint() {
    if (this.levelCompleted) return 'The grand entrance is open. The West Gallery has been added to the archive.';
    if (!this.game.journal.has('clock-time')) return 'Inspect the loose paper beside the desk lamp; the housekeeper left directions there.';
    if (!this.clockSolved) return 'The note gives the clock time in four digits. Enter 0820 on the clock dial.';
    if (!this.game.inventory.has('library-key')) return 'The clock’s lower panel has opened. Look inside it for the small key.';
    const lowerDrawer = this.drawers.find((entry) => entry.name === 'lower');
    if (!lowerDrawer?.open) return 'Try the small clock key on the lower desk drawer.';
    if (!this.game.journal.has('cabinet-combination')) return 'There is a folded card inside the open drawer. Examine it and add it to your journal.';
    if (!this.cabinetOpen) return 'Enter the three digits from the drawer card at the display cabinet.';
    if (!this.game.inventory.has('brass-entrance-key')) return 'The large brass key is displayed inside the open cabinet.';
    return 'The house crest on the brass key matches the lock on the grand entrance.';
  }

  getDoorPrompt() {
    if (this.levelCompleted) return 'E  ·  Examine open entrance';
    const lowerDrawer = this.drawers.find((drawer) => drawer.name === 'lower');
    return this.game.inventory.has('brass-entrance-key')
      && this.clockSolved
      && lowerDrawer?.unlocked
      && this.game.journal.has('cabinet-combination')
      && this.cabinetOpen
      ? 'E  ·  Unlock grand entrance'
      : 'E  ·  Examine sealed entrance';
  }

  getPortraitPrompt() {
    if (this.portraitOpen) return 'E  ·  Examine hidden compartment';
    return this.game.journal.has('portrait-compartment-clue')
      ? 'E  ·  Move portrait and open compartment'
      : 'E  ·  Examine portrait';
  }

  buildDeskDrawers(materials, deskX, deskZ) {
    for (const [index, drawerSpec] of [
      { y: 0.7, name: 'upper', hasKey: false },
      { y: 0.43, name: 'lower', hasKey: true },
    ].entries()) {
      const drawer = new THREE.Group();
      const unlocked = !drawerSpec.hasKey
        || this.game.save.getFlag('forgotten-entrance.drawer-lower-unlocked')
        || this.game.inventory.has('library-key');
      const savedOpen = unlocked
        && this.game.save.getFlag(`forgotten-entrance.drawer-${drawerSpec.name}-open`);
      drawer.position.set(deskX, drawerSpec.y, deskZ + 0.5 + (savedOpen ? 0.36 : 0));
      box(drawer, [0.67, 0.2, 0.4], [0, 0, -0.02], materials.darkWood);
      box(drawer, [0.74, 0.22, 0.08], [0, 0, 0.2], materials.wood);
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), materials.brass);
      handle.position.set(0, 0, 0.26);
      drawer.add(handle);
      this.scene.add(drawer);

      const state = {
        group: drawer,
        baseZ: deskZ + 0.5,
        open: Boolean(savedOpen),
        progress: savedOpen ? 1 : 0,
        target: savedOpen ? 1 : 0,
        name: drawerSpec.name,
        hasKey: drawerSpec.hasKey,
        unlocked,
        note: null,
        prompt: null,
      };
      this.drawers.push(state);
      const prompt = () => {
        if (state.hasKey && !state.unlocked) {
          return this.game.inventory.has('library-key')
            ? 'E  ·  Unlock lower desk drawer'
            : 'E  ·  Examine locked lower desk drawer';
        }
        return `E  ·  ${state.open ? 'Close' : 'Open'} ${state.name} drawer`;
      };
      state.prompt = prompt;
      this.registerInteraction(drawer, prompt(), () => {
        if (state.hasKey && !state.unlocked) {
          if (!this.game.inventory.has('library-key')) {
            this.game.audio.playDenied();
            this.game.events.emit('interaction:message', 'The lower drawer is locked. The small clock key should fit.');
            return;
          }
          state.unlocked = true;
          this.saveFlag('drawer-lower-unlocked', true);
          this.game.audio.playConfirm();
          this.milestone('The desk drawer is unlocked', 'A folded combination note waits inside.');
        }
        state.open = !state.open;
        state.target = state.open ? 1 : 0;
        this.saveFlag(`drawer-${state.name}-open`, state.open);
        this.setInteractionPrompt(drawer, prompt());
        this.game.audio.playConfirm();
        if (state.hasKey) this.addDrawerContents(state, materials);
        this.game.events.emit('objective:update', this.getObjective());
      });
      drawer.userData.promptForState = prompt;
      if (state.open && state.hasKey) this.addDrawerContents(state, materials);
    }
  }

  addDrawerContents(drawerState, materials) {
    if (!drawerState.note) {
      if (this.game.journal.has('cabinet-combination')) return;
      const note = new THREE.Group();
      box(note, [0.46, 0.025, 0.3], [0, 0.1, 0], materials.candle, { castShadow: false });
      for (let line = 0; line < 3; line += 1) {
        box(note, [0.32 - line * 0.035, 0.012, 0.012], [0, 0.12, -0.07 + line * 0.065], materials.trim, { castShadow: false });
      }
      drawerState.group.add(note);
      drawerState.note = note;
    }
    drawerState.note.visible = drawerState.open;
    if (drawerState.open && !drawerState.noteUnregister) {
      drawerState.noteUnregister = this.registerExaminable(
        drawerState.note,
        'E  ·  Read the drawer combination note',
        {
          id: 'cabinet-combination',
          title: 'A folded note in the desk drawer',
          text: '“The display cabinet combination is 4-2-6. Set the three tumblers from left to right; the house key is on the centre shelf.”',
        },
      );
    } else if (!drawerState.open && drawerState.noteUnregister) {
      drawerState.noteUnregister();
      drawerState.noteUnregister = null;
    }
  }

  buildDeskNote(materials, deskX, deskZ) {
    const note = new THREE.Group();
    note.position.set(deskX + 0.48, 1.14, deskZ - 0.18);
    const page = box(note, [0.42, 0.025, 0.5], [0, 0, 0], materials.candle, { castShadow: false });
    page.rotation.y = -0.12;
    for (let line = 0; line < 4; line += 1) {
      box(note, [0.3 - line * 0.025, 0.012, 0.012], [0, 0.022, -0.16 + line * 0.075], materials.trim, { castShadow: false });
    }
    this.scene.add(note);
    this.registerExaminable(note, 'E  ·  Read the housekeeper’s note', [
      {
        id: 'clock-time',
        title: 'A note beside the desk',
        text: '“The keeper left at 8:20. Enter the time as four digits — 0820 — on the grandfather clock. The key is hidden behind its face.”',
      },
      {
        id: 'lockbox-combination',
        title: 'A pencilled margin',
        text: '“The small lockbox opens with 3-1-4.”',
      },
    ]);
  }

  buildClock(materials, x, z) {
    const clock = new THREE.Group();
    clock.position.set(x, 0, z);
    clock.rotation.y = -Math.PI / 2;
    box(clock, [0.92, 3.8, 0.62], [0, 1.9, 0], materials.darkWood);
    box(clock, [1.04, 0.16, 0.78], [0, 0.12, 0], materials.trim);
    box(clock, [1.12, 0.18, 0.82], [0, 3.84, 0], materials.trim);
    box(clock, [0.76, 0.74, 0.06], [0, 1.02, 0.34], materials.wood);
    box(clock, [0.67, 0.65, 0.03], [0, 1.03, 0.38], materials.darkWood);
    const pendulum = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), materials.brass);
    pendulum.position.set(0, 0.92, 0.42);
    clock.add(pendulum);

    this.clockFacePivot = new THREE.Group();
    this.clockFacePivot.position.set(-0.54, 2.92, 0.34);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), materials.candle);
    face.position.set(0.54, 0, 0);
    this.clockFacePivot.add(face);
    for (let mark = 0; mark < 12; mark += 1) {
      const angle = (mark / 12) * Math.PI * 2;
      const tick = box(
        this.clockFacePivot,
        [0.024, mark % 3 === 0 ? 0.09 : 0.055, 0.018],
        [0.54 + Math.sin(angle) * 0.4, Math.cos(angle) * 0.4, 0.018],
        materials.darkWood,
        { castShadow: false },
      );
      tick.rotation.z = -angle;
    }
    this.clockHands = [
      box(this.clockFacePivot, [0.035, 0.3, 0.025], [0.54, 0.15, 0.035], materials.brass, { castShadow: false }),
      box(this.clockFacePivot, [0.024, 0.39, 0.025], [0.54, 0.195, 0.052], materials.darkWood, { castShadow: false }),
    ];
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), materials.brass);
    hub.position.set(0.54, 0, 0.07);
    this.clockFacePivot.add(hub);
    clock.add(this.clockFacePivot);
    this.scene.add(clock);
    this.clock = clock;
    this.clockSolved = this.game.save.getFlag('forgotten-entrance.clock-solved');
    this.clockProgress = this.clockSolved ? 1 : 0;
    this.clockTarget = this.clockProgress;
    this.clockFacePivot.rotation.y = -1.05 * this.clockProgress;
    if (this.clockSolved) {
      this.clockHands[0].rotation.z = THREE.MathUtils.degToRad(110);
      this.clockHands[1].rotation.z = THREE.MathUtils.degToRad(-120);
      this.addClockKey();
    }

    const prompt = () => this.clockSolved ? 'E  ·  Examine the opened clock' : 'E  ·  Set the grandfather clock';
    this.registerInteraction(clock, prompt(), () => {
      if (this.clockSolved) {
        this.game.events.emit('interaction:message', 'The clock face swings open to reveal a small hidden compartment.');
        return;
      }
      if (!this.game.journal.has('clock-time')) {
        this.game.audio.playDenied();
        this.game.events.emit('interaction:message', 'The clock hands are stuck. Read the housekeeper’s note on the desk first.');
        return;
      }
      this.game.events.emit('puzzle:code-request', {
        title: 'The grandfather clock',
        hint: 'The housekeeper wrote the time in the journal. Enter it as four digits (HHMM).',
        submit: (code) => this.solveClock(code, prompt),
      });
    });
  }

  solveClock(code, prompt) {
    if (code.replace(/\D/g, '') !== '0820') {
      this.game.audio.playDenied();
      this.game.events.emit('interaction:message', 'The hands resist. Check the time recorded in the journal.');
      return false;
    }
    this.clockSolved = true;
    this.clockTarget = 1;
    this.saveFlag('clock-solved', true);
    this.addClockKey();
    this.setInteractionPrompt(this.clock, prompt());
    this.game.audio.playConfirm();
    this.game.events.emit('objective:update', this.getObjective());
    this.game.events.emit('interaction:message', 'The clock chimes once. Its face swings open.');
    this.milestone('The clock puzzle is solved', 'A hidden key is waiting behind the clock face.');
    return true;
  }

  addClockKey() {
    if (this.game.inventory.has('library-key') || this.game.save.hasCollected('library-key')) return;
    const key = createKeyModel(0xb78c50, 0.72);
    this.createCollectible(key, 'library-key', 'E  ·  Collect clock-compartment key', this.clock, [
      0, 1.22, 0.72,
    ]);
  }

  buildPaintings(materials) {
    for (const [index, x] of [-5.25, 0, 5.25].entries()) {
      box(this.scene, [1.52, 1.94, 0.14], [x, 4.65, 11.48], materials.trim);
      box(this.scene, [1.28, 1.7, 0.06], [x, 4.65, 11.38], materials.darkWood);
      const canvas = box(
        this.scene,
        [1.08, 1.48, 0.035],
        [x, 4.65, 11.33],
        index === 1 ? materials.velvet : materials.plaster,
      );
      canvas.castShadow = false;
      const portrait = new THREE.Mesh(
        new THREE.SphereGeometry(index === 1 ? 0.26 : 0.2, 16, 12),
        index === 1 ? materials.brass : materials.darkWood,
      );
      portrait.position.set(x, 4.92, 11.28);
      portrait.scale.y = 1.25;
      this.scene.add(portrait);
      box(this.scene, [0.48, 0.68, 0.04], [x, 4.2, 11.28], materials.velvet, { castShadow: false });
    }
  }

  buildCabinet(materials, x, z) {
    const cabinet = new THREE.Group();
    cabinet.position.set(x, 0, z);
    box(cabinet, [1.18, 2.75, 2.35], [0, 1.38, 0], materials.darkWood);
    box(cabinet, [0.08, 2.46, 2.08], [-0.62, 1.39, 0], materials.wood);
    for (const y of [0.48, 1.36, 2.25]) {
      box(cabinet, [0.82, 0.08, 2.08], [0.02, y, 0], materials.trim);
    }
    for (const side of [-1, 1]) {
      box(cabinet, [0.08, 2.72, 0.12], [-0.65, 1.38, side * 1.12], materials.brass);
    }

    this.cabinetDoors = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(-0.65, 1.38, side * 1.08);
      const door = box(pivot, [0.14, 2.56, 1.06], [0, 0, -side * 0.53], materials.wood);
      door.castShadow = true;
      box(pivot, [0.04, 2.25, 0.82], [0.08, 0, -side * 0.53], materials.darkWood);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), materials.brass);
      knob.position.set(0.16, 0, -side * 0.14);
      pivot.add(knob);
      cabinet.add(pivot);
      this.cabinetDoors.push({ pivot, side });
    }
    const cabinetKeyhole = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 18), materials.brass);
    cabinetKeyhole.position.set(-0.76, 1.38, 0);
    cabinetKeyhole.rotation.y = -Math.PI / 2;
    cabinet.add(cabinetKeyhole);
    this.scene.add(cabinet);
    this.cabinet = cabinet;
    this.colliders.push({
      minX: x - 0.59,
      maxX: x + 0.59,
      minZ: z - 1.175,
      maxZ: z + 1.175,
    });
    this.cabinetOpen = this.game.save.getFlag('forgotten-entrance.cabinet-open');
    this.cabinetProgress = this.cabinetOpen ? 1 : 0;
    this.cabinetTarget = this.cabinetProgress;
    this.cabinetDoors.forEach(({ pivot, side }) => {
      pivot.rotation.y = side * 1.05 * this.cabinetProgress;
    });
    this.colliders.push({ minX: x - 0.9, maxX: x + 0.85, minZ: z - 1.35, maxZ: z + 1.35 });

    const prompt = () => {
      if (this.cabinetOpen) {
        return this.mainKey && !this.game.inventory.has('brass-entrance-key')
          ? 'E  ·  Collect house-crest key'
          : 'E  ·  Examine open cabinet';
      }
      return this.game.journal.has('cabinet-combination')
        ? 'E  ·  Enter the display cabinet code'
        : 'E  ·  Examine locked display cabinet';
    };
    cabinet.userData.interactionPrompt = prompt();
    this.registerInteraction(cabinet, prompt(), () => {
      if (this.cabinetOpen) {
        if (this.mainKey && !this.game.inventory.has('brass-entrance-key')) {
          this.collectObject(this.mainKey, 'brass-entrance-key');
          return;
        }
        this.game.events.emit('interaction:message', 'The cabinet shelves are open.');
        return;
      }
      if (!this.game.journal.has('cabinet-combination')) {
        this.game.audio.playDenied();
        this.game.events.emit('interaction:message', 'The cabinet has three brass tumblers. Look for its combination in the desk drawer.');
        return;
      }
      this.game.events.emit('puzzle:code-request', {
        title: 'The display cabinet',
        hint: 'Use the three-digit combination recorded on the note in your journal.',
        submit: (code) => this.unlockCabinet(code, prompt, materials, x, z),
      });
    });
    if (this.cabinetOpen) this.addCabinetContents(materials, x, z);
    this.setInteractionPrompt(cabinet, prompt());
  }

  unlockCabinet(code, prompt, materials, x, z) {
    if (code.replace(/\D/g, '') !== '426') {
      this.game.audio.playDenied();
      this.game.events.emit('interaction:message', 'The tumblers click back. Recheck the folded drawer note.');
      return false;
    }
    this.cabinetOpen = true;
    this.cabinetTarget = 1;
    this.saveFlag('cabinet-open', true);
    this.game.audio.playConfirm();
    this.game.events.emit('objective:update', this.getObjective());
    this.game.events.emit('interaction:message', 'The cabinet opens. A brass key glints on the centre shelf.');
    this.milestone('The display cabinet is open', 'The house-crest key is inside.');
    this.addCabinetContents(materials, x, z);
    this.setInteractionPrompt(this.cabinet, prompt());
    return true;
  }

  addCabinetContents(materials, x, z) {
    if (!this.game.inventory.has('brass-entrance-key') && !this.game.save.hasCollected('brass-entrance-key')) {
      const key = createKeychainArtifact();
      key.scale.setScalar(0.24);
      key.rotation.y = Math.PI / 2;
      key.rotation.z = -0.12;
      this.mainKey = this.createCollectible(key, 'brass-entrance-key', 'E  ·  Collect house-crest key', this.scene, [
        x - 0.72, 1.72, z - 0.18,
      ]);
    }
    if (!this.game.inventory.has('iron-chest-key') && !this.game.save.hasCollected('iron-chest-key')) {
      const key = createKeyModel(0x47443d, 0.72);
      key.rotation.y = Math.PI / 2;
      key.rotation.z = -0.16;
      this.createCollectible(key, 'iron-chest-key', 'E  ·  Collect black iron key', this.scene, [
        x - 0.72, 0.82, z + 0.26,
      ]);
    }
    if (!this.game.journal.has('chest-key-clue')) {
      const note = new THREE.Group();
      note.position.set(x - 0.72, 1.52, z + 0.4);
      note.rotation.y = -Math.PI / 2;
      box(note, [0.32, 0.22, 0.04], [0, 0, 0], materials.candle, { castShadow: false });
      this.scene.add(note);
      this.registerExaminable(note, 'E  ·  Read the cabinet note', {
        id: 'chest-key-clue',
        title: 'A cabinet inventory slip',
        text: '“Black iron key: one. Issued for the walnut chest in the west end of the hall.”',
      });
    }
  }

  buildChest(materials, x, z) {
    const chest = new THREE.Group();
    chest.position.set(x, 0, z);
    box(chest, [1.8, 0.9, 1.35], [0, 0.48, 0], materials.wood);
    box(chest, [1.84, 0.09, 1.4], [0, 0.94, 0], materials.brass);
    for (const side of [-1, 1]) {
      box(chest, [0.1, 0.82, 1.42], [side * 0.82, 0.48, 0], materials.trim);
    }
    this.chestLid = new THREE.Group();
    this.chestLid.position.set(0, 0.96, -0.64);
    box(this.chestLid, [1.8, 0.25, 1.3], [0, 0.03, 0.65], materials.darkWood);
    box(this.chestLid, [1.84, 0.08, 1.35], [0, -0.11, 0.65], materials.brass);
    chest.add(this.chestLid);
    const lockPlate = box(chest, [0.28, 0.38, 0.08], [0, 0.63, 0.73], materials.brass);
    const keyhole = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 18), materials.darkWood);
    keyhole.position.set(0, 0.65, 0.79);
    chest.add(keyhole);
    lockPlate.castShadow = true;
    this.scene.add(chest);
    this.chest = chest;
    this.chestOpen = this.game.save.getFlag('forgotten-entrance.chest-open');
    this.chestProgress = this.chestOpen ? 1 : 0;
    this.chestTarget = this.chestProgress;
    this.chestLid.rotation.x = -1.12 * this.chestProgress;
    this.colliders.push({ minX: x - 1.02, maxX: x + 1.02, minZ: z - 0.82, maxZ: z + 0.82 });

    const prompt = () => this.chestOpen
      ? 'E  ·  Examine open chest'
      : 'E  ·  Unlock walnut chest';
    this.registerInteraction(chest, prompt(), () => {
      if (this.chestOpen) {
        this.game.events.emit('interaction:message', 'The chest is open; its contents are yours to inspect.');
        return;
      }
      if (!this.game.inventory.has('iron-chest-key')) {
        this.game.audio.playDenied();
        this.game.events.emit('interaction:message', 'The chest needs the black iron key from the cabinet.');
        return;
      }
      this.chestOpen = true;
      this.chestTarget = 1;
      this.saveFlag('chest-open', true);
      this.setInteractionPrompt(chest, prompt());
      this.game.audio.playConfirm();
      this.game.events.emit('interaction:message', 'The iron key releases the chest latch.');
      this.addChestContents(materials, x, z);
    });
    if (this.chestOpen) this.addChestContents(materials, x, z);
  }

  addChestContents(materials, x, z) {
    if (!this.game.inventory.has('family-locket') && !this.game.save.hasCollected('family-locket')) {
      const locket = createKeepsakeModel(materials.brass, 'sphere');
      this.createCollectible(locket, 'family-locket', 'E  ·  Collect silver family locket', this.scene, [
        x, 1.18, z,
      ]);
    }
    if (!this.game.journal.has('family-letter-clue')) {
      const letter = new THREE.Group();
      letter.position.set(x + 0.32, 1.14, z + 0.08);
      box(letter, [0.32, 0.04, 0.24], [0, 0, 0], materials.candle, { castShadow: false });
      this.scene.add(letter);
      this.registerExaminable(letter, 'E  ·  Read the folded letter', {
        id: 'family-letter-clue',
        title: 'A letter from the house',
        text: '“If the brass key is found, the front doors may finally be opened. Keep the family portrait safe; it is the last thing we have left.”',
      });
    }
  }

  buildLockbox(materials, x, z) {
    const lockbox = new THREE.Group();
    lockbox.position.set(x, 1.02, z);
    box(lockbox, [0.72, 0.34, 0.58], [0, 0.16, 0], materials.darkWood);
    box(lockbox, [0.76, 0.06, 0.62], [0, 0.35, 0], materials.brass);
    this.lockboxLid = new THREE.Group();
    this.lockboxLid.position.set(0, 0.38, -0.27);
    box(this.lockboxLid, [0.74, 0.1, 0.56], [0, 0, 0.28], materials.wood);
    lockbox.add(this.lockboxLid);
    const lock = box(lockbox, [0.14, 0.19, 0.07], [0, 0.23, 0.33], materials.brass);
    lock.castShadow = true;
    this.scene.add(lockbox);
    this.lockbox = lockbox;
    this.lockboxOpen = this.game.save.getFlag('forgotten-entrance.lockbox-open');
    this.lockboxProgress = this.lockboxOpen ? 1 : 0;
    this.lockboxTarget = this.lockboxProgress;
    this.lockboxLid.rotation.x = -1.2 * this.lockboxProgress;
    const prompt = () => this.lockboxOpen
      ? 'E  ·  Examine open lockbox'
      : 'E  ·  Enter lockbox combination';
    this.registerInteraction(lockbox, prompt(), () => {
      if (this.lockboxOpen) {
        this.game.events.emit('interaction:message', 'The lockbox is already open.');
        return;
      }
      const hasClue = this.game.journal.has('lockbox-combination');
      this.game.events.emit('puzzle:code-request', {
        title: 'The lockbox',
        hint: hasClue ? 'Use the three-number combination recorded in your journal.' : 'The combination is noted somewhere in the entrance hall.',
        submit: (code) => this.unlockLockbox(code, prompt),
      });
    });
    if (this.lockboxOpen) this.addLockboxContents(materials, x, z);
  }

  unlockLockbox(code, prompt) {
    if (code !== '314') {
      this.game.audio.playDenied();
      this.game.events.emit('interaction:message', 'The combination is incorrect. The lockbox stays shut.');
      return false;
    }
    this.lockboxOpen = true;
    this.lockboxTarget = 1;
    this.saveFlag('lockbox-open', true);
    this.setInteractionPrompt(this.lockbox, prompt());
    this.game.audio.playConfirm();
    this.game.events.emit('interaction:message', 'The tumblers fall into place. The lockbox opens.');
    this.addLockboxContents(this.materials, this.lockbox.position.x, this.lockbox.position.z);
    return true;
  }

  addLockboxContents(materials, x, z) {
    if (this.game.inventory.has('wax-sealed-letter') || this.game.save.hasCollected('wax-sealed-letter')) return;
    const letter = createKeepsakeModel(materials.candle);
    this.createCollectible(letter, 'wax-sealed-letter', 'E  ·  Collect wax-sealed letter', this.scene, [
      x, 1.58, z,
    ]);
  }

  buildPortrait(materials, x, z) {
    this.portrait = new THREE.Group();
    this.portrait.position.set(x, 4.15, z);
    this.portrait.rotation.y = Math.PI / 2;
    box(this.portrait, [1.36, 1.9, 0.14], [0, 0, 0], materials.brass);
    box(this.portrait, [1.12, 1.66, 0.08], [0, 0, 0.09], materials.darkWood);
    box(this.portrait, [0.96, 1.48, 0.05], [0, 0, 0.14], materials.velvet);
    this.scene.add(this.portrait);

    const compartment = new THREE.Group();
    compartment.position.set(x + 0.25, 4.15, z);
    box(compartment, [0.32, 0.82, 1.05], [0, 0, 0], materials.darkWood);
    box(compartment, [0.12, 0.7, 0.9], [0.18, 0, 0], materials.wood);
    this.scene.add(compartment);
    this.hiddenCompartment = compartment;
    this.hiddenCompartment.visible = this.game.save.getFlag('forgotten-entrance.hidden-compartment-open');
    this.portraitOpen = this.hiddenCompartment.visible;
    this.portraitProgress = this.portraitOpen ? 1 : 0;
    this.portraitTarget = this.portraitProgress;
    this.portrait.rotation.z = 0.72 * this.portraitProgress;

    const prompt = () => this.getPortraitPrompt();
    this.registerInteraction(this.portrait, prompt(), () => {
      if (!this.game.journal.has('portrait-compartment-clue')) {
        this.game.audio.playDenied();
        this.game.events.emit('interaction:message', 'The frame feels loose, but the ledger may explain what is behind it.');
        return;
      }
      if (this.portraitOpen) {
        this.game.events.emit('interaction:message', 'A shallow compartment was hidden behind the portrait.');
        return;
      }
      this.portraitOpen = true;
      this.portraitTarget = 1;
      this.hiddenCompartment.visible = true;
      this.saveFlag('hidden-compartment-open', true);
      this.setInteractionPrompt(this.portrait, prompt());
      this.game.audio.playConfirm();
      this.game.events.emit('interaction:message', 'The portrait swings aside, revealing a hidden compartment.');
      this.addPortraitContents(materials, x, z);
    });
    if (this.portraitOpen) this.addPortraitContents(materials, x, z);
  }

  addPortraitContents(materials, x, z) {
    if (this.game.inventory.has('hidden-photograph') || this.game.save.hasCollected('hidden-photograph')) return;
    const photograph = createKeepsakeModel(materials.candle);
    this.createCollectible(photograph, 'hidden-photograph', 'E  ·  Collect hidden photograph', this.scene, [
      x + 0.02, 4.12, z,
    ]);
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

    const ledger = new THREE.Group();
    ledger.position.set(x + 0.65, 2.85, z);
    box(ledger, [0.2, 0.55, 0.42], [0, 0, 0], materials.velvet);
    box(ledger, [0.025, 0.48, 0.36], [-0.115, 0, 0], materials.candle, { castShadow: false });
    this.scene.add(ledger);
    this.registerExaminable(ledger, 'E  ·  Examine the old ledger', {
      id: 'portrait-compartment-clue',
      title: 'The portrait and the hollow wall',
      text: 'A line in the ledger reads: “The frame in the west hall conceals a shallow compartment. The housekeeper hid one last photograph there.”',
    });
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
      this.doorCollider.enabled = this.doorProgress < 0.78;
      if (this.doorProgress === 1) this.completeLevel();
    }
    if (this.clockProgress !== this.clockTarget) {
      this.clockProgress = THREE.MathUtils.damp(this.clockProgress, this.clockTarget, 5, deltaTime);
      if (Math.abs(this.clockTarget - this.clockProgress) < 0.002) this.clockProgress = this.clockTarget;
      this.clockFacePivot.rotation.y = -1.05 * this.clockProgress;
    }
    if (this.clockSolved) {
      this.clockHands[0].rotation.z = THREE.MathUtils.damp(
        this.clockHands[0].rotation.z,
        THREE.MathUtils.degToRad(110),
        5,
        deltaTime,
      );
      this.clockHands[1].rotation.z = THREE.MathUtils.damp(
        this.clockHands[1].rotation.z,
        THREE.MathUtils.degToRad(-120),
        5,
        deltaTime,
      );
    }
    this.drawers.forEach((drawer) => {
      drawer.progress = THREE.MathUtils.damp(drawer.progress, drawer.target, 12, deltaTime);
      drawer.group.position.z = drawer.baseZ + drawer.progress * 0.36;
    });
    if (this.cabinetProgress !== this.cabinetTarget) {
      this.cabinetProgress = THREE.MathUtils.damp(this.cabinetProgress, this.cabinetTarget, 8, deltaTime);
      this.cabinetDoors.forEach(({ pivot, side }) => {
        pivot.rotation.y = side * 1.05 * this.cabinetProgress;
      });
    }
    if (this.chestProgress !== this.chestTarget) {
      this.chestProgress = THREE.MathUtils.damp(this.chestProgress, this.chestTarget, 7, deltaTime);
      this.chestLid.rotation.x = -1.12 * this.chestProgress;
    }
    if (this.lockboxProgress !== this.lockboxTarget) {
      this.lockboxProgress = THREE.MathUtils.damp(this.lockboxProgress, this.lockboxTarget, 9, deltaTime);
      this.lockboxLid.rotation.x = -1.2 * this.lockboxProgress;
    }
    if (this.portraitProgress !== this.portraitTarget) {
      this.portraitProgress = THREE.MathUtils.damp(this.portraitProgress, this.portraitTarget, 7, deltaTime);
      this.portrait.rotation.z = 0.72 * this.portraitProgress;
    }

    for (let index = this.collectionAnimations.length - 1; index >= 0; index -= 1) {
      const animation = this.collectionAnimations[index];
      animation.elapsed += deltaTime;
      const progress = THREE.MathUtils.clamp(animation.elapsed / 0.58, 0, 1);
      animation.object.position.y = animation.startPosition.y + Math.sin(progress * Math.PI) * 0.58;
      animation.object.rotation.y += deltaTime * 4.5;
      animation.object.scale.copy(animation.startScale).multiplyScalar(1 - progress);
      if (progress === 1) {
        animation.parent?.remove(animation.object);
        animation.object.traverse((part) => {
          part.geometry?.dispose();
          if (!animation.object.userData.ownsMaterials) return;
          if (Array.isArray(part.material)) part.material.forEach((material) => material.dispose());
          else part.material?.dispose();
        });
        this.collectionAnimations.splice(index, 1);
      }
    }
    for (let index = this.interactionAnimations.length - 1; index >= 0; index -= 1) {
      const animation = this.interactionAnimations[index];
      animation.elapsed += deltaTime;
      const progress = THREE.MathUtils.clamp(animation.elapsed / 0.48, 0, 1);
      const scale = 1 + Math.sin(progress * Math.PI) * 0.07;
      animation.object.scale.copy(animation.startScale).multiplyScalar(scale);
      if (progress === 1) {
        animation.object.scale.copy(animation.startScale);
        this.interactionAnimations.splice(index, 1);
      }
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

  completeLevel() {
    if (this.levelCompleted) return;
    this.levelCompleted = true;
    this.saveFlag('level-completed', true);
    this.game.events.emit('progress:changed', { name: 'level-2-unlocked', value: true });
    this.game.events.emit('objective:update', this.getObjective());
    this.milestone('Level 1 complete', 'The West Gallery is now unlocked in the archive.');
    this.game.events.emit('level:complete', {
      levelId: this.id,
      title: this.title,
      difficulty: this.difficulty,
      nextLevel: 'The West Gallery',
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
