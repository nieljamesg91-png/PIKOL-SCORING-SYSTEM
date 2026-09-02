const historyStorageKey = 'rally-score-history';
const historyList = document.querySelector('#history-list');
const historySummary = document.querySelector('#history-summary');

function getSavedRecords() {
  try {
    return JSON.parse(localStorage.getItem(historyStorageKey) || '[]');
  } catch {
    return [];
  }
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(dateString));
}

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderHistory() {
  const records = getSavedRecords();
  historyList.replaceChildren();
  historySummary.textContent = `${records.length} saved ${records.length === 1 ? 'game' : 'games'}`;

  if (records.length === 0) {
    historyList.append(createTextElement('p', 'history-empty', 'No saved games yet. Finish a match and save its record to see it here.'));
    return;
  }

  records.forEach((record) => {
    const entry = document.createElement('article');
    entry.className = 'history-entry';

    const main = document.createElement('div');
    main.className = 'history-entry__main';
    const teams = document.createElement('div');
    teams.className = 'history-entry__teams';
    teams.append(
      createTextElement('strong', '', record.teams.a.name),
      createTextElement('span', '', 'vs'),
      createTextElement('strong', '', record.teams.b.name)
    );
    const meta = document.createElement('div');
    meta.className = 'history-entry__meta';
    meta.append(
      createTextElement('span', '', record.matchId),
      createTextElement('span', '', formatDate(record.completedAt)),
      createTextElement('span', '', `${record.rallies} rallies`)
    );
    main.append(teams, meta);

    const actions = document.createElement('div');
    actions.className = 'history-entry__actions';
    const score = createTextElement('div', 'history-entry__score', `${record.teams.a.score} - ${record.teams.b.score}`);
    score.append(createTextElement('span', '', 'FINAL'));
    const winner = createTextElement('span', 'history-entry__winner', `${record.winner} won`);
    const deleteButton = createTextElement('button', 'delete-history-button', 'Delete');
    deleteButton.type = 'button';
    deleteButton.setAttribute('aria-label', `Delete game between ${record.teams.a.name} and ${record.teams.b.name}`);
    deleteButton.addEventListener('click', () => deleteRecord(record.id));
    actions.append(score, winner, deleteButton);

    entry.append(main, actions);
    historyList.append(entry);
  });
}

function deleteRecord(recordId) {
  const records = getSavedRecords().filter((record) => record.id !== recordId);
  localStorage.setItem(historyStorageKey, JSON.stringify(records));
  renderHistory();
}

renderHistory();
