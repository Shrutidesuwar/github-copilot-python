const SIZE = 9;
const THEME_STORAGE_KEY = 'sudokuTheme';
let puzzle = [];
let elapsedSeconds = 0;
let timerId = null;
let hintsUsed = 0;
let currentDifficulty = 'easy';
let completed = false;
let gameRequestId = 0;
let gameVersion = 0;

function isValidBoardData(board) {
  return Array.isArray(board) &&
    board.length === SIZE &&
    board.every((row) =>
      Array.isArray(row) &&
      row.length === SIZE &&
      row.every((value) => Number.isInteger(value) && value >= 0 && value <= SIZE)
    );
}

function isValidCoordinates(cells) {
  return Array.isArray(cells) && cells.every((cell) =>
    Array.isArray(cell) &&
    cell.length === 2 &&
    Number.isInteger(cell[0]) &&
    Number.isInteger(cell[1]) &&
    cell[0] >= 0 && cell[0] < SIZE &&
    cell[1] >= 0 && cell[1] < SIZE
  );
}

async function requestJson(url, options = {}) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    console.error('The request could not reach the game server.', error);
    throw new Error('Unable to reach the game server. Check your connection and try again.');
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    console.error('The game server returned invalid JSON.', error);
    throw new Error('The game server returned an unreadable response.');
  }

  if (!response.ok) {
    const message = data && typeof data.error === 'string'
      ? data.error
      : `The request failed (${response.status}).`;
    throw new Error(message);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('The game server returned an invalid response.');
  }
  return data;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function startTimer() {
  clearInterval(timerId);
  elapsedSeconds = 0;
  document.getElementById('timer').textContent = formatTime(elapsedSeconds);
  timerId = setInterval(() => {
    elapsedSeconds += 1;
    document.getElementById('timer').textContent = formatTime(elapsedSeconds);
  }, 1000);
}

function createBoardElement() {
  const boardDiv = document.getElementById('sudoku-board');
  boardDiv.innerHTML = '';
  for (let i = 0; i < SIZE; i++) {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'sudoku-row';
    rowDiv.setAttribute('role', 'row');
    rowDiv.setAttribute('aria-rowindex', String(i + 1));
    for (let j = 0; j < SIZE; j++) {
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.maxLength = 1;
      input.className = 'sudoku-cell';
      input.dataset.row = i;
      input.dataset.col = j;
      input.setAttribute('role', 'gridcell');
      input.setAttribute('aria-label', `Row ${i + 1}, column ${j + 1}`);
      input.setAttribute('aria-colindex', String(j + 1));
      input.setAttribute('aria-invalid', 'false');
      input.setAttribute('aria-readonly', 'false');
      rowDiv.appendChild(input);
    }
    boardDiv.appendChild(rowDiv);
  }
}

function collectBoard() {
  const inputs = document.querySelectorAll('.sudoku-cell');
  const board = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
  inputs.forEach((input) => {
    const row = Number(input.dataset.row);
    const col = Number(input.dataset.col);
    board[row][col] = input.value ? Number.parseInt(input.value, 10) : 0;
  });
  return board;
}

function clearFeedback() {
  document.querySelectorAll('.sudoku-cell').forEach((input) => {
    if (!input.classList.contains('hinted')) {
      input.classList.remove('incorrect', 'conflict');
      input.setAttribute('aria-invalid', 'false');
    }
  });
}

