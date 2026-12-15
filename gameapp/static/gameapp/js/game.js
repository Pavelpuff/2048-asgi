"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// --- ENGINE: PURE LOGIC ---
class GameEngine {
    constructor(size, target) {
        this.size = size;
        this.target = target;
        this.score = 0;
        this.grid = Array.from({ length: size }, () => Array(size).fill(0));
        this.spawnTile();
        this.spawnTile();
    }
    spawnTile() {
        const emptyCells = [];
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c] === 0)
                    emptyCells.push({ r, c });
            }
        }
        if (emptyCells.length === 0)
            return;
        const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        this.grid[randomCell.r][randomCell.c] = Math.random() < 0.9 ? 2 : 4;
    }
    slide(row) {
        let filtered = row.filter(val => val !== 0);
        for (let i = 0; i < filtered.length - 1; i++) {
            if (filtered[i] === filtered[i + 1]) {
                filtered[i] = filtered[i] * 2;
                this.score += filtered[i];
                filtered[i + 1] = 0;
            }
        }
        filtered = filtered.filter(val => val !== 0);
        while (filtered.length < this.size)
            filtered.push(0);
        return filtered;
    }
    move(dir) {
        const oldGrid = JSON.stringify(this.grid);
        let workGrid = [...this.grid];
        // Helper functions for matrix transformations
        const reverse = (g) => g.map(row => [...row].reverse());
        const transpose = (g) => g[0].map((_, c) => g.map(row => row[c]));
        if (dir === 'RIGHT')
            workGrid = reverse(workGrid);
        if (dir === 'UP')
            workGrid = transpose(workGrid);
        if (dir === 'DOWN')
            workGrid = reverse(transpose(workGrid));
        workGrid = workGrid.map(row => this.slide(row));
        if (dir === 'RIGHT')
            workGrid = reverse(workGrid);
        if (dir === 'UP')
            workGrid = transpose(workGrid);
        if (dir === 'DOWN')
            workGrid = transpose(reverse(workGrid));
        this.grid = workGrid;
        const moved = JSON.stringify(this.grid) !== oldGrid;
        if (moved)
            this.spawnTile();
        return { moved, won: this.checkWon(), over: this.checkOver() };
    }
    checkWon() {
        return this.grid.some(row => row.some(cell => cell >= this.target));
    }
    checkOver() {
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c] === 0)
                    return false;
                if (r < this.size - 1 && this.grid[r][c] === this.grid[r + 1][c])
                    return false;
                if (c < this.size - 1 && this.grid[r][c] === this.grid[r][c + 1])
                    return false;
            }
        }
        return true;
    }
}
// --- UI & API INTEGRATION ---
class GameManager {
    constructor() {
        this.boardEl = document.getElementById('game-board');
        this.scoreEl = document.getElementById('score-display');
        this.config = window.GAME_CONFIG;
        this.gameOverHandled = false;
        this.engine = new GameEngine(this.config.gridSize, this.config.targetScore);
        this.initUI();
        this.initSSE();
        this.render();
    }
    initUI() {
        this.boardEl.style.gridTemplateColumns = `repeat(${this.config.gridSize}, 1fr)`;
        this.boardEl.style.gridTemplateRows = `repeat(${this.config.gridSize}, 1fr)`;
        // Tile size adapts dynamically to the grid size
        const tileSize = this.config.gridSize > 5 ? '60px' : '80px';
        this.boardEl.style.width = `calc(${tileSize} * ${this.config.gridSize} + 10px * ${this.config.gridSize})`;
        this.boardEl.style.height = this.boardEl.style.width;
        window.addEventListener('keydown', (e) => this.handleInput(e));
    }
    handleInput(e) {
        if (this.gameOverHandled)
            return;
        const keyMap = {
            'ArrowUp': 'UP', 'ArrowDown': 'DOWN', 'ArrowLeft': 'LEFT', 'ArrowRight': 'RIGHT',
            'w': 'UP', 's': 'DOWN', 'a': 'LEFT', 'd': 'RIGHT' // WASD support (Best Practice)
        };
        if (keyMap[e.key]) {
            e.preventDefault();
            const status = this.engine.move(keyMap[e.key]);
            this.render();
            if (status.won || status.over) {
                this.gameOverHandled = true;
                this.saveScore(status.won);
            }
        }
    }
    render() {
        this.boardEl.innerHTML = '';
        this.scoreEl.textContent = this.engine.score.toString();
        for (let r = 0; r < this.config.gridSize; r++) {
            for (let c = 0; c < this.config.gridSize; c++) {
                const val = this.engine.grid[r][c];
                const tile = document.createElement('div');
                tile.className = 'tile';
                if (val > 0) {
                    tile.textContent = val.toString();
                    tile.classList.add(`tile-${val}`);
                    if (val >= 128)
                        tile.classList.add('tile-high');
                }
                this.boardEl.appendChild(tile);
            }
        }
    }
    // --- NETWORK ---
    saveScore(won) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            // Retrieve CSRF token from the meta tag for secure POST request
            const csrfToken = ((_a = document.querySelector('meta[name="csrf-token"]')) === null || _a === void 0 ? void 0 : _a.getAttribute('content')) || '';
            try {
                yield fetch('/api/scores/save/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': csrfToken
                    },
                    body: JSON.stringify({ level_id: this.config.levelId, points: this.engine.score })
                });
                alert(won ? "You Won! Score saved." : "Game Over! Score saved.");
            }
            catch (e) {
                console.error("Failed to save score");
            }
        });
    }
    initSSE() {
        const sse = new EventSource(`/api/leaderboard/${this.config.levelId}/`);
        const listEl = document.getElementById('leaderboard-list');
        sse.onmessage = (event) => {
            const data = JSON.parse(event.data);
            listEl.innerHTML = '';
            if (data.length === 0) {
                listEl.innerHTML = '<li>No records yet</li>';
                return;
            }
            data.forEach((score, idx) => {
                const li = document.createElement('li');
                li.innerHTML = `<span>#${idx + 1} ${score.user}</span> <span>${score.points}</span>`;
                listEl.appendChild(li);
            });
        };
        // Close SSE connection gracefully on page leave
        window.addEventListener('beforeunload', () => sse.close());
    }
}
// Start game instance on load
new GameManager();
