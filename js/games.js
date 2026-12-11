/**
 * Yohai Is a Dev
 * Arcade: six mini games made from scratch.
 * Snake, Breakout, Stack, Memory Match, Reaction Test, Tic Tac Toe.
 * Shared pieces: a stage with score and best, sound, particles, a loop.
 */

const C = {
  wall: '#1c2fe8', deep: '#1424b8', lacquer: '#0c0d16', lacquer2: '#171827',
  yellow: '#ffd400', orange: '#ff5a1f', pink: '#ff4fa3', green: '#18c08a',
  sky: '#7cc7ff', paper: '#f4f1ea', ink: '#14141c'
};
const SHELLS = [C.orange, C.yellow, C.pink, C.green, C.sky, C.paper];

let activeCleanup = null;
let currentId = null;

/* ---------- small helpers ---------- */

function $(id) { return document.getElementById(id); }

function node(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, String(value));
  } catch { /* storage may be blocked */ }
  return null;
}

/* ---------- sound ---------- */

const sfx = { ctx: null, on: store('yd-sound') !== 'off' };

function beep(freq = 440, dur = 0.08, type = 'square', vol = 0.05, slide = 0) {
  if (!sfx.on) return;
  try {
    sfx.ctx = sfx.ctx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = sfx.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* audio is optional */ }
}

/* ---------- particles ---------- */

function burst(list, x, y, color, n = 12, speed = 160) {
  if (reduceMotion()) return;
  for (let i = 0; i < n; i += 1) {
    const a = rand(0, Math.PI * 2);
    const s = rand(speed * 0.3, speed);
    list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.3, 0.7), max: 0.7, color, size: rand(2, 5) });
  }
}

function stepParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) { list.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 240 * dt;
  }
}

function drawParticles(ctx, list) {
  list.forEach((p) => {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  });
  ctx.globalAlpha = 1;
}

/* ---------- loop and input ---------- */

function runLoop(update) {
  let id = 0;
  let last = performance.now();
  let dead = false;
  const frame = (t) => {
    if (dead) return;
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    update(dt);
    id = requestAnimationFrame(frame);
  };
  id = requestAnimationFrame(frame);
  return () => { dead = true; cancelAnimationFrame(id); };
}

function onKeys(handler, blockKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']) {
  const fn = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const onButton = tag === 'BUTTON' && document.activeElement.closest('.gm-overlay, .ttt-board, .mm-board, .ttt-modes, .ttt-status');
    const action = event.key === ' ' || event.key === 'Enter';
    if (onButton && action) return; // let the focused button activate itself
    if (event.repeat && action) return;
    if (blockKeys.includes(event.key)) event.preventDefault();
    handler(event);
  };
  document.addEventListener('keydown', fn);
  return () => document.removeEventListener('keydown', fn);
}

function onSwipe(el, handler) {
  let sx = 0;
  let sy = 0;
  let on = false;
  const down = (e) => { on = true; sx = e.clientX; sy = e.clientY; };
  const up = (e) => {
    if (!on) return;
    on = false;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) handler(dx > 0 ? 'right' : 'left');
    else handler(dy > 0 ? 'down' : 'up');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); };
}

/* ---------- the stage every game sits in ---------- */

function buildStage(container, { id, w, h, lowerBetter = false, unit = '', canvas = true }) {
  const root = node('div', 'gm');
  const hud = node('div', 'gm-hud');
  const scoreBox = node('p', 'gm-score');
  const bestBox = node('p', 'gm-best');
  hud.append(scoreBox, bestBox);

  const frame = node('div', 'gm-frame');
  let cv = null;
  let ctx = null;
  if (canvas) {
    cv = node('canvas', 'gm-canvas');
    cv.width = w;
    cv.height = h;
    cv.style.aspectRatio = `${w} / ${h}`;
    cv.style.maxWidth = `${w}px`;
    ctx = cv.getContext('2d');
    frame.appendChild(cv);
  }

  const overlay = node('div', 'gm-overlay');
  const oTitle = node('h3', 'gm-o-title');
  const oText = node('p', 'gm-o-text');
  const oBtn = node('button', 'btn btn-primary gm-o-btn');
  oBtn.type = 'button';
  overlay.append(oTitle, oText, oBtn);
  overlay.hidden = true;
  frame.appendChild(overlay);

  root.append(hud, frame);
  container.appendChild(root);

  const key = `yd-best-${id}`;
  const readBest = () => { const v = store(key); return v === null ? null : Number(v); };
  const label = (v) => (v === null ? '-' : `${v}${unit}`);

  const stage = {
    root, frame, canvas: cv, ctx, w, h,
    setScore(v) {
      const text = `Score ${v}${unit}`;
      if (scoreBox.textContent === text) return;
      scoreBox.textContent = text;
      if (v) { scoreBox.classList.remove('is-pop'); void scoreBox.offsetWidth; scoreBox.classList.add('is-pop'); }
    },
    setText(t) { scoreBox.textContent = t; },
    best: readBest(),
    submit(score) {
      const best = readBest();
      const better = best === null || (lowerBetter ? score < best : score > best);
      if (better) { store(key, score); stage.best = score; }
      bestBox.textContent = `Best ${label(readBest())}`;
      return better;
    },
    showOverlay({ title, text = '', button = 'Play', onClick }) {
      oTitle.textContent = title;
      oText.textContent = text;
      oBtn.textContent = button;
      oBtn.onclick = () => { overlay.hidden = true; onClick(); };
      overlay.hidden = false;
      oBtn.focus({ preventScroll: true });
    },
    hideOverlay() { overlay.hidden = true; },
    overlayOpen: () => !overlay.hidden
  };

  bestBox.textContent = `Best ${label(readBest())}`;
  stage.setScore(0);
  return stage;
}

