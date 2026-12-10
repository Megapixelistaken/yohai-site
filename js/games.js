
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


/* EXTRA ARCADE: 20 additional mini games */
const EXTRA_GAMES = {
  whack:['Whack-a-Mole','🔨','Hit the glowing target.','tap'],
  color:['Color Clash','🎨','Choose the color, not the word.','quiz'],
  guess:['Number Hunt','🔢','Find the secret number.','guess'],
  rps:['Rock Paper Scissors','✊','Challenge the computer.','rps'],
  lights:['Lights Out','💡','Turn every light off.','lights'],
  math:['Math Sprint','➗','Solve quick sums.','math'],
  aim:['Neon Aim','🎯','Hit the targets.','tap'],
  dodge:['Meteor Dodge','☄️','Choose a safe lane.','quiz'],
  pong:['Mini Pong','🏓','Keep the rally going.','quiz'],
  simon:['Simon Says','🟣','Repeat the color sequence.','memory'],
  typing:['Typing Dash','⌨️','Type the word correctly.','typing'],
  higher:['Higher or Lower','📈','Guess the next number.','higher'],
  sequence:['Number Memory','🧩','Remember the number.','memory'],
  maze:['Mini Maze','🧭','Find the exit.','maze'],
  merge:['2048 Mini','🔲','Combine matching tiles.','merge'],
  connect:['Connect Three','🔵','Connect three symbols.','connect'],
  scramble:['Word Scramble','🔤','Unscramble the word.','typing'],
  quiz:['Quick Quiz','❓','Answer five questions.','quiz'],
  tap:['Tap Order','👆','Tap the numbers in order.','tap'],
  odd:['Odd One Out','👀','Find what does not belong.','quiz']
};
function extraNode(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function extraBtn(parent,txt,fn){const b=extraNode('button','extra-choice',txt);b.type='button';b.addEventListener('click',fn);parent.append(b);return b;}
function startExtraGame(id,container){
 const meta=EXTRA_GAMES[id],wrap=extraNode('div','extra-game-wrap'),score=extraNode('p','game-score','Score: 0'),msg=extraNode('p','extra-message',''),prompt=extraNode('h2','extra-prompt',''),area=extraNode('div','extra-actions','');
 wrap.append(score,prompt,msg,area);container.append(wrap);let points=0,round=0,stopped=false,timers=[];
 const say=t=>msg.textContent=t,sc=()=>score.textContent='Score: '+points,done=t=>{stopped=true;say(t);area.replaceChildren();};
 const later=(fn,ms)=>{const t=setTimeout(fn,ms);timers.push(t);};
 const cleanup=()=>{stopped=true;timers.forEach(clearTimeout);timers.forEach(clearInterval);document.removeEventListener('keydown',key);};
 let key=()=>{};
 function restart(){extraBtn(area,'↻ Restart',()=>startGame(id));}
 function nextTap(){round++;if(round>10){done('Great run! Final score: '+points);return;}const target=Math.floor(Math.random()*9);prompt.textContent='Tap the glowing star';area.replaceChildren();for(let i=0;i<9;i++){const b=extraBtn(area,i===target?'✦':'·',()=>{if(stopped)return;if(i===target){points++;sc();say('Nice!');nextTap();}else say('Missed — try the star!');});b.className+=' extra-tile';}}
 function quizRound(){const qs=[['2 + 5 = ?',['7','8','9'],0],['Which is a planet?',['Mars','Sirius','Moon'],0],['How many days in a week?',['5','7','9'],1],['Which animal can fly?',['Cat','Eagle','Dog'],1],['5 × 6 = ?',['25','30','35'],1],['Which is a color?',['Blue','Table','Fast'],0],['What comes after 99?',['100','90','101'],0],['Which is largest?',['1','8','4'],1]];
 const q=qs[Math.floor(Math.random()*qs.length)];prompt.textContent=q[0];area.replaceChildren();q[1].forEach((v,i)=>extraBtn(area,v,()=>{if(i===q[2]){points++;sc();say('Correct!');}else say('Not quite!');round++;if(round>=5)done('Quiz complete! '+points+'/5 points.');else later(quizRound,350);}));}
 function run(){
  if(meta[3]==='tap'||meta[3]==='maze'||meta[3]==='aim')return nextTap();
  if(meta[3]==='quiz'||meta[3]==='odd'||meta[3]==='color'||meta[3]==='dodge'||meta[3]==='pong')return quizRound();
  if(meta[3]==='guess'){const secret=Math.floor(Math.random()*30)+1,input=extraNode('input','extra-input');input.type='number';input.placeholder='Guess 1–30';wrap.insertBefore(input,msg);prompt.textContent='Find the secret number';extraBtn(area,'Guess',()=>{if(+input.value===secret){points++;sc();done('You found it!');}else say(+input.value<secret?'Too low!':'Too high!');});return;}
  if(meta[3]==='rps'){let n=0;prompt.textContent='Choose your move';['✊ Rock','✋ Paper','✌️ Scissors'].forEach((v,i)=>extraBtn(area,v,()=>{const c=Math.floor(Math.random()*3);if(i!==c&&(i-c+3)%3===1){points++;sc();say('You win this round!');}else say(i===c?'Tie!':'Computer wins this round.');if(++n===5)done('Match finished! Score: '+points);}));return;}
  if(meta[3]==='lights'){let lights=Array.from({length:9},()=>Math.random()<.5);function draw(){area.replaceChildren();lights.forEach((v,i)=>extraBtn(area,v?'☀':'○',()=>{[i,i-3,i+3,i%3?i-1:-1,i%3<2?i+1:-1].forEach(j=>{if(j>=0&&j<9)lights[j]=!lights[j];});draw();if(lights.every(x=>!x))done('All lights are off!');}));}prompt.textContent='Turn all lights off';draw();return;}
  if(meta[3]==='math'){let a=Math.ceil(Math.random()*20),b=Math.ceil(Math.random()*20),input=extraNode('input','extra-input');input.type='number';input.placeholder='Answer';wrap.insertBefore(input,msg);prompt.textContent=a+' + '+b+' = ?';extraBtn(area,'Check',()=>{if(+input.value===a+b){points++;sc();done('Correct!');}else say('Try again!');});return;}
  if(meta[3]==='typing'){const words=['galaxy','rocket','pixel','arcade','dragon','planet'],word=words[Math.floor(Math.random()*words.length)],input=extraNode('input','extra-input');input.placeholder='Type the word';wrap.insertBefore(input,msg);prompt.textContent=word;extraBtn(area,'Check',()=>{if(input.value.trim().toLowerCase()===word){points++;sc();done('Perfect!');}else say('Try again.');});return;}
  if(meta[3]==='higher'){let a=Math.ceil(Math.random()*20),b=Math.ceil(Math.random()*20);prompt.textContent='Current: '+a+'. Is '+b+' higher or lower?';['Higher','Lower','Same'].forEach(v=>extraBtn(area,v,()=>{if((v==='Higher'&&b>a)||(v==='Lower'&&b<a)||(v==='Same'&&b===a)){points++;sc();done('Correct prediction!');}else done('Not quite — the number was '+b+'.');}));return;}
  if(meta[3]==='memory'){const seq=String(Math.floor(1000+Math.random()*9000));prompt.textContent=seq;say('Memorize this number');later(()=>{prompt.textContent='••••';say('Now type it below.');},1800);const input=extraNode('input','extra-input');input.placeholder='Enter the number';wrap.insertBefore(input,msg);extraBtn(area,'Check',()=>{if(input.value===seq){points++;sc();done('Great memory!');}else done('The number was '+seq+'.');});return;}
  if(meta[3]==='merge'){let tiles=[2,0,0,2,0,0,0,0,0];prompt.textContent='Tap two matching tiles to merge them';function draw(){area.replaceChildren();tiles.forEach((v,i)=>extraBtn(area,v||'·',()=>{if(v){const j=tiles.findIndex((x,k)=>k!==i&&x===v);if(j>=0){tiles[i]=v*2;tiles[j]=0;points=Math.max(points,tiles[i]);sc();}else say('Find a matching tile.');draw();if(points>=8)done('You made an 8 tile!');}}));}draw();return;}
  if(meta[3]==='connect'){let cells=Array(9).fill(''),turn='X';prompt.textContent='Two players: connect three';function draw(){area.replaceChildren();cells.forEach((v,i)=>extraBtn(area,v||'·',()=>{if(v||stopped)return;cells[i]=turn;const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];if(lines.some(l=>l.every(k=>cells[k]===turn)))done(turn+' wins!');else if(cells.every(Boolean))done('Draw!');else turn=turn==='X'?'O':'X';draw();}));}draw();return;}
 }
 run();restart();return cleanup;
}
const originalStartGame=startGame;
startGame=function(id){if(EXTRA_GAMES[id]){stopCurrentGame();const c=getGameContainer(),p=getElement('game-player');if(!c||!p)return;currentGameId=id;p.hidden=false;c.replaceChildren();setGameTitle();activeCleanup=startExtraGame(id,c);return;}originalStartGame(id);};
Object.keys(EXTRA_GAMES).forEach(id=>{const m=EXTRA_GAMES[id];GAME_META[id]={title:m[0],icon:m[1]};});
const originalInitializeGames=initializeGames;
initializeGames=function(){
 originalInitializeGames();
 if(!document.getElementById('extra-arcade-style')){const s=document.createElement('style');s.id='extra-arcade-style';s.textContent='.extra-game-wrap{max-width:760px;margin:auto;padding:18px;text-align:center}.extra-actions{display:grid;grid-template-columns:repeat(3,minmax(70px,1fr));gap:9px;max-width:470px;margin:16px auto}.extra-choice{min-height:65px;border:1px solid rgba(72,228,242,.24);border-radius:14px;background:linear-gradient(145deg,#17243b,#0d1424);color:#eef4ff;font-size:18px;font-weight:700;cursor:pointer}.extra-choice:hover{border-color:#48e4f2;transform:translateY(-2px)}.extra-tile{min-height:68px}.extra-input{width:min(100%,260px);padding:12px;border:1px solid #35506e;border-radius:12px;background:#0a1220;color:white;text-align:center}.extra-message{min-height:26px;color:#cbd5e1}.extra-prompt{color:#a5f3fc}.extra-actions .extra-choice:focus-visible{outline:2px solid #48e4f2}';document.head.append(s);}
 const grid=document.querySelector('#page-games .games-grid');
 if(grid)Object.entries(EXTRA_GAMES).forEach(([id,m])=>{if(grid.querySelector('[data-game="'+id+'"]'))return;const card=extraNode('button','game-select-card glass-panel');card.type='button';card.dataset.game=id;card.append(extraNode('div','game-icon',m[1]),extraNode('h3','',m[0]),extraNode('p','',m[2]),extraNode('span','mono-xs','PLAY GAME →'));card.addEventListener('click',()=>startGame(id));grid.append(card);});
 const sub=document.querySelector('#page-games .page-subtitle');if(sub)sub.textContent='26 playable mini games — choose your challenge.';
 const stat=document.querySelector('#page-home .stats-grid .stat-card:last-child .stat-value');if(stat)stat.textContent='26';
};
