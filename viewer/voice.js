// Voice for the galaxy. Browser Web Speech API only, no speech services.
export const FINISH_MS = 900; // silence that ends a thought; the one timing knob

const INTERRUPTS = ['stop', 'wait']; // said alone, these skip the FINISH_MS buffer
const routes = []; // { pattern, handler }, checked in order before a sentence reaches the brain

/** Add a voice command: when pattern matches a heard sentence, handler(text) runs instead of /chat. */
export function registerVoiceRoute(pattern, handler) {
  routes.push({ pattern, handler });
}

let send = () => {}; // the /chat flow, set by initVoice
let onStatus = () => {};
let status = 'idle';
let listening = false;
let unlocked = false; // true after the first click
const queued = []; // lines waiting for that first click
let buffer = '';
let timer;
let rec;

/** kind: idle | listening | thinking | speaking | error. text defaults to kind. */
export function setStatus(kind, text = kind) {
  status = kind;
  onStatus(kind, text, listening);
}
const rest = () => setStatus(listening ? 'listening' : 'idle');

/** Japanese female voices are the closest thing a browser has to an anime voice. */
export function pickVoice(voices) {
  const named = re => voices.find(v => re.test(v.name));
  return named(/kyoko|o-ren|nanami|haruka|ayumi|sayaka/i)
    || voices.find(v => v.lang.replace('_', '-').startsWith('ja'))
    || named(/female|samantha|zira|aria|jenny|karen|moira|tessa/i)
    || null; // null = the browser's default voice
}

/** The only function that makes sound. */
export function speak(text) {
  if (new URLSearchParams(location.search).get('mute') === '1') return rest(); // ?mute=1: this tab never speaks
  if (!text || !globalThis.speechSynthesis) return rest();
  if (!unlocked) { queued.push(text); return rest(); } // browsers block audio before the first click
  const u = new SpeechSynthesisUtterance(text);
  u.voice = pickVoice(speechSynthesis.getVoices());
  // shortcut: Chrome cuts remote voices off after ~15s, split into sentences if answers get long
  u.onend = u.onerror = () => {
    if (speechSynthesis.pending) return;
    if (listening) rec.abort(); // drop the tail of our own voice still inside the recogniser; onend restarts it
    rest();
  };
  speechSynthesis.speak(u);
  setStatus('speaking');
}

function hush(word) {
  clearTimeout(timer);
  queued.length = 0;
  globalThis.speechSynthesis?.cancel();
  const kind = listening ? 'listening' : 'idle';
  setStatus(kind, `${kind} · heard "${word}"`); // visible proof the interrupt fired
}
registerVoiceRoute(/^stop\W*$/i, () => { buffer = ''; hush('stop'); });
registerVoiceRoute(/^wait\W*$/i, () => hush('wait')); // keeps the buffer: your next words continue the sentence

/** Routes first, brain second. */
export function dispatch(text) {
  const route = routes.find(r => text.match(r.pattern));
  return route ? route.handler(text) : send(text);
}

/** Every recognition result lands here. Interim results carry no text yet, but prove you are still talking. */
export function heard(text, isFinal = true) {
  text = text.trim();
  if (isFinal && INTERRUPTS.includes(text.toLowerCase().replace(/[^a-z]/g, ''))) return dispatch(text);
  if (status === 'speaking') return; // the mic hears our own voice; only interrupts get through
  clearTimeout(timer);
  if (isFinal && text) buffer += (buffer && ' ') + text;
  timer = setTimeout(() => {
    const sentence = buffer;
    buffer = '';
    if (sentence) dispatch(sentence);
  }, FINISH_MS);
}

export function toggleMic() {
  if (listening) {
    listening = false;
    rec.stop();
    return rest();
  }
  const SR = globalThis.webkitSpeechRecognition || globalThis.SpeechRecognition;
  if (!SR) return setStatus('error', 'no speech recognition here, use Chrome or Edge');
  const r = rec = new SR();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = 'en-US';
  rec.onresult = e => {
    for (let i = e.resultIndex; i < e.results.length; i++) heard(e.results[i][0].transcript, e.results[i].isFinal);
  };
  rec.onerror = e => {
    if (e.error === 'no-speech' || e.error === 'aborted') return; // quiet room; onend restarts
    listening = false;
    setStatus('error', 'mic: ' + e.error);
  };
  rec.onend = () => { if (listening && rec === r) r.start(); }; // Chrome ends sessions on its own; the button decides
  listening = true;
  rec.start();
  rest();
}

/** send(text) is the /chat flow; onStatus(kind, text, listening) draws the status line. */
export function initVoice(opts) {
  ({ send, onStatus } = opts);
  globalThis.speechSynthesis?.getVoices(); // voices load lazily; ask early so the first line has them
  const unlock = () => { unlocked = true; queued.splice(0).forEach(speak); };
  addEventListener('click', unlock, { once: true, capture: true }); // Enter in the form also fires a click
}