function drawBoardBg(ctx, w, h, cell) {
  ctx.fillStyle = C.lacquer;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.lacquer2;
  for (let y = 0; y < h / cell; y += 1) {
    for (let x = 0; x < w / cell; x += 1) {
      if ((x + y) % 2 === 0) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}

/* =========================================
   1. SNAKE
========================================= */

function startSnake(container) {
  const N = 20;
  const S = 26;
  const st = buildStage(container, { id: 'snake', w: N * S, h: N * S });
  const { ctx } = st;
  let snake; let dir; let queue; let food; let star; let score; let alive; let running;
  let step; let acc; let slow; let shake; let t = 0;
  const parts = [];

  const free = () => {
    let p;
    do { p = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
    while (snake.some((s) => s.x === p.x && s.y === p.y) || (food && food.x === p.x && food.y === p.y));
    return p;
  };

  function reset() {
    snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
    dir = { x: 1, y: 0 };
    queue = [];
    score = 0; alive = true; running = false;
    step = 0.13; acc = 0; slow = 0; shake = 0; star = null; food = null;
    food = free();
    st.setScore(0);
  }

  function turn(name) {
    const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const d = map[name];
    if (!d) return;
    const last = queue.length ? queue[queue.length - 1] : dir;
    if (d.x === -last.x && d.y === -last.y) return;
    if (d.x === last.x && d.y === last.y) return;
    if (queue.length < 2) queue.push(d);
    if (!running && alive) { running = true; st.hideOverlay(); }
  }

  function die() {
    alive = false; running = false; shake = 0.35;
    beep(180, 0.4, 'sawtooth', 0.07, -140);
    snake.forEach((s) => burst(parts, s.x * S + S / 2, s.y * S + S / 2, C.yellow, 2, 200));
    const newBest = st.submit(score);
    st.showOverlay({
      title: newBest && score > 0 ? 'New best!' : 'Game over',
      text: `You ate ${score} ${score === 1 ? 'point' : 'points'}.`,
      button: 'Play again',
      onClick: () => { reset(); running = true; }
    });
  }

  function advance() {
    if (queue.length) dir = queue.shift();
    const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || snake.slice(0, -1).some((s) => s.x === h.x && s.y === h.y)) { die(); return; }
    snake.unshift(h);
    let grew = false;
    if (h.x === food.x && h.y === food.y) {
      score += 1; grew = true;
      beep(520 + Math.min(score, 20) * 14, 0.09, 'square', 0.05, 200);
      burst(parts, h.x * S + S / 2, h.y * S + S / 2, C.pink, 12);
      food = free();
      step = Math.max(0.07, step - 0.0025);
      if (!star && Math.random() < 0.22) star = { ...free(), ttl: 7 };
    } else if (star && h.x === star.x && h.y === star.y) {
      score += 5; grew = true; slow = 3.5;
      beep(760, 0.25, 'triangle', 0.06, 500);
      burst(parts, h.x * S + S / 2, h.y * S + S / 2, C.yellow, 24, 240);
      star = null;
    }
    if (!grew) snake.pop();
    st.setScore(score);
  }

  function draw() {
    ctx.save();
    if (shake > 0 && !reduceMotion()) ctx.translate(rand(-5, 5) * shake * 3, rand(-5, 5) * shake * 3);
    drawBoardBg(ctx, N * S, N * S, S);

    // food
    const pulse = 1 + Math.sin(t * 7) * 0.12;
    ctx.fillStyle = C.pink;
    ctx.beginPath();
    ctx.arc(food.x * S + S / 2, food.y * S + S / 2, (S / 2 - 4) * pulse, 0, Math.PI * 2);
    ctx.fill();

    // star
    if (star) {
      ctx.save();
      ctx.translate(star.x * S + S / 2, star.y * S + S / 2);
      ctx.rotate(t * 2);
      ctx.fillStyle = star.ttl < 2 && Math.floor(t * 8) % 2 ? C.paper : C.yellow;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 ? 5 : 12;
        const a = (i / 10) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // body, tail to head
    for (let i = snake.length - 1; i >= 0; i -= 1) {
      const s = snake[i];
      const k = i / Math.max(1, snake.length - 1);
      ctx.fillStyle = i === 0 ? C.yellow : (k > 0.55 ? C.orange : C.yellow);
      ctx.globalAlpha = i === 0 ? 1 : 1 - k * 0.45;
      roundRect(ctx, s.x * S + 2, s.y * S + 2, S - 4, S - 4, i === 0 ? 9 : 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const h = snake[0];
    ctx.fillStyle = C.ink;
    const ex = dir.x * 4; const ey = dir.y * 4;
    const px = -dir.y * 5; const py = dir.x * 5;
    [1, -1].forEach((sgn) => {
      ctx.beginPath();
      ctx.arc(h.x * S + S / 2 + ex + px * sgn, h.y * S + S / 2 + ey + py * sgn, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });
    drawParticles(ctx, parts);
    ctx.restore();
    if (slow > 0) {
      ctx.fillStyle = C.sky; ctx.font = '700 14px Atkinson Hyperlegible, sans-serif';
      ctx.fillText('SLOW', 10, 20);
    }
  }

  reset();
  const stopLoop = runLoop((dt) => {
    t += dt;
    shake = Math.max(0, shake - dt);
    stepParticles(parts, dt);
    if (running && alive) {
      if (star) { star.ttl -= dt; if (star.ttl <= 0) star = null; }
      slow = Math.max(0, slow - dt);
      acc += dt;
      const interval = slow > 0 ? step * 1.6 : step;
      while (acc >= interval && alive) { acc -= interval; advance(); }
    }
    draw();
  });

  const keyMap = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  const stopKeys = onKeys((e) => { if (keyMap[e.key]) turn(keyMap[e.key]); else if (e.key === ' ' && alive && !st.overlayOpen()) {
      running = false;
      st.showOverlay({ title: 'Paused', text: 'Take a breath. Any arrow key also resumes.', button: 'Resume', onClick: () => { running = true; } });
    }
  });
  const stopSwipe = onSwipe(st.canvas, turn);

  st.showOverlay({ title: 'Ready', text: 'Arrow keys, WASD or swipe. Stars give 5 points and slow time.', button: 'Start', onClick: () => { running = true; } });
  return () => { stopLoop(); stopKeys(); stopSwipe(); };
}

/* =========================================
   2. BREAKOUT
========================================= */

function startBreakout(container) {
  const W = 640; const H = 480;
  const st = buildStage(container, { id: 'breakout', w: W, h: H });
  const { ctx } = st;
  const ROWS = [C.pink, C.orange, C.yellow, C.green, C.sky, C.paper];
  const BW = 58; const BH = 22; const GAP = 4; const OX = 11; const OY = 56;
  let bricks; let balls; let pad; let drops; let score; let lives; let level; let launched; let widen; let slowT; let over;
  let shake = 0;
  const parts = [];
  let left = false; let right = false; let t = 0;

  function makeBricks() {
    bricks = [];
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 10; c += 1) {
        const skip = level > 1 && (r + c * (level % 3 + 1)) % 7 === 0;
        if (!skip) bricks.push({ x: OX + c * (BW + GAP), y: OY + r * (BH + GAP), color: ROWS[r], row: r, alive: true });
      }
    }
  }

  function serve() {
    launched = false;
    balls = [{ x: pad.x + pad.w / 2, y: H - 52, vx: 0, vy: 0, r: 8 }];
  }

  function reset() {
    pad = { x: W / 2 - 50, w: 100, h: 14 };
    score = 0; lives = 3; level = 1; drops = []; widen = 0; slowT = 0; over = false;
    makeBricks(); serve();
    st.setScore(0);
  }

  function launch() {
    if (launched || over || st.overlayOpen()) return;
    launched = true;
    const sp = 300 + level * 26;
    balls[0].vx = sp * 0.35; balls[0].vy = -sp;
    beep(300, 0.08, 'square', 0.04, 200);
  }

  function loseBall() {
    lives -= 1;
    shake = 0.3;
    beep(140, 0.35, 'sawtooth', 0.07, -90);
    if (lives <= 0) {
      over = true;
      const nb = st.submit(score);
      st.showOverlay({ title: nb && score > 0 ? 'New best!' : 'Out of balls', text: `Score ${score}, level ${level}.`, button: 'Play again', onClick: () => { reset(); } });
    } else {
      pad.w = 100; widen = 0;
      serve();
    }
  }

  function update(dt) {
    t += dt;
    shake = Math.max(0, shake - dt);
    stepParticles(parts, dt);
    if (over) return;

    const speedPad = 520;
    if (left) pad.x -= speedPad * dt;
    if (right) pad.x += speedPad * dt;
    pad.x = clamp(pad.x, 0, W - pad.w);
    if (widen > 0) { widen -= dt; pad.w = lerpTo(pad.w, 160, dt * 10); } else { pad.w = lerpTo(pad.w, 100, dt * 10); }
    pad.x = clamp(pad.x, 0, W - pad.w);
    if (slowT > 0) slowT -= dt;
    const timeScale = slowT > 0 ? 0.65 : 1;

    if (!launched) { balls[0].x = pad.x + pad.w / 2; balls[0].y = H - 52; }

    balls.forEach((b) => {
      if (!launched) return;
      b.x += b.vx * dt * timeScale;
      b.y += b.vy * dt * timeScale;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); beep(260, 0.03, 'square', 0.03); }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); beep(260, 0.03, 'square', 0.03); }
      if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); beep(260, 0.03, 'square', 0.03); }

      // paddle
      const py = H - 36;
      if (b.vy > 0 && b.y + b.r >= py && b.y - b.r <= py + pad.h && b.x >= pad.x - 4 && b.x <= pad.x + pad.w + 4) {
        const hit = clamp((b.x - (pad.x + pad.w / 2)) / (pad.w / 2), -1, 1);
        const sp = Math.min(640, Math.hypot(b.vx, b.vy) * 1.012);
        const ang = hit * 1.05;
        b.vx = Math.sin(ang) * sp;
        b.vy = -Math.cos(ang) * sp;
        b.y = py - b.r;
        beep(380, 0.05, 'square', 0.05, 120);
      }

      // bricks
      for (const br of bricks) {
        if (!br.alive) continue;
        const nx = clamp(b.x, br.x, br.x + BW);
        const ny = clamp(b.y, br.y, br.y + BH);
        const dx = b.x - nx; const dy = b.y - ny;
        if (dx * dx + dy * dy < b.r * b.r) {
          br.alive = false;
          if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1; else b.vy *= -1;
          score += (6 - br.row) * 10;
          st.setScore(score);
          burst(parts, br.x + BW / 2, br.y + BH / 2, br.color, 10);
          beep(520 + (5 - br.row) * 70, 0.06, 'square', 0.04, 120);
          if (Math.random() < 0.16) {
            const kind = ['wide', 'multi', 'slow'][Math.floor(Math.random() * 3)];
            drops.push({ x: br.x + BW / 2, y: br.y, kind });
          }
          break;
        }
      }
    });

    balls = balls.filter((b) => b.y - b.r < H + 20);
    if (launched && !balls.length) loseBall();

    // drops
    drops.forEach((d) => { d.y += 120 * dt; });
    drops = drops.filter((d) => {
      const py = H - 36;
      if (d.y > py - 8 && d.y < py + pad.h + 8 && d.x > pad.x - 8 && d.x < pad.x + pad.w + 8) {
        if (d.kind === 'wide') widen = 12;
        if (d.kind === 'slow') slowT = 8;
        if (d.kind === 'multi' && balls[0]) {
          const b = balls[0];
          balls.push({ x: b.x, y: b.y, vx: -b.vx, vy: b.vy, r: 8 }, { x: b.x, y: b.y, vx: b.vx * 0.5, vy: b.vy, r: 8 });
        }
        score += 25; st.setScore(score);
        beep(700, 0.18, 'triangle', 0.06, 400);
        return false;
      }
      return d.y < H + 20;
    });

    if (!bricks.some((b) => b.alive) && !over) {
      level += 1;
      beep(660, 0.4, 'triangle', 0.06, 440);
      drops = [];
      makeBricks(); serve();
    }
  }

  function draw() {
    ctx.save();
    if (shake > 0 && !reduceMotion()) ctx.translate(rand(-4, 4), rand(-4, 4));
    ctx.fillStyle = C.lacquer; ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.fillStyle = C.lacquer2;
    for (let i = 0; i < W; i += 40) ctx.fillRect(i, 0, 20, H);

    bricks.forEach((b) => {
      if (!b.alive) return;
      ctx.fillStyle = b.color; roundRect(ctx, b.x, b.y, BW, BH, 5); ctx.fill();
      ctx.fillStyle = 'rgba(20,20,28,.18)'; ctx.fillRect(b.x + 3, b.y + BH - 6, BW - 6, 3);
    });

    drops.forEach((d) => {
      const col = d.kind === 'wide' ? C.green : d.kind === 'multi' ? C.pink : C.sky;
      ctx.fillStyle = col; roundRect(ctx, d.x - 14, d.y - 9, 28, 18, 9); ctx.fill();
      ctx.fillStyle = C.ink; ctx.font = '800 12px Bricolage Grotesque, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(d.kind === 'wide' ? 'W' : d.kind === 'multi' ? 'x3' : 'S', d.x, d.y + 4);
    });

    ctx.fillStyle = C.yellow; roundRect(ctx, pad.x, H - 36, pad.w, pad.h, 7); ctx.fill();
    balls.forEach((b) => { ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); });
    drawParticles(ctx, parts);

    ctx.textAlign = 'left'; ctx.fillStyle = C.paper; ctx.font = '700 15px Atkinson Hyperlegible, sans-serif';
    ctx.fillText(`Level ${level}`, 12, 24);
    ctx.textAlign = 'right';
    ctx.fillText('Balls', W - 12 - lives * 18, 24);
    for (let i = 0; i < Math.max(0, lives); i += 1) { ctx.beginPath(); ctx.arc(W - 20 - i * 18, 19, 6, 0, Math.PI * 2); ctx.fill(); }
    if (!launched && !over) { ctx.textAlign = 'center'; ctx.fillText('Click, tap or press Space to launch', W / 2, H - 78); }
    ctx.restore();
  }

  reset();
  const stopLoop = runLoop((dt) => { update(dt); draw(); });

  const move = (e) => {
    const rect = st.canvas.getBoundingClientRect();
    pad.x = clamp(((e.clientX - rect.left) / rect.width) * W - pad.w / 2, 0, W - pad.w);
  };
  const press = (e) => { move(e); launch(); };
  st.canvas.addEventListener('pointermove', move);
  st.canvas.addEventListener('pointerdown', press);
  const stopKeys = onKeys((e) => {
    if (st.overlayOpen()) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') right = true;
    if (e.key === ' ') launch();
  });
  const up = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') left = false; if (e.key === 'ArrowRight' || e.key === 'd') right = false; };
  document.addEventListener('keyup', up);

  st.showOverlay({ title: 'Ready', text: 'Move with the mouse, finger or arrow keys. Catch the capsules: W wider, x3 multiball, S slow.', button: 'Start', onClick: () => {} });
  return () => { stopLoop(); stopKeys(); document.removeEventListener('keyup', up); };
}

