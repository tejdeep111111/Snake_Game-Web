const TILE_SIZE = 20;
const COLUMNS = 20;
const ROWS = 20;

const SPEED_MAP = [200, 150, 100, 75, 45];
const SPEED_NAMES = ['Slow', 'Easy', 'Normal', 'Fast', 'Insane'];

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreL = document.getElementById('score');
const highestScoreL = document.getElementById('highscore');
const message = document.getElementById('message');
const speedSlider = document.getElementById('speed-slider');
const speedLabel = document.getElementById('speed-label');

let snake;
let food;
let direction;
let nextDirection; //Buffered direction
let score;
let highestScore = 0;
let gameOver;
let started;
let loopId;

function init() {
    snake = [
        {x: 7, y: 10},
        {x: 6, y: 10},
        {x: 5, y: 10}
    ];
    direction = {x: 1, y: 0};
    nextDirection = {x: 1, y: 0};
    score = 0;
    gameOver = false;
    started = false;

    scoreL.textContent = 0;
    message.textContent = 'Press Space or tap Play to start';

    spawnFood();
    render();
}

function isOccupiedBySnake(pos) {
    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === pos.x && snake[i].y === pos.y) {
            return true;   // found a segment sitting on this cell
        }
    }
    return false;      // no segment matched — cell is free
}

function spawnFood() {
    let pos;
    do{
        pos = {
            x: Math.floor(Math.random() * COLUMNS),
            y: Math.floor(Math.random() * ROWS)
        };
    } while (isOccupiedBySnake(pos));
    food = pos;
}

function startLoop() {
    if(loopId) {
        clearInterval(loopId);
    }

    const speed = SPEED_MAP[parseInt(speedSlider.value) - 1];
    loopId = setInterval(step, speed);
}

function step() {
    if(!started || gameOver) {
        return;
    }
    //Spread syntax
    direction = {...nextDirection};

    const newHead = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    if (newHead.x < 0 || newHead.y < 0 || newHead.x >= COLUMNS || newHead.y >= ROWS) {
        endGame();
        return;
    }

    // ── Collision: Self ──
    if (isOccupiedBySnake(newHead)) {
        endGame();
        return;
    }

    snake.unshift(newHead);

    if(newHead.x === food.x && newHead.y === food.y) {
        score++;
        scoreL.textContent = score;

        if(score > highestScore) {
            highestScore = score;
            highestScoreL.textContent = highestScore;
        }

        spawnFood();

    } else {
        snake.pop();
    }
    render();
}

function endGame() {
    gameOver = true;
    clearInterval(loopId);   // stops the game loop
    render();                // draws the Game Over overlay
    message.textContent = 'Game Over! Press Space or Play to restart';
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for(let x = 0; x < COLUMNS; x++) {
        for(let y = 0; y < ROWS; y++) {
            ctx.beginPath();
            ctx.arc(
                x * TILE_SIZE + TILE_SIZE/2 ,
                y * TILE_SIZE + TILE_SIZE/2 ,
                1, 0, Math.PI*2
            );
            ctx.fill();
        }
    }
    // 3. Draw food as a red circle
    ctx.fillStyle = '#e24b4a';
    ctx.beginPath();
    ctx.arc(
        food.x * TILE_SIZE + TILE_SIZE / 2,
        food.y * TILE_SIZE + TILE_SIZE / 2,
        TILE_SIZE / 2 - 2,
        0, Math.PI * 2
    );
    ctx.fill();

    // 4. Draw each snake segment
    snake.forEach(function(seg, index) {
        const isHead = index === 0;

        // Head is teal, body is blue
        ctx.fillStyle = isHead ? '#5dcaa5' : '#185fa5';

        const padding = isHead ? 1 : 2;
        const size    = TILE_SIZE - padding * 2;

        // Rounded rectangle for each segment
        ctx.beginPath();
        ctx.roundRect(
            seg.x * TILE_SIZE + padding,
            seg.y * TILE_SIZE + padding,
            size, size,
            isHead ? 5 : 3
        );
        ctx.fill();
    });

    // 5. Draw overlays when game isn't running
    if (gameOver) {
        // Semi-transparent dark overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.textAlign = 'center';

        ctx.fillStyle = '#e8e6de';
        ctx.font = 'bold 28px "Courier New", monospace';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 14);

        ctx.fillStyle = '#6b6a62';
        ctx.font = '14px "Courier New", monospace';
        ctx.fillText('Score: ' + score, canvas.width / 2, canvas.height / 2 + 16);
    }

    if (!started && !gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#6b6a62';
        ctx.font = '13px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Use arrow keys or the buttons below', canvas.width / 2, canvas.height / 2);
    }
}

// ── Keyboard Input ─────────────────────────────────────────────────────────

document.addEventListener('keydown', function(e) {
    // Space = start or restart
    if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (gameOver) { init(); return; }
        if (!started) { started = true; message.textContent = ''; startLoop(); }
        return;
    }

    // Arrow keys change direction
    const directions = {
        ArrowUp:    { x: 0,  y: -1 },
        ArrowDown:  { x: 0,  y:  1 },
        ArrowLeft:  { x: -1, y:  0 },
        ArrowRight: { x: 1,  y:  0 }
    };

    const newDir = directions[e.key];
    if (!newDir) return;

    e.preventDefault();

    // Prevent reversing into yourself
    if (newDir.x !== 0 && direction.x !== 0) return;
    if (newDir.y !== 0 && direction.y !== 0) return;

    nextDirection = newDir;

    // First arrow press also starts the game
    if (!started && !gameOver) {
        started = true;
        message.textContent = '';
        startLoop();
    }
});

// ── On-Screen Button Input ─────────────────────────────────────────────────

function pressDirection(newDir) {
    // Prevent reversing
    if (newDir.x !== 0 && direction.x !== 0) return;
    if (newDir.y !== 0 && direction.y !== 0) return;

    nextDirection = newDir;

    if (!started && !gameOver) {
        started = true;
        message.textContent = '';
        startLoop();
    }
}

document.getElementById('btn-up').addEventListener('click',    () => pressDirection({ x: 0,  y: -1 }));
document.getElementById('btn-down').addEventListener('click',  () => pressDirection({ x: 0,  y:  1 }));
document.getElementById('btn-left').addEventListener('click',  () => pressDirection({ x: -1, y:  0 }));
document.getElementById('btn-right').addEventListener('click', () => pressDirection({ x: 1,  y:  0 }));

document.getElementById('btn-play').addEventListener('click', function() {
    if (gameOver) { init(); return; }
    if (!started) {
        started = true;
        message.textContent = '';
        startLoop();
    }
});

// ── Speed Slider ───────────────────────────────────────────────────────────

speedSlider.addEventListener('input', function() {
    speedLabel.textContent = SPEED_NAMES[this.value - 1];
    if (started && !gameOver) startLoop();   // Restart loop at new speed
});

// ── Kick Off ───────────────────────────────────────────────────────────────

init();