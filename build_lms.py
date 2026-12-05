#!/usr/bin/env python3
"""Download official WHO LMS tables and emit js/who_lms.json.

WHO Child Growth Standards 2006 (0-60 months, EXPANDED daily LMS tables, cdn.who.int):
  - length/height-for-age (lhfa)   Day 0-1856
  - weight-for-age (wfa)           Day 0-1856
  - BMI-for-age (bfa)              Day 0-1856
WHO Growth Reference 2007 (61-228 months = 5-19 years, cdn.who.int expanded):
  - height-for-age (hfa)           Month 61-228
  - BMI-for-age (bmi)              Month 61-228

Weight-for-age 61-120 mo is derived from the SAME 2007 reference via
wfa = bmi_2007 * { hfa_2007(m) / 100 }^2 (closed-form, no approximation),
so wfa is continuous and exact across 0-120 mo.
"""
import requests, openpyxl, os, json, io, bisect

import os
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "js", "who_lms.json")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
HEAD = {"User-Agent": "Mozilla/5.0"}


def fetch(url):
    r = requests.get(url, timeout=90, headers=HEAD)
    print("FETCH", r.status_code, len(r.content), url[:95])
    if r.status_code == 200 and len(r.content) > 0:
        return r.content
    return None


def parse_daily(data, label):
    """WHO 2006 expanded tables: first col is 'Day', then L,M,S."""
    wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    hdr = [str(c).strip() if c is not None else "" for c in rows[0]]
    ci, li, moi, si = (hdr.index("Day"), hdr.index("L"),
                       hdr.index("M"), hdr.index("S"))
    recs = []
    for r in rows[1:]:
        if r is None or r[ci] is None or str(r[ci]).strip() == "":
            continue
        try:
            recs.append({"day": float(r[ci]), "L": float(r[li]),
                         "M": float(r[moi]), "S": float(r[si])})
        except (TypeError, ValueError):
            continue
    print(f"  {label}: {len(recs)} rows, days {recs[0]['day']:.0f}-{recs[-1]['day']:.0f}")
    return recs


def parse_monthly(data, label):
    wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    hdr_idx = next(i for i, r in enumerate(rows)
                   if r and any(c == "Month" for c in r) and any(c == "L" for c in r))
    header = [str(c).strip() if c is not None else "" for c in rows[hdr_idx]]
    mi, li, moi, si = (header.index("Month"), header.index("L"),
                       header.index("M"), header.index("S"))
    recs = []
    for r in rows[hdr_idx + 1:]:
        if r is None or r[mi] is None or str(r[mi]).strip() == "":
            continue
        try:
            recs.append({"m": float(r[mi]), "L": float(r[li]),
                         "M": float(r[moi]), "S": float(r[si])})
        except (TypeError, ValueError):
            continue
    print(f"  {label}: {len(recs)} rows, months {recs[0]['m']:.0f}-{recs[-1]['m']:.0f}")
    return recs


def daily_to_monthly(daily, label):
    """Interpolate the daily WHO tables to monthly (month = d/30.4375)."""
    days = [r["day"] for r in daily]
    out = []
    m = 0.0
    while True:
        d = m * 30.4375
        if d > days[-1]:
            break
        lo = bisect.bisect_right(days, d) - 1
        hi = min(lo + 1, len(days) - 1)
        if hi == lo:
            rec = daily[lo]
        else:
            f = (d - days[lo]) / (days[hi] - days[lo]) if days[hi] != days[lo] else 0
            a, b = daily[lo], daily[hi]
            rec = {"L": a["L"] + (b["L"] - a["L"]) * f,
                   "M": a["M"] + (b["M"] - a["M"]) * f,
                   "S": a["S"] + (b["S"] - a["S"]) * f}
        out.append({"m": round(m, 3), "L": round(rec["L"], 6),
                    "M": round(rec["M"], 4), "S": round(rec["S"], 6)})
        m += 1.0
    # ensure last point at 60
    if out and out[-1]["m"] < 60:
        d = 60 * 30.4375
        lo = bisect.bisect_right(days, d) - 1
        hi = min(lo + 1, len(days) - 1)
        a, b = daily[lo], daily[hi]
        f = (d - days[lo]) / (days[hi] - days[lo])
        out.append({"m": 60.0, "L": round(a["L"] + (b["L"] - a["L"]) * f, 6),
                    "M": round(a["M"] + (b["M"] - a["M"]) * f, 4),
                    "S": round(a["S"] + (b["S"] - a["S"]) * f, 6)})
    print(f"  resampled {label} -> {len(out)} months (0-60)")
    return out


