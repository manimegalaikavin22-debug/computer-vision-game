// aiOpponents.js
import { Car } from './car.js';

const AI_COLORS = [0x2196f3, 0xffeb3b, 0x9c27b0, 0x00bcd4, 0xff9800];

export class AIOpponents {
  constructor(scene, track, count, baseSpeed) {
    this.track = track;
    this.cars = [];
    for (let i = 0; i < count; i++) {
      const car = new Car(scene, track, { color: AI_COLORS[i % AI_COLORS.length] });
      car.progress = (i + 1) * 8; // stagger starting positions
      car.baseSpeed = baseSpeed + (Math.random() * 4 - 2);
      car.wanderSeed = Math.random() * Math.PI * 2;
      car.wanderSpeed = 0.6 + Math.random() * 0.6;
      this.cars.push(car);
    }
  }

  setDifficulty(baseSpeed) {
    for (const car of this.cars) {
      car.baseSpeed = baseSpeed + (Math.random() * 4 - 2);
    }
  }

  update(dt, playerProgress, obstacles) {
    for (const car of this.cars) {
      // gentle lane wander so cars don't drive in a perfectly straight line
      car.wanderSeed += dt * car.wanderSpeed;
      let targetLateral = Math.sin(car.wanderSeed) * (car.track.width / 2 - 2.5);

      // simple obstacle avoidance: if an obstacle is close ahead in the same lane, dodge
      if (obstacles) {
        for (const ob of obstacles.items) {
          if (ob.hit) continue;
          const obProgress = ob.t * car.track.length;
          let diff = obProgress - car.progress;
          if (diff < 0) diff += car.track.length;
          if (diff < 12 && Math.abs(ob.lateral - targetLateral) < 3) {
            targetLateral += ob.lateral > 0 ? -4 : 4;
          }
        }
      }

      // mild rubber-banding vs player so the race stays competitive
      let diff = playerProgress - car.progress;
      if (diff > car.track.length / 2) diff -= car.track.length;
      if (diff < -car.track.length / 2) diff += car.track.length;
      const rubberBand = Math.max(-4, Math.min(4, diff * 0.03));

      const targetSpeed = Math.max(6, car.baseSpeed + rubberBand);
      car.updateAI(dt, targetSpeed, targetLateral);
    }
  }
}
