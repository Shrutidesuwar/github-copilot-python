import unittest

import app
import sudoku_logic


class SudokuLogicTests(unittest.TestCase):
    def test_generated_puzzles_have_unique_solutions(self):
        for target in (40, 32, 28):
            puzzle, solution = sudoku_logic.generate_puzzle(target)
            clue_count = sum(value != 0 for row in puzzle for value in row)
            self.assertGreaterEqual(clue_count, target)
            self.assertEqual(sudoku_logic.count_solutions(puzzle, limit=2), 1)
            self.assertTrue(sudoku_logic.is_valid_board(puzzle))
            self.assertTrue(sudoku_logic.is_valid_board(solution))

    def test_invalid_board_shape_is_rejected(self):
        self.assertFalse(sudoku_logic.is_valid_board([[0] * 9] * 8))
        self.assertFalse(sudoku_logic.is_valid_board([[0] * 9 for _ in range(9)] + [[]]))

    def test_duplicate_number_in_row_is_rejected(self):
        board = sudoku_logic.create_empty_board()
        board[0][0] = 1
        board[0][1] = 1

        self.assertFalse(sudoku_logic.is_valid_board(board))

    def test_duplicate_number_in_column_is_rejected(self):
        board = sudoku_logic.create_empty_board()
        board[0][0] = 1
        board[1][0] = 1

        self.assertFalse(sudoku_logic.is_valid_board(board))

    def test_duplicate_number_in_box_is_rejected(self):
        board = sudoku_logic.create_empty_board()
        board[0][0] = 1
        board[1][1] = 1

        self.assertFalse(sudoku_logic.is_valid_board(board))

    def test_values_outside_allowed_range_are_rejected(self):
        for value in (-1, 10):
            with self.subTest(value=value):
                board = sudoku_logic.create_empty_board()
                board[0][0] = value
                self.assertFalse(sudoku_logic.is_valid_board(board))

    def test_boolean_values_are_rejected(self):
        for value in (True, False):
            with self.subTest(value=value):
                board = sudoku_logic.create_empty_board()
                board[0][0] = value
                self.assertFalse(sudoku_logic.is_valid_board(board))

    def test_generated_puzzle_clues_match_solution(self):
        puzzle, solution = sudoku_logic.generate_puzzle(clues=40)

        for row in range(sudoku_logic.SIZE):
            for col in range(sudoku_logic.SIZE):
                if puzzle[row][col] != sudoku_logic.EMPTY:
                    self.assertEqual(puzzle[row][col], solution[row][col])

    def test_count_solutions_returns_zero_for_unsolvable_board(self):
        board = sudoku_logic.create_empty_board()
        board[0] = [0, 1, 2, 3, 4, 5, 6, 7, 8]
        board[1][0:3] = [3, 5, 6]
        board[2][0:3] = [4, 7, 8]
        for row, value in zip(range(3, 9), (1, 2, 5, 6, 7, 9)):
            board[row][0] = value

        self.assertEqual(sudoku_logic.count_solutions(board, limit=2), 0)

    def test_count_solutions_returns_one_for_uniquely_solvable_board(self):
        board = [
            [1, 2, 3, 4, 5, 6, 7, 8, 9],
            [4, 5, 6, 7, 8, 9, 1, 2, 3],
            [7, 8, 9, 1, 2, 3, 4, 5, 6],
            [2, 3, 4, 5, 6, 7, 8, 9, 1],
            [5, 6, 7, 8, 9, 1, 2, 3, 4],
            [8, 9, 1, 2, 3, 4, 5, 6, 7],
            [3, 4, 5, 6, 7, 8, 9, 1, 2],
            [6, 7, 8, 9, 1, 2, 3, 4, 5],
            [9, 1, 2, 3, 4, 5, 6, 7, 8],
        ]
        board[0][0] = sudoku_logic.EMPTY

        self.assertEqual(sudoku_logic.count_solutions(board, limit=2), 1)

    def test_count_solutions_stops_at_two_for_multiple_solutions(self):
        board = sudoku_logic.create_empty_board()

        self.assertEqual(sudoku_logic.count_solutions(board, limit=2), 2)


