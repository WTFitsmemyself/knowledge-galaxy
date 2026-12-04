import { readFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { pool } from './db';
import type { Note } from './notes';
import { systemPrompt } from './persona';
import { topNotes } from './score';

type Config = { api_key: string; model: string; base_url?: string };

/** config.json first, environment second; read on every call so pasting a key needs no restart. */
export function loadConfig(): Config {
  let file: Partial<Config> = {};
  try {
    file = JSON.parse(readFileSync('config.json', 'utf8'));
  } catch {}
  const key = file.api_key && !file.api_key.startsWith('PASTE') ? file.api_key : (process.env.ANTHROPIC_API_KEY ?? '');
  return {
    api_key: key,
    model: file.model ?? process.env.GALAXY_MODEL ?? 'claude-opus-5-5',
    base_url: file.base_url ?? process.env.ANTHROPIC_BASE_URL,
  };
}

export class NoKeyError extends Error {}

export async function ask(question: string): Promise<{ answer: string; nodes: number[] }> {
  const cfg = loadConfig();
  if (!cfg.api_key) throw new NoKeyError('No API key yet. Put it in config.json as "api_key", or set ANTHROPIC_API_KEY.');
  const { rows: notes } = await pool.query<Note>('select id, label, grp, excerpt from notes order by id');
  // oldest first, last 6 turns; the previous question joins the scoring so follow-ups like "why?" still find notes
  const { rows: past } = await pool.query<{ role: 'user' | 'assistant'; content: string }>(
    'select role, content from (select * from messages order by id desc limit 6) m order by id',
  );
  // only a very short question ("why?") borrows the previous one; otherwise small talk would inherit old matches
  const short = question.split(/\s+/).length <= 3;
  const prev = short && past.length >= 2 ? past[past.length - 2].content : '';
  const used = topNotes(`${question} ${prev}`, notes);
  const context = used.map(i => `[${i}] ${notes[i].label}\n${notes[i].excerpt}`).join('\n\n');
  // the SDK adds /v1 itself
  const client = new Anthropic({ apiKey: cfg.api_key, baseURL: cfg.base_url?.replace(/\/v1\/?$/, '') || undefined });
  const messages = [...past, { role: 'user' as const, content: question }];
  let answer = '';
  for (const budget of [2000, 6000]) { // max_tokens covers thinking + answer; retry once if no text came back
    const r = await client.messages.create({
      model: cfg.model,
      max_tokens: budget,
      system: systemPrompt(cfg.model, cfg.base_url, context),
      messages,
      output_config: { effort: 'medium' },
    } as Anthropic.MessageCreateParamsNonStreaming);
    answer = r.content.flatMap(b => (b.type === 'text' ? [b.text] : [])).join('').trim();
    if (answer) break;
  }
  if (!answer) throw new Error('model returned no text');
  await pool.query('insert into messages (role, content) values ($1, $2), ($3, $4)', ['user', question, 'assistant', answer]);
  return { answer, nodes: used };
}
