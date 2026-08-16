// levels.js
// Defines difficulty progression. Each level increases AI speed & hazard density.

export const LEVELS = [
  { id: 1, lapsRequired: 2, aiCount: 3, aiSpeed: 14, obstacles: 8,  coins: 16, nitros: 3, label: 'Rookie Circuit' },
  { id: 2, lapsRequired: 2, aiCount: 4, aiSpeed: 17, obstacles: 12, coins: 18, nitros: 3, label: 'Pro Circuit' },
  { id: 3, lapsRequired: 3, aiCount: 5, aiSpeed: 20, obstacles: 16, coins: 20, nitros: 4, label: 'Expert Circuit' },
  { id: 4, lapsRequired: 3, aiCount: 6, aiSpeed: 23, obstacles: 20, coins: 22, nitros: 4, label: 'Champion Circuit' },
];

export function getLevel(index) {
  return LEVELS[Math.min(index, LEVELS.length - 1)];
}
