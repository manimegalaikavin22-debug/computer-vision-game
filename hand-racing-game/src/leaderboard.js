// leaderboard.js
const KEY = 'handRacingLeaderboard';

export function getLeaderboard() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

export function saveScore(name, score) {
  const list = getLeaderboard();
  list.push({ name: name || 'Player', score, date: new Date().toLocaleDateString() });
  list.sort((a, b) => b.score - a.score);
  const top10 = list.slice(0, 10);
  localStorage.setItem(KEY, JSON.stringify(top10));
  return top10;
}

export function renderLeaderboard(listEl) {
  const list = getLeaderboard();
  listEl.innerHTML = '';
  if (list.length === 0) {
    listEl.innerHTML = '<li>No scores yet — be the first!</li>';
    return;
  }
  for (const entry of list) {
    const li = document.createElement('li');
    li.textContent = `${entry.name} — ${entry.score} pts (${entry.date})`;
    listEl.appendChild(li);
  }
}
