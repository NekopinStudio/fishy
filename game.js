const canvas = document.querySelector('#tank');
const ctx = canvas.getContext('2d');
const game = document.querySelector('#game');
const profile = document.querySelector('#profile');
const nameField = document.querySelector('#name');
const online = document.querySelector('#online');
const eaten = document.querySelector('#eaten');
const roster = document.querySelector('#roster');
const audio = document.querySelector('#audio');
const music = document.querySelector('#music');
const options = document.querySelector('#options');
const panel = document.querySelector('#panel');
const waveButton = document.querySelector('#wave');
const chatToggle = document.querySelector('#chatToggle');
const chat = document.querySelector('#chat');
const chatField = document.querySelector('#message');
const chatStatus = document.querySelector('#chatStatus');
const directions = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const keys = new Set();
const drawn = new Map();
const seenMessages = new Map();
const fish = {
  dorado: ['Dorado', '#ffcf87', '><||||o'],
  guppy: ['Guppy', '#a1e9cf', '>>==o'],
  betta: ['Betta', '#ffc0dc', '~)))o', '~'],
  koi: ['Koi', '#ffb492', '<{*.*}o'],
  payaso: ['Pez payaso', '#ffb76e', '<[|:|]o'],
  angel: ['Pez angel', '#f3e1bb', '<-/o', '/|\\'],
  globo: ['Pez globo', '#ffe994', '<{***o', '^^^'],
  anguila: ['Anguila', '#d9e6a3', '~~~~~~~o'],
  tiburon: ['Tiburon', '#b2c9df', '<=====o', '/\\'],
  raya: ['Raya', '#d3b6ea', '~__<>o', '____'],
  'pez-espada': ['Pez espada', '#a4dfeb', '<---o-', '^'],
  bagre: ['Bagre', '#d5c0a7', '<(({o~', '~~'],
  cabracho: ['Cabracho', '#f59891', '<{%%o', '^^^'],
  neon: ['Neon', '#91f2ff', '<-+-o'],
  atun: ['Atun', '#b0d8ec', '><====o', '^'],
  'pez-luna': ['Pez luna', '#c4def1', '|((oo', '( )'],
  'pez-leon': ['Pez leon', '#ffad96', '<}#}#o', '\\|/'],
  'pez-sierra': ['Pez sierra', '#b7d4c7', '~===o:', '---'],
  pirana: ['Pirana', '#febf86', '<{#o}', 'vv'],
  disco: ['Disco', '#f9bcea', '<((@o', '( )'],
};
const mirror = { '<': '>', '>': '<', '(': ')', ')': '(', '{': '}', '}': '{', '[': ']', ']': '[', '/': '\\', '\\': '/' };
const mirrorBody = body => Array.from(body).reverse().map(char => mirror[char] ?? char).join('');
const stateStart = { players: [], flakes: [], bug: null, now: Date.now() };
let state = stateStart;
let you = '';
let token = '';
let savedName = '';
let receivedAt = performance.now();
let lastRoster = '';
let feed = 0;
let wave = 0;
let reroll = 0;
let chatSeq = 0;
let message = '';
let pointerX = 0;
let pointerY = 0;
let sending = false;
let immediate = false;
let syncTimer;
let lastFrame = 0;
let viewLeft = 0;
let viewWidth = 840;
const roomUrl = new URL(location.href);
const requestedRoom = roomUrl.searchParams.get('sala') ?? '';
const room = /^[a-z0-9-]{1,40}$/.test(requestedRoom)
  ? requestedRoom : Math.random().toString(36).slice(2, 10);
roomUrl.searchParams.set('sala', room);
history.replaceState(null, '', roomUrl);

try { savedName = localStorage.getItem('fishy.name') ?? ''; } catch {}
nameField.value = savedName;
if (savedName) {
  profile.hidden = true;
  game.hidden = false;
}

function toggle(button, element, open = element.hidden) {
  element.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
}

