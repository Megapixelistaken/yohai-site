/**
 * Yohai Is a Dev
 * Home: a mixtape rack.
 *
 * Side A is the projects (one tape each, from Supabase). Side B is the games.
 * One tape plays at a time; the rest stand on the shelf. Every tape has an
 * address (#home/<id>) and Previous tape retraces the trail.
 */

import { getCachedProjects, loadProjects } from './projects.js';
import { navigateTo } from './navigation.js';

const SHELL_COLORS = ['#ff5a1f', '#ffd400', '#ff4fa3', '#18c08a', '#7cc7ff', '#f4f1ea'];

const GAMES = [
  ['snake', 'Snake', 'Eat, grow, speed up. Do not touch the walls or your own tail.'],
  ['breakout', 'Breakout', 'Bounce the ball, smash every brick, catch the power-ups.'],
  ['stack', 'Stack', 'Drop each block on the last one. Miss and the tower shrinks.'],
  ['memory', 'Memory Match', 'Flip the pairs against the clock and chain combos.'],
  ['reaction', 'Reaction Test', 'Wait for green, then hit it. Five rounds, one average.'],
  ['tictactoe', 'Tic Tac Toe', 'Beat the AI on easy, or try to survive hard.']
];

const state = {
  side: 'A',
  cards: [],
  index: 0,
  trail: [],
  busy: false,
  loaded: false,
  signature: '',
  projectCards: []
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function $(id) {
  return document.getElementById(id);
}

function hash(text) {
  let h = 2166136261;
  const value = String(text);
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function colorFor(card) {
  return SHELL_COLORS[hash(card.id) % SHELL_COLORS.length];
}

function clip(text, max) {
  const value = String(text);
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function escapeXML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

/* ---------- the cassette, drawn as SVG ---------- */

function cassetteSVG(card, side) {
  const color = colorFor(card);
  const title = clip(card.title, 16);
  const size = Math.max(22, Math.min(38, Math.floor(330 / (Math.max(title.length, 6) * 0.64))));
  const reel = (cx) => `
    <g class="reel" style="transform-origin:${cx}px 176px">
      <circle cx="${cx}" cy="176" r="34" fill="#f4f1ea"/>
      <circle cx="${cx}" cy="176" r="12" fill="#14141c"/>
      ${[0, 60, 120, 180, 240, 300].map((deg) => `<rect x="${cx - 3}" y="146" width="6" height="14" rx="2" fill="#14141c" transform="rotate(${deg} ${cx} 176)"/>`).join('')}
    </g>`;

  return `
  <svg viewBox="0 0 400 260" role="presentation" focusable="false">
    <rect x="6" y="6" width="388" height="248" rx="20" fill="#16161f"/>
    <rect x="6" y="6" width="388" height="248" rx="20" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="2"/>
    <rect x="22" y="20" width="356" height="112" rx="8" fill="${color}"/>
    <rect x="22" y="48" width="356" height="72" fill="#f4f1ea"/>
    <path d="M22 76H378M22 92H378M22 108H378" stroke="#14141c" stroke-opacity=".16" stroke-width="1.5"/>
    <rect x="22" y="120" width="356" height="12" rx="0" fill="${color}"/>
    <text x="200" y="97" text-anchor="middle" font-family="'Permanent Marker', 'Heebo', cursive" font-weight="800" font-size="${size}" fill="#14141c">${escapeXML(title)}</text>
    <text x="34" y="40" font-family="'Permanent Marker', cursive" font-size="17" fill="#14141c">Side ${side}</text>
    <rect x="70" y="140" width="260" height="72" rx="36" fill="#0b0b11"/>
    <rect x="76" y="146" width="248" height="22" rx="11" fill="#ffffff" opacity=".07"/>
    ${reel(130)}
    ${reel(270)}
    <path d="M118 232 L142 216 H258 L282 232 V248 H118 Z" fill="#0b0b11"/>
    <circle cx="146" cy="236" r="5" fill="#16161f"/>
    <circle cx="254" cy="236" r="5" fill="#16161f"/>
    <circle cx="200" cy="236" r="5" fill="#16161f"/>
    ${[[18, 16], [382, 16], [18, 244], [382, 244]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#2a2a36"/><path d="M${x - 3} ${y - 3}L${x + 3} ${y + 3}" stroke="#0b0b11" stroke-width="1.5"/>`).join('')}
  </svg>`;
}

/* ---------- cards ---------- */

function projectCards() {
  return getCachedProjects().map((project) => ({
    id: String(project.id),
    title: project.title || 'Untitled project',
    text: project.description || '',
    url: /^https?:\/\//i.test(String(project.url || '').trim()) ? String(project.url).trim() : '',
    image: /^https?:\/\//i.test(String(project.image_url || '').trim()) ? String(project.image_url).trim() : ''
  }));
}

function gameCards() {
  return GAMES.map(([id, title, text]) => ({
    id: `game-${id}`,
    title,
    text,
    go: { page: 'games', label: 'Play it' }
  }));
}

function sideCards() {
  if (state.side === 'B') return gameCards();

  if (state.projectCards.length) return state.projectCards;

  return [{
    id: 'empty',
    title: 'Nothing here yet',
    text: 'New projects will show up here as soon as they are added.'
  }];
}

function renderCard() {
  const card = state.cards[state.index];
  if (!card) return;

  $('tape').innerHTML = cassetteSVG(card, state.side);
  $('card-name').textContent = card.title;
  $('card-desc').textContent = card.text;

  const open = $('card-open');
  const go = $('card-go');
  open.hidden = true;
  go.hidden = true;
  go.dataset.retry = '';

  if (card.url) {
    open.href = card.url;
    open.hidden = false;
    open.setAttribute('aria-label', `Open ${card.title} in a new tab`);
  } else if (card.go) {
    go.textContent = card.go.label;
    go.dataset.page = card.go.page;
    go.hidden = false;
  }

  const shot = $('card-shot');
  const img = $('card-img');
  if (card.image) {
    img.src = card.image;
    img.alt = `Screenshot of ${card.title}`;
    shot.hidden = false;
  } else {
    img.removeAttribute('src');
    img.alt = '';
    shot.hidden = true;
  }

  $('deck-counter').textContent = `Tape ${state.index + 1} of ${state.cards.length}`;
  $('deck-back').disabled = state.trail.length < 2 && state.index === 0;
  $('deck-next').disabled = state.cards.length < 2;

  document.querySelectorAll('#deck-tabs .spine').forEach((spine, i) => {
    const current = i === state.index;
    spine.classList.toggle('is-current', current);
    spine.setAttribute('aria-pressed', current ? 'true' : 'false');
  });
}

function renderShelf() {
  const shelf = $('deck-tabs');
  shelf.replaceChildren();

  state.cards.forEach((card, i) => {
    const item = document.createElement('li');
    const spine = document.createElement('button');
    spine.type = 'button';
    spine.className = 'spine';
    spine.style.setProperty('--spine', colorFor(card));
    spine.setAttribute('aria-label', `Tape ${i + 1}: ${card.title}`);

    const label = document.createElement('span');
    label.className = 'spine-label';
    label.textContent = clip(card.title, 13);
    label.dir = 'auto';

    spine.appendChild(label);
    spine.addEventListener('click', () => flipTo(i));
    item.appendChild(spine);
    shelf.appendChild(item);
  });
}

function showStatusCard(kind) {
  const failed = kind === 'failed';
  state.cards = [];

  $('tape').innerHTML = cassetteSVG(
    { id: failed ? 'problem' : 'loading', title: failed ? 'Jammed' : 'Rewinding' },
    state.side
  );
  $('card-name').textContent = failed ? 'The tape got stuck.' : 'Rewinding…';
  $('card-desc').textContent = failed
    ? 'The projects could not be loaded. Check your connection and try again.'
    : 'Getting the projects.';
  $('card-open').hidden = true;
  $('card-shot').hidden = true;

  const go = $('card-go');
  go.hidden = !failed;
  go.textContent = 'Try again';
  go.dataset.page = '';
  go.dataset.retry = failed ? '1' : '';

  $('deck-counter').textContent = failed ? 'No tapes' : 'Loading';
  $('deck-back').disabled = true;
  $('deck-next').disabled = true;
  $('deck-tabs').replaceChildren();
}

/* ---------- flipping, trail and addresses ---------- */

function addressFor(card) {
  return `#home/${encodeURIComponent(card.id)}`;
}

function homeIsActive() {
  const page = $('page-home');
  return Boolean(page && !page.hidden);
}

function insert(swap) {
  const tape = $('tape');

  if (reduceMotion.matches) {
    swap();
    return;
  }

  state.busy = true;
  tape.classList.add('is-ejecting');

  window.setTimeout(() => {
    swap();
    tape.classList.remove('is-ejecting');
    tape.classList.add('is-inserting');
    window.setTimeout(() => {
      tape.classList.remove('is-inserting');
      state.busy = false;
    }, 340);
  }, 120);
}

function flipTo(index, { push = true } = {}) {
  if (state.busy || !state.cards.length) return;

  const target = Math.max(0, Math.min(state.cards.length - 1, index));
  if (target === state.index && state.trail.length) return;

  insert(() => {
    state.index = target;
    if (push) {
      state.trail.push(target);
      history.pushState({ card: state.cards[target].id }, '', addressFor(state.cards[target]));
    }
    renderCard();
  });
}

function flipNext() {
  flipTo(state.index + 1 >= state.cards.length ? 0 : state.index + 1);
}

function flipBack() {
  if (state.trail.length > 1) {
    history.back();
    return;
  }
  if (state.index > 0) flipTo(state.index - 1);
}

function findInAnySide(id) {
  const projectIndex = state.projectCards.findIndex((card) => card.id === id);
  if (projectIndex >= 0) return { side: 'A', index: projectIndex };

  const gameIndex = gameCards().findIndex((card) => card.id === id);
  if (gameIndex >= 0) return { side: 'B', index: gameIndex };

  return null;
}

function hashId() {
  const match = /^#home\/(.+)$/.exec(window.location.hash);
  return match ? decodeURIComponent(match[1]) : null;
}

function setSide(side, { index = 0, push = true } = {}) {
  state.side = side;
  state.cards = sideCards();
  state.index = Math.max(0, Math.min(state.cards.length - 1, index));

  $('side-a').setAttribute('aria-pressed', side === 'A' ? 'true' : 'false');
  $('side-b').setAttribute('aria-pressed', side === 'B' ? 'true' : 'false');

  renderShelf();

  if (push) {
    state.trail.push(state.index);
    history.pushState({ card: state.cards[state.index].id }, '', addressFor(state.cards[state.index]));
  }

  renderCard();
}

function chooseSide(side) {
  if (!state.loaded || state.busy || side === state.side) return;
  insert(() => setSide(side));
}

function onPopState() {
  if (!homeIsActive() || !state.loaded) return;

  const id = hashId();
  const found = id ? findInAnySide(id) : null;

  if (!found) {
    if (state.trail.length > 1) state.trail.pop();
    return;
  }

  if (state.trail[state.trail.length - 2] === found.index && state.side === found.side) {
    state.trail.pop();
  } else {
    state.trail.push(found.index);
  }

  insert(() => {
    if (found.side !== state.side) {
      setSide(found.side, { index: found.index, push: false });
    } else {
      state.index = found.index;
      renderCard();
    }
  });
}

function buildDeck() {
  const projects = projectCards();
  const signature = JSON.stringify(projects.map((card) => [card.id, card.title, card.text, card.url, card.image]));

  // Nothing changed (for example after an admin save elsewhere): leave the visitor where they are.
  if (state.loaded && signature === state.signature) return;

  const firstBuild = !state.loaded;
  const currentId = state.cards[state.index]?.id;

  state.projectCards = projects;
  state.signature = signature;
  state.loaded = true;
  state.busy = false;

  if (firstBuild) {
    const id = hashId();
    const found = id ? findInAnySide(id) : null;

    state.trail = [];
    setSide(found ? found.side : 'A', { index: found ? found.index : 0, push: false });
    state.trail = [state.index];

    if (homeIsActive()) {
      history.replaceState({ card: state.cards[state.index].id }, '', addressFor(state.cards[state.index]));
    }
    return;
  }

  // Later reload of the data: keep the visitor on their tape when it still exists.
  state.cards = sideCards();
  const same = state.cards.findIndex((card) => card.id === currentId);
  state.index = same >= 0 ? same : 0;
  state.trail = [state.index];
  renderShelf();
  renderCard();
}

/* ---------- input ---------- */

function initializeSwipe() {
  const stage = $('deck');
  let startX = null;
  let startY = null;

  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    startX = event.clientX;
    startY = event.clientY;
  });

  stage.addEventListener('pointerup', (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    startX = null;
    startY = null;

    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) flipNext();
      else flipBack();
    }
  });

  stage.addEventListener('pointercancel', () => {
    startX = null;
    startY = null;
  });
}

export function initializeHome() {
  if (!$('deck')) return;

  $('deck-next').addEventListener('click', flipNext);
  $('deck-back').addEventListener('click', flipBack);
  $('side-a').addEventListener('click', () => chooseSide('A'));
  $('side-b').addEventListener('click', () => chooseSide('B'));

  $('card-go').addEventListener('click', (event) => {
    const { page, retry } = event.currentTarget.dataset;
    if (retry) {
      showStatusCard('loading');
      loadProjects();
    } else if (page) {
      history.replaceState(null, '', `#${page}`);
      navigateTo(page);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!homeIsActive() || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      flipNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      flipBack();
    }
  });

  window.addEventListener('popstate', onPopState);
  window.addEventListener('projects:loaded', buildDeck);
  window.addEventListener('projects:failed', () => {
    if (!state.loaded) showStatusCard('failed');
  });

  initializeSwipe();
  showStatusCard('loading');
}
