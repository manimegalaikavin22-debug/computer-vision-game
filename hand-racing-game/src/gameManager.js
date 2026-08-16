// gameManager.js
import * as THREE from 'three';
import { Track } from './track.js';
import { Car } from './car.js';
import { AIOpponents } from './aiOpponents.js';
import { Obstacles } from './obstacles.js';
import { Collectibles } from './collectibles.js';
import { getLevel, LEVELS } from './levels.js';
import { Minimap } from './minimap.js';

export class GameManager {
  constructor({ canvas, hud, minimapCanvas, wheelEl, viewToggleBtn, onGameOver }) {
    this.canvas = canvas;
    this.hud = hud;
    this.minimapCanvas = minimapCanvas;
    this.wheelEl = wheelEl;
    this.onGameOver = onGameOver;

    this.viewMode = 'chase'; // 'chase' (outside car) or 'cockpit' (in car)
    if (viewToggleBtn) {
      viewToggleBtn.addEventListener('click', () => {
        this.viewMode = this.viewMode === 'chase' ? 'cockpit' : 'chase';
        viewToggleBtn.textContent = this.viewMode === 'chase' ? '🎥 View: Outside' : '🎥 View: In-Car';
        if (this.player) this.player.mesh.visible = this.viewMode === 'chase';
      });
    }

    this.levelIndex = 0;
    this.score = 0;
    this.running = false;

    this._initScene();
    this._loadLevel(this.levelIndex);

    window.addEventListener('resize', () => this._onResize());
    this.clock = new THREE.Clock();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fd3ff);
    this.scene.fog = new THREE.Fog(0x8fd3ff, 60, 220);

    this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 500);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    const hemi = new THREE.HemisphereLight(0xffffff, 0x33361f, 0.9);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.1);
    sun.position.set(60, 100, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -120; sun.shadow.camera.right = 120;
    sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120;
    this.scene.add(sun);
  }

  _loadLevel(index) {
    const level = getLevel(index);
    this.currentLevel = level;

    // clear previous level objects
    if (this.track) {
      this.scene.remove(this.track.roadMesh);
    }
    // simplest robust approach: rebuild scene lighting stays, but remove all meshes except lights
    this._clearDynamicObjects();

    this.track = new Track(this.scene, { width: 18 });
    this.player = new Car(this.scene, this.track, { color: 0xff3b30, isPlayer: true });
    this.player.mesh.visible = this.viewMode === 'chase';
    this.ai = new AIOpponents(this.scene, this.track, level.aiCount, level.aiSpeed);
    this.obstacles = new Obstacles(this.scene, this.track);
    this.obstacles.generate(level.obstacles);
    this.collectibles = new Collectibles(this.scene, this.track);
    this.collectibles.generate(level.coins, level.nitros);

    if (this.minimapCanvas) {
      if (!this.minimap) this.minimap = new Minimap(this.minimapCanvas, this.track);
      else this.minimap.setTrack(this.track);
    }

    this.hud.levelEl.textContent = level.id;
    this.hud.lapTotalEl.textContent = level.lapsRequired;
    this.hud.lapEl.textContent = 1;
  }

  _clearDynamicObjects() {
    // remove everything from scene except lights
    const keep = [];
    this.scene.traverse((obj) => {
      if (obj.isLight) keep.push(obj);
    });
    while (this.scene.children.length) {
      this.scene.remove(this.scene.children[0]);
    }
    for (const l of keep) this.scene.add(l);
  }

  start(handState) {
    this.handState = handState;
    this.running = true;
    this.clock.start();
    this._loop();
  }

  reset() {
    this.levelIndex = 0;
    this.score = 0;
    this._loadLevel(this.levelIndex);
  }

  stop() {
    this.running = false;
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  _loop() {
    if (!this.running) return;
    requestAnimationFrame(() => this._loop());

    const dt = Math.min(this.clock.getDelta(), 0.05);

    // --- player physics from hand controls ---
    this.player.updatePhysics(dt, this.handState.state);

    // --- AI ---
    this.ai.update(dt, this.player.progress, this.obstacles);

    // --- collectibles animation + collision ---
    this.collectibles.update(dt);
    const { coinsGained, nitroGained } = this.collectibles.checkCollision(this.player);
    if (coinsGained) this.score += coinsGained * 50;
    if (nitroGained) this.player.activateNitro(3.5);

    // --- obstacles ---
    this.obstacles.checkCollision(this.player);

    // --- camera follow ---
    this._updateCamera();

    // --- live steering wheel indicator ---
    this._updateWheelIndicator();

    // --- HUD ---
    this._updateHUD();

    // --- minimap ---
    if (this.minimap) {
      this.minimap.update({
        player: this.player,
        aiCars: this.ai.cars,
        coins: this.collectibles.coins,
        nitros: this.collectibles.nitros,
      });
    }

    // --- lap / level progression ---
    if (this.player.lapCount >= this.currentLevel.lapsRequired) {
      this._advanceLevel();
    }

    this.renderer.render(this.scene, this.camera);
  }

  _updateCamera() {
    const t = this.player.t;
    if (this.viewMode === 'cockpit') {
      // In-car view: eye-level, positioned at the driver's seat, looking
      // straight down the track ahead. Snappier follow (less lag) since
      // it's meant to feel like you're physically inside the car.
      const driverPos = this.track.getWorldPos(t, this.player.lateral);
      const tangent = this.track.getTangent(t);
      const camPos = driverPos.clone();
      camPos.y += 1.15;
      camPos.addScaledVector(tangent, 0.25);
      this.camera.position.lerp(camPos, 0.55);

      const ahead = this.track.getWorldPos(t + 0.02, this.player.lateral);
      const lookAt = ahead.clone();
      lookAt.y += 0.85;
      this.camera.lookAt(lookAt);
    } else {
      // Outside / chase view: pulled back and slightly above, following behind the car
      const behind = this.track.getWorldPos(t - 0.012, this.player.lateral);
      const ahead = this.track.getWorldPos(t + 0.02, this.player.lateral);
      const camPos = behind.clone();
      camPos.y += 3.2;
      this.camera.position.lerp(camPos, 0.15);
      const lookAt = ahead.clone();
      lookAt.y += 0.6;
      this.camera.lookAt(lookAt);
    }
  }

  _updateWheelIndicator() {
    if (!this.wheelEl) return;
    const steer = this.handState?.state?.steer || 0;
    const deg = steer * 90; // full lock = 90 degrees of visual rotation
    this.wheelEl.style.transform = `rotate(${deg}deg)`;
  }

  _updateHUD() {
    this.hud.speedEl.textContent = Math.round(this.player.speed * 3.6); // m/s -> km/h-ish
    this.hud.scoreEl.textContent = this.score;
    this.hud.lapEl.textContent = Math.min(this.player.lapCount + 1, this.currentLevel.lapsRequired);
    const nitroPct = this.player.nitroActive ? Math.max(0, (this.player.nitroTimer / 3.5) * 100) : 0;
    this.hud.nitroFillEl.style.width = nitroPct + '%';
  }

  _advanceLevel() {
    this.score += 500; // level clear bonus
    if (this.levelIndex < LEVELS.length - 1) {
      this.levelIndex++;
      this._loadLevel(this.levelIndex);
    } else {
      this.stop();
      this.onGameOver(this.score);
    }
  }
}