function highlightConflicts() {
  const inputs = document.querySelectorAll('.sudoku-cell');
  inputs.forEach((input) => {
    input.classList.remove('conflict');
    if (!input.classList.contains('incorrect')) {
      input.setAttribute('aria-invalid', 'false');
    }
  });

  const board = collectBoard();
  const conflicts = new Set();
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE; j++) {
      const value = board[i][j];
      if (!value) continue;

      for (let k = 0; k < SIZE; k++) {
        if (k !== j && board[i][k] === value) {
          conflicts.add(`${i}-${j}`);
          conflicts.add(`${i}-${k}`);
        }
        if (k !== i && board[k][j] === value) {
          conflicts.add(`${i}-${j}`);
          conflicts.add(`${k}-${j}`);
        }
      }

      const boxRow = Math.floor(i / 3) * 3;
      const boxCol = Math.floor(j / 3) * 3;
      for (let r = boxRow; r < boxRow + 3; r++) {
        for (let c = boxCol; c < boxCol + 3; c++) {
          if ((r !== i || c !== j) && board[r][c] === value) {
            conflicts.add(`${i}-${j}`);
            conflicts.add(`${r}-${c}`);
          }
        }
      }
    }
  }

  let highlightedCount = 0;
  conflicts.forEach((key) => {
    const [row, col] = key.split('-');
    const input = document.querySelector(`.sudoku-cell[data-row="${row}"][data-col="${col}"]`);
    if (input && !input.readOnly) {
      input.classList.add('conflict');
      input.setAttribute('aria-invalid', 'true');
      highlightedCount += 1;
    }
  });
  return highlightedCount;
}

function renderPuzzle(puz) {
  puzzle = puz;
  gameVersion += 1;
  createBoardElement();
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE; j++) {
      const idx = i * SIZE + j;
      const val = puzzle[i][j];
      const inp = inputs[idx];
      if (val !== 0) {
        inp.value = val;
        inp.readOnly = true;
        inp.setAttribute('aria-readonly', 'true');
        inp.className += ' prefilled';
      } else {
        inp.value = '';
        inp.readOnly = false;
        inp.setAttribute('aria-readonly', 'false');
      }
    }
  }
  hintsUsed = 0;
  completed = false;
  document.getElementById('hint').disabled = false;
  document.getElementById('check-solution').disabled = false;
  startTimer();
}

async function newGame() {
  const difficultySelect = document.getElementById('difficulty');
  const requestedDifficulty = difficultySelect.value;
  const requestId = ++gameRequestId;
  const button = document.getElementById('new-game');
  button.disabled = true;

  try {
    const data = await requestJson(`/new?difficulty=${encodeURIComponent(requestedDifficulty)}`);
    if (requestId !== gameRequestId) return;
    if (!isValidBoardData(data.puzzle) ||
        !['easy', 'medium', 'hard'].includes(data.difficulty)) {
      throw new Error('The game server returned an invalid puzzle.');
    }

    currentDifficulty = data.difficulty;
    difficultySelect.value = currentDifficulty;
    renderPuzzle(data.puzzle);
    setMessage('Good luck!', 'neutral');
  } catch (error) {
    if (requestId !== gameRequestId) return;
    difficultySelect.value = currentDifficulty;
    setMessage(error.message, 'error');
  } finally {
    if (requestId === gameRequestId) button.disabled = false;
  }
}

