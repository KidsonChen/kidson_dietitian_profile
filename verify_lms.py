#!/usr/bin/env python3
"""Verify the LMS lookup + z-score math against published WHO anchor values."""
import json, bisect, math

import os
_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "js", "who_lms.json")
DATA = json.load(open(_DATA, encoding="utf-8"))
W06, W07 = DATA["who2006"], DATA["who2007"]

def get_lms(sex, ind, age_months):
    # pick dataset: 2006 covers 0-60, 2007 covers 61-228 (hfa/bmi); wfa 2007 derived 61-120
    if age_months <= 60:
        table = W06[f"{sex}_{ind}"]
    else:
        table = W07[f"{sex}_{ind}"]
    months = [r["m"] for r in table]
    if age_months <= months[0]:
        return table[0]
    if age_months >= months[-1]:
        return table[-1]
    i = bisect.bisect_right(months, age_months)
    a, b = table[i-1], table[i]
    f = (age_months - a["m"]) / (b["m"] - a["m"])
    return {"L": a["L"] + (b["L"]-a["L"])*f,
            "M": a["M"] + (b["M"]-a["M"])*f,
            "S": a["S"] + (b["S"]-a["S"])*f}

def zscore(x, L, M, S):
    if L == 0:
        return math.log(x / M) / S
    return ((x / M) ** L - 1.0) / (L * S)

def phi(z):
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2)))

def pct(sex, ind, age, x):
    lms = get_lms(sex, ind, age)
    z = zscore(x, lms["L"], lms["M"], lms["S"])
    return z, phi(z)*100

print("== Anchor checks ==")
# WHO 2006: 0 mo boy length median 49.8842
print("0mo boy hfa M:", round(get_lms('boys','hfa',0)['M'],4), "(expect 49.8842)")
# WHO pub: 60mo boy height median ~110.0
print("60mo boy hfa M:", round(get_lms('boys','hfa',60)['M'],2), "(expect ~110.0)")
print("60mo girl hfa M:", round(get_lms('girls','hfa',60)['M'],2), "(expect ~109.4)")
# WHO 2007: 228mo boy BMI +1SD 25.4, +2SD 29.7
b = get_lms('boys','bmi',228)
print("228mo boy bmi M:", round(b['M'],2), " +1SD:", round(b['M']*(1+b['L']*b['S']*1)**(1/b['L']),2), " +2SD:", round(b['M']*(1+b['L']*b['S']*2)**(1/b['L']),2))
print("   (expect M~18.8, +1SD 25.4, +2SD 29.7)")
g = get_lms('girls','bmi',228)
print("228mo girl bmi +1SD:", round(g['M']*(1+g['L']*g['S']*1)**(1/g['L']),2), " +2SD:", round(g['M']*(1+g['L']*g['S']*2)**(1/g['L']),2), "(expect 25.0 / 29.7)")
# known example from infantchart.com: 84mo boy bmi 12.5 -> ~0.3 percentile
z,p = pct('boys','bmi',84,12.5)
print("84mo boy bmi12.5 -> z=%.2f pct=%.2f (expect z~-2.70 pct~0.3)"%(z,p))
# 144mo girl bmi18.2 -> ~53 percentile
z,p = pct('girls','bmi',144,18.2)
print("144mo girl bmi18.2 -> z=%.2f pct=%.2f (expect ~53)"%(z,p))
# continuity at boundary 60->61
print("hfa 60->61 boy:", round(get_lms('boys','hfa',60)['M'],3), round(get_lms('boys','hfa',61)['M'],3))
# wfa derived at 120mo
print("120mo boy wfa M (derived):", round(get_lms('boys','wfa',120)['M'],2), " (WHO~37-38kg)")