class SudokuAppTests(unittest.TestCase):
    def setUp(self):
        app.app.config.update(TESTING=True, PROPAGATE_EXCEPTIONS=False)
        self.client = app.app.test_client()

    def assert_bad_request(self, response):
        self.assertEqual(response.status_code, 400, response.get_data(as_text=True))
        self.assertTrue(response.is_json)
        self.assertIn('error', response.get_json())

    def test_new_game_difficulty_and_session(self):
        response = self.client.get('/new?difficulty=medium')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data['difficulty'], 'medium')
        self.assertEqual(len(data['puzzle']), 9)

    def test_new_game_does_not_expose_solution_to_client(self):
        response = self.client.get('/new')

        self.assertEqual(response.status_code, 200)
        self.assertNotIn('solution', response.get_json())
        with self.client.session_transaction() as browser_session:
            self.assertNotIn('solution', browser_session)
            self.assertNotIn('puzzle', browser_session)
            self.assertIn('game_id', browser_session)

    def test_check_valid_board_still_returns_game_feedback(self):
        self.client.get('/new')
        board = sudoku_logic.create_empty_board()

        response = self.client.post('/check', json={'board': board})

        self.assertEqual(response.status_code, 200)
        result = response.get_json()
        self.assertEqual(len(result['incorrect']), 81)
        self.assertEqual(len(result['empty']), 81)
        self.assertFalse(result['complete'])
        self.assertFalse(result['correct'])

    def test_hint_valid_board_still_returns_one_clue(self):
        new_game = self.client.get('/new')
        puzzle = new_game.get_json()['puzzle']
        expected = next(
            (row, col)
            for row in range(sudoku_logic.SIZE)
            for col in range(sudoku_logic.SIZE)
            if puzzle[row][col] == sudoku_logic.EMPTY
        )

        response = self.client.post(
            '/hint',
            json={'board': sudoku_logic.create_empty_board()},
        )

        self.assertEqual(response.status_code, 200)
        hint = response.get_json()
        self.assertEqual((hint['row'], hint['col']), expected)
        self.assertIn(hint['value'], range(1, sudoku_logic.SIZE + 1))
        self.assertNotIn('solution', hint)

    def test_invalid_difficulty_is_rejected(self):
        response = self.client.get('/new?difficulty=expert')
        self.assertEqual(response.status_code, 400)

    def test_check_requires_valid_json_board(self):
        response = self.client.post('/check', json={'board': [[0] * 9 for _ in range(8)]})
        self.assertEqual(response.status_code, 400)

    def test_check_rejects_json_list_instead_of_object(self):
        response = self.client.post('/check', json=['not', 'an', 'object'])

        self.assert_bad_request(response)

    def test_check_rejects_json_string_or_number_instead_of_object(self):
        for data in ('not an object', 7):
            with self.subTest(data=data):
                response = self.client.post('/check', json=data)

                self.assert_bad_request(response)

    def test_hint_rejects_non_object_json(self):
        for data in (['not', 'an', 'object'], 'not an object', 7):
            with self.subTest(data=data):
                response = self.client.post('/hint', json=data)

                self.assert_bad_request(response)

    def test_check_rejects_malformed_board(self):
        self.client.get('/new')
        malformed_boards = [
            [[0] * 9 for _ in range(8)],
            [[0] * 9 for _ in range(9)],
        ]
        malformed_boards[1][4].pop()

        for board in malformed_boards:
            with self.subTest(row_lengths=[len(row) for row in board]):
                response = self.client.post('/check', json={'board': board})

                self.assert_bad_request(response)

    def test_hint_rejects_malformed_board(self):
        self.client.get('/new')
        malformed_boards = [
            [[0] * 9 for _ in range(8)],
            [[0] * 9 for _ in range(9)],
        ]
        malformed_boards[1][4].pop()

        for board in malformed_boards:
            with self.subTest(row_lengths=[len(row) for row in board]):
                response = self.client.post('/hint', json={'board': board})

                self.assert_bad_request(response)

    def test_check_requires_game_in_progress(self):
        response = self.client.post('/check', json={'board': [[0] * 9 for _ in range(9)]})

        self.assert_bad_request(response)

    def test_hint_requires_game_in_progress(self):
        response = self.client.post('/hint', json={'board': [[0] * 9 for _ in range(9)]})

        self.assert_bad_request(response)

    def test_check_rejects_invalid_board_values(self):
        self.client.get('/new')
        invalid_values = (-1, 10, True, False, '1', 1.5, None)

        for value in invalid_values:
            with self.subTest(value=value):
                board = sudoku_logic.create_empty_board()
                board[0][0] = value
                response = self.client.post('/check', json={'board': board})

                self.assert_bad_request(response)

    def test_hint_rejects_invalid_board_values(self):
        self.client.get('/new')
        invalid_values = (-1, 10, True, False, '1', 1.5, None)

        for value in invalid_values:
            with self.subTest(value=value):
                board = sudoku_logic.create_empty_board()
                board[0][0] = value
                response = self.client.post('/hint', json={'board': board})

                self.assert_bad_request(response)


if __name__ == '__main__':
    unittest.main()
