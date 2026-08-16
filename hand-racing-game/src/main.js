// main.js
import { HandTracker } from './handTracker.js';
import { GameManager } from './gameManager.js';
import { getLeaderboard, saveScore, renderLeaderboard } from './leaderboard.js';

const canvas = document.getElementById('game-canvas');
const videoEl = document.getElementById('input-video');
const overlayEl = document.getElementById('hand-overlay');
const minimapCanvas = document.getElementById('minimap-canvas');
const wheelEl = document.getElementById('wheel-svg');
const viewToggleBtn = document.getElementById('view-toggle-btn');

const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const calibStatus = document.getElementById('calib-status');

const gameoverScreen = document.getElementById('gameover-screen');
const gameoverScore = document.getElementById('gameover-score');
const playerNameInput = document.getElementById('player-name');
const saveScoreBtn = document.getElementById('save-score-btn');
const restartBtn = document.getElementById('restart-btn');
const leaderboardList = document.getElementById('leaderboard-list');

const hud = {
  speedEl: document.getElementById('hud-speed'),
  levelEl: document.getElementById('hud-level'),
  lapEl: document.getElementById('hud-lap'),
  lapTotalEl: document.getElementById('hud-lap-total'),
  scoreEl: document.getElementById('hud-score'),
  nitroFillEl: document.getElementById('nitro-fill'),
};

let handTracker = null;
let game = null;

async function initHandTracking() {
  handTracker = new HandTracker({
    videoEl,
    overlayEl,
    onStatus: (msg) => { calibStatus.textContent = msg; },
  });
  await handTracker.start();
}

function startGame() {
  startScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');

  if (!game) {
    game = new GameManager({
      canvas,
      hud,
      minimapCanvas,
      wheelEl,
      viewToggleBtn,
      onGameOver: (score) => showGameOver(score),
    });
  } else {
    game.reset();
  }
  game.start(handTracker);
}

function showGameOver(score) {
  gameoverScreen.classList.remove('hidden');
  gameoverScore.textContent = `Final Score: ${score}`;
  renderLeaderboard(leaderboardList);
}

startBtn.addEventListener('click', async () => {
  startBtn.disabled = true;
  calibStatus.textContent = 'Requesting camera access...';
  try {
    await initHandTracking();
    startGame();
  } catch (err) {
    console.error(err);
    calibStatus.textContent = 'Camera access failed. Please allow camera permissions and reload.';
    startBtn.disabled = false;
  }
});

saveScoreBtn.addEventListener('click', () => {
  const name = playerNameInput.value.trim() || 'Player';
  saveScore(name, parseInt(gameoverScore.textContent.replace(/\D/g, ''), 10) || 0);
  renderLeaderboard(leaderboardList);
  playerNameInput.value = '';
});

restartBtn.addEventListener('click', () => {
  gameoverScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
});

// show leaderboard preview even before first game
renderLeaderboard(leaderboardList);
