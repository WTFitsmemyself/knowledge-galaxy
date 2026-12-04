import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scanNotes } from '../src/lib/notes.ts';

// build.py's output is the reference: the TypeScript port must agree with it exactly
test('scanNotes matches viewer/graph-data.js built by build.py', () => {
  const raw = readFileSync('viewer/graph-data.js', 'utf8');
  const ref = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  const { notes, links } = scanNotes('notes');
  assert.deepEqual(notes.map(n => [n.id, n.label, n.grp, n.excerpt]), ref.nodes.map(n => [n.id, n.label, n.group, n.excerpt]));
  assert.deepEqual(links, ref.links);
});
