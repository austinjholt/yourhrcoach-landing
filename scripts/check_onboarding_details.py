#!/usr/bin/env python3
"""Keep onboarding employee-details marketing claims in sync."""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
index = (root / "index.html").read_text()
graphs = [json.loads(s) for s in re.findall(
    r'<script type="application/ld\+json">(.*?)</script>', index, re.S)]
nodes = [n for g in graphs for n in g.get("@graph", [g])]
app = next(n for n in nodes if n.get("@type") == "SoftwareApplication")
assert any("headshots" in s and "emergency contacts" in s
           for s in app["featureList"])
faq = next(n for n in nodes if n.get("@type") == "FAQPage")
answer = next(q["acceptedAnswer"]["text"] for q in faq["mainEntity"]
              if q["name"] == "Can I onboard new employees with Your HR Coach?")
assert "<p>" + answer + "</p>" in index, "Visible FAQ and JSON-LD must match"
for name in ("index.html", "for-hr-consultants.html", "llms.txt"):
    text = (root / name).read_text()
    for required in ("contact details", "emergency contact", "optional", "headshot"):
        assert required in text, (name, required)
for name in ("index.html", "pricing.html"):
    assert (root / name).read_text().count(
        "Employee onboarding, contact details + handbook e-sign</li>") == 2
print("OK: onboarding details copy, pricing, featureList, and visible/schema FAQ match")
