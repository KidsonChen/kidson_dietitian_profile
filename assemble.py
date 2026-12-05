#!/usr/bin/env python3
"""Assemble final growth-chart.html by embedding WHO data into the template."""
import os, json

BASE = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.join(BASE, "growth-chart.html.template")
DATA = os.path.join(BASE, "js", "who_lms.json")
OUT = os.path.join(BASE, "growth-chart.html")

tpl = open(TPL, encoding="utf-8").read()
lms = json.load(open(DATA, encoding="utf-8"))
# compact JSON for embedding
embed = json.dumps(lms, ensure_ascii=False, separators=(",", ":"))
snippet = "/*__WHO_DATA__*/"
marker = "/*__WHO_DATA__*/"
assert marker in tpl, "template marker missing"

# Replace marker with: window.WHO_DATA = {...};
js = "window.WHO_DATA = " + embed + ";"
out = tpl.replace(marker, js)

with open(OUT, "w", encoding="utf-8") as f:
    f.write(out)

print("WROTE", OUT, os.path.getsize(OUT), "bytes")
print("embedded JSON bytes:", len(embed))
# sanity: ensure no leftover marker
assert "/*__WHO_DATA__*/" not in out
print("marker replaced OK")
