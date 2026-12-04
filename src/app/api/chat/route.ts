import { ask, NoKeyError } from '@/lib/chat';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const text = await req.text();
  let question = '';
  try {
    if (text.length > 10_000) throw new Error('too long');
    question = String(JSON.parse(text).question ?? '').trim();
  } catch {}
  if (!question) return Response.json({ error: 'Send JSON like {"question": "..."} (max 10 KB).' }, { status: 400 });
  try {
    return Response.json(await ask(question));
  } catch (e) {
    if (e instanceof NoKeyError) return Response.json({ error: e.message }, { status: 503 });
    const err = e as Error;
    return Response.json({ error: `Chat failed: ${err.name}: ${err.message.slice(0, 300)}` }, { status: 502 });
  }
}
