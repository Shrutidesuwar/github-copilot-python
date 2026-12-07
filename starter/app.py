import os
import secrets
import time

from flask import Flask, jsonify, render_template, request, session
import sudoku_logic

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('FLASK_SECRET_KEY', os.urandom(32))

DIFFICULTIES = {
    'easy': 40,
    'medium': 32,
    'hard': 28,
}

GAME_TTL_SECONDS = 60 * 60
GAMES = {}

@app.before_request
def remove_legacy_game_data():
    session.pop('puzzle', None)
    session.pop('solution', None)

def _remove_expired_games():
    now = time.monotonic()
    expired_ids = [
        game_id
        for game_id, game in GAMES.items()
        if game['expires_at'] <= now
    ]
    for game_id in expired_ids:
        GAMES.pop(game_id, None)

def _get_current_game():
    game_id = session.get('game_id')
    game = GAMES.get(game_id)
    if game is None or game['expires_at'] <= time.monotonic():
        session.pop('game_id', None)
        if game is not None:
            GAMES.pop(game_id, None)
        return None
    return game

def _get_request_board():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, (jsonify({'error': 'Request body must be a JSON object'}), 400)

    board = data.get('board')
    if not sudoku_logic.is_valid_board(board):
        return None, (
            jsonify({'error': 'Board must be a valid 9 x 9 Sudoku grid with values from 0 to 9'}),
            400,
        )
    return board, None

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/new')
def new_game():
    difficulty = request.args.get('difficulty', 'easy').lower()
    clues = DIFFICULTIES.get(difficulty)
    if clues is None:
        return jsonify({'error': 'Invalid difficulty'}), 400

    puzzle, solution = sudoku_logic.generate_puzzle(clues)
    _remove_expired_games()
    game_id = secrets.token_urlsafe(32)
    GAMES[game_id] = {
        'puzzle': puzzle,
        'solution': solution,
        'expires_at': time.monotonic() + GAME_TTL_SECONDS,
    }
    session.clear()
    session['game_id'] = game_id
    return jsonify({'puzzle': puzzle, 'difficulty': difficulty})

@app.route('/check', methods=['POST'])
def check_solution():
    board, error = _get_request_board()
    if error is not None:
        return error

    game = _get_current_game()
    if game is None:
        return jsonify({'error': 'No game in progress'}), 400

    incorrect = []
    empty = []
    for i in range(sudoku_logic.SIZE):
        for j in range(sudoku_logic.SIZE):
            if board[i][j] == sudoku_logic.EMPTY:
                empty.append([i, j])
            if board[i][j] != game['solution'][i][j]:
                incorrect.append([i, j])
    return jsonify({
        'incorrect': incorrect,
        'empty': empty,
        'complete': not empty,
        'correct': not incorrect,
    })

@app.route('/hint', methods=['POST'])
def provide_hint():
    board, error = _get_request_board()
    if error is not None:
        return error

    game = _get_current_game()
    if game is None:
        return jsonify({'error': 'No game in progress'}), 400

    for row in range(sudoku_logic.SIZE):
        for col in range(sudoku_logic.SIZE):
            if (
                game['puzzle'][row][col] == sudoku_logic.EMPTY
                and board[row][col] != game['solution'][row][col]
            ):
                return jsonify({
                    'row': row,
                    'col': col,
                    'value': game['solution'][row][col],
                })
    return jsonify({'error': 'No hint needed'}), 400

if __name__ == '__main__':
    app.run(debug=True)