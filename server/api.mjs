// Small backend for normal.noodle: accounts, marks, diary pages, follows, feed data and meetups.
// Uses Node's built-in SQLite (node:sqlite), so no extra packages are needed.
// It mounts inside the Vite dev and preview server (see vite.config.ts) and can also run alone.

import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedDatabase } from './seed.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DB_PATH = process.env.NN_DB_PATH || path.join(DATA_DIR, 'normalnoodle.db');
const PLACES = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'places.json'), 'utf8'));

const TRANSPORTS = new Set(['train', 'bus', 'flight', 'car', 'bike', 'walk', 'other']);
const VISIBILITIES = new Set(['public', 'followers', 'private']);
const SESSION_DAYS = 30;

let db = null;

function getDb() {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS places (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, state TEXT, category TEXT, lat REAL NOT NULL, lng REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT UNIQUE, username TEXT UNIQUE NOT NULL, display_name TEXT NOT NULL,
      password_hash TEXT, password_salt TEXT, home_place_id TEXT, home_label TEXT, home_lat REAL, home_lng REAL,
      is_demo INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS marks (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, place_id TEXT NOT NULL, status TEXT NOT NULL,
      created_at INTEGER NOT NULL, PRIMARY KEY (user_id, place_id)
    );
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, place_id TEXT NOT NULL,
      visited_on TEXT NOT NULL, rating INTEGER NOT NULL, cost INTEGER, transport TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'public', photos TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL,
      base_likes INTEGER NOT NULL DEFAULT 0, base_saves INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS follows (
      follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, followee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL, PRIMARY KEY (follower_id, followee_id)
    );
    CREATE TABLE IF NOT EXISTS blocks (
      blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL, PRIMARY KEY (blocker_id, blocked_id)
    );
    CREATE TABLE IF NOT EXISTS reactions (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
      kind TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (entry_id, user_id, kind)
    );
    CREATE TABLE IF NOT EXISTS reports (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL, PRIMARY KEY (user_id, entry_id)
    );
    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL,
      place_ids TEXT NOT NULL, mode TEXT NOT NULL, distance_m INTEGER NOT NULL, duration_s INTEGER NOT NULL,
      legs TEXT NOT NULL, coordinates TEXT NOT NULL, created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS meetups (
      id TEXT PRIMARY KEY, from_user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, to_user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      destination_id TEXT NOT NULL, meeting_lat REAL NOT NULL, meeting_lng REAL NOT NULL, meeting_label TEXT NOT NULL,
      route_a TEXT NOT NULL, route_b TEXT NOT NULL, time_a INTEGER NOT NULL, time_b INTEGER NOT NULL,
      approximate INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'proposed', created_at INTEGER NOT NULL
    );
  `);
  seedDatabase(db, PLACES);
  return db;
}

// ---------- helpers ----------

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i === -1) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const token = parseCookies(req).nn_session;
  if (!token) return null;
  const d = getDb();
  const row = d
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?`,
    )
    .get(token, Date.now());
  return row ?? null;
}

function createSession(res, userId) {
  const d = getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const expires = Date.now() + SESSION_DAYS * 24 * 3600_000;
  d.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expires);
  res.setHeader(
    'Set-Cookie',
    `nn_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 3600}`,
  );
}

function clearSession(req, res) {
  const token = parseCookies(req).nn_session;
  if (token) getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.setHeader('Set-Cookie', 'nn_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
}

function send(res, status, body) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 12 * 1024 * 1024) {
        reject(new HttpError(413, 'Request is too large.'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new HttpError(400, 'Body is not valid JSON.'));
      }
    });
    req.on('error', reject);
  });
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function upsertPlace(d, p) {
  if (!p || typeof p.id !== 'string' || !p.id || typeof p.lat !== 'number' || typeof p.lng !== 'number') return false;
  d.prepare(
    `INSERT INTO places (id, name, state, category, lat, lng) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, state = excluded.state, category = excluded.category, lat = excluded.lat, lng = excluded.lng`,
  ).run(p.id, String(p.name || 'Unnamed place'), p.state ?? null, p.category ?? null, p.lat, p.lng);
  return true;
}

