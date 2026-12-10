import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRoom, updateRoom } from './room.mjs';
import { networkInterfaces } from 'node:os';

const rooms = new Map();
setInterval(() => {
  for (const [key, room] of rooms) {
    if (Date.now() - room.last > 60000) rooms.delete(key);
  }
}, 60000).unref();
const localAddresses = Object.values(networkInterfaces()).flat().filter(address => address.family === 'IPv4' && !address.internal);
const lan = localAddresses[0]?.address;
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/game.js', ['game.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/nekopin-games.png', ['nekopin-games.png', 'image/png']],
  ['/aquatic-circus.wav', ['aquatic-circus.wav', 'audio/wav']],
].map(([route, [file, type]]) => [route, [readFileSync(new URL(file, import.meta.url)), type]]));

async function play(req, res, key) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2048) return res.writeHead(413).end();
  }
  let input;
  try { input = JSON.parse(body); } catch { return res.writeHead(400).end(); }
  if (!input || typeof input !== 'object') return res.writeHead(400).end();
  const now = Date.now();
  let room = rooms.get(key);
  if (!room) {
    if (rooms.size >= 100) return res.writeHead(503).end();
    room = createRoom(now);
    rooms.set(key, room);
  }
  const state = updateRoom(room, input, now);
  if (!state) return res.writeHead(409).end();
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ ...state, lan }));
}

const port = Number(process.env.PORT || 4173);
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const match = /^\/room\/([a-z0-9-]{1,40})$/.exec(url.pathname);
  if (req.method === 'POST' && match) {
    try { await play(req, res, match[1]); }
    catch { if (!res.writableEnded) res.writeHead(400).end(); }
    return;
  }
  const asset = assets.get(url.pathname);
  if (req.method !== 'GET' || !asset) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': asset[1], 'Content-Length': asset[0].length });
  res.end(asset[0]);
});
server.listen(port, '0.0.0.0', () => {
  const localUrl = 'http://127.0.0.1:' + server.address().port;
  console.log('Fishy: ' + localUrl);
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    execFile('explorer.exe', [localUrl], { windowsHide: true }, () => {});
  }
  for (const list of Object.values(networkInterfaces())) {
    for (const address of list) {
      if (address.family === 'IPv4' && !address.internal) console.log('Red local: http://' + address.address + ':' + port);
    }
  }
});