function lerpTo(a, b, k) { return a + (b - a) * clamp(k, 0, 1); }

/* =========================================
   3. STACK
========================================= */

function startStack(container) {
  const W = 400; const H = 640; const BH = 30; const START_W = 200;
  const st = buildStage(container, { id: 'stack', w: W, h: H });
  const { ctx } = st;
  let blocks; let cur; let dir; let speed; let score; let cam; let combo; let alive; let falling; let t = 0; let flash = 0;
  const parts = [];

  function colorAt(i) { return SHELLS[i % SHELLS.length]; }

  function reset() {
    blocks = [{ x: (W - START_W) / 2, w: START_W, color: colorAt(0) }];
    score = 0; combo = 0; alive = true; falling = []; cam = 0; speed = 170; dir = 1;
    spawn();
    st.setScore(0);
  }

  function spawn() {
    const top = blocks[blocks.length - 1];
    cur = { x: dir > 0 ? -top.w : W, w: top.w, color: colorAt(blocks.length) };
  }

  function drop() {
    if (!alive) return;
    const top = blocks[blocks.length - 1];
    const left = Math.max(cur.x, top.x);
    const right = Math.min(cur.x + cur.w, top.x + top.w);
    const overlap = right - left;
    if (overlap <= 0) {
      falling.push({ x: cur.x, w: cur.w, y: 0, vy: 0, color: cur.color });
      alive = false;
      beep(150, 0.5, 'sawtooth', 0.07, -100);
      const nb = st.submit(score);
      st.showOverlay({ title: nb && score > 0 ? 'New best!' : 'Tower down', text: `You stacked ${score} ${score === 1 ? 'block' : 'blocks'}.`, button: 'Play again', onClick: reset });
      return;
    }
    let nx = left; let nw = overlap;
    if (Math.abs(cur.x - top.x) < 5) {
      nx = top.x; nw = top.w; combo += 1; flash = 0.3;
      if (combo >= 3) { nw = Math.min(START_W, nw + 8); nx = Math.max(0, nx - 4); }
      beep(520 + combo * 60, 0.15, 'triangle', 0.06, 300);
      burst(parts, nx + nw / 2, 0, C.paper, 14, 200);
    } else {
      combo = 0;
      const trimmedX = cur.x < top.x ? cur.x : right;
      const trimmedW = cur.w - overlap;
      falling.push({ x: trimmedX, w: trimmedW, y: 0, vy: 0, color: cur.color });
      beep(300, 0.07, 'square', 0.05, -60);
    }
    blocks.push({ x: nx, w: nw, color: cur.color });
    score += 1 + (combo >= 1 ? 1 : 0);
    st.setScore(score);
    speed = Math.min(430, speed + 7);
    dir = -dir;
    spawn();
  }

  function draw() {
    ctx.fillStyle = C.wall; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.deep;
    for (let i = 0; i < 12; i += 1) ctx.fillRect(0, ((i * 120 + cam * 0.3) % (H + 120)) - 60, W, 50);

    const base = H - 90 + cam;
    const drawBlock = (x, y, w, color) => {
      ctx.fillStyle = color; ctx.fillRect(x, y, w, BH);
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, y, w, 5);
      ctx.fillStyle = 'rgba(20,20,28,.25)'; ctx.fillRect(x, y + BH - 5, w, 5);
    };
    blocks.forEach((b, i) => drawBlock(b.x, base - i * BH, b.w, b.color));
    if (alive) drawBlock(cur.x, base - blocks.length * BH, cur.w, cur.color);
    falling.forEach((f) => drawBlock(f.x, base - blocks.length * BH + f.y + (alive ? BH : 0), f.w, f.color));

    drawParticles(ctx, parts.map((p) => ({ ...p, y: p.y + base - blocks.length * BH + BH })));

    ctx.fillStyle = C.paper; ctx.font = '800 72px Bricolage Grotesque, sans-serif'; ctx.textAlign = 'center';
    ctx.globalAlpha = 0.9; ctx.fillText(String(score), W / 2, 90); ctx.globalAlpha = 1;
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, W, H); }
    if (combo >= 2) { ctx.fillStyle = C.yellow; ctx.font = '700 18px Permanent Marker, cursive'; ctx.fillText(`Perfect x${combo}`, W / 2, 124); }
  }

  reset();
  const stopLoop = runLoop((dt) => {
    t += dt; flash = Math.max(0, flash - dt);
    stepParticles(parts, dt);
    if (alive && !st.overlayOpen()) {
      cur.x += dir * speed * dt;
      if (cur.x + cur.w > W + 40) dir = -1;
      if (cur.x < -40) dir = 1;
    }
    falling.forEach((f) => { f.vy += 1400 * dt; f.y += f.vy * dt; });
    falling = falling.filter((f) => f.y < 900);
    const target = Math.max(0, (blocks.length - 7) * BH);
    cam = lerpTo(cam, target, dt * 6);
    draw();
  });

  const press = () => { if (!st.overlayOpen()) drop(); };
  st.canvas.addEventListener('pointerdown', press);
  const stopKeys = onKeys((e) => { if (e.key === ' ' || e.key === 'Enter') press(); });

  st.showOverlay({ title: 'Ready', text: 'Click, tap or press Space to drop the block. Land it dead centre for a perfect and the block grows back.', button: 'Start', onClick: () => {} });
  return () => { stopLoop(); stopKeys(); };
}