async function checkSolution() {
  if (!puzzle.length) {
    setMessage('Start a new game before checking the board.', 'error');
    return;
  }
  if (completed) {
    setMessage('This puzzle is already complete. Start a new game to play again.', 'success');
    return;
  }

  const button = document.getElementById('check-solution');
  button.disabled = true;
  const board = collectBoard();
  const requestedGameVersion = gameVersion;
  try {
    const data = await requestJson('/check', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({board})
    });
    if (!Array.isArray(data.incorrect) ||
        !isValidCoordinates(data.incorrect) ||
        !Array.isArray(data.empty) ||
        !isValidCoordinates(data.empty) ||
        typeof data.complete !== 'boolean' ||
        typeof data.correct !== 'boolean') {
      throw new Error('The game server returned invalid checking results.');
    }
    if (requestedGameVersion !== gameVersion ||
        JSON.stringify(collectBoard()) !== JSON.stringify(board)) {
      setMessage('The board changed while it was being checked. Please check it again.', 'neutral');
      return;
    }

    const incorrect = new Set(data.incorrect.map(([row, col]) => row * SIZE + col));
    const empty = new Set(data.empty.map(([row, col]) => row * SIZE + col));
    const inputs = document.querySelectorAll('.sudoku-cell');
    for (let idx = 0; idx < inputs.length; idx++) {
      const input = inputs[idx];
      if (input.readOnly) continue;
      input.classList.remove('incorrect', 'conflict');
      if (incorrect.has(idx) && !empty.has(idx)) {
        input.classList.add('incorrect');
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.setAttribute('aria-invalid', 'false');
      }
    }

    if (data.correct && data.complete) {
      const completionMessage =
        `Congratulations! Solved in ${formatTime(elapsedSeconds)} with ${hintsUsed} hint(s).`;
      finishGame();
      if (saveTopScore() === false) {
        setMessage(`${completionMessage} Your score could not be saved.`, 'error');
      } else {
        setMessage(completionMessage, 'success');
      }
    } else if (!data.complete) {
      setMessage(`${data.empty.length} cells remain empty.`, 'error');
    } else {
      setMessage('Some cells are incorrect.', 'error');
    }
  } catch (error) {
    setMessage(error.message, 'error');
  } finally {
    button.disabled = completed;
  }
}

async function provideHint() {
  if (!puzzle.length) {
    setMessage('Start a new game before asking for a hint.', 'error');
    return;
  }
  if (completed) {
    setMessage('This puzzle is already complete. Start a new game to play again.', 'success');
    return;
  }

  const button = document.getElementById('hint');
  const board = collectBoard();
  const requestedGameVersion = gameVersion;
  button.disabled = true;
  try {
    const data = await requestJson('/hint', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({board})
    });
    if (!Number.isInteger(data.row) || data.row < 0 || data.row >= SIZE ||
        !Number.isInteger(data.col) || data.col < 0 || data.col >= SIZE ||
        !Number.isInteger(data.value) || data.value < 1 || data.value > SIZE) {
      throw new Error('The game server returned an invalid hint.');
    }
    if (requestedGameVersion !== gameVersion ||
        JSON.stringify(collectBoard()) !== JSON.stringify(board)) {
      setMessage('The board changed while the hint was loading. Please try again.', 'neutral');
      return;
    }

    const input = document.querySelector(
      `.sudoku-cell[data-row="${data.row}"][data-col="${data.col}"]`
    );
    if (!input || input.readOnly) {
      throw new Error('The hint could not be applied to the current board.');
    }

    input.value = data.value;
    input.readOnly = true;
    input.setAttribute('aria-readonly', 'true');
    input.setAttribute('aria-invalid', 'false');
    input.className = 'sudoku-cell hinted';
    hintsUsed += 1;
    setMessage('Hint added. It is marked in gold.', 'neutral');
    highlightConflicts();
  } catch (error) {
    setMessage(error.message, 'error');
  } finally {
    button.disabled = completed;
  }
}

function finishGame() {
  completed = true;
  clearInterval(timerId);
  document.querySelectorAll('.sudoku-cell').forEach((input) => {
    input.readOnly = true;
    input.setAttribute('aria-readonly', 'true');
  });
  document.getElementById('hint').disabled = true;
  document.getElementById('check-solution').disabled = true;
}

function setMessage(text, tone) {
  const message = document.getElementById('message');
  message.textContent = text;
  message.className = tone;
}

function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch (error) {
    console.error('The saved theme preference could not be read.', error);
    return 'light';
  }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  const button = document.getElementById('theme-toggle');
  button.setAttribute('aria-pressed', String(isDark));
  button.textContent = `Dark mode: ${isDark ? 'on' : 'off'}`;
}

function toggleTheme() {
  const currentTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch (error) {
    console.error('The theme preference could not be saved.', error);
    applyTheme(currentTheme);
    setMessage('The theme preference could not be saved in this browser.', 'error');
  }
}

