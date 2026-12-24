/* ============================================================
 * 台灣低 FODMAP 食物檢查互動清單 × 三階段追蹤表 — 介面邏輯
 * 依賴：js/fodmap-data.js (window.FodmapApp)、js/ga4-tools.js
 * ============================================================ */
(function () {
  'use strict';
  var App = window.FodmapApp;
  if (!App) return;

  var STORAGE_KEY = 'kidson_fodmap_passport_v1';
  var tracker = window.KidsonGA4
    ? window.KidsonGA4.createToolTracker({ toolId: 't10_fodmap_checker', toolName: '台灣低 FODMAP 食物清單與三階段追蹤' })
    : null;

  var state = {
    redFlags: [],
    subtype: 'bloat',
    search: '',
    category: 'all',
    light: 'all',
    onlyConvenience: false,
    mealIds: [],
    phase1Start: '',
    sympBefore: { pain: 7, bloat: 8, stool: 6 },
    sympNow: { pain: 3, bloat: 3, stool: 3 },
    reintro: {} // { groupId: { status: 'untested'|'green'|'yellow'|'red', note: '' } }
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.redFlags)) state.redFlags = saved.redFlags;
        if (saved.subtype && App.IBS_SUBTYPES[saved.subtype]) state.subtype = saved.subtype;
        if (Array.isArray(saved.mealIds)) state.mealIds = saved.mealIds.filter(function (id) { return Boolean(App.FOOD_MAP[id]); });
        if (typeof saved.phase1Start === 'string') state.phase1Start = saved.phase1Start;
        if (saved.sympBefore) state.sympBefore = Object.assign(state.sympBefore, saved.sympBefore);
        if (saved.sympNow) state.sympNow = Object.assign(state.sympNow, saved.sympNow);
        if (saved.reintro && typeof saved.reintro === 'object') state.reintro = saved.reintro;
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        redFlags: state.redFlags,
        subtype: state.subtype,
        mealIds: state.mealIds,
        phase1Start: state.phase1Start,
        sympBefore: state.sympBefore,
        sympNow: state.sympNow,
        reintro: state.reintro
      }));
    } catch (_) {}
  }

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 1. Rome IV 警訊快篩 + IBS 亞型 ---------- */
  function renderRedFlags() {
    var listEl = document.getElementById('rf-list');
    var alertEl = document.getElementById('rf-alert');
    listEl.innerHTML = App.RED_FLAGS.map(function (rf) {
      var checked = state.redFlags.indexOf(rf.id) >= 0;
      return '<label class="rf-item' + (checked ? ' is-checked' : '') + '">' +
        '<input type="checkbox" value="' + rf.id + '"' + (checked ? ' checked' : '') + '>' +
        '<div><strong>' + esc(rf.label) + '</strong><small>' + esc(rf.detail) + '</small></div>' +
      '</label>';
    }).join('');

    if (state.redFlags.length > 0) {
      alertEl.className = 'rf-alert rf-alert--danger';
      alertEl.innerHTML =
        '<strong><i class="fas fa-triangle-exclamation me-1"></i>偵測到 ' + state.redFlags.length + ' 項 Rome IV 消化道紅燈警訊：請優先就醫檢查！</strong>' +
        '您勾選的症狀屬於臨床「器質性警訊」，在自行執行低 FODMAP 飲食限制前，請務必先至<strong>消化內科／大腸直腸外科</strong>由醫師評估（如大腸鏡、糞便潛血或糞便鈣衛蛋白檢驗），以排除發炎性腸道疾病（IBD）或大腸病變，切勿以飲食調整延誤診斷。';
    } else {
      alertEl.className = 'rf-alert rf-alert--safe';
      alertEl.innerHTML =
        '<i class="fas fa-circle-check me-1"></i><strong>目前未勾選 Rome IV 警訊症狀。</strong>' +
        '您可安心使用下方 108 項台灣食材清單與三階段追蹤表進行飲食自我觀察；若腹痛或排便異常反覆持續超過 3 個月，仍建議由腸胃科醫師確立診斷。';
    }
  }

  function renderSubtypes() {
    var grid = document.getElementById('subtype-grid');
    var tipsEl = document.getElementById('subtype-tips');
    grid.innerHTML = Object.keys(App.IBS_SUBTYPES).map(function (k) {
      var s = App.IBS_SUBTYPES[k];
      var active = state.subtype === k;
      return '<button type="button" class="subtype-btn' + (active ? ' is-active' : '') + '" data-subtype="' + k + '">' +
        '<strong>' + esc(s.label) + '</strong>' +
        '<small>' + esc(s.sub) + '</small>' +
      '</button>';
    }).join('');

    var cur = App.IBS_SUBTYPES[state.subtype];
    tipsEl.innerHTML = cur.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  }

  /* ---------- 2. 108 項台灣食材清單 ---------- */
  function renderFilterPills() {
    var catEl = document.getElementById('cat-pills');
    catEl.innerHTML = App.CATEGORIES.map(function (c) {
      var count = c.id === 'all' ? App.FOODS.length : App.FOODS.filter(function (f) { return f.category === c.id; }).length;
      return '<button type="button" class="filter-pill' + (state.category === c.id ? ' is-active' : '') + '" data-cat="' + c.id + '">' +
        esc(c.label) + ' (' + count + ')' +
      '</button>';
    }).join('');

    var lightEl = document.getElementById('light-pills');
    var greenN = App.FOODS.filter(function (f) { return f.light === 'green'; }).length;
    var yellowN = App.FOODS.filter(function (f) { return f.light === 'yellow'; }).length;
    var redN = App.FOODS.filter(function (f) { return f.light === 'red'; }).length;
    var cvsN = App.FOODS.filter(function (f) { return f.isConvenience; }).length;

    lightEl.innerHTML =
      '<button type="button" class="filter-pill' + (state.light === 'all' && !state.onlyConvenience ? ' is-active' : '') + '" data-light="all">全部燈號</button>' +
      '<button type="button" class="filter-pill filter-pill--green' + (state.light === 'green' ? ' is-active' : '') + '" data-light="green">🟢 綠燈安心 (' + greenN + ')</button>' +
      '<button type="button" class="filter-pill filter-pill--yellow' + (state.light === 'yellow' ? ' is-active' : '') + '" data-light="yellow">🟡 黃燈看份量 (' + yellowN + ')</button>' +
      '<button type="button" class="filter-pill filter-pill--red' + (state.light === 'red' ? ' is-active' : '') + '" data-light="red">🔴 紅燈地雷 (' + redN + ')</button>' +
      '<button type="button" class="filter-pill' + (state.onlyConvenience ? ' is-active' : '') + '" data-cvs="1">🏪 只看超商／外食 (' + cvsN + ')</button>';
  }

  function getFilteredFoods() {
    var q = state.search.trim().toLowerCase();
    return App.FOODS.filter(function (f) {
      if (state.category !== 'all' && f.category !== state.category) return false;
      if (state.light !== 'all' && f.light !== state.light) return false;
      if (state.onlyConvenience && !f.isConvenience) return false;
      if (q) {
        var hay = (f.name + ' ' + f.cutoff + ' ' + f.tip + ' ' + f.swapText + ' ' +
          f.fodmaps.map(function (g) { return App.FODMAP_GROUPS[g].name + ' ' + App.FODMAP_GROUPS[g].en; }).join(' ')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  var LIGHT_LABEL = { green: '🟢 綠燈安全', yellow: '🟡 黃燈限量', red: '🔴 紅燈避開' };

  function renderFoodList() {
    var list = getFilteredFoods();
    document.getElementById('food-match-count').textContent = '顯示 ' + list.length + ' / 共 ' + App.FOODS.length + ' 項台灣食材';
    var grid = document.getElementById('food-cards-grid');

    if (list.length === 0) {
      grid.innerHTML = '<div class="fod-card text-center text-muted" style="grid-column:1/-1;">找不到符合「' + esc(state.search) + '」的食材，請嘗試改搜食材簡稱（如：地瓜、豆腐、蔥、豆漿、益生菌）。</div>';
      return;
    }

    grid.innerHTML = list.map(function (f) {
      var inMeal = state.mealIds.indexOf(f.id) >= 0;
      var tagsHtml = f.fodmaps.map(function (g) {
        var gm = App.FODMAP_GROUPS[g];
        return '<span class="fodmap-tag" style="background:' + gm.color + ';">' + esc(gm.name) + '</span>';
      }).join('');
      if (f.isConvenience) {
        tagsHtml += '<span class="fodmap-tag fodmap-tag--cvs">外食／超商</span>';
      }

      return '<article class="food-item-card food-item-card--' + f.light + (inMeal ? ' in-meal' : '') + '">' +
        '<div class="fic-top">' +
          '<div class="fic-name">' + esc(f.name) + '</div>' +
          '<span class="light-badge light-badge--' + f.light + '">' + LIGHT_LABEL[f.light] + '</span>' +
        '</div>' +
        '<div class="fic-serving"><i class="fas fa-scale-balanced me-1"></i>建議切點：' + esc(f.serving) + '</div>' +
        (tagsHtml ? '<div class="fic-tags">' + tagsHtml + '</div>' : '') +
        '<p class="fic-cutoff">' + esc(f.cutoff) + '</p>' +
        (f.tip ? '<div class="fic-tip">💡 ' + esc(f.tip) + '</div>' : '') +
        (f.swapText ? '<div class="fic-swap"><i class="fas fa-repeat me-1"></i>替代：' + esc(f.swapText) + '</div>' : '') +
        '<div class="fic-actions">' +
          '<button type="button" class="btn-add-meal' + (inMeal ? ' is-added' : '') + '" data-toggle-food="' + f.id + '">' +
            (inMeal ? '<i class="fas fa-check me-1"></i>已加入本餐（點擊移除）' : '<i class="fas fa-plus me-1"></i>加入本餐檢查疊加') +
          '</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ---------- 3. 本餐 FODMAP 疊加偵測與一鍵替代 ---------- */
  function renderMealPanel() {
    var presetsEl = document.getElementById('meal-presets');
    if (presetsEl && !presetsEl.dataset.ready) {
      presetsEl.dataset.ready = '1';
      presetsEl.innerHTML = App.MEAL_PRESETS.map(function (p) {
        return '<button type="button" class="preset-btn" data-preset="' + p.id + '" title="' + esc(p.desc) + '">' + esc(p.label) + '</button>';
      }).join('');
    }

    var analysis = App.analyzeMeal(state.mealIds);
    var verdictEl = document.getElementById('meal-verdict');
    verdictEl.className = 'meal-verdict meal-verdict--' + analysis.status;
    verdictEl.innerHTML = '<strong>' + esc(analysis.headline) + '</strong><p>' + esc(analysis.summary) + '</p>';

    // 6 個 FODMAP 次族群負荷量條
    var metersEl = document.getElementById('load-meters');
    metersEl.innerHTML = Object.keys(App.FODMAP_GROUPS).map(function (g) {
      var gm = App.FODMAP_GROUPS[g];
      var val = analysis.groupLoads[g] || 0;
      var pct = Math.min(100, Math.round(val * 100));
      var isOver = val >= 1.0;
      return '<div class="load-meter' + (isOver ? ' is-over' : '') + '">' +
        '<div class="load-meter-top">' +
          '<span>' + esc(gm.name) + '</span>' +
          '<span style="color:' + (isOver ? '#B53B30' : 'var(--color-text-muted)') + ';">' +
            (isOver ? '超標 ' : '') + pct + '%' +
          '</span>' +
        '</div>' +
        '<div class="load-bar-track"><div class="load-bar-fill" style="width:' + pct + '%;background:' + (isOver ? '#C93B2E' : gm.color) + ';"></div></div>' +
      '</div>';
    }).join('');

    // 已選食物列表 + 單項一鍵替代
    var listEl = document.getElementById('meal-item-list');
    var swapAllBtn = document.getElementById('btn-swap-all');
    var clearMealBtn = document.getElementById('btn-clear-meal');
    var copyMealBtn = document.getElementById('btn-copy-meal');

    if (analysis.items.length === 0) {
      listEl.innerHTML = '<li class="text-center text-muted small py-3">點選上方「快速體驗情境」或左側食物卡片，即可立即偵測本餐是否有 FODMAP 疊加效應。</li>';
      swapAllBtn.style.display = 'none';
      clearMealBtn.disabled = true;
      copyMealBtn.disabled = true;
      return;
    }

    var hasSwappable = analysis.items.some(function (f) { return f.light !== 'green' && f.swapId; });
    swapAllBtn.style.display = hasSwappable ? 'inline-flex' : 'none';
    clearMealBtn.disabled = false;
    copyMealBtn.disabled = false;

    listEl.innerHTML = analysis.items.map(function (f) {
      var swapTarget = f.swapId ? App.FOOD_MAP[f.swapId] : null;
      return '<li class="meal-item-row">' +
        '<div class="meal-row-top">' +
          '<span class="meal-row-name">' +
            '<span class="light-badge light-badge--' + f.light + ' me-1">' + (f.light === 'green' ? '綠' : (f.light === 'yellow' ? '黃' : '紅')) + '</span>' +
            esc(f.name) +
          '</span>' +
          '<button type="button" class="btn-rm-meal" data-remove-meal="' + f.id + '" aria-label="移除 ' + esc(f.name) + '"><i class="fas fa-xmark"></i></button>' +
        '</div>' +
        (swapTarget && f.light !== 'green'
          ? '<button type="button" class="btn-one-swap" data-swap-from="' + f.id + '" data-swap-to="' + swapTarget.id + '">' +
              '<i class="fas fa-wand-magic-sparkles me-1"></i>一鍵換成「' + esc(swapTarget.name) + '」' +
            '</button>'
          : '') +
      '</li>';
    }).join('');
  }

  /* ---------- 4. Monash 三階段個人護照 ---------- */
  function renderPhase1() {
    var startInput = document.getElementById('p1-start-date');
    var statusEl = document.getElementById('p1-duration-status');
    startInput.value = state.phase1Start || '';

    if (!state.phase1Start) {
      statusEl.className = 'phase1-status';
      statusEl.innerHTML = '選擇開始日期後，系統會自動幫您倒數 <strong>2–6 週安全排除期</strong>，避免過度長期限制。';
    } else {
      var start = new Date(state.phase1Start + 'T00:00:00');
      var today = new Date();
      var diffDays = Math.max(0, Math.floor((today - start) / 86400000));
      var weekNum = Math.floor(diffDays / 7) + 1;
      if (diffDays > 42) {
        statusEl.className = 'phase1-status is-over6';
        statusEl.innerHTML = '<strong>⚠️ 已執行 ' + diffDays + ' 天（第 ' + weekNum + ' 週），超過 6 週上限！</strong><br>請立即進入第 2 階段重新引入測試，避免腸道益菌減少與營養失衡。';
      } else if (diffDays >= 14) {
        statusEl.className = 'phase1-status';
        statusEl.innerHTML = '<strong>✅ 已執行 ' + diffDays + ' 天（第 ' + weekNum + ' 週）</strong><br>已滿 2 週觀察期！若症狀明顯緩解，現在即可規劃進入第 2 階段六大類引入測試。';
      } else {
        statusEl.className = 'phase1-status';
        statusEl.innerHTML = '<strong>📅 執行中：第 ' + (diffDays + 1) + ' 天（第 ' + weekNum + ' 週 / 上限 6 週）</strong><br>專心以綠燈食物穩定腸胃，滿 2 週後再評估是否進入第 2 階段。';
      }
    }

    ['pain', 'bloat', 'stool'].forEach(function (k) {
      var bEl = document.getElementById('symp-before-' + k);
      var nEl = document.getElementById('symp-now-' + k);
      if (bEl) bEl.value = state.sympBefore[k];
      if (nEl) nEl.value = state.sympNow[k];
      document.getElementById('val-before-' + k).textContent = state.sympBefore[k] + '/10';
      document.getElementById('val-now-' + k).textContent = state.sympNow[k] + '/10';
    });

    var totalBefore = state.sympBefore.pain + state.sympBefore.bloat + state.sympBefore.stool;
    var totalNow = state.sympNow.pain + state.sympNow.bloat + state.sympNow.stool;
    var delta = totalBefore - totalNow;
    var deltaEl = document.getElementById('p1-symptom-summary');
    deltaEl.innerHTML = '症狀總分：排除前 <strong>' + totalBefore + '/30</strong> → 目前 <strong>' + totalNow + '/30</strong>（' +
      (delta > 0 ? '<span style="color:#1F6E4A;font-weight:700;">改善 ' + delta + ' 分</span>' : (delta === 0 ? '持平' : '上升 ' + Math.abs(delta) + ' 分，建議與醫師或營養師討論')) + '）';
  }

  function renderPhase2And3() {
    var grid = document.getElementById('reintro-grid');
    grid.innerHTML = App.REINTRO_GROUPS.map(function (rg) {
      var rec = state.reintro[rg.id] || { status: 'untested', note: '' };
      return '<div class="reintro-card" data-rg="' + rg.id + '">' +
        '<h4>' + esc(rg.name) + '</h4>' +
        '<div class="reintro-meta"><strong>台灣測試食材：</strong>' + esc(rg.testFood) + '</div>' +
        '<div class="reintro-meta"><strong>3 天遞增法：</strong>' + esc(rg.schedule) + '</div>' +
        '<div class="reintro-meta">' + esc(rg.washout) + '</div>' +
        '<div class="tol-btns">' +
          '<button type="button" class="tol-btn' + (rec.status === 'untested' ? ' is-active' : '') + '" data-rg="' + rg.id + '" data-val="untested">未測</button>' +
          '<button type="button" class="tol-btn' + (rec.status === 'green' ? ' is-active' : '') + '" data-rg="' + rg.id + '" data-val="green">✅ 綠燈耐受</button>' +
          '<button type="button" class="tol-btn' + (rec.status === 'yellow' ? ' is-active' : '') + '" data-rg="' + rg.id + '" data-val="yellow">⚠️ 黃燈限量</button>' +
          '<button type="button" class="tol-btn' + (rec.status === 'red' ? ' is-active' : '') + '" data-rg="' + rg.id + '" data-val="red">❌ 紅燈地雷</button>' +
        '</div>' +
        '<input type="text" class="reintro-note" data-rg-note="' + rg.id + '" value="' + esc(rec.note || '') + '" placeholder="備註（例如：Day 2 吃半杯沒事，Day 3 整杯會脹氣）">' +
      '</div>';
    }).join('');

    // Phase 3 自動彙整個人護照
    var greenList = [], yellowList = [], redList = [], untestedCount = 0;
    App.REINTRO_GROUPS.forEach(function (rg) {
      var rec = state.reintro[rg.id] || { status: 'untested', note: '' };
      var line = rg.name.replace(/^\d+\.\s*/, '') + (rec.note ? '（' + rec.note + '）' : '');
      if (rec.status === 'green') greenList.push(line);
      else if (rec.status === 'yellow') yellowList.push(line);
      else if (rec.status === 'red') redList.push(line);
      else untestedCount++;
    });

    document.getElementById('pass-green').innerHTML = greenList.length
      ? greenList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('')
      : '<li class="text-muted">完成第 2 階段測試後，耐受類別將自動列入此處，請盡量恢復多樣性飲食！</li>';
    document.getElementById('pass-yellow').innerHTML = yellowList.length
      ? yellowList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('')
      : '<li class="text-muted">尚無標記限量類別（建議留意單餐份量、避免同餐疊加）。</li>';
    document.getElementById('pass-red').innerHTML = redList.length
      ? redList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('')
      : '<li class="text-muted">尚無標記個人地雷（測試後僅需長期避開真正會引發症狀的類別即可）。</li>';

    document.getElementById('passport-progress-text').textContent =
      '已完成六大類引入測試：' + (App.REINTRO_GROUPS.length - untestedCount) + ' / ' + App.REINTRO_GROUPS.length + ' 類（資料自動存於您的瀏覽器）';
  }

  /* ---------- 5. 事件綁定 ---------- */
  document.getElementById('rf-list').addEventListener('change', function (e) {
    var cb = e.target;
    if (!cb || cb.type !== 'checkbox') return;
    if (cb.checked) {
      if (state.redFlags.indexOf(cb.value) === -1) state.redFlags.push(cb.value);
    } else {
      state.redFlags = state.redFlags.filter(function (x) { return x !== cb.value; });
    }
    saveState();
    renderRedFlags();
    if (tracker) tracker.trackStart({ trigger: 'red_flag_check' });
  });

  document.getElementById('subtype-grid').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-subtype]');
    if (!btn) return;
    state.subtype = btn.dataset.subtype;
    saveState();
    renderSubtypes();
    if (tracker) tracker.trackStart({ trigger: 'subtype_select', subtype: state.subtype });
  });

  document.getElementById('fod-search').addEventListener('input', function (e) {
    state.search = e.target.value || '';
    renderFoodList();
    if (state.search.trim() && tracker) tracker.trackStart({ trigger: 'search' });
  });

  document.getElementById('cat-pills').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.category = btn.dataset.cat;
    renderFilterPills();
    renderFoodList();
  });

  document.getElementById('light-pills').addEventListener('click', function (e) {
    var cvsBtn = e.target.closest('[data-cvs]');
    if (cvsBtn) {
      state.onlyConvenience = !state.onlyConvenience;
      renderFilterPills();
      renderFoodList();
      return;
    }
    var btn = e.target.closest('[data-light]');
    if (!btn) return;
    state.light = btn.dataset.light;
    if (state.light === 'all') state.onlyConvenience = false;
    renderFilterPills();
    renderFoodList();
  });

  document.getElementById('food-cards-grid').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-toggle-food]');
    if (!btn) return;
    var id = btn.dataset.toggleFood;
    var idx = state.mealIds.indexOf(id);
    if (idx >= 0) state.mealIds.splice(idx, 1);
    else state.mealIds.push(id);
    saveState();
    renderFoodList();
    renderMealPanel();
    if (tracker && state.mealIds.length > 0) {
      var a = App.analyzeMeal(state.mealIds);
      tracker.trackStart({ trigger: 'meal_add' });
      tracker.trackComplete({ meal_count: state.mealIds.length, meal_status: a.status, total_load: a.totalAllLoad });
    }
  });

  document.getElementById('meal-presets').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-preset]');
    if (!btn) return;
    var preset = App.MEAL_PRESETS.find(function (p) { return p.id === btn.dataset.preset; });
    if (!preset) return;
    state.mealIds = preset.ids.slice();
    saveState();
    renderFoodList();
    renderMealPanel();
    if (tracker) {
      var a = App.analyzeMeal(state.mealIds);
      tracker.trackStart({ trigger: 'preset' });
      tracker.trackComplete({ meal_count: state.mealIds.length, meal_status: a.status, preset_id: preset.id });
    }
  });

  document.getElementById('meal-item-list').addEventListener('click', function (e) {
    var rm = e.target.closest('[data-remove-meal]');
    if (rm) {
      state.mealIds = state.mealIds.filter(function (id) { return id !== rm.dataset.removeMeal; });
      saveState();
      renderFoodList();
      renderMealPanel();
      return;
    }
    var sw = e.target.closest('[data-swap-from]');
    if (sw) {
      var fromId = sw.dataset.swapFrom;
      var toId = sw.dataset.swapTo;
      state.mealIds = state.mealIds.map(function (id) { return id === fromId ? toId : id; });
      // 去重
      state.mealIds = state.mealIds.filter(function (id, i, arr) { return arr.indexOf(id) === i; });
      saveState();
      renderFoodList();
      renderMealPanel();
    }
  });

  document.getElementById('btn-swap-all').addEventListener('click', function () {
    state.mealIds = state.mealIds.map(function (id) {
      var f = App.FOOD_MAP[id];
      return (f && f.light !== 'green' && f.swapId) ? f.swapId : id;
    }).filter(function (id, i, arr) { return arr.indexOf(id) === i; });
    saveState();
    renderFoodList();
    renderMealPanel();
  });

  document.getElementById('btn-clear-meal').addEventListener('click', function () {
    state.mealIds = [];
    saveState();
    renderFoodList();
    renderMealPanel();
  });

  function copyText(text, btn, doneHtml, shareMethod) {
    var finish = function () {
      var orig = btn.innerHTML;
      btn.innerHTML = doneHtml;
      setTimeout(function () { btn.innerHTML = orig; }, 2200);
      if (tracker) tracker.trackShare(shareMethod, { meal_count: state.mealIds.length });
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); finish(); } catch (_) {}
      document.body.removeChild(ta);
    }
  }

  document.getElementById('btn-copy-meal').addEventListener('click', function () {
    var a = App.analyzeMeal(state.mealIds);
    var lines = [
      '【Kidson 營養師｜台灣低 FODMAP 本餐疊加檢查】',
      '判定結果：' + a.headline,
      '本餐食材：' + a.items.map(function (f) { return f.name + '（' + LIGHT_LABEL[f.light] + '）'; }).join('、')
    ];
    if (a.overloadedGroups.length > 0) {
      lines.push('超標次族群：' + a.overloadedGroups.map(function (o) { return o.group.name + '(' + Math.round(o.total * 100) + '%)'; }).join('、'));
    }
    lines.push('工具連結：https://profile.kidsondietitian.com/fodmap.html');
    copyText(lines.join('\n'), this, '<i class="fas fa-check me-1"></i>已複製本餐分析', 'copy_meal');
  });

  // Phase 1 事件
  document.getElementById('p1-start-date').addEventListener('change', function (e) {
    state.phase1Start = e.target.value || '';
    saveState();
    renderPhase1();
  });
  ['pain', 'bloat', 'stool'].forEach(function (k) {
    document.getElementById('symp-before-' + k).addEventListener('input', function (e) {
      state.sympBefore[k] = Number(e.target.value);
      saveState();
      renderPhase1();
    });
    document.getElementById('symp-now-' + k).addEventListener('input', function (e) {
      state.sympNow[k] = Number(e.target.value);
      saveState();
      renderPhase1();
    });
  });

  // Phase 2 事件
  document.getElementById('reintro-grid').addEventListener('click', function (e) {
    var btn = e.target.closest('.tol-btn');
    if (!btn) return;
    var rgId = btn.dataset.rg;
    var val = btn.dataset.val;
    if (!state.reintro[rgId]) state.reintro[rgId] = { status: 'untested', note: '' };
    state.reintro[rgId].status = val;
    saveState();
    renderPhase2And3();
    if (tracker) {
      tracker.trackStart({ trigger: 'reintro_update' });
      tracker.trackComplete({ phase: 'reintro', group: rgId, tolerance: val });
    }
  });
  document.getElementById('reintro-grid').addEventListener('input', function (e) {
    var inp = e.target.closest('[data-rg-note]');
    if (!inp) return;
    var rgId = inp.dataset.rgNote;
    if (!state.reintro[rgId]) state.reintro[rgId] = { status: 'untested', note: '' };
    state.reintro[rgId].note = inp.value;
    saveState();
    // 僅更新 Phase 3 列表文字，不重繪輸入框避免失焦
    var greenList = [], yellowList = [], redList = [];
    App.REINTRO_GROUPS.forEach(function (rg) {
      var rec = state.reintro[rg.id] || { status: 'untested', note: '' };
      var line = rg.name.replace(/^\d+\.\s*/, '') + (rec.note ? '（' + rec.note + '）' : '');
      if (rec.status === 'green') greenList.push(line);
      else if (rec.status === 'yellow') yellowList.push(line);
      else if (rec.status === 'red') redList.push(line);
    });
    if (greenList.length) document.getElementById('pass-green').innerHTML = greenList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    if (yellowList.length) document.getElementById('pass-yellow').innerHTML = yellowList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    if (redList.length) document.getElementById('pass-red').innerHTML = redList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  });

  document.getElementById('btn-copy-passport').addEventListener('click', function () {
    var curSub = App.IBS_SUBTYPES[state.subtype];
    var lines = [
      '【Kidson 營養師｜我的低 FODMAP 三階段個人護照】',
      '困擾類型：' + curSub.label + '｜Rome IV 警訊勾選：' + state.redFlags.length + ' 項',
      '第 1 階段起始日：' + (state.phase1Start || '未填寫') + '｜症狀總分：' +
        (state.sympBefore.pain + state.sympBefore.bloat + state.sympBefore.stool) + '/30 → ' +
        (state.sympNow.pain + state.sympNow.bloat + state.sympNow.stool) + '/30',
      '第 2 階段六大類引入結果：'
    ];
    var mapTxt = { untested: '未測', green: '✅ 綠燈耐受', yellow: '⚠️ 黃燈限量', red: '❌ 紅燈地雷' };
    App.REINTRO_GROUPS.forEach(function (rg) {
      var rec = state.reintro[rg.id] || { status: 'untested', note: '' };
      lines.push('- ' + rg.name + '：' + mapTxt[rec.status] + (rec.note ? '（' + rec.note + '）' : ''));
    });
    lines.push('工具連結：https://profile.kidsondietitian.com/fodmap.html');
    copyText(lines.join('\n'), this, '<i class="fas fa-check me-1"></i>已複製個人護照', 'copy_passport');
  });

  document.getElementById('btn-reset-passport').addEventListener('click', function () {
    if (!confirm('確定要清除所有三階段追蹤紀錄與本餐勾選嗎？')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    state.redFlags = [];
    state.mealIds = [];
    state.phase1Start = '';
    state.sympBefore = { pain: 7, bloat: 8, stool: 6 };
    state.sympNow = { pain: 3, bloat: 3, stool: 3 };
    state.reintro = {};
    renderAll();
  });

  function renderAll() {
    renderRedFlags();
    renderSubtypes();
    renderFilterPills();
    renderFoodList();
    renderMealPanel();
    renderPhase1();
    renderPhase2And3();
  }

  loadState();

  // 支援 ?demo=stacking 預載示範畫面
  if (new URLSearchParams(window.location.search).get('demo') === 'stacking') {
    state.mealIds = ['tw_sweet_potato', 'vg_cabbage', 'pr_edamame', 'gr_corn'];
    state.reintro = {
      fructans_veg: { status: 'red', note: '吃大蒜半瓣就脹氣' },
      fructans_grain: { status: 'yellow', note: '1 片吐司可、2 片微脹' },
      gos: { status: 'red', note: '無糖豆漿 150ml 腹鳴' },
      lactose: { status: 'green', note: '半杯鮮奶無不適' },
      fructose: { status: 'green', note: '適量水果沒事' },
      polyols: { status: 'yellow', note: '半條小地瓜安全' }
    };
  }

  renderAll();
})();
