
/**
 * Yohai Is a Dev
 * Six Playable Mini Games
 */

let currentGameId = null;
let activeCleanup = null;

const GAME_META = {
  snake: { title: 'Neon Snake', icon: '🐍' },
  memory: { title: 'Memory Match', icon: '🧠' },
  reaction: { title: 'Reaction Test', icon: '⚡' },
  clicker: { title: 'Cyber Clicker', icon: '🖱️' },
  breakout: { title: 'Neon Breakout', icon: '🧱' },
  tictactoe: { title: 'Tic Tac Toe', icon: '❌' }
};

function getElement(id) {
  return document.getElementById(id);
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function getGameContainer() {
  return getElement('game-container');
}

function addButton(parent, label, callback) {
  const button = createElement('button', 'game-button', label);
  button.type = 'button';
  button.addEventListener('click', callback);
  parent.appendChild(button);
  return button;
}

function setGameTitle() {
  const title = getElement('game-player-title');
  if (title && currentGameId) {
    title.textContent = GAME_META[currentGameId].title;
  }
}

function startGame(id) {
  stopCurrentGame();

  if (!GAME_META[id]) return;

  const container = getGameContainer();
  const player = getElement('game-player');

  if (!container || !player) return;

  currentGameId = id;
  player.hidden = false;
  container.replaceChildren();

  setGameTitle();

  const cleanup = {
    snake: startSnake,
    memory: startMemory,
    reaction: startReaction,
    clicker: startClicker,
    breakout: startBreakout,
    tictactoe: startTicTacToe
  }[id](container);

  activeCleanup = typeof cleanup === 'function' ? cleanup : null;
}

function stopCurrentGame() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const container = getGameContainer();
  if (container) container.replaceChildren();

  const player = getElement('game-player');
  if (player) player.hidden = true;

  currentGameId = null;
}

function startSnake(container) {
  const board = createElement('div', 'snake-board');
  const score = createElement('p', 'game-score', 'Score: 0');
  const restart = addButton(container, 'Restart', () => startGame('snake'));

  container.append(score, board, restart);

  const size = 12;
  let snake = [{ x: 5, y: 5 }];
  let food = { x: 8, y: 8 };
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let points = 0;
  let alive = true;

  function placeFood() {
    do {
      food = {
        x: Math.floor(Math.random() * size),
        y: Math.floor(Math.random() * size)
      };
    } while (snake.some((part) =>
      part.x === food.x && part.y === food.y
    ));
  }

  function draw() {
    board.replaceChildren();

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const cell = createElement('div', 'snake-cell');

        if (snake.some((part) => part.x === x && part.y === y)) {
          cell.classList.add('snake-body');
        }

        if (food.x === x && food.y === y) {
          cell.classList.add('snake-food');
        }

        board.appendChild(cell);
      }
    }
  }

  function tick() {
    if (!alive) return;

    direction = nextDirection;

    const head = {
      x: snake[0].x + direction.x,
      y: snake[0].y + direction.y
    };

    const ate = head.x === food.x && head.y === food.y;

    const collisionBody = ate ? snake : snake.slice(0, -1);

    if (
      head.x < 0 || head.y < 0 ||
      head.x >= size || head.y >= size ||
      collisionBody.some((part) =>
        part.x === head.x && part.y === head.y
      )
    ) {
      alive = false;
      score.textContent = `Game Over! Score: ${points}`;
      return;
    }

    snake.unshift(head);

    if (ate) {
      points++;
      score.textContent = `Score: ${points}`;
      placeFood();
    } else {
      snake.pop();
    }

    draw();
  }

  function onKey(event) {
    const keys = {
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      w: { x: 0, y: -1 },
      s: { x: 0, y: 1 },
      a: { x: -1, y: 0 },
      d: { x: 1, y: 0 }
    };

    const next = keys[event.key] || keys[event.key.toLowerCase()];

    if (next) {
      event.preventDefault();

      if (
        next.x !== -direction.x ||
        next.y !== -direction.y
      ) {
        nextDirection = next;
      }
    }
  }

  document.addEventListener('keydown', onKey);

  const timer = window.setInterval(tick, 140);
  draw();

  return () => {
    window.clearInterval(timer);
    document.removeEventListener('keydown', onKey);
  };
}

