'use client';
import { useEffect, useRef, useState } from 'react';
import type { ForceGraph3DInstance } from '3d-force-graph';
import { initVoice, registerVoiceRoute, setStatus, speak, toggleMic } from '@/lib/voice';

type GNode = { id: number; label: string; group: string; excerpt: string; x?: number; y?: number; z?: number };
type GLink = { source: number | GNode; target: number | GNode };
type Props = { nodes: GNode[]; links: GLink[] };

const PALETTE = ['#6ea8ff', '#ff7ad9', '#ffd166', '#5eead4', '#b794f6', '#ff8a5c'];
const id = (e: number | GNode) => (typeof e === 'number' ? e : e.id);

export default function Galaxy({ nodes, links }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const graph = useRef<ForceGraph3DInstance | null>(null);
  const lit = useRef<Set<number> | null>(null);
  const focusRef = useRef<((n: GNode) => void) | null>(null);
  const [panel, setPanel] = useState<GNode | null>(null);
  const [status, setStat] = useState<{ kind: string; text: string }>({ kind: 'idle', text: 'idle' });
  const [listening, setListening] = useState(false);
  const [answer, setAnswer] = useState<{ text: string; err: boolean }>({ text: '', err: false });
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');

  const groups = [...new Set(nodes.map(n => n.group))];
  const colour = (n: GNode) => PALETTE[groups.indexOf(n.group) % PALETTE.length];

  const light = (ids: Set<number> | null) => {
    lit.current = ids;
    const g = graph.current;
    if (g) g.nodeColor(g.nodeColor()).linkColor(g.linkColor()).linkWidth(g.linkWidth()); // re-run the accessors
  };

  // typing and voice both end up here
  async function ask(question: string) {
    setBusy(true);
    setAnswer({ text: `“${question}” — thinking…`, err: false });
    setStatus('thinking');
    let said = '';
    try {
      const d = await (await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }) })).json();
      setAnswer({ text: d.error ?? d.answer, err: !!d.error });
      // about the notes: show where the answer came from. Small talk comes back with no nodes and moves nothing.
      if (d.nodes?.length >= 4) light(new Set<number>(d.nodes)); // a cluster: light it all
      else if (d.nodes?.length) {
        const top = graph.current?.graphData().nodes.find(n => (n as GNode).id === d.nodes[0]);
        if (top) focusRef.current?.(top as GNode); // flies the camera and opens the panel
      }
      if (!d.error) said = d.answer;
    } catch (err) {
      setAnswer({ text: 'Could not reach the server: ' + (err as Error).message, err: true });
    }
    setBusy(false);
    speak(said); // with nothing to say it just puts the status line back to rest
    return !!said;
  }

  useEffect(() => {
    let dead = false;
    let idle: ReturnType<typeof setTimeout>;
    const neighbours = nodes.map(() => new Set<number>());
    links.forEach(l => { neighbours[id(l.source)].add(id(l.target)); neighbours[id(l.target)].add(id(l.source)); });
    (async () => {
      const [{ default: ForceGraph3D }, THREE, { UnrealBloomPass }] = await Promise.all([
        import('3d-force-graph'),
        import('three'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
      ]);
      if (dead || !box.current) return;
      const linkLit = (l: GLink) => !!lit.current && lit.current.has(id(l.source)) && lit.current.has(id(l.target));
      const g = new ForceGraph3D(box.current)
        .backgroundColor('#000')
        .graphData({ nodes: nodes.map(n => ({ ...n })), links: links.map(l => ({ ...l })) })
        .nodeLabel('label')
        .nodeRelSize(5)
        .nodeOpacity(1)
        .nodeColor(n => (!lit.current || lit.current.has((n as GNode).id) ? colour(n as GNode) : '#1a1d2b'))
        .linkColor(l => (linkLit(l as GLink) ? '#ffffff' : '#39406a'))
        .linkOpacity(.35)
        .linkWidth(l => (linkLit(l as GLink) ? 1.2 : 0))
        .onNodeClick(n => focus(n as GNode))
        .onBackgroundClick(() => light(null));
      graph.current = g;
      function focus(n: GNode) {
        const d = 90, r = 1 + d / Math.hypot(n.x ?? 0, n.y ?? 0, n.z || 1);
        g.cameraPosition({ x: (n.x ?? 0) * r, y: (n.y ?? 0) * r, z: (n.z ?? 0) * r }, { x: n.x ?? 0, y: n.y ?? 0, z: n.z ?? 0 }, 1500);
        light(new Set([n.id, ...neighbours[n.id]]));
        setPanel(n);
      }
      focusRef.current = focus;
      g.postProcessingComposer().addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 1.6, .8, 0));
      const pos = new Float32Array(6000 * 3);
      for (let i = 0; i < pos.length; i += 3) pos.set(new THREE.Vector3().randomDirection().multiplyScalar(2500 + Math.random() * 3000).toArray(), i);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.scene().add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9fb4ff, size: 5, sizeAttenuation: true })));
      // slow idle rotation; pauses 8s after any interaction
      const c = g.controls() as { autoRotate: boolean; autoRotateSpeed: number };
      c.autoRotate = true;
      c.autoRotateSpeed = .35;
      addEventListener('pointerdown', () => { c.autoRotate = false; clearTimeout(idle); idle = setTimeout(() => { c.autoRotate = true; }, 8000); });
      (window as unknown as { galaxy: unknown }).galaxy = { graph: g, focus, registerVoiceRoute }; // handle for the console and the voice test plan
    })();
    const onResize = () => graph.current?.width(innerWidth).height(innerHeight);
    addEventListener('resize', onResize);
    initVoice({
      send: ask, // safe in this one-time effect: ask only uses setters and refs, which never change
      onStatus: (kind, text, on) => { setStat({ kind, text }); setListening(on); },
    });
    speak('Hello, senpai.'); // waits in the queue until the first click
    return () => { dead = true; removeEventListener('resize', onResize); graph.current?._destructor(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div id="graph" ref={box} />
      {panel && (
        <aside id="panel" aria-live="polite">
          <button id="close" aria-label="Close panel" onClick={() => { setPanel(null); light(null); }}>×</button>
          <h2>{panel.label}</h2>
          <div id="pgroup" style={{ color: colour(panel) }}>{panel.group}</div>
          <div id="ptext">{panel.excerpt}</div>
        </aside>
      )}
      <div id="chat">
        <div id="count">{nodes.length} notes indexed</div>
        <div id="status" className={status.kind} role="status" aria-live="polite">{status.text}</div>
        <div id="answer" className={answer.err ? 'err' : ''} role="status">{answer.text}</div>
        <form onSubmit={async e => { e.preventDefault(); const t = q.trim(); if (t && (await ask(t))) setQ(''); }}>
          <input id="q" value={q} onChange={e => setQ(e.target.value)} autoComplete="off" placeholder="Ask your notes…" aria-label="Ask your notes" />
          <button id="send" disabled={busy}>Ask</button>
          <button id="mic" type="button" aria-label="Toggle microphone" aria-pressed={listening} onClick={toggleMic}>{listening ? '⏹' : '🎤'}</button>
        </form>
      </div>
    </>
  );
}
