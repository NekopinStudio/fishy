import { randomUUID } from 'node:crypto';

const width = 840, height = 470;
const species = ['dorado', 'guppy', 'betta', 'koi', 'payaso', 'angel', 'globo', 'anguila', 'tiburon',
  'raya', 'pez-espada', 'bagre', 'cabracho', 'neon', 'atun', 'pez-luna', 'pez-leon', 'pez-sierra',
  'pirana', 'disco'];
const greetings = ['(o_o)/', '(n_n)/', ':)', '(^_^)/', '<3', ':D', '\u{1F44B}', '\u{1F642}'];
export const roomPattern = /^[a-z0-9-]{1,40}$/;

function cleanName(value) {
  if (typeof value !== 'string') return 'Pez';
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 20) || 'Pez';
}

const blocked = /\b(?:mierdas?|put[oa]s?|put[oa]zo|cabron(?:es|as?)?|pendej[oa]s?|imbecil(?:es)?|joder|ching[a-z]*|vergas?|culer[oa]s?|malparid[oa]s?|hijueput[oa]s?|fuck[a-z]*|shit[a-z]*|bitch(?:es)?|assholes?)\b/gi;

function filterMessage(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, ' ').replace(/ +/g, ' ').trim().slice(0, 64)
    .replace(blocked, word => '*'.repeat(word.length));
}

export function createRoom(now) {
  return { players: new Map(), flakes: [], bug: null, last: now, nextBug: now + 8000 };
}
function advance(room, now, ticks) {
  for (const [token, p] of room.players) {
    if (now - p.seen > 15000) { room.players.delete(token); continue; }
    const dx = now - p.seen < 900 ? p.dx : 0, dy = now - p.seen < 900 ? p.dy : 0;
    const speed = 3.5 / (Math.hypot(dx, dy) || 1);
    const targetX = dx * speed;
    const targetY = dy * speed;
    const friction = .78 ** ticks;
    const vx = p.vx ?? 0;
    const vy = p.vy ?? 0;
    const coast = (1 - friction) / -Math.log(.78);
    p.x = Math.max(74, Math.min(width - 74, p.x + (dx ? targetX * ticks : vx * coast)));
    p.y = Math.max(128, Math.min(height - 47, p.y + (dy ? targetY * ticks : vy * coast)));
    p.vx = dx ? targetX : Math.abs(vx * friction) < .04 ? 0 : vx * friction;
    p.vy = dy ? targetY : Math.abs(vy * friction) < .04 ? 0 : vy * friction;
    if (dx) p.face = dx;
  }
  for (const flake of room.flakes) {
    flake.y += 0.86 * ticks;
    flake.x = flake.originX + Math.sin(flake.y / 25 + flake.phase) * 6;
    for (const p of room.players.values()) {
      if (Math.hypot(p.x + p.face * 26 - flake.x, p.y - flake.y) <= 10) {
        p.eaten++;
        flake.y = height;
        break;
      }
    }
  }
  room.flakes = room.flakes.filter(f => f.y < height - 19);
  if (now >= room.nextBug) {
    room.bug = { start: now, land: Math.random() < 0.55, reverse: Math.random() < 0.5 };
    room.nextBug = now + 19000 + Math.random() * 22000;
  }
}
export function updateRoom(room, input, now) {
  const ticks = Math.max(0, Math.min(20, (now - room.last) / 30));
  advance(room, now, ticks);
  room.last = Math.max(room.last, now);
  let token = input.token;
  let p = room.players.get(token);
  if (!p) {
    if (room.players.size >= 24) return null;
    p = { id: randomUUID(), x: 170 + Math.random() * 500, y: 200 + Math.random() * 110, face: 1, eaten: 0, fed: 0, feedSeq: 0, waveSeq: 0, waveAt: 0, kind: species[Math.floor(Math.random() * species.length)] };
    token = randomUUID();
    room.players.set(token, p);
  }
  p.seen = now;
  p.name = cleanName(input.name);
  if (Number.isSafeInteger(input.wave) && input.wave > p.waveSeq) {
    p.waveSeq = input.wave;
    if (now - p.waveAt >= 550) {
      p.waveAt = now;
      const choices = greetings.filter(greeting => greeting !== p.greeting);
      p.greeting = choices[Math.floor(Math.random() * choices.length)];
    }
  }
  if (Number.isSafeInteger(input.chatSeq) && input.chatSeq > (p.chatSeq ?? 0)) {
    p.chatSeq = input.chatSeq;
    const message = filterMessage(input.message);
    if (message && now - (p.chatAt ?? 0) >= 1200) {
      p.message = message;
      p.chatAt = now;
    }
  }
  if (!species.includes(p.kind)) p.kind = species[0];
  if (Number.isSafeInteger(input.reroll) && input.reroll > (p.reroll ?? 0)) {
    p.reroll = input.reroll;
    const choices = species.filter(kind => kind !== p.kind);
    p.kind = choices[Math.floor(Math.random() * choices.length)];
  }
  p.dx = [-1, 1].includes(input.dx) ? input.dx : 0;
  p.dy = [-1, 1].includes(input.dy) ? input.dy : 0;
  if (Number.isSafeInteger(input.feed) && input.feed > p.feedSeq) {
    p.feedSeq = input.feed;
    if (now - p.fed > 650 && room.flakes.length < 85) {
      p.fed = now;
      for (const [i, offset] of [-29, 0, 19, 36].entries()) {
        const x = p.x + offset;
        room.flakes.push({ x, originX: x, y: 100 - i * 9, phase: Math.random() * 7 });
      }
    }
  }
  const players = [...room.players.values()].map(({ id, x, y, face, kind, eaten, name, waveAt, greeting, vx, vy, message, chatAt }) => ({ id, x, y, face, kind, eaten, name, waveAt, greeting, vx, vy, message, chatAt }));
  return { you: p.id, token, players, flakes: room.flakes, bug: room.bug, now };
}

export function serialize(room) {
  return JSON.stringify({ ...room, players: [...room.players] });
}

export function deserialize(json) {
  const room = JSON.parse(json);
  room.players = new Map(room.players);
  return room;
}
