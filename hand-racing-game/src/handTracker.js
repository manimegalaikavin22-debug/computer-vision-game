// handTracker.js
// Wraps MediaPipe Hands + Camera. Designed to be COMFORTABLE for long play:
// only one hand is needed, and you don't have to hold your arm up high.
//
//   steer:    -1 (full left) .. 1 (full right)  -> from hand's LEFT/RIGHT position
//   throttle:  0 .. 1                            -> auto-cruises; raising your
//                                                    hand slightly gives a speed boost
//   brake:     true/false                        -> true if a hand is a closed fist

const FINGER_TIPS = [4, 8, 12, 16, 20];
const FINGER_PIPS = [3, 6, 10, 14, 18];

export class HandTracker {
  constructor({ videoEl, overlayEl, onStatus }) {
    this.videoEl = videoEl;
    this.overlayEl = overlayEl;
    this.ctx = overlayEl.getContext('2d');
    this.onStatus = onStatus || (() => {});

    // Comfortable defaults: hand can stay low/relaxed and still drive.
    this.CRUISE_THROTTLE = 0.72;   // base speed with no extra effort
    this.BOOST_THROTTLE = 1.0;     // raising the hand a bit reaches full speed
    this.STEER_DEADZONE = 0.06;    // small dead-zone around center so it doesn't drift

    this.state = { steer: 0, throttle: this.CRUISE_THROTTLE, brake: false, handsVisible: false };

    this._smoothSteer = 0;
    this._smoothThrottle = this.CRUISE_THROTTLE;
  }

  async start() {
    const hands = new window.Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });
    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.6,
    });
    hands.onResults((results) => this._onResults(results));
    this.hands = hands;

    this.camera = new window.Camera(this.videoEl, {
      onFrame: async () => {
        await hands.send({ image: this.videoEl });
      },
      width: 640,
      height: 480,
    });

    await this.camera.start();
    this.onStatus('Camera ready — show one hand, relaxed in front of you ✋');
  }

  _isFist(landmarks) {
    const wrist = landmarks[0];
    let curled = 0;
    for (let i = 1; i < FINGER_TIPS.length; i++) { // skip thumb - less reliable
      const tip = landmarks[FINGER_TIPS[i]];
      const pip = landmarks[FINGER_PIPS[i]];
      const dTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
      const dPip = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);
      if (dTip < dPip) curled++;
    }
    return curled >= 3;
  }

  _onResults(results) {
    const ctx = this.ctx;
    const w = this.overlayEl.width, h = this.overlayEl.height;
    ctx.clearRect(0, 0, w, h);

    const landmarksList = results.multiHandLandmarks || [];

    if (landmarksList.length === 0) {
      this.state.handsVisible = false;
      // ease back to a gentle cruise + centered steering when hand is lost
      this._smoothThrottle += (this.CRUISE_THROTTLE - this._smoothThrottle) * 0.08;
      this._smoothSteer *= 0.92;
      this.state.steer = this._smoothSteer;
      this.state.throttle = this._smoothThrottle;
      this.state.brake = false;
      return;
    }

    this.state.handsVisible = true;

    for (const lm of landmarksList) {
      if (window.drawConnectors && window.HAND_CONNECTIONS) {
        window.drawConnectors(ctx, lm, window.HAND_CONNECTIONS, { color: '#7fd8ff', lineWidth: 2 });
      }
      if (window.drawLandmarks) {
        window.drawLandmarks(ctx, lm, { color: '#ffcc33', radius: 2 });
      }
    }

    // Use whichever hand is most confidently tracked (the first one MediaPipe reports)
    const primary = landmarksList[0];
    const palm = primary[9]; // middle-finger MCP, a stable "center of palm" point

    // STEERING: simple left/right hand position across the frame.
    // x is mirrored (selfie view), 0 = left edge, 1 = right edge, 0.5 = center.
    let steerRaw = (palm.x - 0.5) * 2.2; // slightly amplified for an easy, comfortable range
    if (Math.abs(steerRaw) < this.STEER_DEADZONE) steerRaw = 0;
    const steer = clamp(steerRaw, -1, 1);

    // THROTTLE: cruises automatically; lifting the hand a bit above resting height
    // nudges it up to full speed. No need to raise your whole arm.
    // palm.y: 0 = top of frame, 1 = bottom. Resting height ~0.6, raised ~0.35.
    const liftBoost = clamp(mapRange(palm.y, 0.62, 0.35, 0, 1), 0, 1);
    const throttle = this.CRUISE_THROTTLE + liftBoost * (this.BOOST_THROTTLE - this.CRUISE_THROTTLE);

    // BRAKE: close either visible hand into a fist. Simple, reliable, one gesture.
    const brake = landmarksList.some((lm) => this._isFist(lm));

    // Smooth everything for a comfortable feel, but keep steering snappy/live
    // (higher factor = less lag = the car reacts almost instantly to your hand)
    this._smoothSteer += (steer - this._smoothSteer) * 0.55;
    this._smoothThrottle += ((brake ? 0 : throttle) - this._smoothThrottle) * 0.2;

    this.state.steer = this._smoothSteer;
    this.state.throttle = this._smoothThrottle;
    this.state.brake = brake;
  }
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function mapRange(v, inMin, inMax, outMin, outMax) {
  const t = (v - inMin) / (inMax - inMin);
  return outMin + clamp(t, 0, 1) * (outMax - outMin);
}
