// A stand in for thelessonpress.com around the class stock market, for tests and screenshots.
// It serves the exported store copy behind a front door that routes paths the way the store's
// Caddy does, with a fake store account server in the same shapes as the real one:
//   /api/account/stock-market/*  -> the market server's /market-api/*
//   /api/account/*               -> the store's account server (faked here)
//   /trade/*                     -> the exported pages
import http from 'node:http';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { exportLessonPress } from '../export-market-lessonpress.mjs';

const BLANK_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

export async function storeStandIn(makeMarket) {
  const site = await exportLessonPress(resolve(await mkdtemp(resolve(tmpdir(), 'lp-trade-')), 'trade'));
  // ------------------------------------------------ fake store accounts --
  // Same shapes as the store's account server: a cca_s cookie on /api/account,
  // GET /me, POST /signup, /login and /logout.
  const people = new Map();
  const sessions = new Map();
  const sendJson = (res, status, body, extra = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json', ...extra });
    res.end(JSON.stringify(body));
  };
  const readBody = (req) => new Promise((ok) => { let s = ''; req.on('data', (c) => { s += c; }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } }); });
  const cookieOf = (req) => /(?:^|;\s*)cca_s=([^;]+)/.exec(req.headers.cookie || '')?.[1];
  const startSession = (email) => {
    const token = randomBytes(32).toString('base64url');
    sessions.set(token, email);
    return { 'Set-Cookie': `cca_s=${token}; Path=/api/account; HttpOnly; SameSite=Lax` };
  };
  const accountCalls = [];
  const accounts = http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    accountCalls.push(`${req.method} ${path}`);
    if (req.method === 'GET' && path === '/me') {
      const email = sessions.get(cookieOf(req));
      if (!email) return sendJson(res, 401, { error: 'Sign in first.' });
      const p = people.get(email);
      return sendJson(res, 200, { account: { email, name: p.name, school: p.school } });
    }
    if (req.method !== 'POST') return sendJson(res, 404, { error: 'Not found.' });
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    if (path === '/signup') {
      if (String(body.password || '').length < 10) return sendJson(res, 400, { error: 'Use at least 10 characters for your password.' });
      if (people.has(email)) return sendJson(res, 409, { error: 'That email already has an account.' });
      people.set(email, { name: body.name, school: body.school, password: body.password });
      return sendJson(res, 200, { ok: true }, startSession(email));
    }
    if (path === '/login') {
      if (people.get(email)?.password !== body.password) return sendJson(res, 401, { error: 'That email and password do not match.' });
      return sendJson(res, 200, { ok: true }, startSession(email));
    }
    if (path === '/logout') {
      sessions.delete(cookieOf(req));
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'cca_s=; Path=/api/account; Max-Age=0' });
    }
    return sendJson(res, 404, { error: 'Not found.' });
  });
  await new Promise((ok) => accounts.listen(0, '127.0.0.1', ok));
  const accountsApi = `http://127.0.0.1:${accounts.address().port}`;

  const market = makeMarket(accountsApi);
  const marketAddr = await market.listen(0, '127.0.0.1');

  // ------------------------------------------------------ front door --
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
  const forward = (req, res, port, path) => {
    const up = http.request({ host: '127.0.0.1', port, path, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    up.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(up);
  };
  const front = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;
    if (p.startsWith('/api/account/stock-market/')) return forward(req, res, marketAddr.port, '/market-api/' + p.slice('/api/account/stock-market/'.length) + url.search);
    if (p.startsWith('/api/account/')) return forward(req, res, accounts.address().port, '/' + p.slice('/api/account/'.length) + url.search);
    if (p.startsWith('/trade/')) {
      const rel = p.slice('/trade/'.length);
      const file = resolve(site, rel.endsWith('/') || rel === '' ? rel + 'index.html' : rel);
      if (file.startsWith(site)) {
        try {
          const data = await readFile(file);
          res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
          return res.end(data);
        } catch {}
      }
    }
    // The store's own icons are not part of the export, so answer them with a tiny blank image.
    if (p === '/favicon.ico' || p.startsWith('/brand/')) { res.writeHead(200, { 'Content-Type': 'image/png' }); return res.end(BLANK_PNG); }
    res.writeHead(404); res.end('not found');
  });
  await new Promise((ok) => front.listen(0, '127.0.0.1', ok));
  const origin = `http://127.0.0.1:${front.address().port}`;
  return {
    origin, market, people, accountCalls,
    async close() { await market.close(); front.close(); accounts.close(); },
  };
}
