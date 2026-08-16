// track.js
import * as THREE from 'three';

export class Track {
  constructor(scene, { width = 18, pointScale = 1 } = {}) {
    this.width = width;

    // Control points for a closed oval-ish track (figure-eight-lite for interest)
    const pts = [
      [0, 0, -90], [55, 0, -70], [80, 0, -20], [55, 0, 40],
      [10, 0, 70], [-40, 0, 55], [-85, 0, 0], [-40, 0, -55],
    ].map(([x, y, z]) => new THREE.Vector3(x * pointScale, y, z * pointScale));

    this.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    this.length = this.curve.getLength();

    this._buildRoadMesh(scene);
    this._buildScenery(scene);
  }

  // t: 0..1 fraction along track
  getPoint(t) { return this.curve.getPointAt(((t % 1) + 1) % 1); }
  getTangent(t) { return this.curve.getTangentAt(((t % 1) + 1) % 1); }
  getRight(t) {
    const tangent = this.getTangent(t);
    return new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
  }
  // world position offset laterally from track center at param t
  getWorldPos(t, lateral) {
    const p = this.getPoint(t);
    const r = this.getRight(t);
    return p.clone().addScaledVector(r, lateral).add(new THREE.Vector3(0, 0.02, 0));
  }

  _buildRoadMesh(scene) {
    const divisions = 400;
    const positions = [];
    const uvs = [];
    const indices = [];
    const half = this.width / 2;

    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions;
      const center = this.curve.getPointAt(t % 1 === 0 && i === divisions ? 0 : t);
      const tangent = this.curve.getTangentAt(t % 1 === 0 && i === divisions ? 0 : t);
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

      const left = center.clone().addScaledVector(right, -half);
      const rightP = center.clone().addScaledVector(right, half);

      positions.push(left.x, 0, left.z, rightP.x, 0, rightP.z);
      uvs.push(0, i * 0.2, 1, i * 0.2);

      if (i < divisions) {
        const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const tex = makeAsphaltTexture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.0 });
    const road = new THREE.Mesh(geo, mat);
    road.receiveShadow = true;
    scene.add(road);
    this.roadMesh = road;

    // Ground plane beneath everything
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 600),
      new THREE.MeshStandardMaterial({ color: 0x1c5c2e, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    // simple edge barriers (visual guide, thin strips)
    this._buildEdgeLine(scene, half, 0xff3355);
    this._buildEdgeLine(scene, -half, 0xffffff);
  }

  _buildEdgeLine(scene, offset, color) {
    const pts = [];
    const divisions = 300;
    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions;
      pts.push(this.getWorldPos(t, offset));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
    scene.add(line);
  }

  _buildScenery(scene) {
    // simple trees scattered outside the track for a sense of speed
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.3, 2, 6);
    const leafGeo = new THREE.ConeGeometry(1.6, 3, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b3a21 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32 });

    const group = new THREE.Group();
    for (let i = 0; i < 120; i++) {
      const t = Math.random();
      const side = Math.random() < 0.5 ? -1 : 1;
      const offset = (this.width / 2 + 6 + Math.random() * 20) * side;
      const pos = this.getWorldPos(t, offset);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(pos.x, 1, pos.z);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(pos.x, 3, pos.z);
      trunk.castShadow = leaf.castShadow = true;
      group.add(trunk, leaf);
    }
    scene.add(group);
  }
}

function makeAsphaltTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3a3d42';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  // center dashed line
  ctx.strokeStyle = 'rgba(255,220,80,0.8)';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.repeat.set(1, 40);
  return tex;
}
