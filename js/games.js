// ==========================================================================
// CYBER ARCADE — 6 COMPLETE PLAYABLE MINI GAMES (KEYBOARD & TOUCH)
// ==========================================================================

let currentGameId = null;
let activeCleanup = null;

const GAME_META = {
  snake: {
    title: 'Neon Snake',
    icon: '🐍',
    instructions: 'Use Arrow Keys, WASD, or the on-screen D-Pad to steer the cyber snake. Collect cyan energy nodes to grow and score points. Avoid walls and your own trail!'
  },
  tictactoe: {
    title: 'Tic Tac Toe AI',
    icon: '✕○',
    instructions: 'You play as X (Neon Cyan). Click or tap any open cell on the 3×3 grid to align three marks horizontally, vertically, or diagonally before the AI (O) does.'
  },
  memory: {
    title: 'Memory Match',
    icon: '❖',
    instructions: 'Flip two cards at a time to uncover matching cyber symbols. Clear all 8 pairs in the lowest number of moves.'
  },
  reaction: {
    title: 'Reaction Test',
    icon: '⚡',
    instructions: 'Click/tap the pad to start. Wait while the pad is RED. As soon as it flashes NEON GREEN, click/tap as fast as possible!'
  },
  guessing: {
    title: 'Number Guessing',
    icon: '🔢',
    instructions: 'The system has generated a secret integer between 1 and 100. Enter your guesses and follow the HIGH / LOW telemetry to crack the code.'
  },
  clickspeed: {
    title: 'Click Speed Test',
    icon: '🖱️',
    instructions: 'Click or tap the target zone as rapidly as possible for 5.0 seconds. Your score is measured in Clicks Per Second (CPS).'
  }
};

function getStoredScore(key, fallback) {
  const val = localStorage.getItem(`yohai_game_${key}`);
  return val !== null ? val : fallback;
}

function setStoredScore(key, val) {
  localStorage.setItem(`yohai_game_${key}`, String(val));
  refreshArcadeBadges();
}

function refreshArcadeBadges() {
  const snakeEl = document.getElementById('best-score-snake');
  const tttEl = document.getElementById('best-score-tictactoe');
  const memEl = document.getElementById('best-score-memory');
  const reactEl = document.getElementById('best-score-reaction');
  const guessEl = document.getElementById('best-score-guessing');
  const cpsEl = document.getElementById('best-score-clickspeed');

  if (snakeEl) snakeEl.textContent = getStoredScore('snake', '0');
  if (tttEl) tttEl.textContent = getStoredScore('tictactoe', '0');
  if (memEl) memEl.textContent = getStoredScore('memory', '--');
  if (reactEl) reactEl.textContent = getStoredScore('reaction', '--');
  if (guessEl) guessEl.textContent = getStoredScore('guessing', '--');
  if (cpsEl) cpsEl.textContent = getStoredScore('clickspeed', '0.0');
}

function stopCurrentGame() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
}

function openGameStage(gameId) {
  stopCurrentGame();
  currentGameId = gameId;
  const meta = GAME_META[gameId];
  if (!meta) return;

  document.getElementById('games-hub-grid')?.classList.add('hidden');
  document.getElementById('game-stage-container')?.classList.remove('hidden');

  document.getElementById('active-game-title').textContent = meta.title;
  document.getElementById('game-start-icon').textContent = meta.icon;
  document.getElementById('game-start-heading').textContent = meta.title;
  document.getElementById('game-instructions-text').textContent = meta.instructions;
  document.getElementById('game-status-text').textContent = 'READY';
  document.getElementById('game-score-text').textContent = '0';

  document.getElementById('game-start-screen').classList.remove('hidden');
  document.getElementById('game-play-area').classList.add('hidden');
  document.getElementById('game-over-screen').classList.add('hidden');
}

function returnToArcadeHub() {
  stopCurrentGame();
  currentGameId = null;
  document.getElementById('game-stage-container')?.classList.add('hidden');
  document.getElementById('games-hub-grid')?.classList.remove('hidden');
}

function finishGame(summaryText, finalScoreDisplay) {
  stopCurrentGame();
  document.getElementById('game-status-text').textContent = 'FINISHED';
  if (finalScoreDisplay !== undefined) {
    document.getElementById('game-score-text').textContent = String(finalScoreDisplay);
  }
  document.getElementById('game-play-area').classList.add('hidden');
  document.getElementById('game-over-summary').textContent = summaryText;
  document.getElementById('game-over-screen').classList.remove('hidden');
}