options.addEventListener('click', () => toggle(options, panel));
document.querySelector('#rename').addEventListener('click', () => {
  toggle(options, panel, false);
  game.hidden = true;
  profile.hidden = false;
  nameField.focus();
  nameField.select();
});
profile.addEventListener('submit', event => {
  event.preventDefault();
  const candidate = nameField.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 20);
  if (!candidate) {
    nameField.setCustomValidity('Usa letras, numeros o . _ -');
    nameField.reportValidity();
    return;
  }
  savedName = candidate;
  nameField.value = candidate;
  try { localStorage.setItem('fishy.name', savedName); } catch {}
  document.querySelector('#save').textContent = '[ Guardar ]';
  profile.hidden = true;
  game.hidden = false;
  kick();
});
nameField.addEventListener('input', () => nameField.setCustomValidity(''));
function greet() { wave++; kick(); }
waveButton.addEventListener('click', greet);
document.querySelector('#reroll').addEventListener('click', () => {
  reroll++;
  toggle(options, panel, false);
  kick();
});
function openChat() {
  toggle(options, panel, false);
  toggle(chatToggle, chat);
  if (!chat.hidden) chatField.focus();
}
chatToggle.addEventListener('click', openChat);
chat.addEventListener('submit', event => {
  event.preventDefault();
  message = chatField.value.trim();
  if (!message) return;
  chatField.value = '';
  chatSeq++;
  toggle(chatToggle, chat, false);
  kick();
});
function feedFish() { feed++; kick(); }
document.querySelector('#feed').addEventListener('click', feedFish);

function movement() {
  if (pointerX || pointerY) return [pointerX, pointerY];
  return [
    Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
    Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp')),
  ];
}
window.addEventListener('keydown', e => {
  if (game.hidden) return;
  if (e.code === 'Escape') {
    toggle(chatToggle, chat, false);
    toggle(options, panel, false);
  }
  if (e.target.closest?.('input,textarea')) return;
  if (directions.includes(e.key)) {
    e.preventDefault();
    if (!keys.has(e.key)) { keys.add(e.key); kick(); }
  } else if (e.code === 'KeyE' && !e.repeat) {
    greet();
  } else if (e.code === 'KeyT' && !e.repeat) {
    e.preventDefault();
    openChat();
  } else if (e.code === 'Space' && !e.target.closest?.('button,a')) {
    e.preventDefault();
    if (!e.repeat) feedFish();
  }
});
window.addEventListener('keyup', e => { if (keys.delete(e.key)) kick(); });
let pointerId = null;
let originX = 0;
let originY = 0;

function resetPointer() {
  pointerId = null;
  pointerX = 0;
  pointerY = 0;
}

canvas.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' || pointerId !== null) return;
  pointerId = event.pointerId;
  originX = event.clientX;
  originY = event.clientY;
  canvas.setPointerCapture(pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== pointerId) return;
  const x = event.clientX - originX;
  const y = event.clientY - originY;
  const length = Math.hypot(x, y);
  const dx = length > 8 && Math.abs(x) / length > .38 ? Math.sign(x) : 0;
  const dy = length > 8 && Math.abs(y) / length > .38 ? Math.sign(y) : 0;
  if (dx === pointerX && dy === pointerY) return;
  pointerX = dx;
  pointerY = dy;
  kick();
});
for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(eventName, event => {
    if (event.pointerId !== pointerId) return;
    resetPointer();
    kick();
  });
}
function clearControls() {
  keys.clear();
  resetPointer();
  kick();
}
window.addEventListener('blur', clearControls);
document.addEventListener('visibilitychange', clearControls);

const levels = [0, .25, .5, .85];
const volumeNames = ['apagada', 'baja', 'media', 'alta'];
let audioLevel = 0;
let soundContext;
let audioGain;
music.addEventListener('click', async () => {
  audioLevel = (audioLevel + 1) % levels.length;
  if (audioLevel) {
    try {
      const AudioEngine = window.AudioContext ?? window.webkitAudioContext;
      if (AudioEngine && !soundContext) {
        soundContext = new AudioEngine();
        audioGain = soundContext.createGain();
        soundContext.createMediaElementSource(audio).connect(audioGain);
        audioGain.connect(soundContext.destination);
      }
      if (audioGain) {
        audioGain.gain.value = levels[audioLevel];
        soundContext.resume().catch(() => {});
      } else {
        audio.volume = levels[audioLevel];
      }
      await audio.play();
    } catch { audioLevel = 0; }
  } else audio.pause();
  const label = 'Musica: ' + volumeNames[audioLevel];
  music.title = label;
  music.setAttribute('aria-label', label);
  music.setAttribute('aria-pressed', String(audioLevel !== 0));
  music.textContent = '\u266a' + (audioLevel ? ' ' + audioLevel : '');
});

const share = document.querySelector('#share');
let shareTimer;
share.addEventListener('click', async () => {
  const url = new URL(location.href);
  if (['localhost', '127.0.0.1'].includes(url.hostname) && state.lan) url.hostname = state.lan;
  try {
    await navigator.clipboard.writeText(url.href);
    share.textContent = '[ Enlace copiado ]';
    clearTimeout(shareTimer);
    shareTimer = setTimeout(() => { share.textContent = '[ Copiar enlace ]'; }, 1700);
  } catch { window.prompt('Copia el enlace de la sala', url.href); }
});

function kick() {
  if (!savedName) return;
  clearTimeout(syncTimer);
  if (sending) immediate = true;
  else sync();
}

