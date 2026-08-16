// collectibles.js
import * as THREE from 'three';

function createCoinMesh() {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.25, emissive: 0x664400, emissiveIntensity: 0.3 })
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = 0.9;
  mesh.castShadow = true;
  return mesh;
}

function createNitroMesh() {
  const group = new THREE.Group();
  const bottle = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.3, 0.6, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x0077ff, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.2 })
  );
  bottle.position.y = 1.0;
  bottle.castShadow = true;
  group.add(bottle);
  return group;
}

export class Collectibles {
  constructor(scene, track) {
    this.scene = scene;
    this.track = track;
    this.coins = [];
    this.nitros = [];
  }

  clear() {
    for (const c of [...this.coins, ...this.nitros]) this.scene.remove(c.mesh);
    this.coins = [];
    this.nitros = [];
  }

  generate(coinCount, nitroCount) {
    this.clear();
    for (let i = 0; i < coinCount; i++) {
      const t = Math.random();
      const lateral = (Math.random() * 2 - 1) * (this.track.width / 2 - 1.5);
      const mesh = createCoinMesh();
      mesh.position.copy(this.track.getWorldPos(t, lateral));
      this.scene.add(mesh);
      this.coins.push({ t, lateral, mesh, collected: false });
    }
    for (let i = 0; i < nitroCount; i++) {
      const t = (i + 0.5) / nitroCount;
      const lateral = (Math.random() * 2 - 1) * (this.track.width / 2 - 1.5);
      const mesh = createNitroMesh();
      mesh.position.copy(this.track.getWorldPos(t, lateral));
      this.scene.add(mesh);
      this.nitros.push({ t, lateral, mesh, collected: false });
    }
  }

  update(dt) {
    for (const c of this.coins) {
      if (!c.collected) c.mesh.rotation.z += dt * 3;
    }
    for (const n of this.nitros) {
      if (!n.collected) n.mesh.rotation.y += dt * 2;
    }
  }

  // returns { coinsGained, nitroGained }
  checkCollision(car) {
    let coinsGained = 0;
    let nitroGained = 0;

    for (const c of this.coins) {
      if (c.collected) continue;
      const obProgress = c.t * this.track.length;
      let diff = Math.abs(car.progress - obProgress);
      diff = Math.min(diff, this.track.length - diff);
      if (diff < 1.8 && Math.abs(car.lateral - c.lateral) < 1.2) {
        c.collected = true;
        c.mesh.visible = false;
        coinsGained++;
      }
    }

    for (const n of this.nitros) {
      if (n.collected) continue;
      const obProgress = n.t * this.track.length;
      let diff = Math.abs(car.progress - obProgress);
      diff = Math.min(diff, this.track.length - diff);
      if (diff < 1.8 && Math.abs(car.lateral - n.lateral) < 1.2) {
        n.collected = true;
        n.mesh.visible = false;
        nitroGained++;
      }
    }

    return { coinsGained, nitroGained };
  }
}