function allPlaces(d) {
  const out = {};
  for (const row of d.prepare('SELECT * FROM places').all()) {
    out[row.id] = { id: row.id, name: row.name, state: row.state ?? undefined, category: row.category ?? undefined, lat: row.lat, lng: row.lng };
  }
  return out;
}

function myMarks(d, userId) {
  return d
    .prepare('SELECT place_id, status, created_at FROM marks WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((r) => ({ placeId: r.place_id, status: r.status, createdAt: r.created_at }));
}

function entryOut(row, likes, saves, authorId) {
  let photos = [];
  try {
    photos = JSON.parse(row.photos || '[]');
  } catch {
    photos = [];
  }
  return {
    id: row.id,
    authorId: authorId ?? row.user_id,
    placeId: row.place_id,
    visitedOn: row.visited_on,
    rating: row.rating,
    cost: row.cost,
    transport: row.transport,
    note: row.note,
    photos: Array.isArray(photos) ? photos : [],
    visibility: row.visibility,
    createdAt: row.created_at,
    likes,
    saves,
  };
}

function myEntries(d, userId) {
  const reactionCounts = (kind) => {
    const map = {};
    for (const r of d
      .prepare('SELECT entry_id, COUNT(*) AS n FROM reactions WHERE kind = ? GROUP BY entry_id')
      .all(kind)) {
      map[r.entry_id] = r.n;
    }
    return map;
  };
  const likeMap = reactionCounts('like');
  const saveMap = reactionCounts('save');
  return d
    .prepare('SELECT * FROM entries WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((r) => entryOut(r, r.base_likes + (likeMap[r.id] ?? 0), r.base_saves + (saveMap[r.id] ?? 0), 'me'));
}

function myTrips(d, userId) {
  return d
    .prepare('SELECT * FROM trips WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((r) => ({
      id: r.id,
      title: r.title,
      placeIds: JSON.parse(r.place_ids),
      mode: r.mode,
      distanceM: r.distance_m,
      durationS: r.duration_s,
      legs: JSON.parse(r.legs),
      coordinates: JSON.parse(r.coordinates),
      createdAt: r.created_at,
    }));
}

function meetupOut(d, r) {
  return {
    id: r.id,
    fromUser: r.from_user,
    toUser: r.to_user,
    destinationId: r.destination_id,
    meeting: { lat: r.meeting_lat, lng: r.meeting_lng, label: r.meeting_label },
    routeA: JSON.parse(r.route_a),
    routeB: JSON.parse(r.route_b),
    timeA: r.time_a,
    timeB: r.time_b,
    approximate: Boolean(r.approximate),
    status: r.status,
    createdAt: r.created_at,
  };
}

function myMeetups(d, userId) {
  return d
    .prepare('SELECT * FROM meetups WHERE from_user = ? OR to_user = ? ORDER BY created_at DESC')
    .all(userId, userId)
    .map((r) => meetupOut(d, r));
}

function untag(d, userId) {
  return {
    marks: myMarks(d, userId),
    entries: myEntries(d, userId),
    follows: d.prepare('SELECT followee_id FROM follows WHERE follower_id = ?').all(userId).map((r) => r.followee_id),
    liked: d.prepare("SELECT entry_id FROM reactions WHERE user_id = ? AND kind = 'like'").all(userId).map((r) => r.entry_id),
    saved: d.prepare("SELECT entry_id FROM reactions WHERE user_id = ? AND kind = 'save'").all(userId).map((r) => r.entry_id),
    hidden: d.prepare('SELECT entry_id FROM reports WHERE user_id = ?').all(userId).map((r) => r.entry_id),
    blocked: d.prepare('SELECT blocked_id FROM blocks WHERE blocker_id = ?').all(userId).map((r) => r.blocked_id),
    trips: myTrips(d, userId),
    meetups: myMeetups(d, userId),
  };
}

