import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [notes, links] = await Promise.all([
    pool.query('select id, label, grp as "group", excerpt from notes order by id'),
    pool.query('select source, target from links order by source, target'),
  ]);
  return Response.json({ nodes: notes.rows, links: links.rows });
}
