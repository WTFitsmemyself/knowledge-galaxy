// Loads notes/ into Postgres. Run: npm run db:import
import { readFileSync } from 'node:fs';
import { pool } from '../src/lib/db.ts';
import { scanNotes } from '../src/lib/notes.ts';

const { notes, links } = scanNotes('notes');
const client = await pool.connect();
try {
  await client.query('begin');
  await client.query(readFileSync('db/schema.sql', 'utf8'));
  await client.query('truncate notes cascade');
  await client.query(
    'insert into notes (id, label, grp, excerpt) select * from unnest($1::int[], $2::text[], $3::text[], $4::text[])',
    [notes.map(n => n.id), notes.map(n => n.label), notes.map(n => n.grp), notes.map(n => n.excerpt)],
  );
  await client.query('insert into links (source, target) select * from unnest($1::int[], $2::int[])', [
    links.map(l => l.source),
    links.map(l => l.target),
  ]);
  await client.query('commit');
  console.log(`${notes.length} notes, ${links.length} links imported`);
} catch (e) {
  await client.query('rollback');
  throw e;
} finally {
  client.release();
  await pool.end();
}
