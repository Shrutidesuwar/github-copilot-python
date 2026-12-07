# GitHub Copilot Instructions – Flask Sudoku Game

## 1. Project Overview

This project is a browser-based Sudoku game developed using Python Flask, HTML, CSS and JavaScript.

The objective is to refactor legacy code into a modern, modular, maintainable and accessible application with interactive Sudoku features.

GitHub Copilot should act as a coding assistant, helping with development, debugging, testing, refactoring and documentation.

## 2. Coding Style and Standards

### Python
- Follow PEP 8 coding standards.
- Use meaningful variable and function names.
- Use snake_case for functions and variables.
- Keep functions small and focused.
- Add docstrings to explain important functions.
- Handle exceptions and invalid inputs gracefully.

### JavaScript
- Use modern JavaScript syntax.
- Use camelCase for variables and functions.
- Prefer const for variables that are not reassigned.
- Use async/await for asynchronous operations.
- Validate API responses before processing them.
- Avoid unsafe HTML insertion when handling user-provided data.

### HTML and CSS
- Use semantic HTML elements.
- Maintain consistent CSS naming conventions.
- Use CSS variables for reusable colors and theme styling.
- Keep the interface responsive across desktop and mobile devices.
- Maintain readable text and visible keyboard focus.

## 3. Project Architecture

The project should follow the existing structure:

- app.py: Flask application, API routes, request validation and game state.
- sudoku_logic.py: Sudoku rules, board validation, puzzle generation and solution counting.
- templates/index.html: HTML structure and user interface.
- static/main.js: Game interactions, timer, hints, answer checking and leaderboard.
- static/styles.css: Application styling, responsive layout and themes.
- test_sudoku.py: Automated unit and application tests.

Keep responsibilities separated and avoid unnecessary code duplication.

## 4. Project-Specific Requirements

The application must support:

1. A working 9×9 Sudoku board.
2. Easy, Medium and Hard difficulty levels.
3. Puzzle generation with exactly one valid solution.
4. Locked prefilled cells.
5. Immediate feedback for invalid entries.
6. A congratulatory message after successful completion.
7. A Hint button that fills and locks one correct cell.
8. A Check button that highlights incorrect entries.
9. A timer that tracks completion time.
10. A Top 10 leaderboard that stores player name, time, difficulty and hints used.
11. Browser local storage for leaderboard persistence.
12. A persistent dark mode toggle.
13. Alternating background colors for the 3×3 Sudoku boxes.
14. Responsive and accessible desktop and mobile layouts.

## 5. Sudoku Logic and Validation

- Every Sudoku board must contain exactly 9 rows and 9 columns.
- Valid cell values are integers from 0 to 9.
- Zero represents an empty cell.
- Boolean values, strings and floating-point values must be rejected.
- Rows, columns and 3×3 boxes must not contain duplicate non-empty numbers.
- Every generated puzzle must have exactly one solution.
- Original prefilled clues must match the returned solution.
- Never expose the complete solution to the browser.

Use clear and understandable algorithms, including backtracking where appropriate.

## 6. Testing Standards

- Use pytest for automated testing.
- Preserve compatibility with existing unittest.TestCase tests.
- Add tests when introducing new functionality.
- Test valid inputs, invalid inputs and edge cases.
- Run the complete test suite after significant changes.

Use this command from the starter directory:

python -m pytest -v

Do not consider a feature complete until its behaviour has been tested.

## 7. Accessibility and UI Standards

- Use accessible labels and semantic HTML.
- Maintain keyboard navigation and visible focus indicators.
- Ensure sufficient text and background contrast.
- Keep error, conflict and hint states distinguishable.
- Ensure the application works on narrow mobile screens.
- Support both light and dark themes.

## 8. GitHub Copilot Usage Guidelines

Copilot should follow these instructions:

- Inspect existing code before proposing changes.
- Explain unfamiliar concepts when requested.
- Prefer focused modifications over rewriting entire files.
- Preserve existing working functionality.
- Avoid introducing unnecessary libraries or dependencies.
- Explain the purpose of significant changes.
- Identify potential bugs and security concerns.
- Run relevant tests after implementing changes.
- Do not claim that functionality works without verification.

### Example Copilot Prompts

1. "Inspect this Sudoku function and explain its working without modifying the code."

2. "Write pytest test cases for invalid Sudoku boards. Preserve all existing tests."

3. "Improve this Flask route's input validation without changing valid API responses."

4. "Review this CSS for responsive design, accessibility and dark mode compatibility."

5. "Explain the changes you made and provide the test results."

## 9. Development Workflow

Follow this workflow for every major modification:

1. Understand the existing implementation.
2. Identify the requirement.
3. Ask Copilot to propose an approach.
4. Review and approve the suggestion.
5. Implement focused changes.
6. Run automated tests.
7. Verify the application manually when necessary.
8. Update project documentation.

The developer remains responsible for reviewing and approving all AI-generated code.