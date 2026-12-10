import { createRoom, deserialize, roomPattern, serialize, updateRoom } from '../room.mjs';

const compareAndSet = [
  "local value = redis.call('GET', KEYS[1])",
  "if (value or '') ~= ARGV[1] then return 0 end",
  "redis.call('SET', KEYS[1], ARGV[2], 'EX', 60)",
  "return 1",
].join('\n');

const redisUrl = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(command) {
  const response = await fetch(redisUrl, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + redisToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(1500),
  });
  if (!response.ok) throw new Error('Redis unavailable');
  const { result, error } = await response.json();
  if (error) throw new Error('Redis command failed');
  return result;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!roomPattern.test(req.query.room ?? '')) return res.status(400).end();
  const input = req.body;
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      JSON.stringify(input).length > 2048) return res.status(400).end();
  if (!redisUrl || !redisToken) {
    return res.status(503).json({ error: 'storage_unconfigured' });
  }
  const key = 'fishy:v1:' + req.query.room;
  try {
    for (let attempt = 0; attempt < 6; attempt++) {
      const previous = await redis(['GET', key]);
      const now = Date.now();
      const room = previous ? deserialize(previous) : createRoom(now);
      const snapshot = updateRoom(room, input, now);
      if (!snapshot) return res.status(409).end();
      const committed = await redis(['EVAL', compareAndSet, 1, key, previous ?? '', serialize(room)]);
      if (committed === 1) return res.status(200).json(snapshot);
    }
    return res.status(503).end();
  } catch {
    return res.status(503).end();
  }
}
