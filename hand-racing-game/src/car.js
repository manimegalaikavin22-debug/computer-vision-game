// car.js
import * as THREE from 'three';

export function createCarMesh(bodyColor = 0xff3b30) {
  const group = new THREE.Group();

  const bodyGeo = new THREE.BoxGeometry(1.6, 0.5, 3.2);
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.4, roughness: 0.4 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.45;
  body.castShadow = true;
  group.add(body);

  const cabinGeo = new THREE.BoxGeometry(1.1, 0.4, 1.4);
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x222831, metalness: 0.2, roughness: 0.3 });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(0, 0.85, -0.1);
  cabin.castShadow = true;
  group.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const wheelPositions = [
    [0.85, 0.35, 1.05], [-0.85, 0.35, 1.05],
    [0.85, 0.35, -1.05], [-0.85, 0.35, -1.05],
  ];
  for (const [x, y, z] of wheelPositions) {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, y, z);
    wheel.castShadow = true;
    group.add(wheel);
  }

  // simple headlights (glow, brighter at higher levels not needed)
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xfff3b0, emissiveIntensity: 1 });
  const lightGeo = new THREE.BoxGeometry(0.25, 0.15, 0.05);
  [-0.55, 0.55].forEach((x) => {
    const l = new THREE.Mesh(lightGeo, lightMat);
    l.position.set(x, 0.5, 1.62);
    group.add(l);
  });

  return group;
}

export class Car {
  constructor(scene, track, { color = 0xff3b30, isPlayer = false } = {}) {
    this.track = track;
    this.isPlayer = isPlayer;
    this.mesh = createCarMesh(color);
    scene.add(this.mesh);

    this.progress = 0;      // meters traveled along the track (unwrapped)
    this.lateral = 0;       // offset from center, +right / -left
    this.speed = 0;         // m/s
    this.maxSpeed = 28;
    this.accel = 14;
    this.brakeDecel = 24;
    this.friction = 6;
    this.lapCount = 0;
    this._lastT = 0;

    this.nitroActive = false;
    this.nitroTimer = 0;
  }

  get t() { return (this.progress / this.track.length) % 1; }

  applyPenalty(speedMultiplier = 0.4) {
    this.speed *= speedMultiplier;
  }

  activateNitro(duration = 3) {
    this.nitroActive = true;
    this.nitroTimer = duration;
  }

  updatePhysics(dt, { steer = 0, throttle = 0, brake = false } = {}) {
    // Nitro handling
    let maxSpeed = this.maxSpeed;
    if (this.nitroActive) {
      maxSpeed *= 1.6;
      this.nitroTimer -= dt;
      if (this.nitroTimer <= 0) this.nitroActive = false;
    }

    if (brake) {
      this.speed -= this.brakeDecel * dt;
    } else if (throttle > 0.02) {
      this.speed += this.accel * throttle * dt;
    } else {
      this.speed -= this.friction * dt;
    }
    this.speed = Math.max(0, Math.min(maxSpeed, this.speed));

    // Steering effect scales with speed (feels realistic + stable at low speed)
    const steerStrength = 8 + (this.speed / this.maxSpeed) * 7;
    this.lateral += steer * steerStrength * dt;

    const half = this.track.width / 2 - 0.9;
    if (Math.abs(this.lateral) > half) {
      this.lateral = Math.sign(this.lateral) * half;
      this.speed *= 0.985; // scraping the barrier costs a little speed
    }

    this.progress += this.speed * dt;

    // lap detection
    const t = this.t;
    if (this._lastT > 0.9 && t < 0.1) this.lapCount++;
    this._lastT = t;

    this._syncMesh();
  }

  // For AI: move purely by target speed/lateral without hand input
  updateAI(dt, targetSpeed, targetLateral) {
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 1.5);
    this.lateral += (targetLateral - this.lateral) * Math.min(1, dt * 1.2);
    this.progress += this.speed * dt;

    const t = this.t;
    if (this._lastT > 0.9 && t < 0.1) this.lapCount++;
    this._lastT = t;

    this._syncMesh();
  }

  _syncMesh() {
    const t = this.t;
    const pos = this.track.getWorldPos(t, this.lateral);
    const ahead = this.track.getWorldPos(t + 0.002, this.lateral);
    this.mesh.position.copy(pos);
    this.mesh.lookAt(ahead.x, pos.y, ahead.z);
  }
}
