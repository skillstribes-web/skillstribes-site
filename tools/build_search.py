#!/usr/bin/env python3
"""Build /search/index.json from the site's public pages and add the search
icon to every page header. Run from the repo root after adding or changing
pages:  python3 tools/build_search.py
"""
import json, os, re, subprocess
from html.parser import HTMLParser

SKIP = ("demo/", "search/", "404.html", "google")
ICON = ('<a class="nav-search" href="/search/" aria-label="Search the site" title="Search" '
        'style="display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;'
        'border-radius:999px;color:var(--muted);text-decoration:none">'
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
        'stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a>'
        '<style class="nav-search-m">@media(max-width:760px){.nav-search{order:-1}}</style>')


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""; self.desc = ""; self.robots = ""
        self.heads = []; self.text = []
        self._stack = []; self._skip = 0; self._in_title = False; self._head = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("name") == "description": self.desc = a.get("content", "")
        if tag == "meta" and a.get("name") == "robots": self.robots = a.get("content", "")
        if tag in ("script", "style", "header", "footer", "nav", "svg", "noscript"): self._skip += 1
        if tag == "title": self._in_title = True
        if tag in ("h1", "h2", "h3") and not self._skip: self._head = []

    def handle_endtag(self, tag):
        if tag in ("script", "style", "header", "footer", "nav", "svg", "noscript") and self._skip: self._skip -= 1
        if tag == "title": self._in_title = False
        if tag in ("h1", "h2", "h3") and self._head is not None:
            h = " ".join("".join(self._head).split())
            if h: self.heads.append(h)
            self._head = None

    def handle_data(self, d):
        if self._in_title: self.title += d; return
        if self._skip: return
        if self._head is not None: self._head.append(d)
        self.text.append(d)


def url_for(path):
    return "/" if path == "index.html" else "/" + path[: -len("index.html")]


def add_icon(path):
    s = open(path, encoding="utf-8").read()
    if "nav-search" in s or '<nav aria-label="Main">' not in s: return False
    start = s.index('<nav aria-label="Main">'); end = s.index("</nav>", start)
    nav = s[start:end]
    k = nav.rfind('<a class="btn btn-gold"')
    pos = start + k if k != -1 else end
    s = s[:pos] + ICON + "\n      " + s[pos:]
    open(path, "w", encoding="utf-8").write(s)
    return True


def main():
    files = subprocess.check_output(["git", "ls-files", "*.html"], text=True).split()
    files = [f for f in files if not f.startswith(SKIP) and not any(x in f for x in SKIP)]
    out, changed = [], []
    for f in sorted(files):
        if 'http-equiv="refresh"' in open(f, encoding="utf-8").read(): continue  # moved page
        if add_icon(f): changed.append(f)
        p = Page(); p.feed(open(f, encoding="utf-8").read())
        if "noindex" in p.robots: continue
        body = " ".join(" ".join(p.text).split())
        out.append({
            "url": url_for(f),
            "title": re.sub(r"\s*\|\s*SkillsTribes\s*$", "", " ".join(p.title.split())),
            "desc": p.desc,
            "heads": p.heads[:40],
            "text": body[:6000],
        })
    os.makedirs("search", exist_ok=True)
    json.dump(out, open("search/index.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"indexed {len(out)} pages; icon added to {len(changed)}")


if __name__ == "__main__":
    main()
