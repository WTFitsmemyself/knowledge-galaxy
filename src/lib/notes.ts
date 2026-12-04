import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

export type Note = { id: number; label: string; grp: string; excerpt: string };
export type Link = { source: number; target: number };

const WIKI = /\[\[([^\]|#]+)/g;

function mdFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap(e => (e.isDirectory() ? mdFiles(join(dir, e.name)) : e.name.endsWith('.md') ? [join(dir, e.name)] : []))
    .sort();
}

/** Same rules as build.py: a link is a title mention or a shared [[wikilink]]. */
export function scanNotes(dir: string): { notes: Note[]; links: Link[] } {
  const files = mdFiles(dir);
  const texts = files.map(f => readFileSync(f, 'utf8'));
  const notes = files.map((f, id) => ({
    id,
    label: basename(f, '.md'),
    grp: basename(dirname(f)),
    excerpt: texts[id].replace(/^#.*\n+/, '').trim().slice(0, 700),
  }));
  const lows = texts.map(t => t.toLowerCase());
  const wikis = texts.map(t => new Set([...t.matchAll(WIKI)].map(m => m[1].trim().toLowerCase())));
  const links: Link[] = [];
  for (let a = 0; a < notes.length; a++) {
    for (let b = a + 1; b < notes.length; b++) {
      const la = notes[a].label.toLowerCase();
      const lb = notes[b].label.toLowerCase();
      if (lows[b].includes(la) || lows[a].includes(lb) || [...wikis[a]].some(w => wikis[b].has(w))) links.push({ source: a, target: b });
    }
  }
  return { notes, links };
}