/* =========================================
   4. MEMORY MATCH
========================================= */

const SHAPES = [
  (c) => `<circle cx="20" cy="20" r="13" fill="${c}"/>`,
  (c) => `<rect x="8" y="8" width="24" height="24" rx="4" fill="${c}"/>`,
  (c) => `<path d="M20 6L35 33H5z" fill="${c}"/>`,
  (c) => `<path d="M20 4L35 20 20 36 5 20z" fill="${c}"/>`,
  (c) => `<path d="M20 4l4.7 11.5 12.3.9-9.4 8 3 12-10.6-6.6L9.4 36.4l3-12-9.4-8 12.3-.9z" fill="${c}"/>`,
  (c) => `<path d="M15 5h10v10h10v10H25v10H15V25H5V15h10z" fill="${c}"/>`,
  (c) => `<path d="M20 4l14 8v16l-14 8-14-8V12z" fill="${c}"/>`,
  (c) => `<path d="M20 35C5 24 5 11 13 9c4-1 7 1 7 4 0-3 3-5 7-4 8 2 8 15-7 26z" fill="${c}"/>`,
  (c) => `<path d="M5 12h30v6H5zM5 22h30v6H5z" fill="${c}"/>`,
  (c) => `<circle cx="20" cy="20" r="14" fill="none" stroke="${c}" stroke-width="7"/>`
];