function startMemory(container) {
  const score = createElement('p', 'game-score', 'Find all matching pairs!');
  const board = createElement('div', 'memory-board');

  container.append(score, board);

  const symbols = ['🚀', '🎮', '💎', '👾', '⚡', '🌙', '🔥', '⭐'];
  const cards = [...symbols, ...symbols]
    .sort(() => Math.random() - 0.5);

  let first = null;
  let locked = false;
  let matches = 0;

  cards.forEach((symbol, index) => {
    const button = createElement('button', 'memory-card', '?');
    button.type = 'button';

    button.addEventListener('click', () => {
      if (
        locked ||
        button.classList.contains('matched') ||
        button === first
      ) return;

      button.textContent = symbol;
      button.classList.add('revealed');

      if (!first) {
        first = button;
        return;
      }

      if (first.textContent === symbol) {
        first.classList.add('matched');
        button.classList.add('matched');
        first = null;
        matches++;

        if (matches === symbols.length) {
          score.textContent = 'You won! All pairs found!';
        }
      } else {
        locked = true;
        const previous = first;
        first = null;

        window.setTimeout(() => {
          previous.textContent = '?';
          button.textContent = '?';
          previous.classList.remove('revealed');
          button.classList.remove('revealed');
          locked = false;
        }, 800);
      }
    });

    button.dataset.index = String(index);
    board.appendChild(button);
  });

  addButton(container, 'Restart', () => startGame('memory'));

  return () => {};
}

function startReaction(container) {
  const message = createElement('p', 'game-score', 'Press Start when ready.');
  const area = createElement('button', 'reaction-area', 'Start');
  area.type = 'button';

  let state = 'idle';
  let startTime = 0;
  let timer = null;

  function reset() {
    if (timer) window.clearTimeout(timer);
    timer = null;
    state = 'idle';
    area.textContent = 'Start';
    area.className = 'reaction-area';
    message.textContent = 'Press Start when ready.';
  }

  area.addEventListener('click', () => {
    if (state === 'idle') {
      state = 'waiting';
      area.textContent = 'Wait for green...';
      area.classList.add('waiting');

      timer = window.setTimeout(() => {
        state = 'ready';
        startTime = performance.now();
        area.textContent = 'CLICK NOW!';
        area.classList.remove('waiting');
        area.classList.add('ready');
      }, 1500 + Math.random() * 2500);

      return;
    }

    if (state === 'waiting') {
      if (timer) window.clearTimeout(timer);
      state = 'idle';
      message.textContent = 'Too early! Try again.';
      area.textContent = 'Start Again';
      area.className = 'reaction-area';
      return;
    }

    if (state === 'ready') {
      const reaction = Math.round(performance.now() - startTime);
      message.textContent = `Your reaction time: ${reaction} ms`;
      area.textContent = 'Try Again';
      area.className = 'reaction-area';
      state = 'idle';
    }
  });

  container.append(message, area);
  addButton(container, 'Reset', reset);

  return () => {
    if (timer) window.clearTimeout(timer);
  };
}

function startClicker(container) {
  const score = createElement('p', 'game-score', 'Score: 0');
  const time = createElement('p', 'game-score', 'Time: 10');

  let points = 0;
  let seconds = 10;
  let running = true;

  const clickButton = addButton(container, 'CLICK!', () => {
    if (!running) return;
    points++;
    score.textContent = `Score: ${points}`;
  });

  container.prepend(score, time);

  const timer = window.setInterval(() => {
    seconds--;
    time.textContent = `Time: ${seconds}`;

    if (seconds <= 0) {
      running = false;
      clickButton.disabled = true;
      clickButton.textContent = 'Finished!';
      time.textContent = `Final Score: ${points}`;
      window.clearInterval(timer);
    }
  }, 1000);

  addButton(container, 'Restart', () => startGame('clicker'));

  return () => window.clearInterval(timer);
}

