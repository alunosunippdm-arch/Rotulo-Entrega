import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync, chmodSync } from 'node:fs';
import { dirname } from 'node:path';
import { emptyLibrary, parseLibrary, applyLibraryAction } from '../src/features/profile/library.ts';

import { credentials, hashPassword, checkPassword, digest, now } from './passwords.mjs';
export { credentials } from './passwords.mjs';

export async function openStore(filename, { userLimit = 20, globalLimit = 200 } = {}) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  if (filename !== ':memory:') chmodSync(filename, 0o600);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(access_hash TEXT PRIMARY KEY, refresh_hash TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, access_expire INTEGER NOT NULL, refresh_expire INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS counters(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS libraries(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS library_operations(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, operation_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(user_id, operation_id));`);
  const dummy = await hashPassword(randomBytes(32).toString('hex'));
  const lookup = db.prepare('SELECT * FROM users WHERE email = ?');
  const access = db.prepare('SELECT u.id, u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.access_hash=? AND s.access_expire>? AND s.refresh_expire>?');
  const refresh = db.prepare('SELECT u.id, u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.refresh_hash=? AND s.refresh_expire>?');
  const revoke = db.prepare('DELETE FROM sessions WHERE access_hash=? OR refresh_hash=?');
  const increment = db.prepare('INSERT INTO counters(bucket,hits,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits');

  function issue(user) {
    const accessToken = randomBytes(32).toString('base64url');
    const refreshToken = randomBytes(48).toString('base64url');
    const expires = now() + 3600;
    db.prepare('DELETE FROM sessions WHERE refresh_expire<=?').run(now());
    db.prepare('INSERT INTO sessions VALUES (?,?,?,?,?)').run(digest(accessToken), digest(refreshToken), user.id, expires, now() + 7 * 86400);
    return { access_token: accessToken, refresh_token: refreshToken, expires_at: expires, user: { id: user.id, email: user.email } };
  }
  function count(bucket, limit, seconds) {
    const current = now();
    db.prepare('DELETE FROM counters WHERE expires<=?').run(current);
    return Boolean(increment.get(bucket, current + seconds, limit));
  }
  return {
    async register(email, password) {
      const value = credentials(email, password, true);
      if (!value) return false;
      const encoded = await hashPassword(value.password);
      db.prepare('INSERT OR IGNORE INTO users VALUES (?,?,?,?)').run(randomUUID(), value.email, encoded, now());
      return true;
    },
    async login(email, password) {
      const value = credentials(email, password);
      if (!value) return null;
      const user = lookup.get(value.email);
      const valid = await checkPassword(value.password, user?.password_hash ?? dummy);
      return valid && user ? issue(user) : null;
    },
    authenticate(token) {
      if (typeof token !== 'string' || token.length > 512) return null;
      return access.get(digest(token), now(), now()) ?? null;
    },
    rotate(token) {
      if (typeof token !== 'string' || token.length > 512) return null;
      db.exec('BEGIN IMMEDIATE');
      try {
        const user = refresh.get(digest(token), now());
        if (!user) { db.exec('ROLLBACK'); return null; }
        revoke.run('', digest(token));
        const session = issue(user);
        db.exec('COMMIT'); return session;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    logout(token) { if (typeof token === 'string' && token.length <= 512) revoke.run(digest(token), digest(token)); },
    library(userId) {
      const row = db.prepare('SELECT data FROM libraries WHERE user_id=?').get(userId);
      return row ? parseLibrary(JSON.parse(row.data)) : emptyLibrary();
    },
    updateLibrary(userId, operation) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const row = db.prepare('SELECT data FROM libraries WHERE user_id=?').get(userId);
        let library = row ? parseLibrary(JSON.parse(row.data)) : emptyLibrary();
        const applied = db.prepare('SELECT 1 FROM library_operations WHERE user_id=? AND operation_id=?').get(userId, operation.id);
        if (!applied) {
          library = applyLibraryAction(library, operation.action);
          db.prepare('INSERT INTO libraries VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data').run(userId, JSON.stringify(library));
          db.prepare('INSERT INTO library_operations VALUES (?,?,?)').run(userId, operation.id, now());
          db.prepare('DELETE FROM library_operations WHERE created_at<?').run(now() - 30 * 86400);
        }
        db.exec('COMMIT');
        return library;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    allowAuth(ip, email, action) {
      const ipKey = digest(ip);
      const account = digest(typeof email === 'string' ? email.trim().toLowerCase() : '');
      return count(`auth-ip:${action}:${ipKey}`, action === 'signup' ? 10 : 30, 900) && count(`auth-email:${action}:${account}`, 10, 900);
    },
    consumeQuota(userId) {
      const day = new Date().toISOString().slice(0, 10);
      db.exec('BEGIN IMMEDIATE');
      try {
        const accepted = count(`ai-user:${day}:${userId}`, userLimit, 172800) && count(`ai-global:${day}`, globalLimit, 172800);
        db.exec(accepted ? 'COMMIT' : 'ROLLBACK'); return accepted;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    close: () => db.close(),
  };
}
