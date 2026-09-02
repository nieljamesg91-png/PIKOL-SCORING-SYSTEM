const scores = { a: 0, b: 0 };
const historyStorageKey = 'rally-score-history';
const sets = { a: 0, b: 0 };
let rallies = 0;
let servingTeam = 'a';
let selectedServer = 'a';
let matchOver = false;
let tiebreakEnabled = false;
let tiebreakStartingScores = { a: 0, b: 0 };
let serverSelectorVisible = false;
let courtNoticeTimer;
let courtNoticeDismissed = false;
let pointsToWin = 0;
let courtChangeThreshold = 0;

const scoreElements = {
  a: document.querySelector('#score-a'),
  b: document.querySelector('#score-b')
};

const introScreen = document.querySelector('#intro-screen');
const enterSystemButton = document.querySelector('#enter-system-button');
const pointsModal = document.querySelector('#points-modal');
const appShell = document.querySelector('.app-shell');
let introDismissTimer;

function dismissIntro() {
  if (introScreen.classList.contains('is-dismissed')) return;
  introScreen.classList.add('is-dismissed');
  introScreen.setAttribute('aria-hidden', 'true');
  pointsModal.hidden = false;
  clearTimeout(introDismissTimer);
}

function selectPointsSystem(points) {
  pointsToWin = points;
  if (points === 11) {
    courtChangeThreshold = 6;
  } else if (points === 15) {
    courtChangeThreshold = 8;
  } else if (points === 21) {
    courtChangeThreshold = 11;
  }
  courtNoticeDismissed = false;
  pointsModal.hidden = true;
  appShell.inert = false;
  render();
}

enterSystemButton.addEventListener('click', dismissIntro);
document.querySelector('#points-11-button').addEventListener('click', () => selectPointsSystem(11));
document.querySelector('#points-15-button').addEventListener('click', () => selectPointsSystem(15));
document.querySelector('#points-21-button').addEventListener('click', () => selectPointsSystem(21));
introDismissTimer = setTimeout(dismissIntro, 2000);

function render() {
  scoreElements.a.value = scores.a;
  scoreElements.a.textContent = scores.a;
  scoreElements.b.value = scores.b;
  scoreElements.b.textContent = scores.b;
  document.querySelector('#rally-count').textContent = rallies;
  document.querySelector('#sets-a').textContent = `${sets.a} ${sets.a === 1 ? 'set' : 'sets'}`;
  document.querySelector('#sets-b').textContent = `${sets.b} ${sets.b === 1 ? 'set' : 'sets'}`;
  const tiebreakAvailable = scores.a === pointsToWin - 1 && scores.b === pointsToWin - 1 && !tiebreakEnabled && !matchOver;
  const scoreRule = document.querySelector('.score-rule span:last-child');
  scoreRule.textContent = tiebreakEnabled ? 'Deuce: first to 2 points wins' : `First to ${pointsToWin} points wins`;
  document.querySelector('.server-selector').hidden = !serverSelectorVisible;
  document.querySelector('#tiebreak-option').hidden = !tiebreakAvailable;
  const courtNotice = document.querySelector('#court-notice');
  const showCourtNotice = scores.a === courtChangeThreshold || scores.b === courtChangeThreshold;
  if (!showCourtNotice) {
    courtNotice.hidden = true;
    clearTimeout(courtNoticeTimer);
  } else if (!courtNoticeDismissed) {
    courtNoticeDismissed = true;
    courtNotice.hidden = false;
    courtNotice.classList.add('court-notice--flash');
    document.querySelector('#court-notice span').textContent = `A team reached ${courtChangeThreshold} points.`;
    clearTimeout(courtNoticeTimer);
    courtNoticeTimer = setTimeout(() => {
      courtNotice.hidden = true;
      courtNotice.classList.remove('court-notice--flash');
    }, 3000);
  }

  const winnerNotice = document.querySelector('#winner-notice');
  winnerNotice.hidden = !matchOver;
  winnerNotice.classList.toggle('court-notice--flash', matchOver);
  document.querySelector('#winner-notice-text').textContent = `${getWinningTeam()} wins the game.`;

  document.querySelectorAll('[data-serve]').forEach((badge) => {
    const isServing = badge.dataset.serve === servingTeam;
    badge.classList.toggle('serve-badge--inactive', !isServing);
    badge.innerHTML = `<span class="serve-icon">●</span> ${isServing ? 'Serving' : 'Receiving'}`;
  });

  document.querySelectorAll('[data-server]').forEach((button) => {
    const isSelected = button.dataset.server === selectedServer;
    button.classList.toggle('server-button--active', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });

  const status = document.querySelector('#match-status');
  status.textContent = matchOver ? `${getWinningTeam()} wins the game` : 'Match in progress';
}

function getWinningTeam() {
  return scores.a > scores.b ? document.querySelector('#team-a-name').value : document.querySelector('#team-b-name').value;
}

function getTotalScore(team) {
  return tiebreakStartingScores[team] + scores[team];
}

function saveGameRecord() {
  const record = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    completedAt: new Date().toISOString(),
    teams: {
      a: { name: document.querySelector('#team-a-name').value, score: getTotalScore('a'), sets: sets.a },
      b: { name: document.querySelector('#team-b-name').value, score: getTotalScore('b'), sets: sets.b }
    },
    rallies,
    tiebreakEnabled,
    winner: getWinningTeam()
  };
  const savedRecords = JSON.parse(localStorage.getItem(historyStorageKey) || '[]');
  localStorage.setItem(historyStorageKey, JSON.stringify([record, ...savedRecords]));
  const file = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  link.href = downloadUrl;
  link.download = `rally-score-${date}.json`;
  link.click();
  URL.revokeObjectURL(downloadUrl);
}