function startActiveGame() {
  if (!currentGameId) return;
  stopCurrentGame();

  const playArea = document.getElementById('game-play-area');
  playArea.innerHTML = '';
  document.getElementById('game-start-screen').classList.add('hidden');
  document.getElementById('game-over-screen').classList.add('hidden');
  playArea.classList.remove('hidden');
  document.getElementById('game-status-text').textContent = 'PLAYING';

  switch (currentGameId) {
    case 'snake':
      launchSnake(playArea);
      break;
    case 'tictactoe':
      launchTicTacToe(playArea);
      break;
    case 'memory':
      launchMemoryMatch(playArea);
      break;
    case 'reaction':
      launchReactionTest(playArea);
      break;
    case 'guessing':
      launchNumberGuessing(playArea);
      break;
    case 'clickspeed':
      launchClickSpeed(playArea);
      break;
  }
}

/* ==================== 1. NEON SNAKE ==================== */
function launchSnake(container) {
  const size = 320;
  const grid = 16;
  const cells = size / grid;

  container.innerHTML = `
    <canvas id="snake-canvas" width="${size}" height="${size}"></canvas>
    <div class="touch-dpad" aria-label="Touch Controls">
      <div></div>
      <button class="btn btn-ghost btn-sm" data-dir="UP">▲</button>
      <div></div>
      <button class="btn btn-ghost btn-sm" data-dir="LEFT">◀</button>
      <button class="btn btn-ghost btn-sm" data-dir="DOWN">▼</button>
      <button class="btn btn-ghost btn-sm" data-dir="RIGHT">▶</button>
    </div>
  `;

  const canvas = document.getElementById('snake-canvas');
  const ctx = canvas.getContext('2d');

  let snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 }
  ];
  let dx = 1;
  let dy = 0;
  let nextDx = 1;
  let nextDy = 0;
  let score = 0;
  let food = spawnFood();

  function spawnFood() {
    let pos;
    do {
      pos = {
        x: Math.floor(Math.random() * cells),
        y: Math.floor(Math.random() * cells)
      };
    } while (snake.some((s) => s.x === pos.x && s.y === pos.y));
    return pos;
  }

  function setDirection(dir) {
    if (dir === 'UP' && dy === 0) { nextDx = 0; nextDy = -1; }
    if (dir === 'DOWN' && dy === 0) { nextDx = 0; nextDy = 1; }
    if (dir === 'LEFT' && dx === 0) { nextDx = -1; nextDy = 0; }
    if (dir === 'RIGHT' && dx === 0) { nextDx = 1; nextDy = 0; }
  }

  const keyHandler = (e) => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }
    if (key === 'arrowup' || key === 'w') setDirection('UP');
    if (key === 'arrowdown' || key === 's') setDirection('DOWN');
    if (key === 'arrowleft' || key === 'a') setDirection('LEFT');
    if (key === 'arrowright' || key === 'd') setDirection('RIGHT');
  };

  window.addEventListener('keydown', keyHandler);
  container.querySelectorAll('[data-dir]').forEach((btn) => {
    btn.addEventListener('click', () => setDirection(btn.dataset.dir));
  });

  const interval = setInterval(() => {
    dx = nextDx;
    dy = nextDy;
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall or self collision
    if (
      head.x < 0 ||
      head.x >= cells ||
      head.y < 0 ||
      head.y >= cells ||
      snake.some((seg) => seg.x === head.x && seg.y === head.y)
    ) {
      const best = Number(getStoredScore('snake', 0));
      if (score > best) setStoredScore('snake', score);
      finishGame(`You scored ${score} points! Best: ${Math.max(score, best)}.`, score);
      return;
    }

    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      document.getElementById('game-score-text').textContent = String(score);
      food = spawnFood();
    } else {
      snake.pop();
    }

    // Render
    ctx.fillStyle = '#03060e';
    ctx.fillRect(0, 0, size, size);

    // Food
    ctx.fillStyle = '#a855f7';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 10;
    ctx.fillRect(food.x * grid + 2, food.y * grid + 2, grid - 4, grid - 4);

    // Snake
    snake.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#00f3ff' : '#3b82f6';
      ctx.shadowColor = '#00f3ff';
      ctx.shadowBlur = idx === 0 ? 12 : 4;
      ctx.fillRect(seg.x * grid + 1, seg.y * grid + 1, grid - 2, grid - 2);
    });
    ctx.shadowBlur = 0;
  }, 115);

  activeCleanup = () => {
    clearInterval(interval);
    window.removeEventListener('keydown', keyHandler);
  };
}

