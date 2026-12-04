import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topNotes } from '../src/lib/score.ts';

// same case as the assert in server.py
test('title match outranks body match', () => {
  const notes = [{ id: 0, label: 'Pricing Formula', excerpt: 'x' }, { id: 1, label: 'Other', excerpt: 'pricing' }];
  assert.deepEqual(topNotes('pricing formula', notes), [0]); // one body word alone is below the bar
  assert.deepEqual(topNotes('pricing client', [{ id: 5, label: 'x', excerpt: 'pricing client' }]), [5]); // two body words pass
  assert.deepEqual(topNotes('zzz', notes), []);
});
