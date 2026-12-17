/* ============================================================
 * 孩童生長曲線與飲食建議 — 介面邏輯與 SVG 繪圖
 * 依賴：js/growth-data.js (window.CDC_LMS)、js/growth.js (window.GrowthEngine)
 * ============================================================ */
(function () {
  'use strict';
  var GE = window.GrowthEngine;

  /* ---------- DOM ---------- */
  var form = document.getElementById('growth-form');
  var errEl = document.getElementById('form-error');
  var resultSection = document.getElementById('result-section');
  var tracker = window.KidsonGA4
    ? window.KidsonGA4.createToolTracker({ toolId: 't02_growth_chart', toolName: '孩童生長曲線評估' })
    : null;

  var state = { sex: 'male', ageMonths: 96, metric: 'bmi', result: null };

  form.addEventListener('input', function () {
    if (tracker) tracker.trackStart({ trigger: 'input' });
  });
  form.addEventListener('change', function () {
    if (tracker) tracker.trackStart({ trigger: 'change' });
  });

  /* ---------- 表單送出 ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errEl.style.display = 'none';

    var sex = form.querySelector('input[name="sex"]:checked').value;
    var y = parseFloat(document.getElementById('age-years').value);
    var m = parseFloat(document.getElementById('age-months').value) || 0;
    var h = parseFloat(document.getElementById('height').value);
    var w = parseFloat(document.getElementById('weight').value);

    if (y === null || isNaN(y) || y < 0 || y > 19) { return showErr('請輸入 0–19 歲的年齡。'); }
    if (!h || h < 40 || h > 210) { return showErr('請輸入合理的身高（40–210 cm）。'); }
    if (!w || w < 2 || w > 150) { return showErr('請輸入合理的體重（2–150 kg）。'); }

    var ageMonths = Math.round(y * 12 + m);
    var res = GE.evaluate({ sex: sex, ageMonths: ageMonths, heightCm: h, weightKg: w });
    if (res.error) { return showErr(res.error); }

    state.sex = sex; state.ageMonths = ageMonths; state.result = res;
    renderResult(res);
    resultSection.classList.add('show');
    if (tracker) {
      tracker.trackStart({ trigger: 'submit' });
      tracker.trackComplete({
        sex: sex,
        age_months: ageMonths,
        bmi_percentile: Math.round(res.percentiles.bmi)
      });
    }
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function showErr(msg) { errEl.textContent = msg; errEl.style.display = 'block'; }

  /* ---------- 曲線切換 ---------- */
  document.getElementById('chart-toggle').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-metric]');
    if (!btn) return;
    this.querySelectorAll('button').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    state.metric = btn.dataset.metric;
    if (state.result) drawChart();
  });

  /* ---------- 結果渲染 ---------- */
  function renderResult(res) {
    var cls = GE.classifyBmi(res.percentiles.bmi);
    var color = GE.toneColor(cls.tone === 'alert' && cls.key === 'underweight' ? 'underweight' : cls.tone);

    var badge = document.getElementById('status-badge');
    badge.textContent = cls.label;
    badge.style.background = color;

    document.getElementById('bmi-value').textContent = res.bmi.toFixed(1);
    document.getElementById('pct-bmi').textContent = Math.round(res.percentiles.bmi);
    document.getElementById('pct-height').textContent = Math.round(res.percentiles.height);
    document.getElementById('pct-weight').textContent = Math.round(res.percentiles.weight);
    document.getElementById('zscore-note').textContent =
      'Z 分數：BMI ' + res.zscores.bmi.toFixed(2) +
      '、身高 ' + res.zscores.height.toFixed(2) +
      '、體重 ' + res.zscores.weight.toFixed(2);
    document.getElementById('standard-note').textContent =
      '參考標準：' + res.standardName;

    // 飲食建議
    var advice = GE.buildAdvice(res, state);
    document.getElementById('advice-summary').textContent = advice.summary;

    // 我的餐盤六大類
    var grid = document.getElementById('plate-grid');
    grid.innerHTML = '';
    Object.keys(GE.MY_PLATE).forEach(function (k) {
      var p = GE.MY_PLATE[k];
      var focus = advice.plateFocus.indexOf(k) >= 0;
      var div = document.createElement('div');
      div.className = 'plate-item' + (focus ? ' focus' : '');
      div.innerHTML = '<div class="ic">' + p.icon + '</div>' +
        '<div class="nm">' + p.name + '</div>' +
        '<div class="tp">' + p.tip + '</div>';
      div.title = p.detail;
      grid.appendChild(div);
    });

    // 具體建議清單
    var ul = document.getElementById('advice-list');
    ul.innerHTML = '';
    advice.advice.forEach(function (a) {
      var li = document.createElement('li');
      li.textContent = a;
      ul.appendChild(li);
    });

    drawChart();
  }

  /* ---------- SVG 生長曲線繪圖 ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  // 各指標的 Y 軸範圍、X 軸年齡範圍（月）與刻度，分 WHO（0–24 月）/ CDC（24–240 月）兩套
  var METRIC_META = {
    who: {
      ageFrom: 0, ageTo: 24, xStepMonths: 3, xTick: function (m) { return (m / 12) + '歲'; },
      bmi:    { label: 'BMI (kg/m²)', min: 11, max: 22, step: 2, pcts: [3, 5, 10, 25, 50, 75, 90, 95] },
      height: { label: '身長/身高 (cm)', min: 45, max: 95, step: 10, pcts: [3, 5, 10, 25, 50, 75, 90, 95] },
      weight: { label: '體重 (kg)',   min: 2, max: 16, step: 2, pcts: [3, 5, 10, 25, 50, 75, 90, 95] },
    },
    cdc: {
      ageFrom: 24, ageTo: 240, xStepMonths: 24, xTick: function (m) { return (m / 12) + '歲'; },
      bmi:    { label: 'BMI (kg/m²)', min: 11, max: 36, step: 5, pcts: [3, 5, 10, 25, 50, 75, 90, 95] },
      height: { label: '身高 (cm)',   min: 75, max: 195, step: 20, pcts: [3, 5, 10, 25, 50, 75, 90, 95] },
      weight: { label: '體重 (kg)',   min: 10, max: 110, step: 20, pcts: [3, 5, 10, 25, 50, 75, 90, 95] },
    },
  };
  var PCT_COLOR = { 3: '#C9A962', 5: '#95D5B2', 10: '#95D5B2', 25: '#95D5B2', 50: '#2D6A4F', 75: '#95D5B2', 90: '#95D5B2', 95: '#C9A962' };

  function drawChart() {
    var svg = document.getElementById('growth-chart');
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var W = 720, H = 420;
    var padL = 52, padR = 18, padT = 18, padB = 40;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var metric = state.metric;
    var std = state.result ? state.result.standard : GE.standardFor(state.ageMonths);
    var sm = METRIC_META[std];
    var meta = sm[metric];
    var sex = state.sex === 'female' ? 2 : 1;
    var ageFrom = sm.ageFrom, ageTo = sm.ageTo;

    // X 軸：年齡（月）→ 像素
    function x(ageM) { return padL + (ageM - ageFrom) / (ageTo - ageFrom) * plotW; }
    // Y 軸：量測值 → 像素（反轉）
    function y(val) { return padT + (1 - (val - meta.min) / (meta.max - meta.min)) * plotH; }

    // 網格 + X 軸刻度
    for (var age = ageFrom; age <= ageTo; age += sm.xStepMonths) {
      var gx = x(age);
      line(svg, gx, padT, gx, padT + plotH, 'grid-line');
      text(svg, gx, H - padB + 16, sm.xTick(age), 'axis-text', 'middle');
    }
    // Y 軸刻度
    for (var v = meta.min; v <= meta.max; v += meta.step) {
      var gy = y(v);
      line(svg, padL, gy, padL + plotW, gy, 'grid-line');
      text(svg, padL - 8, gy + 4, String(v), 'axis-text', 'end');
    }
    // 軸線
    line(svg, padL, padT, padL, padT + plotH, 'axis-line');
    line(svg, padL, padT + plotH, padL + plotW, padT + plotH, 'axis-line');
    text(svg, padL - 38, padT - 4, meta.label, 'axis-text', 'start');

    // 百分位曲線
    meta.pcts.forEach(function (p) {
      var pts = GE.curvePoints(sex, metric, p, ageFrom, ageTo, std === 'who' ? 1 : 4, std);
      if (!pts.length) return;
      var d = '', first = true;
      pts.forEach(function (pt) {
        var px = x(pt[0]), py = y(pt[1]);
        d += (first ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1) + ' ';
        first = false;
      });
      var path = document.createElementNS(SVGNS, 'path');
      path.setAttribute('d', d.trim());
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', PCT_COLOR[p] || '#95D5B2');
      path.setAttribute('stroke-width', p === 50 ? 2.4 : 1.2);
      path.setAttribute('opacity', p === 50 ? 1 : 0.8);
      svg.appendChild(path);
      // 標示 3/50/95 標籤
      if (p === 3 || p === 50 || p === 95) {
        var last = pts[pts.length - 1];
        text(svg, x(last[0]) - 3, y(last[1]) - 3, 'P' + p, 'pct-label', 'end');
      }
    });

    // 孩子的點
    var res = state.result;
    var childVal = metric === 'bmi' ? res.bmi : (metric === 'height' ? res.height : res.weight);
    var cx = x(state.ageMonths), cy = y(childVal);
    var cls = GE.classifyBmi(res.percentiles.bmi);
    var dotColor = GE.toneColor(cls.tone === 'alert' && cls.key === 'underweight' ? 'underweight' : cls.tone);
    // 垂直虛線
    line(svg, cx, padT, cx, padT + plotH, 'child-line', dotColor);
    var c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', 6.5);
    c.setAttribute('fill', dotColor); c.setAttribute('class', 'child-dot');
    svg.appendChild(c);
    // 標註百分位
    var pctTxt = '第 ' + Math.round(res.percentiles[metric]) + ' 百分位';
    text(svg, cx + 10, cy - 10, pctTxt, 'axis-text', 'start');

    // 圖例
    var legend = document.getElementById('chart-legend');
    legend.innerHTML =
      '<span><span class="sw" style="background:#2D6A4F;"></span>第 50 百分位（中位數）</span>' +
      '<span><span class="sw" style="background:#C9A962;"></span>第 3 / 95 百分位</span>' +
      '<span><span class="sw" style="background:' + dotColor + ';width:10px;height:10px;border-radius:50%;"></span>您的孩子（' +
        (std === 'who' ? 'WHO 標準' : 'CDC 標準') + '）</span>';
  }

  function line(svg, x1, y1, x2, y2, cls, color) {
    var l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('x1', x1); l.setAttribute('y1', y1);
    l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    l.setAttribute('class', cls);
    if (color) l.setAttribute('stroke', color);
    svg.appendChild(l);
  }
  function text(svg, x, y, str, cls, anchor) {
    var t = document.createElementNS(SVGNS, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y);
    t.setAttribute('class', cls);
    if (anchor) t.setAttribute('text-anchor', anchor);
    t.textContent = str;
    svg.appendChild(t);
  }
})();
