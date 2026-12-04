import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topNotes } from '../src/lib/score.ts';

// same case as the assert in server.py
test('title match outranks body match', () => {
  const notes = [{ id: 0, label: 'Pricing Formula', excerpt: 'x' }, { id: 1, label: 'Other', excerpt: 'pricing' }];
  assert.deepEqual(topNotes('pricing formula', notes), [0, 1]);
  assert.deepEqual(topNotes('zzz', notes), []);
});
