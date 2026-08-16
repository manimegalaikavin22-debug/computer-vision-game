// obstacles.js
import * as THREE from 'three';

function createConeMesh() {
  const group = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 1.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xff6f00 })
  );
  cone.position.y = 0.55;
  cone.castShadow = true;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.15, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  stripe.position.y = 0.6;
  group.add(cone, stripe);
  return group;
}

export class Obstacles {
  constructor(scene, track) {
    this.scene = scene;
    this.track = track;
    this.items = [];
  }

  clear() {
    for (const ob of this.items) this.scene.remove(ob.mesh);
    this.items = [];
  }

  generate(count) {
    this.clear();
    for (let i = 0; i < count; i++) {
      const t = (i + 1) / (count + 1) + Math.random() * 0.02;
      const lateral = (Math.random() * 2 - 1) * (this.track.width / 2 - 2);
      const mesh = createConeMesh();
      const pos = this.track.getWorldPos(t, lateral);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.items.push({ t, lateral, mesh, hit: false, cooldown: 0 });
    }
  }

  // returns true if the given car collided with a fresh obstacle this frame
  checkCollision(car) {
    let collided = false;
    for (const ob of this.items) {
      if (ob.cooldown > 0) { ob.cooldown -= 1; continue; }
      const obProgress = ob.t * this.track.length;
      let diff = Math.abs(car.progress - obProgress);
      diff = Math.min(diff, this.track.length - diff);
      if (diff < 2.2 && Math.abs(car.lateral - ob.lateral) < 1.3) {
        car.applyPenalty(0.35);
        ob.cooldown = 120; // ~2s at 60fps before it can hit again
        collided = true;
      }
    }
    return collided;
  }
}
