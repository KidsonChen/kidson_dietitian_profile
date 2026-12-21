/* ============================================================
 * 孩童生長曲線、熱量三大營養素與份量建議 — 介面邏輯與 SVG 繪圖
 * 依賴：js/growth-data.js (window.CDC_LMS / WHO_LMS)、js/growth.js (window.GrowthEngine)
 * ============================================================ */
(function () {
  'use strict';
  var GE = window.GrowthEngine;

  /* ---------- DOM ---------- */
  var form = document.getElementById('growth-form');
  var errEl = document.getElementById('form-error');
  var resultSection = document.getElementById('result-section');
  var ageYearsInput = document.getElementById('age-years');
  var ageMonthsInput = document.getElementById('age-months');
  var actWrap = document.getElementById('activity-wrap');
  var actInfantNote = document.getElementById('act-infant-note');
  var copyBtn = document.getElementById('growth-copy-btn');

  var tracker = window.KidsonGA4
    ? window.KidsonGA4.createToolTracker({ toolId: 't02_growth_chart', toolName: '孩童生長曲線與營養份量評估' })
    : null;

  var state = {
    sex: 'male',
    ageMonths: 96,
    activity: 'low_active',
    metric: 'bmi',
    result: null,
    nutrition: null,
    advice: null
  };

  function syncActivityState() {
    var y = parseFloat(ageYearsInput.value);
    var m = parseFloat(ageMonthsInput.value) || 0;
    var totalM = isNaN(y) ? 96 : Math.round(y * 12 + m);
    var under3 = totalM < 36;
    if (actWrap) actWrap.classList.toggle('is-disabled', under3);
    if (actInfantNote) actInfantNote.classList.toggle('show', under3);
  }
  ageYearsInput.addEventListener('input', syncActivityState);
  ageMonthsInput.addEventListener('input', syncActivityState);
  syncActivityState();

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
    var actChecked = form.querySelector('input[name="activity"]:checked');
    var activity = actChecked ? actChecked.value : 'low_active';
    var y = parseFloat(ageYearsInput.value);
    var m = parseFloat(ageMonthsInput.value) || 0;
    var h = parseFloat(document.getElementById('height').value);
    var w = parseFloat(document.getElementById('weight').value);

    if (y === null || isNaN(y) || y < 0 || y > 19) { return showErr('請輸入 0–19 歲的年齡。'); }
    if (m < 0 || m > 11) { return showErr('月齡請輸入 0–11 之間的整數。'); }
    if (!h || h < 40 || h > 210) { return showErr('請輸入合理的身高／身長（40–210 cm）。'); }
    if (!w || w < 2 || w > 150) { return showErr('請輸入合理的體重（2–150 kg）。'); }

    var ageMonths = Math.round(y * 12 + m);
    var res = GE.evaluate({ sex: sex, ageMonths: ageMonths, heightCm: h, weightKg: w });
    if (res.error) { return showErr(res.error); }

    state.sex = sex;
    state.ageMonths = ageMonths;
    state.activity = activity;
    state.result = res;
    state.nutrition = GE.calcNutrition(res, activity);
    state.advice = GE.buildAdvice(res, state);

    renderResult(res, state.nutrition, state.advice);
    resultSection.classList.add('show');
    if (tracker) {
      tracker.trackStart({ trigger: 'submit' });
      tracker.trackComplete({
        sex: sex,
        age_months: ageMonths,
        activity: activity,
        bmi_percentile: Math.round(res.percentiles.bmi),
        target_kcal: state.nutrition.targetKcal
      });
    }
    if (e.isTrusted !== false) {
      resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
  function renderResult(res, nutri, advice) {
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

    // 每日熱量與三大營養素
    renderNutrition(nutri, advice);

    // 飲食建議摘要與清單
    document.getElementById('advice-summary').textContent = advice.summary;
    var ul = document.getElementById('advice-list');
    ul.innerHTML = '';
    advice.advice.forEach(function (a) {
      var li = document.createElement('li');
      li.textContent = a;
      ul.appendChild(li);
    });

    drawChart();
  }

  function renderNutrition(nutri, advice) {
    document.getElementById('nutri-strategy-pill').textContent = nutri.strategyLabel;
    document.getElementById('nutri-strategy-note').textContent =
      nutri.strategyNote + '（計算依據：' + nutri.formulaName + '）';

    // 4 大 KPI
    document.getElementById('kpi-kcal').innerHTML =
      nutri.targetKcal.toLocaleString() + '<span class="nutri-kpi-unit">大卡／天</span>';
    document.getElementById('kpi-kcal-sub').textContent =
      '約 ' + nutri.kcalPerKg + ' 大卡／公斤體重';

    document.getElementById('kpi-pro').innerHTML =
      nutri.macros.protein.g + '<span class="nutri-kpi-unit">g</span>';
    document.getElementById('kpi-pro-sub').textContent =
      '佔 ' + nutri.macros.protein.pct + '%（DRIs 建議 ≥ ' + nutri.proteinRda + ' g）';

    document.getElementById('kpi-carb').innerHTML =
      nutri.macros.carb.g + '<span class="nutri-kpi-unit">g</span>';
    document.getElementById('kpi-carb-sub').textContent =
      '佔 ' + nutri.macros.carb.pct + '%（' + nutri.macros.carb.kcal + ' 大卡）';

    document.getElementById('kpi-water').innerHTML =
      nutri.water.min + '–' + nutri.water.max + '<span class="nutri-kpi-unit">ml</span>';
    document.getElementById('kpi-water-sub').textContent = nutri.water.note;

    // 三大營養素比例色條與明細
    document.getElementById('bar-c').style.width = nutri.macros.carb.pct + '%';
    document.getElementById('bar-p').style.width = nutri.macros.protein.pct + '%';
    document.getElementById('bar-f').style.width = nutri.macros.fat.pct + '%';

    document.getElementById('m-carb-g').textContent = nutri.macros.carb.g + ' g';
    document.getElementById('m-carb-meta').textContent =
      nutri.macros.carb.pct + '%・約 ' + nutri.macros.carb.kcal + ' 大卡';

    document.getElementById('m-pro-g').textContent = nutri.macros.protein.g + ' g';
    document.getElementById('m-pro-meta').textContent =
      nutri.macros.protein.pct + '%・約 ' + nutri.macros.protein.kcal + ' 大卡';

    document.getElementById('m-fat-g').textContent = nutri.macros.fat.g + ' g';
    document.getElementById('m-fat-meta').textContent =
      nutri.macros.fat.pct + '%・約 ' + nutri.macros.fat.kcal + ' 大卡';

    // 六大類食物份量 OR 0–12M 嬰兒期奶量與副食品階段指南
    var portionSec = document.getElementById('portion-six-wrap');
    var infantSec = document.getElementById('infant-plan-wrap');
    var portionTitle = document.getElementById('portion-section-title');
    var portionSub = document.getElementById('portion-section-sub');

    if (nutri.isInfant && nutri.infantPlan) {
      portionSec.style.display = 'none';
      infantSec.style.display = 'block';
      portionTitle.textContent = '嬰兒期奶量與副食品階段建議';
      portionSub.textContent = '1 歲內嬰兒以母乳／嬰兒配方奶為主，不適用成人六大類碗數份量，改依月齡提供奶量與副食品質地指引。';
      var ip = nutri.infantPlan;
      infantSec.innerHTML =
        '<div class="infant-plan-box">' +
          '<h6>' + ip.stageTitle + '</h6>' +
          '<p class="small text-muted mb-0" style="line-height:1.7;">' + ip.summary + '</p>' +
          '<div class="infant-grid">' +
            ip.items.map(function (it) {
              return '<div class="infant-item">' +
                '<div class="inf-title">' + it.icon + ' ' + it.title + '</div>' +
                '<div class="inf-amt">' + it.amount + '</div>' +
                '<p>' + it.note + '</p>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';
    } else {
      infantSec.style.display = 'none';
      portionSec.style.display = 'block';
      portionTitle.textContent = '每日「我的餐盤」六大類食物份量建議';
      portionSub.textContent =
        '依孩子每日 ' + nutri.targetKcal.toLocaleString() +
        ' 大卡換算成台灣家庭常用碗、掌心、杯、拳頭與茶匙；標示「★加強」為本次依體位建議多留意的類別。';

      var grid = document.getElementById('portion-grid');
      grid.innerHTML = nutri.portions.map(function (p) {
        var focus = advice.plateFocus.indexOf(p.key) >= 0;
        return '<div class="six-portion-card' + (focus ? ' is-focus' : '') + '" style="--p-c:' + p.color + ';--p-bg:' + p.bg + ';">' +
          '<div class="six-p-head">' +
            '<span class="six-p-title">' + p.icon + ' ' + p.name +
              (focus ? '<span class="six-p-focus-tag">★加強</span>' : '') +
            '</span>' +
            '<span class="six-p-ex">' + p.exchanges + '</span>' +
          '</div>' +
          '<div class="six-p-visual">' + p.visual + '</div>' +
          '<p class="six-p-detail">' + p.detail + '</p>' +
        '</div>';
      }).join('');
    }

    // 成長關鍵微量營養素（4 格）
    var microGrid = document.getElementById('growth-micro-grid');
    microGrid.innerHTML = nutri.keyNutrients.map(function (m) {
      return '<div class="growth-micro-card">' +
        '<small>' + m.name + '</small>' +
        '<strong>' + m.val + '</strong>' +
        '<span>' + m.note + '</span>' +
      '</div>';
    }).join('');
  }

  /* ---------- 複製評估與份量報告 ---------- */
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (!state.result || !state.nutrition) return;
      var res = state.result;
      var n = state.nutrition;
      var cls = GE.classifyBmi(res.percentiles.bmi);
      var ageY = Math.floor(state.ageMonths / 12);
      var ageM = state.ageMonths % 12;
      var lines = [
        '【Kidson 營養師｜孩童生長曲線與每日營養份量報告】',
        '基本資料：' + (state.sex === 'female' ? '女生' : '男生') + '・' + ageY + ' 歲 ' + ageM + ' 個月・身高 ' + res.height + ' cm・體重 ' + res.weight + ' kg',
        '生長評估：' + cls.label + '（BMI ' + res.bmi.toFixed(1) + '，第 ' + Math.round(res.percentiles.bmi) + ' 百分位｜身高 P' + Math.round(res.percentiles.height) + '｜體重 P' + Math.round(res.percentiles.weight) + '）',
        '每日建議熱量：' + n.targetKcal + ' 大卡（' + n.strategyLabel + '）',
        '三大營養素：碳水 ' + n.macros.carb.g + 'g（' + n.macros.carb.pct + '%）・蛋白質 ' + n.macros.protein.g + 'g（' + n.macros.protein.pct + '%）・油脂 ' + n.macros.fat.g + 'g（' + n.macros.fat.pct + '%）',
        '建議飲水量：' + n.water.min + '–' + n.water.max + ' ml／天'
      ];
      if (n.isInfant && n.infantPlan) {
        lines.push('餵養階段：' + n.infantPlan.stageTitle);
        n.infantPlan.items.forEach(function (it) {
          lines.push('- ' + it.title + '：' + it.amount);
        });
      } else if (n.portions) {
        lines.push('每日六大類食物份量：');
        n.portions.forEach(function (p) {
          lines.push('- ' + p.name + '：' + p.exchanges + '（' + p.visual + '）');
        });
      }
      lines.push('工具連結：https://profile.kidsondietitian.com/growth.html');
      var text = lines.join('\n');

      var done = function () {
        var orig = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fas fa-check me-2"></i>已複製完整報告';
        setTimeout(function () { copyBtn.innerHTML = orig; }, 2200);
        if (tracker) {
          tracker.trackShare('copy_text', {
            age_months: state.ageMonths,
            target_kcal: n.targetKcal
          });
        }
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (_) {}
        document.body.removeChild(ta);
      }
    });
  }

  /* ---------- SVG 生長曲線繪圖 ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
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

    function x(ageM) { return padL + (ageM - ageFrom) / (ageTo - ageFrom) * plotW; }
    function y(val) { return padT + (1 - (val - meta.min) / (meta.max - meta.min)) * plotH; }

    for (var age = ageFrom; age <= ageTo; age += sm.xStepMonths) {
      var gx = x(age);
      line(svg, gx, padT, gx, padT + plotH, 'grid-line');
      text(svg, gx, H - padB + 16, sm.xTick(age), 'axis-text', 'middle');
    }
    for (var v = meta.min; v <= meta.max; v += meta.step) {
      var gy = y(v);
      line(svg, padL, gy, padL + plotW, gy, 'grid-line');
      text(svg, padL - 8, gy + 4, String(v), 'axis-text', 'end');
    }
    line(svg, padL, padT, padL, padT + plotH, 'axis-line');
    line(svg, padL, padT + plotH, padL + plotW, padT + plotH, 'axis-line');
    text(svg, padL - 38, padT - 4, meta.label, 'axis-text', 'start');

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
      if (p === 3 || p === 50 || p === 95) {
        var last = pts[pts.length - 1];
        text(svg, x(last[0]) - 3, y(last[1]) - 3, 'P' + p, 'pct-label', 'end');
      }
    });

    var res = state.result;
    var childVal = metric === 'bmi' ? res.bmi : (metric === 'height' ? res.height : res.weight);
    var cx = x(state.ageMonths), cy = y(childVal);
    var cls = GE.classifyBmi(res.percentiles.bmi);
    var dotColor = GE.toneColor(cls.tone === 'alert' && cls.key === 'underweight' ? 'underweight' : cls.tone);
    line(svg, cx, padT, cx, padT + plotH, 'child-line', dotColor);
    var c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', 6.5);
    c.setAttribute('fill', dotColor); c.setAttribute('class', 'child-dot');
    svg.appendChild(c);
    var pctTxt = '第 ' + Math.round(res.percentiles[metric]) + ' 百分位';
    text(svg, cx + 10, cy - 10, pctTxt, 'axis-text', 'start');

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

  /* ---------- Demo 測試模式（網址帶 ?demo=child / infant / overweight） ---------- */
  var demo = new URLSearchParams(window.location.search).get('demo');
  if (demo === 'child') {
    document.getElementById('sex-male').checked = true;
    ageYearsInput.value = '8'; ageMonthsInput.value = '6';
    document.getElementById('height').value = '130';
    document.getElementById('weight').value = '27';
    document.getElementById('act-active').checked = true;
    syncActivityState();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  } else if (demo === 'infant') {
    document.getElementById('sex-female').checked = true;
    ageYearsInput.value = '0'; ageMonthsInput.value = '8';
    document.getElementById('height').value = '69';
    document.getElementById('weight').value = '8.0';
    syncActivityState();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  } else if (demo === 'overweight') {
    document.getElementById('sex-male').checked = true;
    ageYearsInput.value = '13'; ageMonthsInput.value = '0';
    document.getElementById('height').value = '158';
    document.getElementById('weight').value = '64';
    document.getElementById('act-sedentary').checked = true;
    syncActivityState();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  }
})();
