# Flask Sudoku

A browser-based Sudoku game backed by a small Python Flask application.

## Requirements

- Python 3
- A modern web browser

## Install and run

From the repository root, use PowerShell on Windows:

```powershell
Set-Location .\starter
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe app.py
```

On macOS or Linux:

```bash
cd starter
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python app.py
```

Then open http://127.0.0.1:5000 in your browser. The development requirements
include Flask and pytest. To install only the runtime dependency, use
`requirements.txt` instead.

## Play

- Choose Easy, Medium, or Hard; a new puzzle starts when the selection changes.
- Enter digits 1-9. Duplicate entries in a row, column, or box are highlighted.
- Use **Hint** to reveal one cell or **Check Puzzle** to see empty and incorrect
  cells.
- The timer starts with a new puzzle and stops when the puzzle is solved.
- Solving a puzzle offers the option to save a score with your name, time, hints
  used, and difficulty. The leaderboard keeps the best ten scores in this
  browser.
- Use the **Dark mode** button to switch themes. The theme and leaderboard are
  saved separately in this browser's local storage.
- Use the arrow keys to move between board cells. Given and hinted cells are
  read-only but remain keyboard-focusable.

The board is responsive and uses distinct styles for alternating 3x3 boxes,
given values, hints, conflicts, incorrect values, and keyboard focus.

## Tests

The test module uses `unittest.TestCase`; pytest can collect and run those tests.
From the repository root in PowerShell:

```powershell
Set-Location .\starter
.\.venv\Scripts\python.exe -m pytest -v
```

If the virtual environment is activated, run `python -m pytest -v` from
`starter/`.

The automated tests cover Sudoku board validation, generated puzzle uniqueness
and clue preservation, solution counts, and Flask route success/error behavior.
They do not automate visual layout or browser keyboard interactions, so check
those manually at desktop and mobile widths.

## Project layout

- `starter/app.py` — Flask routes, request validation, and server-side game state.
- `starter/sudoku_logic.py` — Sudoku board validation and puzzle generation.
- `starter/templates/index.html` — Page structure and game controls.
- `starter/static/main.js` — Board interaction, API requests, timer, theme, and
  leaderboard behavior.
- `starter/static/styles.css` — Board, themes, colors, and responsive layout.
- `starter/test_sudoku.py` — Logic and Flask route tests.
- `starter/requirements.txt` — Runtime dependencies.
- `starter/requirements-dev.txt` — Runtime dependencies plus pytest.

## Game and browser storage

The puzzle and solution are kept in the Flask process, not in the browser
session cookie. A game expires after one hour. Restarting the Flask process
clears active games; a multi-worker deployment would need shared server-side
storage.

Leaderboard scores and the theme preference are stored locally in the current
browser. They are not shared across browsers or devices.
