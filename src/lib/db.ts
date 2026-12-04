import { Pool } from 'pg';

const url = process.env.DATABASE_URL ?? 'postgres://galaxy:galaxy@127.0.0.1:5433/galaxy';
const g = globalThis as unknown as { pool?: Pool };

// one pool per process, kept across Next.js dev reloads
export const pool = (g.pool ??= new Pool({ connectionString: url }));