function shapeSVG(i) {
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${SHAPES[i % SHAPES.length](SHELLS[i % SHELLS.length === 5 ? 4 : i % SHELLS.length])}</svg>`;
}

function startMemory(container) {
  const st = buildStage(container, { id: 'memory', w: 0, h: 0, canvas: false });
  const board = node('div', 'mm-board');
  const info = node('p', 'mm-info');
  st.frame.insertBefore(board, st.frame.firstChild);
  st.frame.insertBefore(info, board);

  const ROUNDS = [{ pairs: 6, cols: 4 }, { pairs: 8, cols: 4 }, { pairs: 10, cols: 5 }];
  let round = 0; let total = 0; let first = null; let lock = false; let matched = 0; let combo = 0; let misses = 0; let timer = null; let secs = 0; let timeouts = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timeouts.push(id); };

  function startRound(runClock = true) {
    clearInterval(timer);
    const { pairs, cols } = ROUNDS[round];
    board.replaceChildren();
    board.style.setProperty('--cols', cols);
    matched = 0; combo = 0; misses = 0; first = null; lock = false; secs = 0;
    const order = Array.from({ length: pairs }, (_, i) => i).flatMap((i) => [i, i]).sort(() => Math.random() - 0.5);
    order.forEach((sym, idx) => {
      const card = node('button', 'mm-card');
      card.type = 'button';
      card.dataset.sym = sym;
      card.setAttribute('aria-label', `Card ${idx + 1}, face down`);
      card.innerHTML = `<span class="mm-inner"><span class="mm-back"></span><span class="mm-front">${shapeSVG(sym)}</span></span>`;
      card.style.animationDelay = `${idx * 30}ms`;
      card.addEventListener('click', () => flip(card));
      board.appendChild(card);
    });
    info.textContent = `Round ${round + 1} of ${ROUNDS.length}: find ${pairs} pairs`;
    st.setScore(total);
    if (runClock) startClock();
  }

  function startClock() {
    clearInterval(timer);
    timer = setInterval(() => { secs += 1; info.textContent = `Round ${round + 1} of ${ROUNDS.length}: find ${ROUNDS[round].pairs} pairs · ${secs}s`; }, 1000);
  }

  function flip(card) {
    if (lock || card.classList.contains('is-up') || card.classList.contains('is-match')) return;
    card.classList.add('is-up');
    card.setAttribute('aria-label', `Card, symbol ${Number(card.dataset.sym) + 1}`);
    beep(420 + Number(card.dataset.sym) * 30, 0.05, 'triangle', 0.04);
    if (!first) { first = card; return; }
    const a = first; first = null; lock = true;
    if (a.dataset.sym === card.dataset.sym) {
      later(() => {
        a.classList.add('is-match'); card.classList.add('is-match');
        combo += 1; matched += 1;
        total += 100 + (combo - 1) * 50;
        st.setScore(total);
        beep(620 + combo * 60, 0.18, 'triangle', 0.06, 300);
        lock = false;
        if (matched === ROUNDS[round].pairs) endRound();
      }, 260);
    } else {
      combo = 0; misses += 1;
      later(() => {
        a.classList.remove('is-up'); card.classList.remove('is-up');
        a.setAttribute('aria-label', 'Card, face down'); card.setAttribute('aria-label', 'Card, face down');
        lock = false;
      }, 750);
    }
  }

  function endRound() {
    clearInterval(timer);
    const bonus = Math.max(0, 300 - secs * 4 - misses * 20);
    total += bonus;
    st.setScore(total);
    if (round < ROUNDS.length - 1) {
      st.showOverlay({ title: `Round ${round + 1} clear`, text: `${secs}s, ${misses} misses, +${bonus} time bonus.`, button: 'Next round', onClick: () => { round += 1; startRound(); } });
    } else {
      const nb = st.submit(total);
      st.showOverlay({ title: nb ? 'New best!' : 'All cleared', text: `Final score ${total}.`, button: 'Play again', onClick: () => { round = 0; total = 0; startRound(); } });
    }
  }

  startRound(false);
  board.inert = true;
  st.showOverlay({ title: 'Memory Match', text: 'Flip two cards. Matching pairs chain combos for bonus points. Three rounds, getting bigger.', button: 'Start', onClick: () => { board.inert = false; startClock(); } });
  return () => { clearInterval(timer); timeouts.forEach(clearTimeout); };
}

/* =========================================
   5. REACTION TEST
========================================= */

function startReaction(container) {
  const st = buildStage(container, { id: 'reaction', w: 0, h: 0, canvas: false, lowerBetter: true, unit: ' ms' });
  const pad = node('button', 'rx-pad');
  pad.type = 'button';
  const big = node('span', 'rx-big');
  const small = node('span', 'rx-small');
  pad.append(big, small);
  const chips = node('div', 'rx-chips');
  st.frame.insertBefore(pad, st.frame.firstChild);
  st.frame.insertBefore(chips, pad.nextSibling);
  st.setText('Average -');

  const ROUNDS = 5;
  let state = 'idle'; let times = []; let startAt = 0; let timeout = null;

  function setState(name, bigText, smallText) {
    state = name;
    pad.dataset.state = name;
    big.textContent = bigText;
    small.textContent = smallText;
  }

  function idle() {
    times = []; chips.replaceChildren();
    st.setText('Average -');
    setState('idle', 'Click to start', `${ROUNDS} rounds. Wait for green, then hit it.`);
  }

  function wait() {
    setState('wait', 'Wait for green…', 'Do not click yet.');
    timeout = setTimeout(() => {
      setState('go', 'CLICK!', '');
      startAt = performance.now();
      beep(880, 0.1, 'square', 0.05);
    }, rand(1200, 3800));
  }

  function hit() {
    if (state === 'idle') { wait(); return; }
    if (state === 'wait') {
      clearTimeout(timeout);
      beep(160, 0.3, 'sawtooth', 0.06, -80);
      setState('early', 'Too soon!', 'Click to try that round again.');
      return;
    }
    if (state === 'early') { wait(); return; }
    if (state === 'go') {
      const ms = Math.round(performance.now() - startAt);
      times.push(ms);
      const chip = node('span', 'rx-chip', `${ms} ms`);
      chips.appendChild(chip);
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      st.setText(`Average ${avg} ms`);
      beep(600, 0.08, 'triangle', 0.05, 200);
      if (times.length >= ROUNDS) {
        const nb = st.submit(avg);
        const rank = avg < 200 ? 'Lightning' : avg < 250 ? 'Sharp' : avg < 320 ? 'Solid' : avg < 420 ? 'Warming up' : 'Sleepy';
        setState('done', `${avg} ms`, `${rank}${nb ? ', a new best!' : ''} Click to go again.`);
      } else {
        setState('result', `${ms} ms`, `Round ${times.length} of ${ROUNDS}. Click for the next one.`);
      }
      return;
    }
    if (state === 'result') { wait(); return; }
    if (state === 'done') idle();
  }

  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(); });
  const stopKeys = onKeys((e) => { if (e.key === ' ' || e.key === 'Enter') hit(); });
  idle();
  return () => { clearTimeout(timeout); stopKeys(); };
}

/* =========================================
   6. TIC TAC TOE
========================================= */

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

function winnerOf(b) {
  for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { who: b[l[0]], line: l };
  return b.every(Boolean) ? { who: 'draw', line: [] } : null;
}

function minimax(b, turn, ai, depth = 0) {
  const w = winnerOf(b);
  if (w) return w.who === ai ? 10 - depth : w.who === 'draw' ? 0 : depth - 10;
  let best = turn === ai ? -Infinity : Infinity;
  for (let i = 0; i < 9; i += 1) {
    if (b[i]) continue;
    b[i] = turn;
    const v = minimax(b, turn === 'X' ? 'O' : 'X', ai, depth + 1);
    b[i] = '';
    best = turn === ai ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}

function aiMove(b, ai, level) {
  const empty = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (level === 'easy' && Math.random() < 0.55) return empty[Math.floor(Math.random() * empty.length)];
  let bestScore = -Infinity; let moves = [];
  empty.forEach((i) => {
    b[i] = ai;
    const v = minimax(b, ai === 'X' ? 'O' : 'X', ai, 1);
    b[i] = '';
    if (v > bestScore) { bestScore = v; moves = [i]; } else if (v === bestScore) moves.push(i);
  });
  return moves[Math.floor(Math.random() * moves.length)];
}

function startTicTacToe(container) {
  const st = buildStage(container, { id: 'tictactoe', w: 0, h: 0, canvas: false });
  const modes = node('div', 'ttt-modes');
  const status = node('p', 'ttt-status');
  status.setAttribute('role', 'status');
  const board = node('div', 'ttt-board');
  const tally = node('p', 'ttt-tally');
  st.frame.insertBefore(modes, st.frame.firstChild);
  modes.after(status); status.after(board); board.after(tally);

  let mode = 'hard'; let b; let turn; let done; let score = { X: 0, O: 0, draw: 0 }; let starter = 'X'; let timeout = null; let points = 0;
  st.setText('Points 0');

  const MODE_LIST = [['easy', 'vs AI: Easy'], ['hard', 'vs AI: Hard'], ['friend', 'vs Friend']];
  MODE_LIST.forEach(([id, label]) => {
    const btn = node('button', 'ttt-mode', label);
    btn.type = 'button';
    btn.dataset.mode = id;
    btn.addEventListener('click', () => { mode = id; score = { X: 0, O: 0, draw: 0 }; starter = 'X'; newRound(); });
    modes.appendChild(btn);
  });

  const mark = (v) => (v === 'X'
    ? '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="ttt-draw" d="M8 8L32 32M32 8L8 32" fill="none" stroke="#ffd400" stroke-width="6" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="ttt-draw" cx="20" cy="20" r="12" fill="none" stroke="#ff4fa3" stroke-width="6"/></svg>');

  function render(line = []) {
    const focusAt = [...board.children].indexOf(document.activeElement);
    board.replaceChildren();
    b.forEach((v, i) => {
      const cell = node('button', 'ttt-cell');
      cell.type = 'button';
      cell.setAttribute('aria-label', `Square ${i + 1}${v ? `, ${v}` : ', empty'}`);
      if (v) { cell.innerHTML = mark(v); cell.disabled = true; }
      if (line.includes(i)) cell.classList.add('is-win');
      cell.addEventListener('click', () => play(i));
      board.appendChild(cell);
    });
    modes.querySelectorAll('.ttt-mode').forEach((m) => m.setAttribute('aria-pressed', m.dataset.mode === mode ? 'true' : 'false'));
    tally.textContent = `X ${score.X}   Draws ${score.draw}   O ${score.O}`;
    if (focusAt >= 0) {
      const cells = [...board.children];
      const target = !cells[focusAt]?.disabled ? cells[focusAt]
        : (cells.slice(focusAt).find((c) => !c.disabled) || cells.find((c) => !c.disabled));
      target?.focus({ preventScroll: true });
    }
  }

  function newRound() {
    clearTimeout(timeout);
    b = Array(9).fill(''); done = false; turn = starter;
    starter = starter === 'X' ? 'O' : 'X';
    render();
    status.textContent = mode === 'friend' ? `${turn} to move` : (turn === 'X' ? 'Your move (X)' : 'AI is starting…');
    if (mode !== 'friend' && turn === 'O') thinkMove();
  }

  function thinkMove() {
    status.textContent = 'AI is thinking…';
    timeout = setTimeout(() => { if (!done) place(aiMove(b.slice(), 'O', mode)); }, 450);
  }

  function play(i) {
    if (done || b[i]) return;
    if (mode !== 'friend' && turn === 'O') return;
    place(i);
  }

  function place(i) {
    b[i] = turn;
    beep(turn === 'X' ? 520 : 400, 0.08, 'triangle', 0.05, 100);
    const w = winnerOf(b);
    if (w) {
      done = true;
      render(w.line);
      score[w.who] += 1;
      tally.textContent = `X ${score.X}   Draws ${score.draw}   O ${score.O}`;
      if (w.who === 'draw') {
        status.textContent = 'A draw.';
        if (mode !== 'friend') { points += 1; st.setText(`Points ${points}`); st.submit(points); }
      }
      else {
        const you = mode === 'friend' || w.who === 'X';
        status.textContent = mode === 'friend' ? `${w.who} wins!` : (you ? 'You win!' : 'AI wins.');
        if (mode !== 'friend' && w.who === 'X') { points += mode === 'easy' ? 2 : 3; st.setText(`Points ${points}`); st.submit(points); }
        beep(you ? 760 : 200, 0.4, 'triangle', 0.06, you ? 400 : -100);
      }
      const again = node('button', 'btn btn-primary btn-sm ttt-again', 'Next round');
      again.type = 'button'; again.addEventListener('click', newRound);
      status.after(again);
      again.focus({ preventScroll: true });
      status.dataset.hasAgain = '1';
      return;
    }
    turn = turn === 'X' ? 'O' : 'X';
    render();
    if (mode === 'friend') status.textContent = `${turn} to move`;
    else if (turn === 'O') thinkMove();
    else status.textContent = 'Your move (X)';
  }

  // remove stale "Next round" buttons when a new round starts
  const origNew = newRound;
  newRound = function () { container.querySelectorAll('.ttt-again').forEach((n) => n.remove()); origNew(); };

  newRound();
  return () => { clearTimeout(timeout); };
}

/* =========================================
   Hub and navigation
========================================= */

const ART = {
  snake: `<svg viewBox="0 0 160 100" aria-hidden="true"><path d="M20 70H70V30H120V60" fill="none" stroke="#ffd400" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="120" cy="60" r="0" /><circle cx="138" cy="80" r="8" fill="#ff4fa3"/><circle cx="116" cy="26" r="2.6" fill="#14141c"/><circle cx="124" cy="26" r="2.6" fill="#14141c"/></svg>`,
  breakout: `<svg viewBox="0 0 160 100" aria-hidden="true"><g><rect x="14" y="12" width="30" height="12" rx="3" fill="#ff4fa3"/><rect x="48" y="12" width="30" height="12" rx="3" fill="#ff5a1f"/><rect x="82" y="12" width="30" height="12" rx="3" fill="#ffd400"/><rect x="116" y="12" width="30" height="12" rx="3" fill="#18c08a"/><rect x="31" y="28" width="30" height="12" rx="3" fill="#7cc7ff"/><rect x="99" y="28" width="30" height="12" rx="3" fill="#f4f1ea"/></g><circle cx="86" cy="64" r="6" fill="#f4f1ea"/><rect x="52" y="86" width="56" height="8" rx="4" fill="#ffd400"/></svg>`,
  stack: `<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="50" y="76" width="60" height="14" fill="#ff5a1f"/><rect x="56" y="60" width="54" height="14" fill="#ffd400"/><rect x="56" y="44" width="48" height="14" fill="#ff4fa3"/><rect x="62" y="28" width="42" height="14" fill="#18c08a"/><rect x="82" y="12" width="40" height="14" fill="#7cc7ff"/></svg>`,
  memory: `<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="22" y="14" width="52" height="34" rx="6" fill="#f4f1ea"/><circle cx="48" cy="31" r="10" fill="#ff4fa3"/><rect x="86" y="14" width="52" height="34" rx="6" fill="#f4f1ea"/><path d="M112 20l10 22h-20z" fill="#18c08a"/><rect x="22" y="54" width="52" height="34" rx="6" fill="#14141c" stroke="#f4f1ea" stroke-width="3"/><rect x="86" y="54" width="52" height="34" rx="6" fill="#f4f1ea"/><rect x="100" y="62" width="24" height="18" rx="3" fill="#ffd400"/></svg>`,
  reaction: `<svg viewBox="0 0 160 100" aria-hidden="true"><circle cx="80" cy="50" r="38" fill="#18c08a"/><circle cx="80" cy="50" r="26" fill="none" stroke="#14141c" stroke-opacity=".25" stroke-width="5"/><path d="M72 36l22 14-22 14z" fill="#14141c"/></svg>`,
  tictactoe: `<svg viewBox="0 0 160 100" aria-hidden="true"><path d="M62 10V90M98 10V90M32 38H128M32 66H128" stroke="#f4f1ea" stroke-width="5" stroke-linecap="round"/><path d="M38 14l18 18M56 14L38 32" stroke="#ffd400" stroke-width="6" stroke-linecap="round"/><circle cx="80" cy="52" r="9" fill="none" stroke="#ff4fa3" stroke-width="6"/><path d="M106 72l16 16M122 72l-16 16" stroke="#ffd400" stroke-width="6" stroke-linecap="round"/></svg>`
};

const GAMES = [
  { id: 'snake', title: 'Snake', text: 'Eat, grow, speed up. Catch stars to slow time.', color: C.orange, start: startSnake },
  { id: 'breakout', title: 'Breakout', text: 'Smash every brick and catch the power-ups.', color: C.pink, start: startBreakout },
  { id: 'stack', title: 'Stack', text: 'Drop blocks dead centre to build a tower.', color: C.green, start: startStack },
  { id: 'memory', title: 'Memory Match', text: 'Three rounds of pairs, with combo points.', color: C.sky, start: startMemory },
  { id: 'reaction', title: 'Reaction Test', text: 'Five rounds. How fast are you really?', color: C.yellow, start: startReaction },
  { id: 'tictactoe', title: 'Tic Tac Toe', text: 'Beat the AI, if you can. Or play a friend.', color: C.paper, start: startTicTacToe }
];

function bestLabel(g) {
  const v = store(`yd-best-${g.id}`);
  if (v === null) return 'No score yet';
  return g.id === 'reaction' ? `Best ${v} ms` : g.id === 'tictactoe' ? `Best ${v} pts` : `Best ${v}`;
}

function renderHub() {
  const grid = $('games-grid');
  if (!grid) return;
  grid.replaceChildren();
  GAMES.forEach((g) => {
    const card = node('button', 'game-card');
    card.type = 'button';
    card.dataset.game = g.id;
    const art = node('span', 'game-card-art');
    art.style.background = g.color;
    art.innerHTML = ART[g.id];
    const body = node('span', 'game-card-body');
    body.append(node('strong', 'game-card-title', g.title), node('span', 'game-card-text', g.text), node('span', 'game-card-best', bestLabel(g)));
    card.append(art, body);
    card.addEventListener('click', () => startGame(g.id));
    grid.appendChild(card);
  });
}

function enter(el) {
  if (!el) return;
  el.classList.remove('is-entering');
  void el.offsetWidth;
  el.classList.add('is-entering');
  el.addEventListener('animationend', () => el.classList.remove('is-entering'), { once: true });
}

function startGame(id) {
  stopCurrentGame(false);
  const g = GAMES.find((x) => x.id === id);
  if (!g) return;
  currentId = id;
  $('games-hub').hidden = true;
  $('game-player').hidden = false;
  enter($('game-player'));
  $('game-player-title').textContent = g.title;
  const container = $('game-container');
  container.replaceChildren();
  const cleanup = g.start(container);
  activeCleanup = typeof cleanup === 'function' ? cleanup : null;
  $('game-player').scrollIntoView({ block: 'nearest' });
}

function stopCurrentGame(showHub = true) {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  const container = $('game-container');
  if (container) container.replaceChildren();
  currentId = null;
  if (showHub) {
    $('game-player').hidden = true;
    $('games-hub').hidden = false;
    enter($('games-hub'));
    renderHub();
  }
}

export function initializeGames() {
  renderHub();
  $('close-game-btn')?.addEventListener('click', () => stopCurrentGame(true));

  const soundBtn = $('games-sound-btn');
  const syncSound = () => {
    if (!soundBtn) return;
    soundBtn.textContent = sfx.on ? 'Sound on' : 'Sound off';
    soundBtn.setAttribute('aria-label', 'Sound');
    soundBtn.setAttribute('aria-pressed', sfx.on ? 'true' : 'false');
  };
  syncSound();
  soundBtn?.addEventListener('click', () => {
    sfx.on = !sfx.on;
    store('yd-sound', sfx.on ? 'on' : 'off');
    syncSound();
    if (sfx.on) beep(660, 0.1, 'triangle', 0.05, 200);
  });

  document.querySelector('[data-nav=games]')?.addEventListener('click', () => { if (currentId) stopCurrentGame(true); });

  // leave a running game when the visitor navigates elsewhere
  window.addEventListener('navigation:changed', (event) => {
    if (event.detail.page !== 'games' && currentId) stopCurrentGame(true);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && currentId) stopCurrentGame(true);
  });
}