s06 = "https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators"
s07 = "https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years"

files = {
    # WHO 2006 expanded DAILY
    ("boys", "hfa"): f"{s06}/length-height-for-age/expandable-tables/lhfa-boys-zscore-expanded-tables.xlsx",
    ("girls", "hfa"): f"{s06}/length-height-for-age/expandable-tables/lhfa-girls-zscore-expanded-tables.xlsx",
    ("boys", "wfa"): f"{s06}/weight-for-age/expanded-tables/wfa-boys-zscore-expanded-tables.xlsx",
    ("girls", "wfa"): f"{s06}/weight-for-age/expanded-tables/wfa-girls-zscore-expanded-tables.xlsx",
    ("boys", "bmi"): f"{s06}/body-mass-index-for-age/expanded-tables/bfa-boys-zscore-expanded-tables.xlsx",
    ("girls", "bmi"): f"{s06}/body-mass-index-for-age/expanded-tables/bfa-girls-zscore-expanded-tables.xlsx",
    # WHO 2007 MONTHLY
    ("boys", "hfa07"): f"{s07}/height-for-age-(5-19-years)/hfa-boys-z-who-2007-exp.xlsx?sfvrsn=7fa263d_2",
    ("girls", "hfa07"): f"{s07}/height-for-age-(5-19-years)/hfa-girls-z-who-2007-exp.xlsx?sfvrsn=79d310ee_2",
    ("boys", "bmi07"): f"{s07}/bmi-for-age-(5-19-years)/bmi-boys-z-who-2007-exp.xlsx?sfvrsn=a84bca93_2",
    ("girls", "bmi07"): f"{s07}/bmi-for-age-(5-19-years)/bmi-girls-z-who-2007-exp.xlsx?sfvrsn=79222875_2",
}

raw = {}
for key, url in files.items():
    data = fetch(url)
    if not data:
        raise SystemExit(f"FAILED {key}: {url}")
    raw[key] = data

# parse 2006 daily -> monthly
who06 = {}
for sex in ("boys", "girls"):
    for ind in ("hfa", "wfa", "bmi"):
        daily = parse_daily(raw[(sex, ind)], f"2006 {sex} {ind}")
        who06[f"{sex}_{ind}"] = daily_to_monthly(daily, f"2006 {sex} {ind}")

# parse 2007 monthly
who07 = {}
for sex in ("boys", "girls"):
    who07[f"{sex}_hfa"] = parse_monthly(raw[(sex, "hfa07")], f"2007 {sex} hfa")
    who07[f"{sex}_bmi"] = parse_monthly(raw[(sex, "bmi07")], f"2007 {sex} bmi")

# Derive 2007 weight-for-age (61-120 mo) from same reference:
# wfa(m) = bmi07(m) * (hfa07(m)/100)^2  (closed form, exact)
for sex in ("boys", "girls"):
    bmi = {r["m"]: r for r in who07[f"{sex}_bmi"]}
    hfa = {r["m"]: r for r in who07[f"{sex}_hfa"]}
    deriv = []
    for m in sorted(bmi):
        if m > 120:
            break
        if m in hfa:
            h = hfa[m]["M"] / 100.0
            w = bmi[m]["M"] * h * h
            deriv.append({"m": m, "L": bmi[m]["L"], "M": round(w, 4),
                          "S": bmi[m]["S"], "_derived": True})
    who07[f"{sex}_wfa"] = deriv
    print(f"  derived 2007 {sex} wfa: {len(deriv)} months (61-120)")

payload = {
    "source": "WHO Child Growth Standards 2006 (0-60 mo, expanded DAILY LMS tables, cdn.who.int) "
              "resampled to monthly; WHO Growth Reference 2007 (61-228 mo, expanded LMS tables, cdn.who.int). "
              "Indicators: hfa=length/height-for-age, wfa=weight-for-age, bmi=BMI-for-age. "
              "2007 weight-for-age (61-120 mo) derived exactly from 2007 BMI x height^2.",
    "who2006": who06,
    "who2007": who07,
}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False)
print("WROTE", OUT, os.path.getsize(OUT), "bytes")
