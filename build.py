#!/usr/bin/env python3
"""Scan notes/**/*.md -> viewer/graph-data.js (const GRAPH = {nodes, links})."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
NOTES = ROOT / "notes"
OUT = ROOT / "viewer" / "graph-data.js"
WIKI = re.compile(r"\[\[([^\]|#]+)")


def build():
    files = sorted(NOTES.rglob("*.md"))
    texts = [f.read_text(encoding="utf-8", errors="replace") for f in files]
    nodes = [
        {
            "id": i,  # id == index in this array; the viewer and /chat rely on it
            "label": f.stem,
            "group": f.parent.name,
            "excerpt": re.sub(r"^#.*\n+", "", t).strip()[:700],
        }
        for i, (f, t) in enumerate(zip(files, texts))
    ]
    lows = [t.lower() for t in texts]
    wikis = [{w.strip().lower() for w in WIKI.findall(t)} for t in texts]
    links = []
    for a in range(len(nodes)):
        for b in range(a + 1, len(nodes)):
            la, lb = nodes[a]["label"].lower(), nodes[b]["label"].lower()
            # a [[wikilink]] to a title is also a mention of that title
            if la in lows[b] or lb in lows[a] or wikis[a] & wikis[b]:
                links.append({"source": a, "target": b})
    assert all(n["id"] == i for i, n in enumerate(nodes))
    assert all(0 <= l["source"] < l["target"] < len(nodes) for l in links)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("const GRAPH = " + json.dumps({"nodes": nodes, "links": links}, ensure_ascii=False) + ";\n", encoding="utf-8")
    return len(nodes), len(links)


if __name__ == "__main__":
    print("%d nodes, %d links -> %s" % (*build(), OUT))
