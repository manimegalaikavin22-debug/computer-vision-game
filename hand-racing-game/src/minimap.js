// minimap.js
// Draws a simple top-down minimap on a 2D canvas: track outline, player,
// AI opponents, coins, and nitro pickups. Cheap to update every frame since
// it's plain canvas drawing, not a second Three.js scene.

export class Minimap {
  constructor(canvasEl, track) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.setTrack(track);
  }

  setTrack(track) {
    this.track = track;

    // Sample the track curve once into 2D points, and compute bounds so we
    // can scale/fit the whole track inside the minimap canvas with padding.
    const samples = 200;
    this.points = [];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i <= samples; i++) {
      const p = track.getPoint(i / samples);
      this.points.push(p);
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    this.bounds = { minX, maxX, minZ, maxZ };
  }

  _project(x, z) {
    const { minX, maxX, minZ, maxZ } = this.bounds;
    const pad = 14;
    const w = this.canvas.width - pad * 2;
    const h = this.canvas.height - pad * 2;
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    const scale = Math.min(w / spanX, h / spanZ);
    const offX = (w - spanX * scale) / 2;
    const offZ = (h - spanZ * scale) / 2;
    return {
      x: pad + offX + (x - minX) * scale,
      y: pad + offZ + (z - minZ) * scale,
    };
  }

  update({ player, aiCars = [], coins = [], nitros = [] }) {
    const ctx = this.ctx;
    const { width, height } = this.canvas;
    ctx.clearRect(0, 0, width, height);

    // panel background
    ctx.fillStyle = 'rgba(10,14,23,0.55)';
    ctx.fillRect(0, 0, width, height);

    // track outline
    ctx.beginPath();
    this.points.forEach((p, i) => {
      const { x, y } = this._project(p.x, p.z);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#2b2f38';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // coins (small, faint if far in number)
    ctx.fillStyle = '#ffd700';
    for (const c of coins) {
      if (c.collected) continue;
      const wp = this.track.getWorldPos(c.t, c.lateral);
      const { x, y } = this._project(wp.x, wp.z);
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // nitro pickups
    ctx.fillStyle = '#00e5ff';
    for (const n of nitros) {
      if (n.collected) continue;
      const wp = this.track.getWorldPos(n.t, n.lateral);
      const { x, y } = this._project(wp.x, wp.z);
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // AI cars
    for (const car of aiCars) {
      const wp = this.track.getWorldPos(car.t, car.lateral);
      const { x, y } = this._project(wp.x, wp.z);
      ctx.fillStyle = '#' + car.mesh.children[0].material.color.getHexString();
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // player (drawn last, on top, larger)
    if (player) {
      const wp = this.track.getWorldPos(player.t, player.lateral);
      const { x, y } = this._project(wp.x, wp.z);
      ctx.fillStyle = '#ff3b30';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
