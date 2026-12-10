const canvas = document.querySelector('#tank');
const ctx = canvas.getContext('2d');
const online = document.querySelector('#online');
const eaten = document.querySelector('#eaten');
const audio = document.querySelector('#audio');
const music = document.querySelector('#music');
const nameField = document.querySelector('#name');
const roster = document.querySelector('#roster');
let lastRoster = '';
let savedName = '';
try { savedName = localStorage.getItem('fishy.name') ?? ''; } catch {}
nameField.value = savedName;
let joined = Boolean(savedName);
if (joined) document.querySelector('#save').textContent = '[ Guardar ]';
let wave = 0;
document.querySelector('#profile').addEventListener('submit', event => {
  event.preventDefault();
  const candidate = nameField.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 20);
  if (!candidate) {
    nameField.setCustomValidity('Usa letras, numeros o . _ -');
    nameField.reportValidity();
    return;
  }
  nameField.value = candidate;
  savedName = candidate;
  try { localStorage.setItem('fishy.name', savedName); } catch {}
  document.querySelector('#save').textContent = '[ Guardar ]';
  nameField.blur();
  if (!joined) {
    joined = true;
    sync();
  }
});
nameField.addEventListener('input', () => nameField.setCustomValidity(''));
document.querySelector('#wave').addEventListener('click', () => wave++);
const roomUrl = new URL(location.href);
const room = /^[a-z0-9-]{1,40}$/.test(roomUrl.searchParams.get('sala') ?? '')
  ? roomUrl.searchParams.get('sala') : Math.random().toString(36).slice(2, 10);
roomUrl.searchParams.set('sala', room);
history.replaceState(null, '', roomUrl);
document.querySelector('#room').textContent = 'Sala / ' + room;
const keys = new Set();
const directions = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
let feed = 0;
let you = '';
let token = '';
let state = { players: [], flakes: [], bug: null, now: Date.now() };
let receivedAt = performance.now();
const drawn = new Map();
const fish = {
  dorado: { ink: '#ffcf87', right: '><||||o', left: 'o||||><' },
  guppy: { ink: '#a1e9cf', right: '>>==o', left: 'o==<<' },
  betta: { ink: '#ffc0dc', right: '~)))o', left: 'o(((~' },
};

function feedFish() { feed++; }
window.addEventListener('keydown', e => {
  if (e.target.closest?.('input,textarea')) return;
  if (directions.includes(e.key)) {
    e.preventDefault();
    keys.add(e.key);
  } else if (e.code === 'KeyE' && !e.repeat) {
    wave++;
  } else if (e.code === 'Space' && !e.target.closest?.('button,a')) {
    e.preventDefault();
    if (!e.repeat) feedFish();
  }
});
window.addEventListener('keyup', e => keys.delete(e.key));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });
for (const button of document.querySelectorAll('[data-move]')) {
  button.addEventListener('pointerdown', e => {
    button.setPointerCapture(e.pointerId);
    keys.add(button.dataset.move);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, () => keys.delete(button.dataset.move));
  }
}
document.querySelector('#feed').addEventListener('click', feedFish);
audio.volume = 0.4;
music.addEventListener('click', async () => {
  if (audio.paused) {
    try { await audio.play(); }
    catch { music.textContent = '[ Reintentar musica ]'; return; }
  } else audio.pause();
  music.setAttribute('aria-pressed', String(!audio.paused));
  music.textContent = audio.paused ? '[ Musica ]' : '[ Silenciar ]';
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
  } catch {
    window.prompt('Copia el enlace de la sala', url.href);
  }
});

async function sync() {
  let nextPoll = 105;
  try {
    const response = await fetch('/room/' + room, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token, feed, wave, name: savedName, kind: document.querySelector('input[name=fish]:checked').value,
        dx: Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
        dy: Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp')),
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      if (response.status === 503 && (await response.json().catch(() => null))?.error === 'storage_unconfigured') {
        online.textContent = '[ Servidor pendiente ]'; nextPoll = 5000; return;
      }
      if (response.status === 409) {
        online.textContent = 'Acuario lleno';
        return;
      }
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
    const names = state.players.map(p => (p.id === you ? '* ' : '- ') + p.name);
    const rosterKey = names.join('\n');
    if (rosterKey !== lastRoster) {
      roster.replaceChildren(...names.map(name => {
        const item = document.createElement('li');
        item.textContent = name;
        return item;
      }));
      lastRoster = rosterKey;
    }
  } catch {
    online.textContent = '[ Reconectando... ]';
    nextPoll = 850;
  } finally {
    setTimeout(sync, document.hidden ? Math.max(1500, nextPoll) : nextPoll);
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

function draw(timestamp) {
  const time = calm ? 0 : timestamp / 1000;
  ctx.clearRect(0, 0, 840, 470);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  glyph('F I S H Y   /   A C U A R I O', 420, 43, '#669284', 17);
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
  for (const id of drawn.keys()) if (!active.has(id)) drawn.delete(id);
  for (const p of state.players) {
    const appearance = fish[p.kind];
    const point = drawn.get(p.id) ?? { x: p.x, y: p.y };
    point.x += (p.x - point.x) * .24;
    point.y += (p.y - point.y) * .24;
    drawn.set(p.id, point);
    const body = p.face === 1 ? appearance.right : appearance.left;
    const phase = time * 7 + p.id.charCodeAt(0) * .43;
    for (let i = 0; i < body.length; i++) {
      const distanceFromHead = p.face === 1 ? body.length - 1 - i : i;
      const tail = distanceFromHead / (body.length - 1);
      const ripple = calm ? 0 : Math.sin(phase - tail * 3.8) * tail * 7;
      const x = point.x - p.face * 15 + (i - (body.length - 1) / 2) * 10.8;
      glyph(body[i], x, point.y + ripple, appearance.ink, 18);
    }
    glyph(p.face === 1 ? '>' : '<', point.x + p.face * 26, point.y, appearance.ink, 18);
    const nameX = Math.max(85, Math.min(755, point.x));
    glyph((p.id === you ? '* ' : '') + p.name, nameX, point.y + 21, '#e4ebdc', 13);
    if (state.now + timestamp - receivedAt - p.waveAt < 2100) {
      glyph('[ o/ ]', point.x, point.y - 22, '#f9dfa8', 16);
    }
  }
  requestAnimationFrame(draw);
}

if (joined) sync();
requestAnimationFrame(draw);
