import { DatabaseSync } from 'node:sqlite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPostgresPool, openPostgresStore, transaction } from './postgres.mjs';
import { parseLibrary } from '../src/features/profile/library.ts';

let source, pool;
try {
  if (!process.argv.includes('--confirm-empty-target') || !process.env.DATABASE_URL) throw new Error('missing confirmation');
  const filename = resolve(process.env.DATABASE_PATH || resolve(dirname(fileURLToPath(import.meta.url)), 'data/rotulo.sqlite'));
  source = new DatabaseSync(filename, { readOnly: true });
  source.exec('BEGIN');
  const users = source.prepare('SELECT id,email,password_hash,created_at FROM users').all();
  const hasLibrary = source.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='libraries'").get();
  const libraries = hasLibrary ? source.prepare('SELECT user_id,data FROM libraries').all() : [];
  for (const row of users) if (!/^scrypt\$[a-f0-9]+\$[a-f0-9]+$/.test(row.password_hash)) throw new Error('invalid password hash');
  const validLibraries = libraries.map((row) => ({ userId: row.user_id, data: JSON.stringify(parseLibrary(JSON.parse(row.data))) }));
  source.exec('COMMIT'); source.close(); source = null;
  pool = await createPostgresPool(process.env.DATABASE_URL);
  await openPostgresStore(process.env.DATABASE_URL, { pool });
  await transaction(pool, async (client) => {
    await client.query('LOCK TABLE rotulo_users IN SHARE ROW EXCLUSIVE MODE');
    const { rows } = await client.query('SELECT COUNT(*)::int AS total FROM rotulo_users');
    if (rows[0].total !== 0) throw new Error('nonempty target');
    for (const row of users) await client.query('INSERT INTO rotulo_users VALUES ($1,$2,$3,$4)', [row.id, row.email, row.password_hash, row.created_at]);
    for (const row of validLibraries) await client.query('INSERT INTO rotulo_libraries VALUES ($1,$2::jsonb)', [row.userId, row.data]);
  });
  console.log(`Transferência concluída: ${users.length} contas e ${validLibraries.length} bibliotecas. Entre novamente no app após mudar a URL.`);
  console.log('O SQLite original foi preservado. Sessões e contadores antigos não foram transferidos.');
} catch {
  console.error('A transferência não foi concluída. Ela exige DATABASE_URL válida, destino sem contas e a opção --confirm-empty-target. Confira os dados localmente; nenhuma credencial é exibida.');
  process.exitCode = 1;
} finally {
  if (source) source.close();
  if (pool) await pool.end();
}