function startBreakout(container) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 320;
  canvas.className = 'breakout-canvas';

  const score = createElement('p', 'game-score', 'Score: 0');
  container.append(score, canvas);

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    score.textContent = 'Your browser does not support this game.';
    return () => {};
  }

  let x = 240;
  let y = 250;
  let dx = 3;
  let dy = -3;
  let paddle = 190;
  let points = 0;
  let running = true;

  const bricks = [];

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      bricks.push({
        x: 12 + col * 58,
        y: 25 + row * 25,
        active: true
      });
    }
  }

  function draw() {
    if (!running) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#00eaff';
    ctx.fill();

    ctx.fillStyle = '#a855f7';
    ctx.fillRect(paddle, 295, 100, 10);

    bricks.forEach((brick) => {
      if (!brick.active) return;
      ctx.fillStyle = '#00eaff';
      ctx.fillRect(brick.x, brick.y, 50, 14);
    });

    x += dx;
    y += dy;

    if (x < 7 || x > canvas.width - 7) dx *= -1;
    if (y < 7) dy *= -1;

    if (y > 285 && y < 305 && x > paddle && x < paddle + 100) {
      dy = -Math.abs(dy);
    }

    bricks.forEach((brick) => {
      if (
        brick.active &&
        x >= brick.x &&
        x <= brick.x + 50 &&
        y >= brick.y &&
        y <= brick.y + 14
      ) {
        brick.active = false;
        dy *= -1;
        points++;
        score.textContent = `Score: ${points}`;
      }
    });

    if (y > canvas.height) {
      running = false;
      score.textContent = `Game Over! Score: ${points}`;
    }

    if (bricks.every((brick) => !brick.active)) {
      running = false;
      score.textContent = `You won! Score: ${points}`;
    }

    if (running) animationFrame = requestAnimationFrame(draw);
  }

  function movePaddle(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    paddle = Math.max(
      0,
      Math.min(380, (event.clientX - rect.left) * scale - 50)
    );
  }

  canvas.addEventListener('pointermove', movePaddle);

  let animationFrame = requestAnimationFrame(draw);

  addButton(container, 'Restart', () => startGame('breakout'));

  return () => {
    running = false;
    cancelAnimationFrame(animationFrame);
    canvas.removeEventListener('pointermove', movePaddle);
  };
}

function startTicTacToe(container) {
  const status = createElement('p', 'game-score', 'Player X turn');
  const board = createElement('div', 'tic-tac-toe-board');

  let cells = Array(9).fill('');
  let turn = 'X';
  let finished = false;

  function checkWinner() {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    return lines.find(([a, b, c]) =>
      cells[a] &&
      cells[a] === cells[b] &&
      cells[a] === cells[c]
    );
  }

  function render() {
    board.replaceChildren();

    cells.forEach((value, index) => {
      const button = createElement('button', 'tic-cell', value || ' ');
      button.type = 'button';

      button.addEventListener('click', () => {
        if (finished || cells[index]) return;

        cells[index] = turn;

        if (checkWinner()) {
          finished = true;
          status.textContent = `Player ${turn} wins!`;
        } else if (cells.every(Boolean)) {
          finished = true;
          status.textContent = 'It is a draw!';
        } else {
          turn = turn === 'X' ? 'O' : 'X';
          status.textContent = `Player ${turn} turn`;
        }

        render();
      });

      board.appendChild(button);
    });
  }

  container.append(status, board);

  addButton(container, 'Restart', () => startGame('tictactoe'));

  render();

  return () => {};
}

export function initializeGames() {
  document.querySelectorAll('[data-game]').forEach((button) => {
    button.addEventListener('click', () => {
      startGame(button.dataset.game);
    });
  });

  getElement('close-game-btn')
    ?.addEventListener('click', stopCurrentGame);
}
