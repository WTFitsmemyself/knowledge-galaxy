#!/usr/bin/env python3
"""Serves viewer/ on 127.0.0.1:4700 and answers POST /chat from the notes."""
import json
import os
import re
from collections import deque
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).parent
VIEWER = ROOT / "viewer"
CONFIG = ROOT / "config.json"  # outside viewer/, so the browser can never fetch it
EFFORT = {"/chat": "medium"}  # per-route effort, sent as output_config
SYSTEM = (
    "Answer ONLY from the notes below, in two or three sentences. "
    "If the notes do not cover the question, say so plainly.\n\nNOTES:\n"
)
STOP = set("a an and are as at be by do does for from how i in is it my of on or the to what when which who why with you".split())
history: deque[dict] = deque(maxlen=6)  # shortcut: one shared history, add per-session keys if more than one person uses it


def load_config():
    """config.json first; the environment fills what it leaves out (see .env.example)."""
    cfg = json.loads(CONFIG.read_text()) if CONFIG.exists() else {}
    if str(cfg.get("api_key") or "PASTE").startswith("PASTE"):
        cfg["api_key"] = os.environ.get("ANTHROPIC_API_KEY", "")
    cfg.setdefault("model", os.environ.get("GALAXY_MODEL", "claude-opus-5-5"))
    cfg.setdefault("base_url", os.environ.get("ANTHROPIC_BASE_URL"))
    return cfg


def load_nodes():
    raw = (VIEWER / "graph-data.js").read_text(encoding="utf-8")
    return json.loads(raw[raw.index("{"): raw.rindex("}") + 1])["nodes"]


def words(s):
    return {w for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP}


def top_notes(question, nodes, k=6):
    q = words(question)
    scored = [(3 * len(q & words(n["label"])) + len(q & words(n["excerpt"])), n["id"]) for n in nodes]
    return [i for s, i in sorted(scored, key=lambda x: (-x[0], x[1])) if s > 0][:k]


def ask(question, nodes, cfg):
    import anthropic  # imported here so the viewer still works without the package

    # previous question is included in scoring so follow-ups like "why?" still find notes
    prev = history[-2]["content"] if len(history) >= 2 else ""
    used = top_notes(question + " " + prev, nodes)
    notes = "\n\n".join("[%d] %s\n%s" % (i, nodes[i]["label"], nodes[i]["excerpt"]) for i in used)
    client = anthropic.Anthropic(api_key=cfg["api_key"], base_url=cfg.get("base_url") or None)
    messages = list(history) + [{"role": "user", "content": question}]
    answer = ""
    for budget in (2000, 6000):  # max_tokens covers thinking + answer; retry once if no text came back
        r = client.messages.create(
            model=cfg["model"],
            max_tokens=budget,
            system=SYSTEM + (notes or "(no matching notes)"),
            messages=messages,
            extra_body={"output_config": {"effort": EFFORT["/chat"]}},
        )
        answer = "".join(b.text for b in r.content if b.type == "text").strip()
        if answer:
            break
    if not answer:
        raise RuntimeError("model returned no text")
    history.extend([messages[-1], {"role": "assistant", "content": answer}])
    return {"answer": answer, "nodes": used}


class Handler(SimpleHTTPRequestHandler):
    def send_json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/chat":
            return self.send_json(404, {"error": "not found"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if not 0 < n <= 10000:
                raise ValueError
            question = json.loads(self.rfile.read(n))["question"].strip()
            if not question:
                raise ValueError
        except Exception:
            return self.send_json(400, {"error": 'Send JSON like {"question": "..."} (max 10 KB).'})
        try:
            cfg = load_config()  # re-read each time: pasting a key needs no restart
            if not cfg["api_key"]:
                return self.send_json(503, {"error": "No API key yet. Put it in config.json as \"api_key\", or set ANTHROPIC_API_KEY."})
            self.send_json(200, ask(question, load_nodes(), cfg))
        except Exception as e:
            self.send_json(502, {"error": "Chat failed: %s: %s" % (type(e).__name__, str(e)[:300])})


if __name__ == "__main__":
    assert top_notes("pricing formula", [{"id": 0, "label": "Pricing Formula", "excerpt": "x"}, {"id": 1, "label": "Other", "excerpt": "pricing"}]) == [0, 1]
    print("Knowledge galaxy on http://127.0.0.1:4700")
    ThreadingHTTPServer(("127.0.0.1", 4700), partial(Handler, directory=str(VIEWER))).serve_forever()
