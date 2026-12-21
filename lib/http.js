/* Small helpers shared by the API routes: JSON replies, request bodies, cookies, sign-in tokens. */
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { q } from './db.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; this.expose = true; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

/** Wraps a handler so thrown errors become clean JSON replies. */
export function route(handler) {
  return async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      req.query ||= Object.fromEntries(url.searchParams);
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        sameOrigin(req);
        req.body = await readBody(req);
      }
      await handler(req, res);
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error(e);
      send(res, status, { error: e.expose ? e.message : 'Something went wrong. Please try again.' });
    }
  };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body || '{}'); } catch { fail(400, 'Bad request'); } }
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 100_000) fail(413, 'Request too large'); }
  try { return raw ? JSON.parse(raw) : {}; } catch { fail(400, 'Bad request'); }
}

/** Blocks cross-site form posts (a simple CSRF guard on top of SameSite cookies). */
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (new URL(origin).host !== host) fail(403, 'Cross-site request blocked');
}

/* ---------- Input checks ---------- */
export function text(v, max = 200, required = false, label = 'A field') {
  const s = String(v ?? '').trim().slice(0, max);
  if (required && !s) fail(400, `${label} is required`);
  return s;
}
export function email(v, required = true) {
  const s = text(v, 160).toLowerCase();
  if (!s && !required) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) fail(400, 'Please enter a valid email');
  return s;
}
export function password(v) {
  const s = String(v ?? '');
  if (s.length < 8) fail(400, 'Use a password of at least 8 characters');
  if (s.length > 200) fail(400, 'That password is too long');
  return s;
}
export const hash = (pw) => bcrypt.hash(pw, 10);
export const checkHash = (pw, h) => bcrypt.compare(String(pw ?? ''), h || '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinval');
export const randomToken = (bytes = 24) => crypto.randomBytes(bytes).toString('hex');

/* ---------- Cookies and sessions ---------- */
function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) fail(500, 'Server setup: JWT_SECRET is missing or shorter than 32 characters. Add it in Vercel → Settings → Environment Variables, then redeploy.');
  return new TextEncoder().encode(s);
}
export function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
}
function setCookie(res, name, value, maxAge) {
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL ? '; Secure' : '';
  const prev = res.getHeader('Set-Cookie') || [];
  res.setHeader('Set-Cookie', [...[].concat(prev), `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`]);
}
export async function startSession(res, name, payload, days) {
  const token = await new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${days}d`).sign(secret());
  setCookie(res, name, token, days * 86400);
}
export function checkSecret() { secret(); }
export function endSession(res, name) { setCookie(res, name, '', 0); }
export async function readSession(req, name) {
  const t = cookies(req)[name];
  if (!t) return null;
  try { return (await jwtVerify(t, secret())).payload; } catch { return null; }
}

/* ---------- Slowing down password guessing ---------- */
export async function guardAttempts(key) {
  const rows = await q(`select count(*)::int as n from login_attempts where key = $1 and at > now() - interval '15 minutes'`, [key]);
  if (rows[0].n >= 8) fail(429, 'Too many tries. Please wait 15 minutes and try again.');
}
export async function noteFailure(key) {
  await q('insert into login_attempts (key) values ($1)', [key]);
  await q(`delete from login_attempts where at < now() - interval '1 day'`);
}
export async function clearFailures(key) { await q('delete from login_attempts where key = $1', [key]); }
