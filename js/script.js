// ==========================================================================
// Game State Variables
// ==========================================================================
let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = true;
let gameMode = 'pvp'; // 'pvp' (2 Players) or 'pve' (vs Computer)
let difficulty = 'easy'; // 'easy' or 'hard'
let startingPlayer = 'X'; // Alternates every new game
let computerTimer = null; // Holds reference to computer move timeout
let scores = {
    x: 0,
    o: 0,
    ties: 0
};

// 8 possible winning combinations (rows, columns, diagonals)
const winningCombos = [
    [0, 1, 2], // Row 1
    [3, 4, 5], // Row 2
    [6, 7, 8], // Row 3
    [0, 3, 6], // Column 1
    [1, 4, 7], // Column 2
    [2, 5, 8], // Column 3
    [0, 4, 8], // Diagonal top-left to bottom-right
    [2, 4, 6]  // Diagonal top-right to bottom-left
];

// ==========================================================================
// DOM Element References
// ==========================================================================
const statusEl = document.getElementById('status');
const cells = document.querySelectorAll('.cell');
const scoreXEl = document.getElementById('score-x');
const scoreOEl = document.getElementById('score-o');
const scoreDrawEl = document.getElementById('score-draw');
const scoreLabelXEl = document.getElementById('score-label-x');
const scoreLabelOEl = document.getElementById('score-label-o');
const scoreBoxX = document.getElementById('score-box-x');
const scoreBoxO = document.getElementById('score-box-o');
const btnNewGame = document.getElementById('btn-new-game');
const btnResetScores = document.getElementById('btn-reset-scores');
const themeToggleBtn = document.getElementById('theme-toggle');
const difficultyWrapper = document.getElementById('difficulty-wrapper');
const modeButtons = document.querySelectorAll('.mode-toggle .segment-btn');
const difficultyButtons = document.querySelectorAll('.difficulty-toggle .segment-btn');

// ==========================================================================
// Core Game Logic
// ==========================================================================

// Handle user clicking on a board cell
function handleCellClick(event) {
    const clickedCell = event.target;
    const cellIndex = parseInt(clickedCell.getAttribute('data-index'), 10);

    // Ignore clicks if cell is already taken or if the game is paused / over
    if (board[cellIndex] !== '' || !gameActive) {
        return;
    }

    // Place the move for the current player
    makeMove(cellIndex, currentPlayer);

    // Check if the current move won the game
    const winningCombo = checkWinner(currentPlayer);
    if (winningCombo) {
        gameActive = false;
        highlightWinner(winningCombo);
        
        if (currentPlayer === 'X') {
            scores.x++;
        } else {
            scores.o++;
        }
        
        saveScores();
        updateScoreboard();
        updateStatus('win');
        return;
    }

    // Check if the board is completely full (draw)
    if (checkDraw()) {
        gameActive = false;
        scores.ties++;
        saveScores();
        updateScoreboard();
        updateStatus('draw');
        return;
    }

    // Switch turn to the next player
    switchPlayer();

    // If playing against computer and it is O's turn, trigger computer move
    if (gameMode === 'pve' && currentPlayer === 'O') {
        gameActive = false; // Disable board while computer thinks
        updateStatus('thinking');
        computerTimer = setTimeout(computerMove, 500);
    } else {
        updateStatus('turn');
    }
}

// Mark a cell on board and update DOM
function makeMove(index, player) {
    board[index] = player;
    
    const cell = cells[index];
    cell.textContent = player;
    cell.classList.add(player.toLowerCase(), 'filled', 'mark-pop');

    // Update accessible label for screen readers
    const row = Math.floor(index / 3) + 1;
    const col = (index % 3) + 1;
    cell.setAttribute('aria-label', 'Row ' + row + ', column ' + col + ', marked ' + player);
}

// Check if a player has any 3-in-a-row combination
function checkWinner(player) {
    for (let i = 0; i < winningCombos.length; i++) {
        const combo = winningCombos[i];
        const a = combo[0];
        const b = combo[1];
        const c = combo[2];

        if (board[a] === player && board[b] === player && board[c] === player) {
            return combo;
        }
    }
    return null;
}

// Check if all cells are filled without a winner
function checkDraw() {
    for (let i = 0; i < board.length; i++) {
        if (board[i] === '') {
            return false;
        }
    }
    return true;
}

// Switch between player X and player O
function switchPlayer() {
    if (currentPlayer === 'X') {
        currentPlayer = 'O';
    } else {
        currentPlayer = 'X';
    }
    updateTurnHighlight();
}

// Highlight the scoreboard box for whichever player's turn it is
function updateTurnHighlight() {
    if (!gameActive) {
        scoreBoxX.classList.remove('active');
        scoreBoxO.classList.remove('active');
        return;
    }

    if (currentPlayer === 'X') {
        scoreBoxX.classList.add('active');
        scoreBoxO.classList.remove('active');
    } else {
        scoreBoxO.classList.add('active');
        scoreBoxX.classList.remove('active');
    }
}

