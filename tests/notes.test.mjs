import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanNotes } from '../src/lib/notes.ts';

test('scanNotes reads the sample notes in a stable order', () => {
  const { notes, links } = scanNotes('notes');
  assert.equal(notes.length, 30);
  assert.equal(links.length, 150);
  assert.equal(notes[0].label, 'Case Study Writing Method'); // business/ sorts first
  assert.ok(notes.every((n, i) => n.id === i));
  assert.ok(links.every(l => l.source < l.target && l.target < notes.length));
});
