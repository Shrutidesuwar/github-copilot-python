import copy
import random

SIZE = 9
EMPTY = 0

def deep_copy(board):
    return copy.deepcopy(board)

def create_empty_board():
    return [[EMPTY for _ in range(SIZE)] for _ in range(SIZE)]

def is_safe(board, row, col, num):
    # Check row and column
    for x in range(SIZE):
        if board[row][x] == num or board[x][col] == num:
            return False
    # Check 3x3 box
    start_row = row - row % 3
    start_col = col - col % 3
    for i in range(3):
        for j in range(3):
            if board[start_row + i][start_col + j] == num:
                return False
    return True

def fill_board(board):
    for row in range(SIZE):
        for col in range(SIZE):
            if board[row][col] == EMPTY:
                possible = list(range(1, SIZE + 1))
                random.shuffle(possible)
                for candidate in possible:
                    if is_safe(board, row, col, candidate):
                        board[row][col] = candidate
                        if fill_board(board):
                            return True
                        board[row][col] = EMPTY
                return False
    return True

def remove_cells(board, clues):
    if clues < 17:
        raise ValueError("A Sudoku puzzle must have at least 17 clues.")
    if clues > SIZE * SIZE:
        raise ValueError("A Sudoku puzzle cannot have more than 81 clues.")

    positions = [(row, col) for row in range(SIZE) for col in range(SIZE)]
    random.shuffle(positions)

    remaining = SIZE * SIZE
    for row, col in positions:
        if remaining <= clues:
            break
        saved = board[row][col]
        board[row][col] = EMPTY
        if count_solutions(board, limit=2) == 1:
            remaining -= 1
        else:
            board[row][col] = saved

def count_solutions(board, limit=2):
    board = deep_copy(board)
    count = 0

    def solve():
        nonlocal count
        if count >= limit:
            return

        row = -1
        col = -1
        candidates = None

        for r in range(SIZE):
            for c in range(SIZE):
                if board[r][c] == EMPTY:
                    possible = [num for num in range(1, SIZE + 1) if is_safe(board, r, c, num)]
                    if candidates is None or len(possible) < len(candidates):
                        row, col = r, c
                        candidates = possible
                        if not candidates:
                            return

        if candidates is None:
            count += 1
            return

        for num in candidates:
            board[row][col] = num
            solve()
            board[row][col] = EMPTY
            if count >= limit:
                return

    solve()
    return count

def is_valid_board(board):
    if not isinstance(board, list) or len(board) != SIZE:
        return False
    if any(not isinstance(row, list) or len(row) != SIZE for row in board):
        return False
    if any(
        not isinstance(value, int) or isinstance(value, bool) or value < 0 or value > SIZE
        for row in board
        for value in row
    ):
        return False

    for row in board:
        filled = [value for value in row if value != EMPTY]
        if len(filled) != len(set(filled)):
            return False
    for col in range(SIZE):
        filled = [board[row][col] for row in range(SIZE) if board[row][col] != EMPTY]
        if len(filled) != len(set(filled)):
            return False
    for box_row in range(0, SIZE, 3):
        for box_col in range(0, SIZE, 3):
            filled = [
                board[row][col]
                for row in range(box_row, box_row + 3)
                for col in range(box_col, box_col + 3)
                if board[row][col] != EMPTY
            ]
            if len(filled) != len(set(filled)):
                return False
    return True

def generate_puzzle(clues=35):
    board = create_empty_board()
    fill_board(board)
    solution = deep_copy(board)
    remove_cells(board, clues)
    puzzle = deep_copy(board)
    return puzzle, solution
