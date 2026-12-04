import Galaxy from './Galaxy';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const [notes, links] = await Promise.all([
    pool.query('select id, label, grp as "group", excerpt from notes order by id'),
    pool.query('select source, target from links order by source, target'),
  ]);
  return <Galaxy nodes={notes.rows} links={links.rows} />;
}
