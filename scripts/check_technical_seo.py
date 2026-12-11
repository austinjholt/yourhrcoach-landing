#!/usr/bin/env python3
"""Regression checks for mobile footer, support link and decorative tracking pixels."""
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parent.parent

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.missing_alt=[]
        self.unnamed_logos=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="img" and a.get("src","").startswith("https://www.facebook.com/tr"):
            assert a.get("alt")=="", "Tracking pixels must have decorative alt text"
        if tag=="a" and "nav-logo" in a.get("class","").split():
            assert a.get("aria-label"), "Responsive logo links need an accessible name"

checked=0
for p in ROOT.rglob("*.html"):
    if ".git" in p.parts or "node_modules" in p.parts:continue
    content=p.read_text()
    assert "/cdn-cgi/l/email-protection" not in content, f"{p}: orphaned Cloudflare email link"
    parser=Page()
    parser.feed(content)
    checked+=1
home=(ROOT/"index.html").read_text()
assert '<a href="mailto:hello@yourhrcoach.ai">Support</a>' in home
footer=re.search(r"\.footer-links\s*\{([^}]*)\}",home).group(1)
assert "flex-wrap: wrap" in footer and "max-width: 100%" in footer
copy=re.search(r"\.footer-copy\s*\{([^}]*)\}",home).group(1)
assert "max-width: 100%" in copy
for rel in ["pricing.html","vs/allmyhr.html","vs/bambee.html","vs/chatgpt.html","vs/gusto.html"]:
    content=(ROOT/rel).read_text()
    assert 'class="table-scroll" role="region"' in content,rel
    assert "overflow-x: auto" in content,rel
assert ".template-box { overflow-wrap: anywhere; }" in (ROOT/"resources/written-warning.html").read_text()
print(f"OK: technical SEO/accessibility regression checks across {checked} HTML pages")
