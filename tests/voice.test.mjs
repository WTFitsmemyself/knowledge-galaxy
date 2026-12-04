// Run: node --test tests/
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// just enough browser for voice.js
const spoken = [];
const listeners = {};
globalThis.location = { search: '' };
globalThis.addEventListener = (type, fn) => { listeners[type] = fn; };
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.speechSynthesis = {
  pending: false,
  getVoices: () => [],
  speak: u => spoken.push(u),
  cancel: () => { spoken.length = 0; },
};

let aborts = 0;
let mic;
globalThis.webkitSpeechRecognition = class { constructor() { mic = this; } start() {} stop() {} abort() { aborts++; } };

const { FINISH_MS, registerVoiceRoute, initVoice, heard, speak, pickVoice, cleanForSpeech, toggleMic } = await import('../src/lib/voice.ts');

mock.timers.enable({ apis: ['setTimeout'] });
const sent = [];
const statuses = [];
initVoice({ send: t => sent.push(t), onStatus: (kind, text) => statuses.push(text) });

test('FINISH_MS is 900', () => assert.equal(FINISH_MS, 900));

test('nothing is spoken before the first click, then the queue plays in order', () => {
  speak('hello');
  assert.equal(spoken.length, 0);
  listeners.click();
  assert.deepEqual(spoken.map(u => u.text), ['hello']);
  spoken.at(-1).onend(); // speech finished
});

test('a mid-sentence pause sends ONE combined message', () => {
  heard('tell me about');
  mock.timers.tick(500); // the pause
  heard('tell', false); // interim: still talking, restarts the wait
  mock.timers.tick(899);
  heard('pricing');
  mock.timers.tick(899);
  assert.deepEqual(sent, []);
  mock.timers.tick(1);
  assert.deepEqual(sent, ['tell me about pricing']);
});

test('stop and wait fire instantly; wait keeps the sentence, stop drops it', () => {
  sent.length = 0;
  heard('what is my');
  heard('Wait.');
  assert.match(statuses.at(-1), /heard "wait"/);
  mock.timers.tick(5000);
  assert.deepEqual(sent, []); // held, not sent
  heard('day rate');
  mock.timers.tick(FINISH_MS);
  assert.deepEqual(sent, ['what is my day rate']);

  heard('forget this');
  heard('stop');
  assert.match(statuses.at(-1), /heard "stop"/);
  mock.timers.tick(5000);
  assert.deepEqual(sent, ['what is my day rate']);
});

test('a registered route runs instead of the brain', () => {
  sent.length = 0;
  const hits = [];
  registerVoiceRoute(/^galaxy ping/i, t => hits.push(t));
  heard('galaxy ping now');
  mock.timers.tick(FINISH_MS);
  assert.deepEqual(hits, ['galaxy ping now']);
  assert.deepEqual(sent, []);
});

test('while speaking, the mic ignores everything except interrupts', () => {
  sent.length = 0;
  speak('a long answer');
  heard('a long answer'); // our own voice coming back through the mic
  mock.timers.tick(FINISH_MS);
  assert.deepEqual(sent, []);
  heard('stop');
  assert.equal(spoken.length, 0); // cancelled
});

test('mic results reach the buffer, and the end of speech flushes our own echo', () => {
  sent.length = 0;
  toggleMic();
  assert.equal(statuses.at(-1), 'listening');
  mic.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: ' hello there' }], { isFinal: true })] });
  mock.timers.tick(FINISH_MS);
  assert.deepEqual(sent, ['hello there']);
  speak('answer');
  spoken.at(-1).onend();
  assert.equal(aborts, 1);
  assert.equal(statuses.at(-1), 'listening');
  toggleMic();
  assert.equal(statuses.at(-1), 'idle');
});

test('?mute=1 silences speak() itself', () => {
  spoken.length = 0;
  location.search = '?foo=2&mute=1';
  speak('should stay silent');
  assert.equal(spoken.length, 0);
  assert.equal(statuses.at(-1), 'idle'); // status line still works
  location.search = '';
});

test('pickVoice prefers Google UK English Female, then other English females, then any English, else the default', () => {
  const v = (name, lang) => ({ name, lang });
  const alex = v('Alex', 'en-US'), sam = v('Samantha', 'en-US'), uk = v('Google UK English Female', 'en-GB'), kyoko = v('Kyoko', 'ja-JP');
  assert.equal(pickVoice([alex, sam, uk, kyoko]), uk);
  assert.equal(pickVoice([alex, sam, kyoko]), sam);
  assert.equal(pickVoice([kyoko, alex]), alex);
  assert.equal(pickVoice([kyoko]), null);
});

test('cleanForSpeech strips markdown, emoji, *actions* and kya', () => {
  assert.equal(cleanForSpeech('**Bold** and `code` with [a link](http://x.y) ✨'), 'Bold and code with a link');
  assert.equal(cleanForSpeech('*blushes* Kya! The archives are silent… 🖤'), 'The archives are silent…');
  assert.equal(cleanForSpeech('# Title\n- one\n- two'), 'Title - one - two');
});

test('speech uses the anime voice settings', () => {
  speak('Hello, senpai.');
  const u = spoken.at(-1);
  assert.equal(u.pitch, 1.3);
  assert.equal(u.rate, 1);
  u.onend();
});
