import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSONA, brainLine, systemPrompt } from '../src/lib/persona.ts';

test('persona is under 300 words', () => assert.ok(PERSONA.split(/\s+/).length < 300));

test('brain line says local for localhost, cloud otherwise', () => {
  assert.match(brainLine('qwen3', 'http://127.0.0.1:31415/v1'), /qwen3, running locally on this machine/);
  assert.match(brainLine('qwen3', 'http://localhost:11434'), /locally/);
  assert.match(brainLine('claude-x', 'https://api.anthropic.com'), /claude-x, running in the cloud/);
  assert.match(brainLine('claude-x'), /in the cloud/);
});

test('the prefix is identical between turns; notes come after it', () => {
  const a = systemPrompt('m', null, 'notes one');
  const b = systemPrompt('m', null, 'something else');
  const cut = a.indexOf('NOTES:');
  assert.equal(a.slice(0, cut), b.slice(0, cut));
  assert.ok(a.endsWith('notes one'));
});