// ==========================================================================
// Computer Opponent (AI) Logic
// ==========================================================================

// Execute the computer's move after the thinking delay
function computerMove() {
    let chosenIndex = -1;

    if (difficulty === 'easy') {
        chosenIndex = getRandomMove();
    } else {
        // Hard difficulty rules in prioritized order:
        // (a) Win if it can
        let winMove = findWinningMove('O');
        if (winMove !== -1) {
            chosenIndex = winMove;
        }

        // (b) Block player's winning move
        if (chosenIndex === -1) {
            let blockMove = findWinningMove('X');
            if (blockMove !== -1) {
                chosenIndex = blockMove;
            }
        }

        // (c) Take the center cell (index 4)
        if (chosenIndex === -1 && board[4] === '') {
            chosenIndex = 4;
        }

        // (d) Take any available corner (0, 2, 6, 8)
        if (chosenIndex === -1) {
            const corners = [0, 2, 6, 8];
            const availableCorners = [];
            for (let i = 0; i < corners.length; i++) {
                if (board[corners[i]] === '') {
                    availableCorners.push(corners[i]);
                }
            }
            if (availableCorners.length > 0) {
                const randomCornerIndex = Math.floor(Math.random() * availableCorners.length);
                chosenIndex = availableCorners[randomCornerIndex];
            }
        }

        // (e) Take any empty cell
        if (chosenIndex === -1) {
            chosenIndex = getRandomMove();
        }
    }

    // Place the computer's chosen move
    if (chosenIndex !== -1) {
        makeMove(chosenIndex, 'O');

        // Check if computer won
        const winningCombo = checkWinner('O');
        if (winningCombo) {
            gameActive = false;
            highlightWinner(winningCombo);
            scores.o++;
            saveScores();
            updateScoreboard();
            updateStatus('win');
            return;
        }

        // Check for draw
        if (checkDraw()) {
            gameActive = false;
            scores.ties++;
            saveScores();
            updateScoreboard();
            updateStatus('draw');
            return;
        }

        // Hand turn back to player X
        switchPlayer();
        gameActive = true;
        updateStatus('turn');
    }
}

// Pick a random available cell on the board
function getRandomMove() {
    const availableCells = [];
    for (let i = 0; i < board.length; i++) {
        if (board[i] === '') {
            availableCells.push(i);
        }
    }

    if (availableCells.length === 0) {
        return -1;
    }

    const randomIndex = Math.floor(Math.random() * availableCells.length);
    return availableCells[randomIndex];
}

// Check if placing player's mark in any empty cell creates an immediate win
function findWinningMove(player) {
    for (let i = 0; i < board.length; i++) {
        if (board[i] === '') {
            // Test placing the mark
            board[i] = player;
            const isWin = checkWinner(player);
            // Undo the test move
            board[i] = '';

            if (isWin) {
                return i;
            }
        }
    }
    return -1;
}

// ==========================================================================
// UI Updates & Visual Feedback
// ==========================================================================

// Update the status banner text above the board
function updateStatus(type) {
    if (type === 'thinking') {
        statusEl.textContent = 'Computer is thinking...';
        return;
    }

    if (type === 'win') {
        updateTurnHighlight();
        if (gameMode === 'pve') {
            if (currentPlayer === 'X') {
                statusEl.textContent = 'Player X wins!';
            } else {
                statusEl.textContent = 'Computer wins!';
            }
        } else {
            statusEl.textContent = 'Player ' + currentPlayer + ' wins!';
        }
        return;
    }

    if (type === 'draw') {
        updateTurnHighlight();
        statusEl.textContent = "It's a draw!";
        return;
    }

    // Normal turn update
    if (gameMode === 'pve') {
        if (currentPlayer === 'X') {
            statusEl.textContent = "Player X's turn";
        } else {
            statusEl.textContent = "Computer's turn";
        }
    } else {
        statusEl.textContent = "Player " + currentPlayer + "'s turn";
    }
}

// Apply winning highlight class to the 3 matching cells
function highlightWinner(combo) {
    for (let i = 0; i < combo.length; i++) {
        cells[combo[i]].classList.add('winner');
    }
}

// ==========================================================================
// Game Lifecycle & Control
// ==========================================================================

// Start a new game round
// alternateStarter: true when clicking "New Game", false when changing settings
function newGame(alternateStarter) {
    if (alternateStarter === undefined) {
        alternateStarter = true;
    }

    // Clear any running computer move timer
    if (computerTimer) {
        clearTimeout(computerTimer);
        computerTimer = null;
    }

    // Clear internal board state
    board = ['', '', '', '', '', '', '', '', ''];

    // Alternate starting player between rounds if requested
    if (alternateStarter) {
        if (startingPlayer === 'X') {
            startingPlayer = 'O';
        } else {
            startingPlayer = 'X';
        }
    } else {
        startingPlayer = 'X';
    }

    currentPlayer = startingPlayer;
    gameActive = true;

    // Reset visual cells
    for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        cell.textContent = '';
        cell.className = 'cell'; // Resets x, o, filled, winner, mark-pop classes

        const row = Math.floor(i / 3) + 1;
        const col = (i % 3) + 1;
        cell.setAttribute('aria-label', 'Row ' + row + ', column ' + col + ', empty');
    }

    updateTurnHighlight();

    // In vs Computer mode, if O starts, the computer takes the first move automatically
    if (gameMode === 'pve' && currentPlayer === 'O') {
        gameActive = false;
        updateStatus('thinking');
        computerTimer = setTimeout(computerMove, 500);
    } else {
        updateStatus('turn');
    }
}