/* ==================== 2. TIC TAC TOE AI ==================== */
function launchTicTacToe(container) {
  let board = Array(9).fill(null);
  let locked = false;

  const winLines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  function checkWinner(b) {
    for (const [a, c, d] of winLines) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return b.every(Boolean) ? 'DRAW' : null;
  }

  function aiMove() {
    // Try winning move, then block player, else center/random
    const findBest = (mark) => {
      for (const [a, b, c] of winLines) {
        const line = [board[a], board[b], board[c]];
        if (line.filter((v) => v === mark).length === 2 && line.includes(null)) {
          if (board[a] === null) return a;
          if (board[b] === null) return b;
          if (board[c] === null) return c;
        }
      }
      return -1;
    };

    let idx = findBest('O');
    if (idx === -1) idx = findBest('X');
    if (idx === -1 && board[4] === null) idx = 4;
    if (idx === -1) {
      const open = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
      idx = open[Math.floor(Math.random() * open.length)];
    }

    if (idx !== undefined && idx !== -1) {
      board[idx] = 'O';
    }
    render();
    const res = checkWinner(board);
    if (res) handleEnd(res);
    else locked = false;
  }

  function handleEnd(res) {
    locked = true;
    setTimeout(() => {
      if (res === 'X') {
        const wins = Number(getStoredScore('tictactoe', 0)) + 1;
        setStoredScore('tictactoe', wins);
        finishGame(`Victory! You defeated the AI. Total Wins: ${wins}.`, wins);
      } else if (res === 'O') {
        finishGame('AI won this round. Try another strategy!', getStoredScore('tictactoe', 0));
      } else {
        finishGame('Matrix Draw! Neither side broke through.', getStoredScore('tictactoe', 0));
      }
    }, 350);
  }

  function render() {
    container.innerHTML = `<div class="ttt-board">${board
      .map(
        (val, idx) =>
          `<button class="ttt-cell ${val === 'O' ? 'o-mark' : ''}" data-cell="${idx}">${val || ''}</button>`
      )
      .join('')}</div>`;

    container.querySelectorAll('.ttt-cell').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cell);
        if (locked || board[idx]) return;
        board[idx] = 'X';
        render();
        const res = checkWinner(board);
        if (res) {
          handleEnd(res);
          return;
        }
        locked = true;
        setTimeout(aiMove, 260);
      });
    });
  }

  document.getElementById('game-score-text').textContent = getStoredScore('tictactoe', '0');
  render();
  activeCleanup = () => { locked = true; };
}

/* ==================== 3. MEMORY MATCH ==================== */
function launchMemoryMatch(container) {
  const symbols = ['⚡', '◈', '❖', '⌘', '🚀', '🔮', '🧬', '🛡️'];
  const deck = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
  let flipped = [];
  let matched = new Set();
  let moves = 0;
  let busy = false;

  function render() {
    container.innerHTML = `<div class="memory-grid">${deck
      .map((sym, idx) => {
        const isOpen = flipped.includes(idx) || matched.has(idx);
        return `<button class="mem-card ${isOpen ? 'flipped' : ''}" data-idx="${idx}">${
          isOpen ? sym : '?'
        }</button>`;
      })
      .join('')}</div>`;

    container.querySelectorAll('.mem-card').forEach((card) => {
      card.addEventListener('click', () => {
        const idx = Number(card.dataset.idx);
        if (busy || flipped.includes(idx) || matched.has(idx)) return;

        flipped.push(idx);
        render();

        if (flipped.length === 2) {
          moves += 1;
          document.getElementById('game-score-text').textContent = `${moves} moves`;
          const [first, second] = flipped;

          if (deck[first] === deck[second]) {
            matched.add(first);
            matched.add(second);
            flipped = [];
            render();

            if (matched.size === deck.length) {
              const prevBest = getStoredScore('memory', '--');
              if (prevBest === '--' || moves < Number(prevBest)) {
                setStoredScore('memory', moves);
              }
              finishGame(`All 8 pairs matched in ${moves} moves!`, `${moves} moves`);
            }
          } else {
            busy = true;
            setTimeout(() => {
              flipped = [];
              busy = false;
              render();
            }, 650);
          }
        }
      });
    });
  }

  document.getElementById('game-score-text').textContent = '0 moves';
  render();
  activeCleanup = () => { busy = true; };
}

/* ==================== 4. REACTION TEST ==================== */
function launchReactionTest(container) {
  let state = 'waiting'; // 'waiting' | 'ready'
  let startTime = 0;
  let timer = null;

  container.innerHTML = `
    <div id="reaction-pad" class="reaction-pad waiting">
      <div>WAIT FOR GREEN...</div>
      <div class="mono-xs" style="margin-top:8px;">Do not click yet</div>
    </div>
  `;

  const pad = document.getElementById('reaction-pad');
  const delay = 1500 + Math.floor(Math.random() * 2800);

  timer = setTimeout(() => {
    state = 'ready';
    startTime = performance.now();
    pad.className = 'reaction-pad ready';
    pad.innerHTML = `<div>CLICK NOW!</div><div class="mono-xs" style="margin-top:8px;">Signal active</div>`;
  }, delay);

  pad.addEventListener('click', () => {
    if (state === 'waiting') {
      clearTimeout(timer);
      finishGame('Too early! You clicked before the signal turned green.', 'FALSE START');
    } else if (state === 'ready') {
      const ms = Math.round(performance.now() - startTime);
      const prevBest = getStoredScore('reaction', '--');
      if (prevBest === '--' || ms < Number(prevBest)) {
        setStoredScore('reaction', ms);
      }
      finishGame(`Neural response time: ${ms} ms!`, `${ms} ms`);
    }
  });

  activeCleanup = () => clearTimeout(timer);
}