function checkForWinner() {
  const leader = scores.a > scores.b ? 'a' : 'b';

  const normalGameWon = !tiebreakEnabled && Math.max(scores.a, scores.b) >= pointsToWin;
  const tiebreakWon = tiebreakEnabled && Math.max(scores.a, scores.b) >= 2;
  if (normalGameWon || tiebreakWon) {
    matchOver = true;
    sets[leader] = Math.min(2, sets[leader] + 1);
  }
}

function updateScore(team, amount) {
  if (matchOver && amount > 0) return;
  serverSelectorVisible = true;
  scores[team] = Math.max(0, scores[team] + amount);
  if (amount > 0) {
    rallies += 1;
    servingTeam = team;
    if (tiebreakEnabled && scores.a === 1 && scores.b === 1) {
      scores.a = 0;
      scores.b = 0;
    }
  }
  matchOver = false;
  checkForWinner();
  render();
}

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    const amount = button.dataset.action === 'increment' ? 1 : -1;
    updateScore(button.dataset.team, amount);
  });
});

document.querySelectorAll('[data-server]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedServer = button.dataset.server;
    render();
  });
});

document.querySelector('#tiebreak-button').addEventListener('click', () => {
  tiebreakStartingScores = { a: scores.a, b: scores.b };
  scores.a = 0;
  scores.b = 0;
  tiebreakEnabled = true;
  render();
});

document.querySelector('#save-record-button').addEventListener('click', saveGameRecord);

document.querySelector('#reset-button').addEventListener('click', () => {
  scores.a = 0;
  scores.b = 0;
  sets.a = 0;
  sets.b = 0;
  rallies = 0;
  servingTeam = 'a';
  selectedServer = 'a';
  matchOver = false;
  tiebreakEnabled = false;
  tiebreakStartingScores = { a: 0, b: 0 };
  serverSelectorVisible = false;
  courtNoticeDismissed = false;
  render();
});

document.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'r') document.querySelector('#reset-button').click();
  if (event.key === 'ArrowUp') updateScore(servingTeam, 1);
  if (event.key === 'ArrowDown') updateScore(servingTeam, -1);
});

render();
