# 🏎️ Hand-Controlled Racing Game

Steer with your hands via webcam (MediaPipe Hands), race against AI opponents,
dodge obstacles, collect coins and nitro, and climb the local leaderboard —
all rendered in Three.js.

## Controls (simple & comfortable — one relaxed hand is enough)

| Action     | Gesture                                                        |
|------------|------------------------------------------------------------------|
| Steer      | Move your hand left/right in front of the camera                 |
| Accelerate | Automatic — the car cruises forward by itself; lift your hand slightly for a speed boost |
| Brake      | Close your hand into a fist                                       |

No need to hold your arm up or use two hands — the controls were simplified
specifically so you can play sitting comfortably, hand resting at chest
height. Two hands still work fine if you prefer (the game just reads
whichever hand it tracks first), and closing either hand brakes.

## Project structure

```
hand-racing-game/
├── index.html          # entry HTML, loads MediaPipe + Three.js (via CDN)
├── README.md
└── src/
    ├── style.css        # HUD / menus styling
    ├── main.js          # wires UI, hand tracker, and game manager together
    ├── handTracker.js   # MediaPipe Hands wrapper -> {steer, throttle, brake}
    ├── track.js         # spline race track + road mesh + scenery
    ├── car.js            # car mesh + physics (player & AI share this)
    ├── aiOpponents.js    # AI car behavior (wander, avoidance, rubber-banding)
    ├── obstacles.js      # cones on track, collision penalty
    ├── collectibles.js   # coins (score) + nitro pickups (speed boost)
    ├── levels.js         # difficulty progression config
    ├── minimap.js        # live top-down minimap (track + all cars + pickups)
    └── leaderboard.js    # localStorage-based top-10 leaderboard
```

No build step is required — everything runs as native ES modules loaded
directly by the browser, with Three.js and MediaPipe pulled from a CDN via
an import map. You just need a local static server (the browser blocks
camera access on `file://` URLs).

## Run it

You need **Node.js** installed (for `npx`), or Python 3 as an alternative.
Camera access requires `localhost` or HTTPS — a plain double-clicked HTML
file will NOT work.

### Option A — Node (recommended)

```bash
cd hand-racing-game
npx serve .
```

Then open the printed URL, typically:

```
http://localhost:3000
```

### Option B — Python

```bash
cd hand-racing-game
python3 -m http.server 8080
```

Open:

```
http://localhost:8080
```

### Option C — VS Code

Install the "Live Server" extension, right-click `index.html`, choose
**Open with Live Server**.

## Using it

1. Open the page, click **Start Camera & Race**, and allow camera permission.
2. Hold both hands up in front of the webcam like you're gripping a
   steering wheel, roughly shoulder-width apart.
3. Tilt your hands left/right to steer, raise them to accelerate, make a
   fist to brake.
4. Collect 🟡 coins for points, 🔵 nitro canisters for a speed boost, and
   avoid the orange cones. Finish the required laps to advance to the next,
   harder level. There are 4 levels total.
5. After the final level (or if you'd like, you can extend the code to add
   a "crash out" fail state), enter your name to save your score to the
   local leaderboard (stored per-browser via `localStorage`).

## Minimap

A live top-down minimap sits in the bottom-right corner showing the track
outline, your position (red, outlined), AI opponents (their car color),
and remaining coins/nitro pickups as small dots — so you always know what's
coming up and where your rivals are.

## Real-time steering wheel

A small wheel icon at the bottom-center of the screen rotates live as you
move your hand, so you get instant visual feedback on exactly how much
steering input you're giving — it mirrors your hand position with almost
no delay (the steering response itself was also tuned to be snappier than
throttle/braking, since quick correction is what makes driving feel alive).

## Two camera views

Click the **🎥 View** button (top-right) any time during the race to toggle
between:

- **Outside (chase) view** — pulled back and slightly above, following
  behind your car. Easiest for judging track position and opponents.
- **In-Car (cockpit) view** — eye-level, positioned in the driver's seat,
  looking straight down the track. More immersive and a bigger challenge
  since you see less of what's around you.

Your car model is hidden in cockpit view (since the camera sits where the
driver would be) and reappears in outside view.

## Tuning / extending

- **Track shape**: edit the `pts` array in `src/track.js`.
- **Difficulty curve**: edit `LEVELS` in `src/levels.js` (AI count/speed,
  obstacle/coin/nitro counts, laps required).
- **Car feel**: `maxSpeed`, `accel`, `brakeDecel`, `friction`, and the
  steering-strength formula are in `src/car.js`.
- **Hand mapping**: `CRUISE_THROTTLE`, `BOOST_THROTTLE`, `STEER_DEADZONE`,
  and the fist-detection threshold live in `src/handTracker.js` — tweak if
  the cruise speed feels too fast/slow or the fist brake mis-triggers for
  your webcam distance/lighting.
- **More opponents / a minimap / drift mechanics** can be added as new
  modules following the same pattern as `aiOpponents.js`.

## Notes

- Everything (hand tracking model, Three.js) is fetched from public CDNs
  (`jsdelivr`) at runtime — you need an internet connection the first time
  each asset is cached by the browser.
- The small camera preview (top-right) shows live hand-landmark tracking
  so you can see what the game sees — useful for repositioning yourself.
- Leaderboard data is local to your browser (not a shared/online leaderboard).
