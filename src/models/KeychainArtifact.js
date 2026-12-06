import * as THREE from 'three';

export function createKeychainArtifact() {
  const group = new THREE.Group();
  group.userData.ownsMaterials = true;
  const gold = new THREE.MeshStandardMaterial({
    color: 0xb88b4e,
    metalness: 0.82,
    roughness: 0.28,
  });
  const darkGold = new THREE.MeshStandardMaterial({
    color: 0x755a34,
    metalness: 0.72,
    roughness: 0.38,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.095, 16, 72), gold);
  ring.position.x = -0.28;
  group.add(ring);

  const connector = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 12, 36), darkGold);
  connector.position.set(0.53, -0.15, 0);
  connector.rotation.y = Math.PI / 2;
  group.add(connector);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.55, 20), gold);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(1.25, -0.15, 0);
  group.add(shaft);

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 14), gold);
  shoulder.scale.set(1.1, 0.8, 0.72);
  shoulder.position.set(0.62, -0.15, 0);
  group.add(shoulder);

  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.16), gold);
  tooth.position.set(1.65, -0.58, 0);
  group.add(tooth);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 4), gold);
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(2.08, -0.15, 0);
  group.add(tip);

  const inset = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.012, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xe6bf7d, transparent: true, opacity: 0.6 }),
  );
  inset.position.x = -0.28;
  inset.position.z = 0.025;
  group.add(inset);

  return group;
}
