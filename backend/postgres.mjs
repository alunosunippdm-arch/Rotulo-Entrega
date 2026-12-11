import { randomBytes, randomUUID } from 'node:crypto';
import { credentials, hashPassword, checkPassword, digest, now } from './passwords.mjs';
import { emptyLibrary, parseLibrary, applyLibraryAction } from '../src/features/profile/library.ts';

export function postgresOptions(connectionString) {
  let url;
  try { url = new URL(connectionString); } catch { throw new Error('DATABASE_URL precisa conter o endereço PostgreSQL do Neon.'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || !url.password || url.pathname.length < 2) throw new Error('DATABASE_URL incompleta. Confira os dados no painel do Neon.');
  url.searchParams.set('sslmode', 'verify-full');
  return { connectionString: url.href, enableChannelBinding: true, max: 4, connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 10000, statement_timeout: 15000, query_timeout: 20000,
    idle_in_transaction_session_timeout: 20000, application_name: 'rotulo-tcc' };
}

export async function createPostgresPool(connectionString) {
  const options = postgresOptions(connectionString);
  let Pool;
  try { ({ Pool } = await import('pg')); }
  catch { throw new Error('Instale as dependências do backend: npm --prefix backend install'); }
  const pool = new Pool(options);
  pool.on('error', () => console.error('A conexão de banco ficou indisponível. A próxima solicitação tentará conectar novamente.'));
  return pool;
}

export async function transaction(pool, work) {
  const client = await pool.connect();
  let begun = false, broken = false;
  try {
    await client.query('BEGIN'); begun = true;
    const result = await work(client);
    await client.query('COMMIT'); return result;
  } catch (error) {
    if (begun) { try { await client.query('ROLLBACK'); } catch { broken = true; } }
    throw error;
  } finally { client.release(broken); }
}

const schema = `
  CREATE TABLE IF NOT EXISTS rotulo_users(id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at BIGINT NOT NULL);
  CREATE TABLE IF NOT EXISTS rotulo_sessions(access_hash TEXT PRIMARY KEY, refresh_hash TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES rotulo_users(id) ON DELETE CASCADE, access_expire BIGINT NOT NULL, refresh_expire BIGINT NOT NULL);
  CREATE TABLE IF NOT EXISTS rotulo_counters(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires BIGINT NOT NULL);
  CREATE TABLE IF NOT EXISTS rotulo_libraries(user_id TEXT PRIMARY KEY REFERENCES rotulo_users(id) ON DELETE CASCADE, data JSONB NOT NULL);
  CREATE TABLE IF NOT EXISTS rotulo_library_operations(user_id TEXT NOT NULL REFERENCES rotulo_users(id) ON DELETE CASCADE, operation_id TEXT NOT NULL, created_at BIGINT NOT NULL, PRIMARY KEY(user_id, operation_id));
  CREATE INDEX IF NOT EXISTS rotulo_sessions_user_idx ON rotulo_sessions(user_id);
  CREATE INDEX IF NOT EXISTS rotulo_counters_expires_idx ON rotulo_counters(expires);
  CREATE INDEX IF NOT EXISTS rotulo_operations_created_idx ON rotulo_library_operations(created_at);
`;

export async function openPostgresStore(connectionString, { userLimit = 20, globalLimit = 200, pool: suppliedPool } = {}) {
  const pool = suppliedPool ?? await createPostgresPool(connectionString);
  try {
    await transaction(pool, async (client) => {
      await client.query('SELECT pg_advisory_xact_lock(72688301)');
      await client.query(schema);
    });
  } catch (error) { if (!suppliedPool) await pool.end(); throw error; }
  const dummy = await hashPassword(randomBytes(32).toString('hex'));

  async function issue(client, user) {
    const accessToken = randomBytes(32).toString('base64url');
    const refreshToken = randomBytes(48).toString('base64url');
    const expires = now() + 3600;
    await client.query('DELETE FROM rotulo_sessions WHERE refresh_expire<=$1', [now()]);
    await client.query('INSERT INTO rotulo_sessions VALUES ($1,$2,$3,$4,$5)', [digest(accessToken), digest(refreshToken), user.id, expires, now() + 7 * 86400]);
    return { access_token: accessToken, refresh_token: refreshToken, expires_at: expires, user: { id: user.id, email: user.email } };
  }
  async function count(client, bucket, limit, seconds) {
    const current = now();
    const result = await client.query(`INSERT INTO rotulo_counters(bucket,hits,expires) VALUES ($1,1,$2)
      ON CONFLICT(bucket) DO UPDATE SET
        hits=CASE WHEN rotulo_counters.expires<=$3 THEN 1 ELSE rotulo_counters.hits+1 END,
        expires=CASE WHEN rotulo_counters.expires<=$3 THEN EXCLUDED.expires ELSE rotulo_counters.expires END
      WHERE rotulo_counters.expires<=$3 OR rotulo_counters.hits<$4 RETURNING hits`, [bucket, current + seconds, current, limit]);
    return result.rows.length > 0;
  }
  const allowToken = (token) => typeof token === 'string' && token.length > 0 && token.length <= 512;

  return {
    async health() { await pool.query('SELECT 1'); },
    async register(email, password) {
      const value = credentials(email, password, true);
      if (!value) return false;
      const encoded = await hashPassword(value.password);
      await pool.query('INSERT INTO rotulo_users VALUES ($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING', [randomUUID(), value.email, encoded, now()]);
      return true;
    },
    async login(email, password) {
      const value = credentials(email, password);
      if (!value) return null;
      const { rows } = await pool.query('SELECT * FROM rotulo_users WHERE email=$1', [value.email]);
      const user = rows[0];
      const valid = await checkPassword(value.password, user?.password_hash ?? dummy);
      return valid && user ? transaction(pool, (client) => issue(client, user)) : null;
    },
    async authenticate(token) {
      if (!allowToken(token)) return null;
      const { rows } = await pool.query('SELECT u.id,u.email FROM rotulo_sessions s JOIN rotulo_users u ON u.id=s.user_id WHERE s.access_hash=$1 AND s.access_expire>$2 AND s.refresh_expire>$2', [digest(token), now()]);
      return rows[0] ?? null;
    },
    async rotate(token) {
      if (!allowToken(token)) return null;
      return transaction(pool, async (client) => {
        const { rows } = await client.query('SELECT u.id,u.email FROM rotulo_sessions s JOIN rotulo_users u ON u.id=s.user_id WHERE s.refresh_hash=$1 AND s.refresh_expire>$2 FOR UPDATE OF s', [digest(token), now()]);
        if (!rows[0]) return null;
        await client.query('DELETE FROM rotulo_sessions WHERE refresh_hash=$1', [digest(token)]);
        return issue(client, rows[0]);
      });
    },
    async logout(token) { if (allowToken(token)) await pool.query('DELETE FROM rotulo_sessions WHERE access_hash=$1 OR refresh_hash=$1', [digest(token)]); },
    async library(userId) {
      const { rows } = await pool.query('SELECT data FROM rotulo_libraries WHERE user_id=$1', [userId]);
      return rows[0] ? parseLibrary(rows[0].data) : emptyLibrary();
    },
    async updateLibrary(userId, operation) {
      return transaction(pool, async (client) => {
        const user = await client.query('SELECT id FROM rotulo_users WHERE id=$1 FOR UPDATE', [userId]);
        if (!user.rows[0]) throw new Error('Conta inválida.');
        const { rows } = await client.query('SELECT data FROM rotulo_libraries WHERE user_id=$1', [userId]);
        let library = rows[0] ? parseLibrary(rows[0].data) : emptyLibrary();
        const applied = await client.query('SELECT 1 FROM rotulo_library_operations WHERE user_id=$1 AND operation_id=$2', [userId, operation.id]);
        if (!applied.rows.length) {
          library = applyLibraryAction(library, operation.action);
          await client.query('INSERT INTO rotulo_libraries VALUES ($1,$2::jsonb) ON CONFLICT(user_id) DO UPDATE SET data=EXCLUDED.data', [userId, JSON.stringify(library)]);
          await client.query('INSERT INTO rotulo_library_operations VALUES ($1,$2,$3)', [userId, operation.id, now()]);
          await client.query('DELETE FROM rotulo_library_operations WHERE created_at<$1', [now() - 30 * 86400]);
        }
        return library;
      });
    },
    async allowAuth(ip, email, action) {
      const ipKey = digest(ip), account = digest(typeof email === 'string' ? email.trim().toLowerCase() : '');
      const accepted = await count(pool, `auth-ip:${action}:${ipKey}`, action === 'signup' ? 10 : 30, 900)
        && await count(pool, `auth-email:${action}:${account}`, 10, 900);
      await pool.query('DELETE FROM rotulo_counters WHERE expires<=$1', [now()]);
      return accepted;
    },
    async consumeQuota(userId) {
      const day = new Date().toISOString().slice(0, 10);
      const client = await pool.connect();
      let begun = false, broken = false;
      try {
        await client.query('BEGIN'); begun = true;
        const accepted = await count(client, `ai-global:${day}`, globalLimit, 172800)
          && await count(client, `ai-user:${day}:${userId}`, userLimit, 172800);
        await client.query(accepted ? 'COMMIT' : 'ROLLBACK');
        return accepted;
      } catch (error) {
        if (begun) { try { await client.query('ROLLBACK'); } catch { broken = true; } }
        throw error;
      } finally { client.release(broken); }
    },
    close: () => pool.end(),
  };
}
