import type { Note } from './notes.ts';

const STOP = new Set('a an and are as at be by do does for from how i in is it my of on or the to what when which who why with you'.split(' '));
export const SYSTEM =
  'Answer ONLY from the notes below, in two or three sentences. ' +
  'If the notes do not cover the question, say so plainly.\n\nNOTES:\n';

const words = (s: string) => new Set((s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(w => !STOP.has(w)));
const overlap = (a: Set<string>, b: Set<string>) => [...a].filter(w => b.has(w)).length;

/** Titles weigh 3x a body match. Returns note ids, best first. */
export function topNotes(question: string, notes: Pick<Note, 'id' | 'label' | 'excerpt'>[], k = 6): number[] {
  const q = words(question);
  return notes
    .map(n => ({ id: n.id, score: 3 * overlap(q, words(n.label)) + overlap(q, words(n.excerpt)) }))
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, k)
    .map(s => s.id);
}
