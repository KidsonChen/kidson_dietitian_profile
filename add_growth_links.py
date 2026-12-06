#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""在每個網站頁面加入「生長曲線」導覽與頁腳連結（指向 growth.html）。"""
import os, glob, io

ROOT = os.path.dirname(os.path.abspath(__file__))
# 不含：表單嵌入片段、GA 設定頁、以及生長曲線頁面自身
SKIP = {"form.html", "ga4-booking-setup.html", "growth.html", "growth-chart.html"}

FILES = sorted(f for f in glob.glob(os.path.join(ROOT, "*.html"))
               if os.path.basename(f) not in SKIP)

NAV_TARGET = '<a class="nav-link" href="quiz.html">保健食品推薦</a>'
NAV_LINK  = '<li class="nav-item"><a class="nav-link" href="growth.html">生長曲線</a></li>'
FOOT_TARGET = '<a href="contact.html" class="text-white">預約諮詢</a>'
FOOT_LINK   = '<li><a href="growth.html" class="text-white">生長曲線</a></li>'

def patch(path):
    with io.open(path, encoding="utf-8") as fh:
        s = fh.read()
    orig = s
    # 1) 導覽列：在「保健食品推薦」nav 連結所在 <li> 之後插入
    if 'growth.html">生長曲線' not in s:
        idx = s.find(NAV_TARGET)
        if idx != -1:
            # 往後找到該 <li> 的結束 '>'（nav link 行末）
            end = s.find("\n", idx)
            if end == -1:
                end = len(s)
            ins = s[end:end]  # placeholder
            s = s[:end] + "\n" + NAV_LINK + s[end:]
    # 2) 頁腳快速連結：在「預約諮詢」之後插入（僅當頁腳有此連結）
    if 'href="growth.html" class="text-white">生長曲線' not in s:
        idx = s.find(FOOT_TARGET)
        if idx != -1:
            end = s.find("\n", idx)
            if end == -1:
                end = len(s)
            s = s[:end] + "\n" + FOOT_LINK + s[end:]
    if s != orig:
        with io.open(path, "w", encoding="utf-8") as fh:
            fh.write(s)
        return True
    return False

changed = [os.path.basename(p) for p in FILES if patch(p)]
print("已更新 %d 個檔案：" % len(changed))
for c in changed:
    print("  -", c)