// Reset all scores in memory and localStorage
function resetScores() {
    scores = {
        x: 0,
        o: 0,
        ties: 0
    };
    saveScores();
    updateScoreboard();
}

// Refresh the scoreboard display numbers and labels
function updateScoreboard() {
    scoreXEl.textContent = scores.x;
    scoreOEl.textContent = scores.o;
    scoreDrawEl.textContent = scores.ties;

    if (gameMode === 'pve') {
        scoreLabelXEl.textContent = 'Player X';
        scoreLabelOEl.textContent = 'Computer (O)';
    } else {
        scoreLabelXEl.textContent = 'Player X';
        scoreLabelOEl.textContent = 'Player O';
    }

    updateTurnHighlight();
}

// Save scores object to localStorage
function saveScores() {
    localStorage.setItem('tictactoe_scores', JSON.stringify(scores));
}

// Load saved scores from localStorage
function loadScores() {
    const savedScores = localStorage.getItem('tictactoe_scores');
    if (savedScores) {
        try {
            const parsed = JSON.parse(savedScores);
            if (
                parsed &&
                typeof parsed.x === 'number' &&
                typeof parsed.o === 'number' &&
                typeof parsed.ties === 'number'
            ) {
                scores = parsed;
            }
        } catch (e) {
            // Use defaults if stored data is corrupted
        }
    }
    updateScoreboard();
}

// ==========================================================================
// Theme Management (Light / Dark)
// ==========================================================================

// Toggle between light and dark themes
function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme') || 'light';
    let newTheme = 'dark';
    if (currentTheme === 'dark') {
        newTheme = 'light';
    }

    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('tictactoe_theme', newTheme);

    const label = newTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeToggleBtn.setAttribute('aria-label', label);
}

// Initialize theme from localStorage or system preference
function initTheme() {
    const savedTheme = localStorage.getItem('tictactoe_theme');
    if (savedTheme) {
        document.body.setAttribute('data-theme', savedTheme);
        const label = savedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
        themeToggleBtn.setAttribute('aria-label', label);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.body.setAttribute('data-theme', 'dark');
        themeToggleBtn.setAttribute('aria-label', 'Switch to light theme');
    } else {
        document.body.setAttribute('data-theme', 'light');
        themeToggleBtn.setAttribute('aria-label', 'Switch to dark theme');
    }
}

// ==========================================================================
// Event Listeners & Setup
// ==========================================================================

// Add click listeners to all 9 board buttons
for (let i = 0; i < cells.length; i++) {
    cells[i].addEventListener('click', handleCellClick);
}

// New Game button click
btnNewGame.addEventListener('click', function () {
    newGame(true);
});

// Reset Scores button click
btnResetScores.addEventListener('click', function () {
    resetScores();
});

// Theme Toggle button click
themeToggleBtn.addEventListener('click', toggleTheme);

// Mode Toggle buttons (2 Players vs vs Computer)
for (let i = 0; i < modeButtons.length; i++) {
    modeButtons[i].addEventListener('click', function () {
        const selectedMode = this.getAttribute('data-mode');
        if (selectedMode === gameMode) return;

        gameMode = selectedMode;

        // Update active class on mode buttons
        for (let j = 0; j < modeButtons.length; j++) {
            modeButtons[j].classList.remove('active');
        }
        this.classList.add('active');

        // Show/hide difficulty selector
        if (gameMode === 'pve') {
            difficultyWrapper.classList.remove('hidden');
        } else {
            difficultyWrapper.classList.add('hidden');
        }

        // Changing mode automatically starts a new game
        updateScoreboard();
        newGame(false);
    });
}

// Difficulty Toggle buttons (Easy vs Hard)
for (let i = 0; i < difficultyButtons.length; i++) {
    difficultyButtons[i].addEventListener('click', function () {
        const selectedDifficulty = this.getAttribute('data-difficulty');
        if (selectedDifficulty === difficulty) return;

        difficulty = selectedDifficulty;

        // Update active class on difficulty buttons
        for (let j = 0; j < difficultyButtons.length; j++) {
            difficultyButtons[j].classList.remove('active');
        }
        this.classList.add('active');

        // Changing difficulty automatically starts a new game
        newGame(false);
    });
}

// Initial application startup
initTheme();
loadScores();
newGame(false);