function loadTopScores() {
  try {
    const stored = localStorage.getItem('sudokuTopScores');
    if (stored === null) return {scores: [], warning: null};

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return {scores: [], warning: 'Saved scores are not in the expected format.'};
    }

    const scores = parsed.filter((score) =>
      score &&
      typeof score.name === 'string' &&
      Number.isInteger(score.seconds) && score.seconds >= 0 &&
      Number.isInteger(score.hints) && score.hints >= 0 &&
      ['easy', 'medium', 'hard'].includes(score.difficulty)
    );
    return {
      scores: scores.slice(0, 10),
      warning: scores.length === parsed.length ? null : 'Some invalid saved scores were ignored.'
    };
  } catch (error) {
    console.error('The saved leaderboard could not be read.', error);
    return {scores: [], warning: 'Saved scores could not be read in this browser.'};
  }
}

function renderTopScores() {
  const {scores, warning} = loadTopScores();
  const body = document.getElementById('scores');
  body.innerHTML = '';
  if (warning) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 5;
    cell.textContent = warning;
    row.appendChild(cell);
    body.appendChild(row);
  }
  if (scores.length === 0) {
    if (!warning) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 5;
      cell.textContent = 'No completed puzzles yet.';
      row.appendChild(cell);
      body.appendChild(row);
    }
    return;
  }
  scores.forEach((score, index) => {
    const row = document.createElement('tr');
    [
      index + 1,
      score.name,
      formatTime(score.seconds),
      score.hints,
      score.difficulty
    ].forEach((value) => {
      const cell = document.createElement('td');
      cell.textContent = String(value);
      row.appendChild(cell);
    });
    body.appendChild(row);
  });
}

function saveTopScore() {
  let name = window.prompt('Great work! Enter your name for the Top 10:', 'Player');
  if (name === null) return null;
  name = name.trim().slice(0, 24) || 'Player';
  const {scores} = loadTopScores();
  scores.push({
    name,
    seconds: elapsedSeconds,
    hints: hintsUsed,
    difficulty: currentDifficulty
  });
  scores.sort((a, b) =>
    a.seconds - b.seconds ||
    a.hints - b.hints ||
    a.difficulty.localeCompare(b.difficulty)
  );
  try {
    localStorage.setItem('sudokuTopScores', JSON.stringify(scores.slice(0, 10)));
  } catch (error) {
    console.error('The new score could not be saved.', error);
    renderTopScores();
    return false;
  }
  renderTopScores();
  return true;
}

window.addEventListener('load', () => {
  applyTheme(getSavedTheme());
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('new-game').addEventListener('click', newGame);
  document.getElementById('check-solution').addEventListener('click', checkSolution);
  document.getElementById('hint').addEventListener('click', provideHint);
  document.getElementById('sudoku-board').addEventListener('input', (event) => {
    if (!event.target.classList.contains('sudoku-cell') || event.target.readOnly) return;
    event.target.value = event.target.value.replace(/[^1-9]/g, '');
    clearFeedback();
    const conflicts = highlightConflicts();
    if (conflicts > 0) {
      setMessage('Conflicting entries are highlighted in yellow.', 'error');
    }
  });
  document.getElementById('sudoku-board').addEventListener('keydown', (event) => {
    const offsets = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1]
    };
    const offset = offsets[event.key];
    if (!offset || !event.target.classList.contains('sudoku-cell')) return;

    let row = Number(event.target.dataset.row) + offset[0];
    let col = Number(event.target.dataset.col) + offset[1];
    const board = document.getElementById('sudoku-board');
    while (row >= 0 && row < SIZE && col >= 0 && col < SIZE) {
      const next = board.querySelector(
        `.sudoku-cell[data-row="${row}"][data-col="${col}"]`
      );
      if (next && !next.disabled) {
        event.preventDefault();
        next.focus();
        return;
      }
      row += offset[0];
      col += offset[1];
    }
  });
  document.getElementById('difficulty').addEventListener('change', newGame);
  renderTopScores();
  newGame();
});