async function sync() {
  sending = true;
  const [dx, dy] = movement();
  let nextPoll = dx || dy || state.players.length > 1 || state.flakes.length ? 105 : 420;
  try {
    const response = await fetch('/room/' + room, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, feed, wave, reroll, name: savedName, chatSeq, message, dx, dy }),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      if (response.status === 409) { online.textContent = 'Acuario lleno'; nextPoll = 1500; return; }
      throw new Error('Conexion interrumpida');
    }
    state = await response.json();
    receivedAt = performance.now();
    you = state.you;
    token = state.token;
    const count = state.players.length;
    const status = count + (count === 1 ? ' pez conectado' : ' peces conectados');
    if (online.textContent !== status) online.textContent = status;
    eaten.textContent = state.players.find(p => p.id === you)?.eaten ?? 0;
    const names = state.players.map(p => (p.id === you ? '* ' : '- ') + p.name + ' / ' + (fish[p.kind] ?? fish.dorado)[0]);
    const rosterKey = names.join('\n');
    if (rosterKey !== lastRoster) {
      roster.replaceChildren(...names.map(name => {
        const item = document.createElement('li');
        item.textContent = name;
        return item;
      }));
      lastRoster = rosterKey;
    }
    for (const player of state.players) {
      if (!player.message || state.now - player.chatAt > 6000 || seenMessages.get(player.id) === player.chatAt) continue;
      seenMessages.set(player.id, player.chatAt);
      chatStatus.textContent = player.name + ': ' + player.message;
    }
  } catch {
    online.textContent = 'Reconectando...';
    nextPoll = 850;
  } finally {
    sending = false;
    const delay = immediate && nextPoll < 850 ? 0 : nextPoll;
    immediate = false;
    syncTimer = setTimeout(sync, document.hidden ? Math.max(1500, delay) : delay);
  }
}
const bubbles = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 97 + 27) % 810 + 15, y: (i * 61) % 365,
}));
const plants = [
  [42, 5], [79, 8], [118, 4], [172, 2], [666, 3], [725, 5], [771, 8], [807, 4],
];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function glyph(value, x, y, color, size = 16) {
  ctx.font = size + 'px monospace';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function reconcileAxis(position, speed, target, dt, min, max) {
  const travel = speed * dt / 30;
  const correction = (target - position - travel) * (1 - Math.exp(-dt / 105));
  const adjustment = Math.abs(speed) > .08
    ? Math.max(-Math.abs(travel) * .68, Math.min(Math.abs(travel) * .68, correction))
    : correction;
  return Math.max(min, Math.min(max, position + travel + adjustment));
}

function draw(timestamp) {
  const time = calm ? 0 : timestamp / 1000;
  const dt = Math.min(40, timestamp - (lastFrame || timestamp));
  lastFrame = timestamp;
  if (game.hidden) { requestAnimationFrame(draw); return; }
  const ratio = Math.min(2, devicePixelRatio || 1);
  const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const scale = height / 470;
  viewWidth = Math.min(840, width / scale);
  const own = drawn.get(you) ?? state.players.find(p => p.id === you);
  const maxLeft = 840 - viewWidth;
  const camera = Math.max(0, Math.min(maxLeft, (own?.x ?? 420) - viewWidth / 2));
  viewLeft += (camera - viewLeft) * (1 - Math.exp(-dt / 100));
  viewLeft = Math.min(viewLeft, maxLeft);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.setTransform(scale, 0, 0, scale, (width - viewWidth * scale) / 2 - viewLeft * scale, 0);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  glyph('f i s h y', viewLeft + viewWidth / 2, 44, '#669284', 17);
  for (let x = 9; x < 840; x += 12) {
    glyph(x % 24 === 9 ? '~' : '-', x, 80 + Math.sin(x / 41 + time) * 4, '#81b6a5');
    glyph('_', x, 452, '#52776b');
  }
  for (const [i, bubble] of bubbles.entries()) {
    const y = 88 + ((bubble.y - time * 7) % 365 + 365) % 365;
    glyph(i % 7 === 0 ? 'o' : '.', bubble.x + Math.sin(y / 34) * 5, y, '#527e74', 13);
  }
  for (const [x, height] of plants) {
    for (let i = 0; i < height; i++) {
      glyph(i === 0 ? '_|_' : i % 2 === 0 ? '/|' : '|\\', x + Math.sin(time + x + i * .3) * i, 447 - i * 12, '#669884');
    }
  }
  for (const f of state.flakes) glyph('*', f.x, f.y, '#ffdf9c', 17);
  const bug = state.bug;
  if (bug) {
    const age = (state.now + timestamp - receivedAt - bug.start) / 1000;
    if (age >= 0 && age < (bug.land ? 12 : 8)) {
      const p = bug.land ? (age < 4 ? age / 8 : age < 8 ? .5 : (age - 4) / 8) : age / 8;
      const x = -20 + (bug.reverse ? 1 - p : p) * 880;
      const y = bug.land ? 38 + 36 * Math.max(0, 1 - Math.abs(p - .5) * 2) : 53 + Math.sin(age * 3) * 6;
      glyph(bug.land && age >= 4 && age < 8 ? '-o-' : (Math.floor(age * 9) % 2 ? '\\o/' : '/o\\'), x, y, '#f4df9d');
    }
  }
  const active = new Set(state.players.map(p => p.id));
  for (const id of drawn.keys()) {
    if (!active.has(id)) { drawn.delete(id); seenMessages.delete(id); }
  }
  const ageMs = Math.min(150, Math.max(0, timestamp - receivedAt));
  const [inputX, inputY] = movement();
  for (const p of state.players) {
    const [, ink, silhouette, fin] = fish[p.kind] ?? fish.dorado;
    const ownFish = p.id === you;
    const point = drawn.get(p.id) ?? { x: p.x, y: p.y, vx: 0, vy: 0 };
    const inputSpeed = 3.5 / (Math.hypot(inputX, inputY) || 1);
    const vx = p.vx ?? 0;
    const vy = p.vy ?? 0;
    const lead = ageMs / 30;
    const targetX = Math.max(74, Math.min(766, p.x + vx * lead));
    const targetY = Math.max(128, Math.min(423, p.y + vy * lead));
    if (ownFish) {
      const directionChange = 1 - Math.exp(-dt / 25);
      const coast = .78 ** (dt / 30);
      point.vx = inputX ? Math.max(0, point.vx * inputX) * inputX * (1 - directionChange) + inputX * inputSpeed * directionChange : point.vx * coast;
      point.vy = inputY ? Math.max(0, point.vy * inputY) * inputY * (1 - directionChange) + inputY * inputSpeed * directionChange : point.vy * coast;
      point.x = reconcileAxis(point.x, point.vx, targetX, dt, 74, 766);
      point.y = reconcileAxis(point.y, point.vy, targetY, dt, 128, 423);
    } else {
      const smoothing = 1 - Math.exp(-dt / 80);
      point.x += (targetX - point.x) * smoothing;
      point.y += (targetY - point.y) * smoothing;
    }
    drawn.set(p.id, point);
    const face = ownFish && inputX ? inputX : p.face;
    const body = face === 1 ? silhouette : mirrorBody(silhouette);
    const phase = time * (7 + Math.hypot(vx, vy) * .6) + p.id.charCodeAt(0) * .43;
    const spacing = Math.min(10.7, 62 / (body.length - 1));
    for (let i = 0; i < body.length; i++) {
      const distance = face === 1 ? body.length - 1 - i : i;
      const tail = distance / (body.length - 1);
      const ripple = calm ? 0 : Math.sin(phase - tail * 3.8) * tail * 6;
      glyph(body[i], point.x + face * (15 - distance * spacing), point.y + ripple, ink, 18);
    }
    if (fin) glyph(face === 1 ? fin : mirrorBody(fin), point.x - face * 8, point.y - 13, ink, 13);
    glyph(face === 1 ? '>' : '<', point.x + face * 26, point.y, ink, 18);
    const nameX = Math.max(80, Math.min(760, point.x));
    glyph((ownFish ? '* ' : '') + p.name, nameX, point.y + 21, '#e4ebdc', 13);
    const now = state.now + timestamp - receivedAt;
    if (p.message && now - p.chatAt < 5600) {
      const chars = Math.max(10, Math.min(28, Math.floor((viewWidth - 20) / 8)));
      const lines = [];
      for (let start = 0; start < p.message.length; start += chars) lines.push(p.message.slice(start, start + chars));
      const half = Math.min(viewWidth / 2, (Math.min(chars, p.message.length) + 4) * 4);
      const msgX = Math.max(viewLeft + half, Math.min(viewLeft + viewWidth - half, point.x));
      lines.forEach((line, index) => {
        glyph((index === 0 ? '[ ' : '  ') + line + (index === lines.length - 1 ? ' ]' : '  '),
          msgX, point.y - 27 - (lines.length - 1 - index) * 15, '#fbefcd', 13);
      });
    } else if (now - p.waveAt < 2100) {
      glyph(p.greeting ?? '(o_o)/', point.x, point.y - 28, '#f9dfa8', 16);
    }
  }
  requestAnimationFrame(draw);
}

if (savedName) sync();
requestAnimationFrame(draw);