/* ==================== 5. NUMBER GUESSING ==================== */
function launchNumberGuessing(container) {
  const secret = Math.floor(Math.random() * 100) + 1;
  let attempts = 0;

  container.innerHTML = `
    <div style="max-width: 360px; width: 100%; text-align:center;">
      <p id="guess-feedback" class="mono-xs cyan" style="margin-bottom: 14px; font-size: 0.9rem;">
        Enter a number between 1 and 100
      </p>
      <form id="guess-form" style="display:flex; gap:10px;">
        <input type="number" id="guess-input" class="form-input" min="1" max="100" placeholder="1 - 100" required />
        <button type="submit" class="btn btn-primary">Guess</button>
      </form>
    </div>
  `;

  const input = document.getElementById('guess-input');
  const feedback = document.getElementById('guess-feedback');
  input.focus();

  document.getElementById('guess-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = Number(input.value);
    if (!val || val < 1 || val > 100) return;

    attempts += 1;
    document.getElementById('game-score-text').textContent = `${attempts} tries`;

    if (val === secret) {
      const prevBest = getStoredScore('guessing', '--');
      if (prevBest === '--' || attempts < Number(prevBest)) {
        setStoredScore('guessing', attempts);
      }
      finishGame(`Code cracked! The number was ${secret}. Solved in ${attempts} attempts.`, `${attempts} tries`);
    } else if (val < secret) {
      feedback.textContent = `⬆️ ${val} is TOO LOW — aim higher!`;
      feedback.className = 'mono-xs purple';
      input.value = '';
      input.focus();
    } else {
      feedback.textContent = `⬇️ ${val} is TOO HIGH — aim lower!`;
      feedback.className = 'mono-xs cyan';
      input.value = '';
      input.focus();
    }
  });

  activeCleanup = () => {};
}

/* ==================== 6. CLICK SPEED TEST ==================== */
function launchClickSpeed(container) {
  const durationSec = 5;
  let clicks = 0;
  let started = false;
  let interval = null;
  let endTime = 0;

  container.innerHTML = `
    <div id="cps-pad" class="reaction-pad idle">
      <div id="cps-main-label">CLICK TO START 5s SPRINT</div>
      <div id="cps-sub-label" class="mono-xs" style="margin-top:8px;">Clicks: 0 | Time: 5.0s</div>
    </div>
  `;

  const pad = document.getElementById('cps-pad');
  const mainLbl = document.getElementById('cps-main-label');
  const subLbl = document.getElementById('cps-sub-label');

  pad.addEventListener('click', () => {
    if (!started) {
      started = true;
      endTime = performance.now() + durationSec * 1000;
      pad.className = 'reaction-pad ready';
      mainLbl.textContent = 'TAP FAST!';

      interval = setInterval(() => {
        const remaining = Math.max(0, (endTime - performance.now()) / 1000);
        subLbl.textContent = `Clicks: ${clicks} | Time: ${remaining.toFixed(1)}s`;
        if (remaining <= 0) {
          clearInterval(interval);
          const cps = (clicks / durationSec).toFixed(1);
          const prevBest = Number(getStoredScore('clickspeed', 0));
          if (Number(cps) > prevBest) {
            setStoredScore('clickspeed', cps);
          }
          finishGame(`${clicks} clicks in 5 seconds (${cps} CPS)!`, `${cps} CPS`);
        }
      }, 60);
    }

    clicks += 1;
    document.getElementById('game-score-text').textContent = `${clicks} clicks`;
  });

  activeCleanup = () => clearInterval(interval);
}

export function initGamesModule() {
  refreshArcadeBadges();

  document.querySelectorAll('.launch-game-btn').forEach((btn) => {
    btn.addEventListener('click', () => openGameStage(btn.dataset.game));
  });

  document.getElementById('game-back-btn')?.addEventListener('click', returnToArcadeHub);
  document.getElementById('game-exit-btn')?.addEventListener('click', returnToArcadeHub);
  document.getElementById('game-start-btn')?.addEventListener('click', startActiveGame);
  document.getElementById('game-restart-btn')?.addEventListener('click', startActiveGame);
}
