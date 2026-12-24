import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { catalog, history, placeOrder, cancelOrder } from './orders.js';
import { RequestError, uuid } from './validation.js';

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError(415, 'Expected application/json.');
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16384) throw new RequestError(413, 'Request too large.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'Invalid JSON.');
  }
}

function guestId(req, res) {
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)outpost_guest=([^;]+)/)?.[1];
  if (cookie && uuid.test(cookie)) return cookie;
  const id = randomUUID();
  res.setHeader('Set-Cookie', `outpost_guest=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000`);
  return id;
}

async function api(db, req, res, path) {
  const guest = guestId(req, res);
  if (req.method === 'GET') {
    if (path === '/api/products') return json(res, 200, catalog(db));
    if (path === '/api/orders') return json(res, 200, history(db, guest));
  }
  if (req.method === 'POST') {
    const data = await readJson(req);
    if (path === '/api/orders') {
      const { order, replay } = placeOrder(db, guest, data);
      return json(res, replay ? 200 : 201, order);
    }
    const cancel = path.match(/^\/api\/orders\/(\d{1,15})\/cancel$/);
    if (cancel) return json(res, 200, cancelOrder(db, guest, Number(cancel[1])));
  }
  throw new RequestError(404, 'Endpoint not found.');
}

const assets = new Map([
  ['/', ['public/index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['dist/app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['public/styles.css', 'text/css; charset=utf-8']],
  ['/mark.svg', ['public/mark.svg', 'image/svg+xml']],
]);

async function serveAsset(req, res, path) {
  const asset = /^\/images\/[a-z-]+\.jpg$/.test(path)
    ? ['public' + path, 'image/jpeg'] : assets.get(path);
  if (!asset || req.method !== 'GET') throw new RequestError(404, 'File not found.');
  const [file, type] = asset;
  const content = await readFile(new URL('../' + file, import.meta.url));
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  res.end(content);
}

export function createApp(db) {
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
    try {
      const path = req.url.split('?')[0];
      if (path.startsWith('/api/')) await api(db, req, res, path);
      else await serveAsset(req, res, path);
    } catch (error) {
      if (error instanceof RequestError) return json(res, error.status, { error: error.message });
      if (error.code === 'ENOENT') return json(res, 404, { error: 'File not found.' });
      if (error.errcode === 5) return json(res, 503, { error: 'Store busy. Please retry.' });
      console.error(error);
      json(res, 500, { error: 'Could not complete your request. Please try again.' });
    }
  });
}