function userOut(u) {
  return {
    id: u.id,
    name: u.display_name,
    username: u.username,
    email: u.email ?? undefined,
    homePlaceId: u.home_place_id ?? null,
    isDemo: Boolean(u.is_demo),
  };
}

function mePayload(d, u) {
  return {
    user: userOut(u),
    places: allPlaces(d),
    ...untag(d, u.id),
  };
}

function readUserSignals(body) {
  const email = String(body.email ?? '').trim().toLowerCase();
  const username = String(body.username ?? '').trim().toLowerCase();
  const displayName = String(body.displayName ?? '').trim();
  const password = String(body.password ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new HttpError(400, 'Username must be 3 to 20 characters: small letters, numbers, or underscore.');
  if (displayName.length < 1 || displayName.length > 40) throw new HttpError(400, 'Add a display name up to 40 characters.');
  if (password.length < 8) throw new HttpError(400, 'Password must have at least 8 characters.');
  return { email, username, displayName, password };
}

// ---------- route handlers ----------

async function handleApi(req, res) {
  const d = getDb();
  const url = new URL(req.url, 'http://local');
  const method = req.method || 'GET';
  const p = url.pathname.replace(/\/+$/, '');
  const user = currentUser(req);
  const now = Date.now();

  const requireUser = () => {
    if (!user) throw new HttpError(401, 'Sign in first.');
    return user;
  };

  // --- auth ---
  if (method === 'POST' && p === '/api/auth/register') {
    const body = await readBody(req);
    const { email, username, displayName, password } = readUserSignals(body);
    if (d.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
      throw new HttpError(409, 'An account already uses this email.');
    }
    if (d.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
      throw new HttpError(409, 'That username is taken. Try another one.');
    }
    const id = `u_${crypto.randomBytes(6).toString('hex')}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    let home = null;
    if (body.home && upsertPlace(d, body.home)) home = body.home;
    d.prepare(
      `INSERT INTO users (id, email, username, display_name, password_hash, password_salt, home_place_id, home_label, home_lat, home_lng, is_demo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    ).run(id, email, username, displayName, hash, salt, home?.id ?? null, home?.name ?? null, home?.lat ?? null, home?.lng ?? null, now);

    // Bring local guest data into the new account, once.
    const migrate = body.migrate;
    if (migrate && typeof migrate === 'object') {
      if (Array.isArray(migrate.places)) for (const pl of migrate.places) upsertPlace(d, pl);
      if (Array.isArray(migrate.marks)) {
        const ins = d.prepare('INSERT OR IGNORE INTO marks (user_id, place_id, status, created_at) VALUES (?, ?, ?, ?)');
        for (const m of migrate.marks) {
          if (m && typeof m.placeId === 'string' && (m.status === 'visited' || m.status === 'planned') && d.prepare('SELECT 1 FROM places WHERE id = ?').get(m.placeId)) {
            ins.run(id, m.placeId, m.status, now);
          }
        }
      }
      if (Array.isArray(migrate.entries)) {
        const ins = d.prepare(
          `INSERT OR IGNORE INTO entries (id, user_id, place_id, visited_on, rating, cost, transport, note, visibility, photos, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const e of migrate.entries) {
          if (!e || typeof e !== 'object' || typeof e.placeId !== 'string') continue;
          if (!d.prepare('SELECT 1 FROM places WHERE id = ?').get(e.placeId)) continue;
          ins.run(
            String(e.id || `e_${crypto.randomBytes(5).toString('hex')}`),
            id,
            e.placeId,
            String(e.visitedOn || new Date().toISOString().slice(0, 10)),
            Math.min(5, Math.max(1, Number(e.rating) || 1)),
            e.cost === null || e.cost === undefined || Number.isNaN(Number(e.cost)) ? null : Math.max(0, Math.round(Number(e.cost))),
            TRANSPORTS.has(e.transport) ? e.transport : 'other',
            String(e.note || '').slice(0, 4000),
            VISIBILITIES.has(e.visibility) ? e.visibility : 'public',
            JSON.stringify(Array.isArray(e.photos) ? e.photos.slice(0, 6) : []),
            Number(e.createdAt) || now,
          );
        }
      }
      if (Array.isArray(migrate.follows)) {
        const ins = d.prepare('INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)');
        for (const fid of migrate.follows) {
          if (fid && fid !== id && d.prepare('SELECT 1 FROM users WHERE id = ?').get(fid)) ins.run(id, fid, now);
        }
      }
      if (Array.isArray(migrate.trips)) {
        const ins = d.prepare(
          `INSERT OR IGNORE INTO trips (id, user_id, title, place_ids, mode, distance_m, duration_s, legs, coordinates, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const t of migrate.trips) {
          if (!t || typeof t.id !== 'string') continue;
          ins.run(t.id, id, String(t.title || 'Trip').slice(0, 120), JSON.stringify(t.placeIds ?? []), t.mode === 'shortest' ? 'shortest' : 'fastest', Number(t.distanceM) || 0, Number(t.durationS) || 0, JSON.stringify(t.legs ?? []), JSON.stringify(t.coordinates ?? []), Number(t.createdAt) || now);
        }
      }
    }

    const fresh = d.prepare('SELECT * FROM users WHERE id = ?').get(id);
    createSession(res, id);
    send(res, 200, mePayload(d, fresh));
    return;
  }

  if (method === 'POST' && p === '/api/auth/login') {
    const body = await readBody(req);
    const identifier = String(body.identifier ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const row = d.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(identifier, identifier);
    if (!row) throw new HttpError(401, 'No account found with that email or username.');
    if (!row.password_hash) throw new HttpError(401, 'This demo traveller cannot sign in. Create your own account.');
    const hash = hashPassword(password, row.password_salt);
    const a = Buffer.from(hash, 'hex');
    const b = Buffer.from(row.password_hash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError(401, 'Wrong password.');
    createSession(res, row.id);
    send(res, 200, mePayload(d, row));
    return;
  }

  if (method === 'POST' && p === '/api/auth/logout') {
    clearSession(req, res);
    send(res, 200, { ok: true });
    return;
  }

  if (method === 'GET' && p === '/api/me') {
    if (!user) throw new HttpError(401, 'Not signed in.');
    send(res, 200, mePayload(d, user));
    return;
  }

  // --- marks ---
  if (method === 'PUT' && p.startsWith('/api/marks/')) {
    const u = requireUser();
    const placeId = decodeURIComponent(p.slice('/api/marks/'.length));
    const body = await readBody(req);
    if (body.place) upsertPlace(d, { ...body.place, id: placeId });
    if (!d.prepare('SELECT 1 FROM places WHERE id = ?').get(placeId)) throw new HttpError(400, 'Unknown place.');
    const status = body.status === 'planned' ? 'planned' : body.status === 'visited' ? 'visited' : null;
    if (!status) throw new HttpError(400, 'Status must be visited or planned.');
    d.prepare(
      `INSERT INTO marks (user_id, place_id, status, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, place_id) DO UPDATE SET status = excluded.status`,
    ).run(u.id, placeId, status, now);
    send(res, 200, { marks: myMarks(d, u.id) });
    return;
  }

  if (method === 'DELETE' && p.startsWith('/api/marks/')) {
    const u = requireUser();
    const placeId = decodeURIComponent(p.slice('/api/marks/'.length));
    d.prepare('DELETE FROM marks WHERE user_id = ? AND place_id = ?').run(u.id, placeId);
    send(res, 200, { marks: myMarks(d, u.id) });
    return;
  }

  // --- entries ---
  if (method === 'POST' && p === '/api/entries') {
    const u = requireUser();
    const body = await readBody(req);
    const e = body.entry ?? {};
    if (body.place) upsertPlace(d, { ...body.place, id: e.placeId });
    if (typeof e.placeId !== 'string' || !d.prepare('SELECT 1 FROM places WHERE id = ?').get(e.placeId)) {
      throw new HttpError(400, 'Pick a place for this page.');
    }
    const rating = Number(e.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Rating must be from 1 to 5.');
    const transport = TRANSPORTS.has(e.transport) ? e.transport : 'other';
    const visibility = VISIBILITIES.has(e.visibility) ? e.visibility : 'public';
    const photos = Array.isArray(e.photos) ? e.photos.slice(0, 6) : [];
    const cost = e.cost === null || e.cost === undefined ? null : Math.max(0, Math.round(Number(e.cost) || 0));
    const visitedOn = String(e.visitedOn || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitedOn)) throw new HttpError(400, 'Add the date you visited.');
    const note = String(e.note || '').slice(0, 4000);

    const id = typeof e.id === 'string' && e.id ? e.id : `e_${crypto.randomBytes(6).toString('hex')}`;
    const existing = d.prepare('SELECT * FROM entries WHERE id = ?').get(id);
    if (existing && existing.user_id !== u.id) throw new HttpError(403, 'That page belongs to someone else.');
    if (existing) {
      d.prepare(
        `UPDATE entries SET place_id = ?, visited_on = ?, rating = ?, cost = ?, transport = ?, note = ?, visibility = ?, photos = ? WHERE id = ? AND user_id = ?`,
      ).run(e.placeId, visitedOn, rating, cost, transport, note, visibility, JSON.stringify(photos), id, u.id);
    } else {
      d.prepare(
        `INSERT INTO entries (id, user_id, place_id, visited_on, rating, cost, transport, note, visibility, photos, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, u.id, e.placeId, visitedOn, rating, cost, transport, note, visibility, JSON.stringify(photos), Number(e.createdAt) || now);
    }
    send(res, 200, { id, entries: myEntries(d, u.id), marks: myMarks(d, u.id) });
    return;
  }

  if (method === 'DELETE' && p.startsWith('/api/entries/')) {
    const u = requireUser();
    const id = decodeURIComponent(p.slice('/api/entries/'.length));
    d.prepare('DELETE FROM entries WHERE id = ? AND user_id = ?').run(id, u.id);
    send(res, 200, { entries: myEntries(d, u.id) });
    return;
  }

  // --- follows & blocks ---
  if (method === 'POST' && p.startsWith('/api/follows/')) {
    const u = requireUser();
    const targetId = decodeURIComponent(p.slice('/api/follows/'.length));
    if (targetId === u.id) throw new HttpError(400, 'You cannot follow yourself.');
    if (!d.prepare('SELECT 1 FROM users WHERE id = ?').get(targetId)) throw new HttpError(404, 'Traveller not found.');
    const exists = d.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?').get(u.id, targetId);
    if (exists) d.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').run(u.id, targetId);
    else d.prepare('INSERT INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)').run(u.id, targetId, now);
    send(res, 200, { following: !exists });
    return;
  }

  if (method === 'POST' && p.startsWith('/api/blocks/')) {
    const u = requireUser();
    const targetId = decodeURIComponent(p.slice('/api/blocks/'.length));
    if (targetId === u.id) throw new HttpError(400, 'You cannot block yourself.');
    const exists = d.prepare('SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?').get(u.id, targetId);
    if (exists) d.prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?').run(u.id, targetId);
    else d.prepare('INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)').run(u.id, targetId, now);
    send(res, 200, { blocked: !exists, blockedIds: d.prepare('SELECT blocked_id FROM blocks WHERE blocker_id = ?').all(u.id).map((r) => r.blocked_id) });
    return;
  }

  // --- reactions & reports ---
  if (method === 'POST' && p === '/api/reactions') {
    const u = requireUser();
    const body = await readBody(req);
    const entryId = String(body.entryId || '');
    const kind = body.kind === 'save' ? 'save' : body.kind === 'like' ? 'like' : null;
    if (!kind) throw new HttpError(400, 'Reaction must be like or save.');
    if (!d.prepare('SELECT 1 FROM entries WHERE id = ?').get(entryId)) throw new HttpError(404, 'Page not found.');
    const exists = d.prepare('SELECT 1 FROM reactions WHERE entry_id = ? AND user_id = ? AND kind = ?').get(entryId, u.id, kind);
    if (exists) d.prepare('DELETE FROM reactions WHERE entry_id = ? AND user_id = ? AND kind = ?').run(entryId, u.id, kind);
    else d.prepare('INSERT INTO reactions (entry_id, user_id, kind, created_at) VALUES (?, ?, ?, ?)').run(entryId, u.id, kind, now);
    send(res, 200, {
      liked: d.prepare("SELECT entry_id FROM reactions WHERE user_id = ? AND kind = 'like'").all(u.id).map((r) => r.entry_id),
      saved: d.prepare("SELECT entry_id FROM reactions WHERE user_id = ? AND kind = 'save'").all(u.id).map((r) => r.entry_id),
    });
    return;
  }

  if (method === 'POST' && p === '/api/reports') {
    const u = requireUser();
    const body = await readBody(req);
    const entryId = String(body.entryId || '');
    d.prepare('INSERT OR IGNORE INTO reports (user_id, entry_id, created_at) VALUES (?, ?, ?)').run(u.id, entryId, now);
    send(res, 200, { hidden: d.prepare('SELECT entry_id FROM reports WHERE user_id = ?').all(u.id).map((r) => r.entry_id) });
    return;
  }

  // --- trips ---
  if (method === 'POST' && p === '/api/trips') {
    const u = requireUser();
    const body = await readBody(req);
    const t = body.trip ?? {};
    if (typeof t.id !== 'string' || !t.id) throw new HttpError(400, 'Trip needs an id.');
    d.prepare(
      `INSERT INTO trips (id, user_id, title, place_ids, mode, distance_m, duration_s, legs, coordinates, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET title = excluded.title, place_ids = excluded.place_ids, mode = excluded.mode,
         distance_m = excluded.distance_m, duration_s = excluded.duration_s, legs = excluded.legs, coordinates = excluded.coordinates`,
    ).run(t.id, u.id, String(t.title || 'Trip').slice(0, 120), JSON.stringify(t.placeIds ?? []), t.mode === 'shortest' ? 'shortest' : 'fastest', Number(t.distanceM) || 0, Number(t.durationS) || 0, JSON.stringify(t.legs ?? []), JSON.stringify(t.coordinates ?? []), Number(t.createdAt) || now);
    send(res, 200, { trips: myTrips(d, u.id) });
    return;
  }

  if (method === 'DELETE' && p.startsWith('/api/trips/')) {
    const u = requireUser();
    const id = decodeURIComponent(p.slice('/api/trips/'.length));
    d.prepare('DELETE FROM trips WHERE id = ? AND user_id = ?').run(id, u.id);
    send(res, 200, { trips: myTrips(d, u.id) });
    return;
  }

  // --- profile ---
  if (method === 'PATCH' && p === '/api/profile') {
    const u = requireUser();
    const body = await readBody(req);
    const name = String(body.name ?? '').trim();
    const username = String(body.username ?? '').trim().toLowerCase();
    if (!name || name.length > 40) throw new HttpError(400, 'Add a display name up to 40 characters.');
    if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new HttpError(400, 'Username must be 3 to 20 characters: small letters, numbers, or underscore.');
    const taken = d.prepare('SELECT id FROM users WHERE username = ? AND id <> ?').get(username, u.id);
    if (taken) throw new HttpError(409, 'That username is taken. Try another one.');
    let home = null;
    if (body.home && upsertPlace(d, body.home)) home = body.home;
    d.prepare(
      'UPDATE users SET display_name = ?, username = ?, home_place_id = ?, home_label = ?, home_lat = ?, home_lng = ? WHERE id = ?',
    ).run(name, username, home?.id ?? null, home?.name ?? null, home?.lat ?? null, home?.lng ?? null, u.id);
    send(res, 200, mePayload(d, d.prepare('SELECT * FROM users WHERE id = ?').get(u.id)));
    return;
  }

  if (method === 'DELETE' && p === '/api/my-data') {
    const u = requireUser();
    d.prepare('DELETE FROM marks WHERE user_id = ?').run(u.id);
    d.prepare('DELETE FROM entries WHERE user_id = ?').run(u.id);
    d.prepare('DELETE FROM trips WHERE user_id = ?').run(u.id);
    d.prepare('DELETE FROM meetups WHERE from_user = ? OR to_user = ?').run(u.id, u.id);
    send(res, 200, mePayload(d, u));
    return;
  }

  // --- social (feed, friends, compare) ---
  if (method === 'GET' && p === '/api/social') {
    const u = requireUser();
    const myFollows = new Set(d.prepare('SELECT followee_id FROM follows WHERE follower_id = ?').all(u.id).map((r) => r.followee_id));
    const myBlocked = new Set(d.prepare('SELECT blocked_id FROM blocks WHERE blocker_id = ?').all(u.id).map((r) => r.blocked_id));
    const blockingMe = new Set(d.prepare('SELECT blocker_id FROM blocks WHERE blocked_id = ?').all(u.id).map((r) => r.blocker_id));
    const hidden = new Set(d.prepare('SELECT entry_id FROM reports WHERE user_id = ?').all(u.id).map((r) => r.entry_id));

    const users = d.prepare('SELECT * FROM users').all();
    const userMap = new Map(users.map((x) => [x.id, x]));
    const visible = (id) => id !== u.id && !myBlocked.has(id) && !blockingMe.has(id);

    const graph = {};
    for (const r of d.prepare('SELECT follower_id, followee_id FROM follows').all()) {
      if (!visible(r.follower_id)) continue;
      (graph[r.follower_id] ||= []).push(r.followee_id);
    }

    const usersOut = [];
    for (const row of users) {
      if (!visible(row.id)) continue;
      const isDemo = Boolean(row.is_demo);
      const marks = isDemo || myFollows.has(row.id)
        ? d.prepare('SELECT place_id, status FROM marks WHERE user_id = ?').all(row.id).map((m) => ({ placeId: m.place_id, status: m.status }))
        : [];
      const counts = d.prepare(
        `SELECT SUM(CASE WHEN status = 'visited' THEN 1 ELSE 0 END) AS visited, SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) AS planned FROM marks WHERE user_id = ?`,
      ).get(row.id);
      usersOut.push({
        id: row.id,
        name: row.display_name,
        username: row.username,
        homeLabel: row.home_label || 'India',
        home: row.home_lat != null && row.home_lng != null ? { lat: row.home_lat, lng: row.home_lng } : { lat: 22.6, lng: 79.2 },
        isDemo,
        marks,
        counts: { visited: counts.visited ?? 0, planned: counts.planned ?? 0 },
        canCompare: isDemo || myFollows.has(row.id),
      });
    }

    const likeCount = {};
    for (const r of d.prepare("SELECT entry_id, COUNT(*) AS n FROM reactions WHERE kind = 'like' GROUP BY entry_id").all()) likeCount[r.entry_id] = r.n;
    const saveCount = {};
    for (const r of d.prepare("SELECT entry_id, COUNT(*) AS n FROM reactions WHERE kind = 'save' GROUP BY entry_id").all()) saveCount[r.entry_id] = r.n;

    const entriesOut = [];
    for (const row of d.prepare('SELECT * FROM entries ORDER BY created_at DESC').all()) {
      if (row.user_id === u.id) continue;
      if (!userMap.has(row.user_id)) continue;
      if (!visible(row.user_id)) continue;
      if (hidden.has(row.id)) continue;
      if (row.visibility === 'public') {
        // visible
      } else if (row.visibility === 'followers' && myFollows.has(row.user_id)) {
        // visible
      } else {
        continue;
      }
      entriesOut.push(entryOut(row, row.base_likes + (likeCount[row.id] ?? 0), row.base_saves + (saveCount[row.id] ?? 0)));
    }

    send(res, 200, { users: usersOut, entries: entriesOut, graph, places: allPlaces(d) });
    return;
  }

  // --- meetups ---
  if (method === 'POST' && p === '/api/meetups') {
    const u = requireUser();
    const body = await readBody(req);
    const friendId = String(body.friendId || '');
    const friend = d.prepare('SELECT * FROM users WHERE id = ?').get(friendId);
    if (!friend) throw new HttpError(404, 'Friend not found.');
    if (friendId === u.id) throw new HttpError(400, 'Pick a friend, not yourself.');
    if (body.place) upsertPlace(d, body.place);
    const destinationId = String(body.destinationId || '');
    if (!destinationId) throw new HttpError(400, 'Pick a destination.');
    const m = body.meeting ?? {};
    if (typeof m.lat !== 'number' || typeof m.lng !== 'number') throw new HttpError(400, 'Meeting point is missing.');
    if (!body.routeA || !body.routeB) throw new HttpError(400, 'Routes are missing.');
    const id = `m_${crypto.randomBytes(6).toString('hex')}`;
    d.prepare(
      `INSERT INTO meetups (id, from_user, to_user, destination_id, meeting_lat, meeting_lng, meeting_label, route_a, route_b, time_a, time_b, approximate, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'proposed', ?)`,
    ).run(
      id,
      u.id,
      friendId,
      destinationId,
      m.lat,
      m.lng,
      String(m.label || 'Meeting point').slice(0, 160),
      JSON.stringify(body.routeA),
      JSON.stringify(body.routeB),
      Math.round(Number(body.timeA) || 0),
      Math.round(Number(body.timeB) || 0),
      body.approximate ? 1 : 0,
      now,
    );
    const row = d.prepare('SELECT * FROM meetups WHERE id = ?').get(id);
    send(res, 200, { meetup: meetupOut(d, row), meetups: myMeetups(d, u.id) });
    return;
  }

  if (method === 'POST' && p.startsWith('/api/meetups/') && p.endsWith('/respond')) {
    const u = requireUser();
    const id = decodeURIComponent(p.slice('/api/meetups/'.length, p.length - '/respond'.length));
    const body = await readBody(req);
    const row = d.prepare('SELECT * FROM meetups WHERE id = ?').get(id);
    if (!row) throw new HttpError(404, 'Meetup not found.');
    if (row.to_user !== u.id) throw new HttpError(403, 'Only the friend who got the request can answer it.');
    if (row.status !== 'proposed') throw new HttpError(409, 'This meetup already has an answer.');
    const status = body.accept ? 'accepted' : 'declined';
    d.prepare('UPDATE meetups SET status = ? WHERE id = ?').run(status, id);
    send(res, 200, { meetup: meetupOut(d, d.prepare('SELECT * FROM meetups WHERE id = ?').get(id)), meetups: myMeetups(d, u.id) });
    return;
  }

  if (method === 'POST' && p.startsWith('/api/meetups/') && p.endsWith('/cancel')) {
    const u = requireUser();
    const id = decodeURIComponent(p.slice('/api/meetups/'.length, p.length - '/cancel'.length));
    const row = d.prepare('SELECT * FROM meetups WHERE id = ?').get(id);
    if (!row) throw new HttpError(404, 'Meetup not found.');
    if (row.from_user !== u.id) throw new HttpError(403, 'Only the person who sent the request can cancel it.');
    if (row.status !== 'proposed') throw new HttpError(409, 'This meetup already has an answer.');
    d.prepare('DELETE FROM meetups WHERE id = ?').run(id);
    send(res, 200, { meetups: myMeetups(d, u.id) });
    return;
  }

  throw new HttpError(404, 'Not found.');
}

/** Connect/Express style middleware. Other paths go to the next handler. */
export function apiMiddleware(req, res, next) {
  if (!req.url || !req.url.startsWith('/api/')) {
    if (typeof next === 'function') next();
    return;
  }
  handleApi(req, res).catch((err) => {
    if (res.headersSent) return;
    if (err instanceof HttpError) send(res, err.status, { error: err.message });
    else {
      console.error('API error:', err);
      send(res, 500, { error: 'Something broke on the server. Try again.' });
    }
  });
}

export { getDb, DB_PATH };
