/* ============================================================
 * 台灣歷次國民營養調查互動圖鑑（NAHSIT 1993–2020）互動引擎
 * 零外部重型依賴，原生 SVG 繪製台灣 5 大分層地圖與 9 種營養素趨勢圖
 * ============================================================ */
(function (root) {
  'use strict';

  var TOOL_ID = 't11_nahsit_atlas';
  var PAGE_SLUG = (function () {
    var seg = ((root.location && root.location.pathname) || '').split('/').pop() || 'nahsit-taiwan';
    return seg.replace(/\.html$/i, '') || 'nahsit-taiwan';
  })();

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function sendGA(eventName, params) {
    var payload = Object.assign({
      event_category: 'nutrition_tool',
      tool_id: TOOL_ID,
      page_slug: PAGE_SLUG
    }, params || {});
    if (root.KidsonGA4 && typeof root.KidsonGA4.sendEvent === 'function') {
      root.KidsonGA4.sendEvent(eventName, payload);
    } else if (typeof root.gtag === 'function') {
      root.gtag('event', eventName, payload);
    }
  }

  function formatValue(val, unit) {
    if (val == null || isNaN(Number(val))) return '—';
    var n = Number(val);
    if (unit === 'mg' || unit === 'kcal') {
      return Math.round(n).toLocaleString('en-US');
    }
    return n.toFixed(1).replace(/\.0$/, '');
  }

  // 依指標與方向決定色階（Clinical Botanical 柔和語意色）
  function getMetricColor(metricId, value, direction) {
    var v = Number(value);
    var t = 0.5;
    if (metricId === 'overweight_pct') {
      t = (v - 28) / (58 - 28); // 越高越警訊
    } else if (metricId === 'sodium_mg') {
      t = (v - 3400) / (4200 - 3400); // 越高越警訊
    } else if (metricId === 'calcium_mg') {
      t = 1 - (v - 450) / (580 - 450); // 越低越警訊
    } else if (metricId === 'fiber_g') {
      t = 1 - (v - 12.2) / (16.5 - 12.2); // 越低越警訊
    } else {
      t = direction === 'higher_better' ? 0.6 : 0.6;
    }
    t = Math.max(0, Math.min(1, t));

    // 5 階色票：松綠 -> 柔和鼠尾草 -> 霧金 -> 暖陶橘 -> 警訊磚紅
    var palette = ['#5D967A', '#97B89B', '#DFC07D', '#D98E62', '#C55644'];
    var idx = Math.min(palette.length - 1, Math.floor(t * palette.length));
    return palette[idx];
  }

  function getStatusLabel(status) {
    if (status === 'ok') return { text: '接近標準', cls: 'na-status-badge--ok' };
    if (status === 'caution') return { text: '偏離注意', cls: 'na-status-badge--caution' };
    return { text: '明顯落差', cls: 'na-status-badge--alert' };
  }

  // 台灣本島＋離島精準地理分區 SVG 路徑（viewBox 0 0 420 500）
  var TAIWAN_SHAPES = {
    north: {
      path: 'M 294,40 L 318,46 L 335,64 L 342,92 L 328,128 L 315,152 L 265,146 L 234,132 L 222,102 L 245,74 L 270,54 Z',
      labelX: 292,
      labelY: 96
    },
    central: {
      path: 'M 222,102 L 234,132 L 265,146 L 268,210 L 252,256 L 176,262 L 160,235 L 166,192 L 190,145 Z',
      labelX: 214,
      labelY: 196
    },
    south: {
      path: 'M 176,262 L 252,256 L 256,315 L 242,374 L 236,442 L 220,456 L 204,420 L 184,368 L 162,318 L 164,284 Z',
      labelX: 205,
      labelY: 344
    },
    east: {
      path: 'M 315,152 L 312,196 L 298,255 L 282,318 L 262,386 L 242,374 L 256,315 L 252,256 L 268,210 L 265,146 Z',
      labelX: 288,
      labelY: 266
    },
    islands: {
      // 澎湖、金門、連江群島造型
      path: 'M 42,78 L 62,72 L 68,86 L 46,92 Z M 46,162 L 74,154 L 84,168 L 62,180 L 42,174 Z M 82,272 L 100,264 L 106,282 L 94,296 L 78,288 Z M 94,302 L 106,300 L 108,314 L 96,316 Z',
      labelX: 74,
      labelY: 224
    }
  };

  var GROUPS = [
    { id: 'all', label: '全部成人' },
    { id: 'male', label: '男性' },
    { id: 'female', label: '女性' },
    { id: '19-44', label: '19–44 歲' },
    { id: '45-64', label: '45–64 歲' },
    { id: '65+', label: '65 歲以上' }
  ];

  // 本機 file:// 或靜態預覽伺服器（網址含 .html）時，自動將無副檔名 Clean URL 轉為同目錄 .html，方便離線預覽各分頁
  function enableLocalPreviewLinks() {
    var loc = root.location;
    if (!loc) return;
    var isLocalFile = loc.protocol === 'file:';
    var isLocalStatic = /^(localhost|127\.0\.0\.1)$/i.test(loc.hostname || '') && /\.html$/i.test(loc.pathname || '');
    if (!isLocalFile && !isLocalStatic) return;

    document.querySelectorAll('a[href^="/"]').forEach(function (a) {
      var raw = a.getAttribute('href') || '';
      if (raw === '/') {
        a.setAttribute('href', 'index.html');
        return;
      }
      var match = raw.match(/^\/([a-z0-9_-]+)([?#].*)?$/i);
      if (match) {
        a.setAttribute('href', match[1] + '.html' + (match[2] || ''));
      }
    });
  }

  function initAtlas() {
    enableLocalPreviewLinks();
    var data = root.NAHSIT_DATA;
    if (!data || !Array.isArray(data.periods) || !Array.isArray(data.regions)) return;

    // 狀態管理
    var state = {
      periodIdx: data.periods.length - 1, // 預設最新一期 2017-2020
      metricId: 'overweight_pct',
      regionId: 'north',
      selectedCounty: '',
      isPlaying: false,
      speedMs: 1800,
      timerId: null,
      nutrientId: 'calcium', // 預設全台缺口最明顯的「鈣」
      groupId: 'all',
      activePointIdx: data.periods.length - 1
    };

    // DOM 元素參照
    var elMetricPills = document.getElementById('na-metric-pills');
    var elCountySelect = document.getElementById('na-county-select');
    var elPeriodBadge = document.getElementById('na-map-period-badge');
    var elRefTag = document.getElementById('na-map-ref-tag');
    var elMapSvg = document.getElementById('na-taiwan-svg');
    var elLeafletMap = document.getElementById('na-leaflet-map');
    var elResetViewBtn = document.getElementById('na-btn-reset-view');
    var elLegendSelectMode = document.getElementById('na-legend-select-mode');
    var elLegendSeverityMode = document.getElementById('na-legend-severity-mode');
    var elLegendHint = document.getElementById('na-legend-hint');
    var leafletMap = null;
    var geoLayer = null;
    var regionPinLayer = null;
    var DEFAULT_VIEW = { center: [23.72, 120.85], zoom: 7.4 };
    var REGION_PIN_COORDS = {
      north: [24.98, 121.52],
      central: [24.02, 120.78],
      south: [22.92, 120.42],
      east: [23.48, 121.38],
      islands: [23.56, 119.58]
    };
    var elLegendBar = document.getElementById('na-legend-bar');
    var elLegendMin = document.getElementById('na-legend-min');
    var elLegendMax = document.getElementById('na-legend-max');
    var elPlayBtn = document.getElementById('na-btn-play');
    var elPrevBtn = document.getElementById('na-btn-prev');
    var elNextBtn = document.getElementById('na-btn-next');
    var elSpeedBtns = document.querySelectorAll('.na-speed-btn');
    var elTimelineTrack = document.getElementById('na-timeline-track');
    var elDetailPanel = document.getElementById('na-detail-panel');

    var elNutrientPills = document.getElementById('na-nutrient-pills');
    var elGroupPills = document.getElementById('na-group-pills');
    var elChartTitle = document.getElementById('na-chart-title');
    var elChartDelta = document.getElementById('na-chart-delta');
    var elChartDri = document.getElementById('na-chart-dri');
    var elTrendSvg = document.getElementById('na-trend-svg');
    var elChartTooltip = document.getElementById('na-chart-tooltip');
    var elChartMethod = document.getElementById('na-chart-method');
    var elInsightCard = document.getElementById('na-insight-card');
    var elStoryGrid = document.getElementById('na-story-grid');

    function getCurrentPeriod() {
      return data.periods[state.periodIdx] || data.periods[0];
    }

    function getCurrentMetric() {
      return data.mapMetrics.find(function (m) { return m.id === state.metricId; }) || data.mapMetrics[0];
    }

    function getCurrentRegion() {
      return data.regions.find(function (r) { return r.id === state.regionId; }) || data.regions[0];
    }

    function getCurrentNutrient() {
      return data.nutrients.find(function (n) { return n.id === state.nutrientId; }) || data.nutrients[0];
    }

    // 初始化 22 縣市下拉選單
    function buildCountySelect() {
      if (!elCountySelect) return;
      var html = '<option value="">快速選擇 22 縣市對應分區…</option>';
      data.regions.forEach(function (reg) {
        html += '<optgroup label="' + escapeHtml(reg.name) + '">';
        reg.counties.forEach(function (c) {
          html += '<option value="' + escapeHtml(reg.id + '|' + c) + '">' + escapeHtml(c) + '（' + escapeHtml(reg.shortName) + '）</option>';
        });
        html += '</optgroup>';
      });
      elCountySelect.innerHTML = html;

      elCountySelect.addEventListener('change', function () {
        var val = elCountySelect.value;
        if (!val) {
          state.selectedCounty = '';
          renderMapSection();
          return;
        }
        var parts = val.split('|');
        state.regionId = parts[0];
        state.selectedCounty = parts[1] || '';
        renderMapSection();
        var reg = getCurrentRegion();
        sendGA('atlas_region_click', {
          region_id: reg.id,
          region_name: reg.name,
          selected_county: state.selectedCounty,
          current_period: getCurrentPeriod().id,
          current_nutrient: state.metricId
        });
      });
    }

    // 渲染功能 A 指標切換膠囊
    function renderMetricPills() {
      if (!elMetricPills) return;
      elMetricPills.innerHTML = data.mapMetrics.map(function (m) {
        var active = m.id === state.metricId ? ' is-active' : '';
        return '<button type="button" class="na-pill-btn' + active + '" data-metric-id="' + escapeHtml(m.id) + '" aria-pressed="' + (m.id === state.metricId ? 'true' : 'false') + '">' +
          escapeHtml(m.label) + '</button>';
      }).join('');

      elMetricPills.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextId = btn.dataset.metricId;
          if (!nextId || nextId === state.metricId) return;
          state.metricId = nextId;
          renderMetricPills();
          renderMapSection();
          var m = getCurrentMetric();
          sendGA('atlas_nutrient_select', {
            nutrient_key: m.id,
            nutrient_label: m.label,
            current_period: getCurrentPeriod().id
          });
        });
      });
    }

    // 渲染底部 4 期時間軸節點
    function renderTimelineTrack() {
      if (!elTimelineTrack) return;
      elTimelineTrack.innerHTML = data.periods.map(function (p, idx) {
        var active = idx === state.periodIdx ? ' is-active' : '';
        var subText = p.id === '1993-1996' ? '飲食西化起點'
          : (p.id === '2005-2008' ? '外食手搖擴張'
            : (p.id === '2013-2016' ? '隱性飢餓浮現' : '過重肥胖破五成'));
        return '<button type="button" class="na-timeline-node' + active + '" data-period-idx="' + idx + '" aria-current="' + (idx === state.periodIdx ? 'step' : 'false') + '">' +
          '<span class="na-timeline-dot" aria-hidden="true"></span>' +
          '<span class="na-timeline-year">' + escapeHtml(p.label) + '</span>' +
          '<span class="na-timeline-sub">' + escapeHtml(subText) + '</span>' +
          '</button>';
      }).join('');

      elTimelineTrack.querySelectorAll('.na-timeline-node').forEach(function (node) {
        node.addEventListener('click', function () {
          var idx = parseInt(node.dataset.periodIdx, 10);
          if (isNaN(idx) || idx === state.periodIdx) return;
          var prevPeriod = getCurrentPeriod().id;
          stopPlayback();
          state.periodIdx = idx;
          renderMapSection();
          sendGA('atlas_period_change', {
            period_from: prevPeriod,
            period_to: getCurrentPeriod().id,
            trigger_type: 'manual'
          });
        });
      });
    }

    // 繪製台灣互動向量地圖 SVG
    function renderTaiwanSvg() {
      if (!elMapSvg) return;
      var period = getCurrentPeriod();
      var metric = getCurrentMetric();

      // 離島框
      var svgParts = [
        '<rect class="na-island-box" x="22" y="54" width="106" height="282" rx="12"></rect>',
        '<text class="na-island-box-label" x="34" y="70">離島分層</text>',
        '<text class="na-island-box-label" x="34" y="108" style="font-size:9.5px;font-weight:600;">馬祖（連江）</text>',
        '<text class="na-island-box-label" x="34" y="196" style="font-size:9.5px;font-weight:600;">金門縣</text>',
        '<text class="na-island-box-label" x="72" y="328" style="font-size:9.5px;font-weight:600;">澎湖縣</text>'
      ];

      data.regions.forEach(function (reg) {
        var shape = TAIWAN_SHAPES[reg.id];
        if (!shape) return;
        var mData = reg.metrics[period.id] && reg.metrics[period.id][metric.id];
        var val = mData ? mData.value : 0;
        var fill = getMetricColor(metric.id, val, metric.direction);
        var isSel = reg.id === state.regionId;
        var valText = formatValue(val, metric.unit) + (metric.unit === '%' ? '%' : ' ' + metric.unit);

        svgParts.push(
          '<g class="na-region-group' + (isSel ? ' is-selected' : '') + '" data-region-id="' + escapeHtml(reg.id) + '" role="button" tabindex="0" aria-label="' + escapeHtml(reg.name + ' ' + metric.label + ' ' + valText) + '">' +
            '<path class="na-region-shape" d="' + shape.path + '" fill="' + fill + '"></path>' +
            '<g transform="translate(' + shape.labelX + ',' + shape.labelY + ')">' +
              '<rect class="na-map-pill-bg" x="-41" y="-18" width="82" height="34" rx="8"></rect>' +
              '<text class="na-map-pill-name" x="0" y="-3">' + escapeHtml(reg.shortName) + '</text>' +
              '<text class="na-map-pill-val" x="0" y="11">' + escapeHtml(valText) + '</text>' +
            '</g>' +
          '</g>'
        );
      });

      elMapSvg.innerHTML = svgParts.join('');

      elMapSvg.querySelectorAll('.na-region-group').forEach(function (g) {
        function selectThis() {
          var nextReg = g.dataset.regionId;
          if (!nextReg) return;
          state.regionId = nextReg;
          state.selectedCounty = '';
          if (elCountySelect) elCountySelect.value = '';
          renderMapSection();
          var reg = getCurrentRegion();
          sendGA('atlas_region_click', {
            region_id: reg.id,
            region_name: reg.name,
            current_period: getCurrentPeriod().id,
            current_nutrient: state.metricId
          });
        }
        g.addEventListener('click', selectThis);
        g.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectThis();
          }
        });
      });
    }

    // 渲染右側分區解讀面板
    function renderDetailPanel() {
      if (!elDetailPanel) return;
      var period = getCurrentPeriod();
      var reg = getCurrentRegion();
      var pMetrics = reg.metrics[period.id] || {};

      var regionTabsHtml = data.regions.map(function (r) {
        var active = r.id === reg.id ? ' is-active' : '';
        return '<button type="button" class="na-region-chip' + active + '" data-reg-tab="' + escapeHtml(r.id) + '">' + escapeHtml(r.shortName) + '</button>';
      }).join('');

      var countiesHtml = reg.counties.map(function (c) {
        var hit = c === state.selectedCounty ? ' is-hit' : '';
        return '<span class="na-county-tag' + hit + '">' + escapeHtml(c) + '</span>';
      }).join('');

      var kpiCardsHtml = data.mapMetrics.map(function (m) {
        var item = pMetrics[m.id] || { value: 0, status: 'caution' };
        var st = getStatusLabel(item.status);
        var focus = m.id === state.metricId ? ' is-focus' : '';
        return '<div class="na-kpi-card' + focus + '">' +
          '<div class="na-kpi-head">' +
            '<span class="na-kpi-name">' + escapeHtml(m.label.replace('成人每日平均', '').replace('成人', '')) + '</span>' +
            '<span class="na-status-badge ' + st.cls + '">' + escapeHtml(st.text) + '</span>' +
          '</div>' +
          '<div class="na-kpi-value">' + escapeHtml(formatValue(item.value, m.unit)) +
            '<span class="na-kpi-unit">' + escapeHtml(m.unit) + '</span>' +
          '</div>' +
        '</div>';
      }).join('');

      elDetailPanel.innerHTML =
        '<div class="na-detail-header">' +
          '<div>' +
            '<span class="section-label">' + escapeHtml(period.label) + ' · NAHSIT 分層</span>' +
            '<h3>' + escapeHtml(reg.name) + '</h3>' +
          '</div>' +
          '<div class="na-region-tabs" role="group" aria-label="切換分區">' + regionTabsHtml + '</div>' +
        '</div>' +
        '<div class="na-county-tags" aria-label="涵蓋縣市">' + countiesHtml + '</div>' +
        '<div class="na-kpi-grid">' + kpiCardsHtml + '</div>' +
        '<div class="na-period-story-box">' +
          '<h4><i class="fas fa-clock-rotate-left me-1" style="color:var(--na-pine);"></i>' + escapeHtml(period.headline) + '</h4>' +
          '<p>' + escapeHtml(period.dietaryContext) + '</p>' +
        '</div>' +
        '<p class="na-region-insight"><strong>分區飲食觀察：</strong>' + escapeHtml(reg.regionalInsight) + '</p>' +
        '<div class="na-method-note">' +
          '<i class="fas fa-circle-info me-1" style="color:var(--na-pine);"></i><strong>誠實方法論標註：</strong>' +
          escapeHtml(reg.nahsitStrataNote) + ' 數值標記 <code>estimatedFromNational: true</code>，係依國健署全國基準與 NAHSIT 文獻區域梯度推估。' +
        '</div>';

      elDetailPanel.querySelectorAll('[data-reg-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.regionId = btn.dataset.regTab;
          state.selectedCounty = '';
          if (elCountySelect) elCountySelect.value = '';
          renderMapSection();
          var r = getCurrentRegion();
          sendGA('atlas_region_click', {
            region_id: r.id,
            region_name: r.name,
            current_period: getCurrentPeriod().id,
            current_nutrient: state.metricId
          });
        });
      });
    }

    function initLeafletMap() {
      if (!elLeafletMap || !root.L || !root.TW_COUNTIES_GEO || leafletMap) return;
      var L = root.L;

      leafletMap = L.map(elLeafletMap, {
        center: DEFAULT_VIEW.center,
        zoom: DEFAULT_VIEW.zoom,
        minZoom: 6.5,
        maxZoom: 12,
        zoomSnap: 0.2,
        scrollWheelZoom: false,
        attributionControl: true
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
      }).addTo(leafletMap);

      function regionStyle(feature, isHovered) {
        var regId = feature.properties.regionId;
        var isSelRegion = regId === state.regionId;

        // 自動播放模式：依該時期與指標呈現五區嚴重程度色階
        if (state.isPlaying) {
          var period = getCurrentPeriod();
          var metric = getCurrentMetric();
          var reg = data.regions.find(function (r) { return r.id === regId; });
          var mData = reg && reg.metrics[period.id] && reg.metrics[period.id][metric.id];
          var val = mData ? mData.value : 0;
          var fill = getMetricColor(metric.id, val, metric.direction);
          return {
            fillColor: fill,
            fillOpacity: isSelRegion ? 0.84 : 0.72,
            color: fill,
            weight: 0.6,
            opacity: 0.7
          };
        }

        // 一般瀏覽模式：五區統一柔和底色，點選或懸停之對應分區亮起
        if (isSelRegion) {
          return {
            fillColor: '#1E4A38',
            fillOpacity: 0.80,
            color: '#1E4A38',
            weight: 1.0,
            opacity: 0.85
          };
        }
        if (isHovered) {
          return {
            fillColor: '#3D785E',
            fillOpacity: 0.62,
            color: '#3D785E',
            weight: 0.9,
            opacity: 0.7
          };
        }
        return {
          fillColor: '#8CA897',
          fillOpacity: 0.36,
          color: '#8CA897',
          weight: 0.5,
          opacity: 0.35
        };
      }

      var hoveredRegionId = null;

      function applyAllRegionStyles() {
        if (!geoLayer) return;
        geoLayer.setStyle(function (feature) {
          var isHov = hoveredRegionId && feature.properties.regionId === hoveredRegionId;
          return regionStyle(feature, isHov);
        });
      }

      function selectRegionFromMap(regId) {
        if (!regId) return;
        stopPlayback();
        state.regionId = regId;
        state.selectedCounty = '';
        if (elCountySelect) elCountySelect.value = '';
        renderMapSection();
        var reg = getCurrentRegion();
        sendGA('atlas_region_click', {
          region_id: reg.id,
          region_name: reg.name,
          current_period: getCurrentPeriod().id,
          current_nutrient: state.metricId
        });
      }

      geoLayer = L.geoJSON(root.TW_COUNTIES_GEO, {
        style: function (feature) { return regionStyle(feature, false); },
        onEachFeature: function (feature, layer) {
          layer.on({
            mouseover: function (e) {
              hoveredRegionId = feature.properties.regionId;
              applyAllRegionStyles();
              var period = getCurrentPeriod();
              var metric = getCurrentMetric();
              var reg = data.regions.find(function (r) { return r.id === feature.properties.regionId; });
              var mData = reg && reg.metrics[period.id] && reg.metrics[period.id][metric.id];
              var valText = mData ? (formatValue(mData.value, metric.unit) + (metric.unit === '%' ? '%' : ' ' + metric.unit)) : '—';
              e.target.bindTooltip(
                '<strong>' + escapeHtml(reg ? reg.name : '') + '</strong><br>' +
                escapeHtml(period.shortLabel) + ' ' + escapeHtml(metric.label) + '：<strong>' + escapeHtml(valText) + '</strong>',
                { sticky: true, direction: 'top', className: 'na-leaflet-tooltip' }
              ).openTooltip();
            },
            mouseout: function () {
              hoveredRegionId = null;
              applyAllRegionStyles();
            },
            click: function () {
              selectRegionFromMap(feature.properties.regionId);
            }
          });
        }
      }).addTo(leafletMap);

      regionPinLayer = L.layerGroup().addTo(leafletMap);

      if (elResetViewBtn) {
        elResetViewBtn.addEventListener('click', function () {
          leafletMap.setView(DEFAULT_VIEW.center, DEFAULT_VIEW.zoom, { animate: true });
        });
      }
    }

    function updateLeafletLayers() {
      if (!leafletMap || !geoLayer) return;
      var period = getCurrentPeriod();
      var metric = getCurrentMetric();
      var L = root.L;

      geoLayer.setStyle(function (feature) {
        var regId = feature.properties.regionId;
        var isSelRegion = regId === state.regionId;
        if (state.isPlaying) {
          var reg = data.regions.find(function (r) { return r.id === regId; });
          var mData = reg && reg.metrics[period.id] && reg.metrics[period.id][metric.id];
          var val = mData ? mData.value : 0;
          var fill = getMetricColor(metric.id, val, metric.direction);
          return {
            fillColor: fill,
            fillOpacity: isSelRegion ? 0.84 : 0.72,
            color: fill,
            weight: 0.6,
            opacity: 0.7
          };
        }
        return isSelRegion
          ? { fillColor: '#1E4A38', fillOpacity: 0.80, color: '#1E4A38', weight: 1.0, opacity: 0.85 }
          : { fillColor: '#8CA897', fillOpacity: 0.36, color: '#8CA897', weight: 0.5, opacity: 0.35 };
      });

      if (regionPinLayer) {
        regionPinLayer.clearLayers();
        data.regions.forEach(function (reg) {
          var coords = REGION_PIN_COORDS[reg.id];
          if (!coords) return;
          var mData = reg.metrics[period.id] && reg.metrics[period.id][metric.id];
          var valText = mData ? (formatValue(mData.value, metric.unit) + (metric.unit === '%' ? '%' : ' ' + metric.unit)) : '—';
          var activeCls = reg.id === state.regionId ? ' is-active' : '';
          var icon = L.divIcon({
            className: 'na-region-pin',
            iconSize: [0, 0],
            html: '<div class="na-region-pin-pill' + activeCls + '"><span class="na-region-pin-name">' + escapeHtml(reg.shortName) + '</span><span class="na-region-pin-val">' + escapeHtml(valText) + '</span></div>'
          });
          var marker = L.marker(coords, { icon: icon, interactive: true }).addTo(regionPinLayer);
          marker.on('click', function () {
            state.regionId = reg.id;
            state.selectedCounty = '';
            if (elCountySelect) elCountySelect.value = '';
            renderMapSection();
            sendGA('atlas_region_click', {
              region_id: reg.id,
              region_name: reg.name,
              current_period: getCurrentPeriod().id,
              current_nutrient: state.metricId
            });
          });
        });
      }
    }

    function renderMapSection() {
      var period = getCurrentPeriod();
      var metric = getCurrentMetric();

      if (elPeriodBadge) {
        elPeriodBadge.innerHTML = '<i class="fas fa-calendar-days"></i> ' + escapeHtml(period.label);
      }
      if (elRefTag) {
        elRefTag.textContent = metric.referenceLabel;
      }
      if (elLegendSelectMode && elLegendSeverityMode) {
        elLegendSelectMode.style.display = state.isPlaying ? 'none' : 'flex';
        elLegendSeverityMode.style.display = state.isPlaying ? 'flex' : 'none';
      }
      if (elLegendHint) {
        elLegendHint.textContent = state.isPlaying
          ? '自動播放中：五區依各時期嚴重程度動態著色'
          : '點選五區亮起檢視・按「自動播放」顯示嚴重程度變遷';
      }
      if (elLegendBar && elLegendMin && elLegendMax) {
        elLegendBar.style.background = 'linear-gradient(90deg, #5D967A 0%, #97B89B 25%, #DFC07D 50%, #D98E62 75%, #C55644 100%)';
        if (metric.direction === 'lower_better') {
          elLegendMin.textContent = '較佳（較低）';
          elLegendMax.textContent = '偏高警訊';
        } else {
          elLegendMin.textContent = '較佳（較高）';
          elLegendMax.textContent = '缺口明顯';
        }
      }

      if (elLeafletMap && root.L && root.TW_COUNTIES_GEO) {
        initLeafletMap();
        updateLeafletLayers();
      } else {
        renderTaiwanSvg();
      }
      renderTimelineTrack();
      renderDetailPanel();
    }

    // 自動播放控制
    function updatePlayBtnUI() {
      if (!elPlayBtn) return;
      if (state.isPlaying) {
        elPlayBtn.classList.add('is-playing');
        elPlayBtn.innerHTML = '<i class="fas fa-pause"></i> 暫停播放';
        elPlayBtn.setAttribute('aria-pressed', 'true');
      } else {
        elPlayBtn.classList.remove('is-playing');
        elPlayBtn.innerHTML = '<i class="fas fa-play"></i> 自動播放 30 年變遷';
        elPlayBtn.setAttribute('aria-pressed', 'false');
      }
    }

    function stopPlayback() {
      var wasPlaying = state.isPlaying;
      if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
      }
      state.isPlaying = false;
      updatePlayBtnUI();
      if (wasPlaying) {
        renderMapSection();
      }
    }

    function startPlayback() {
      if (state.timerId) clearInterval(state.timerId);
      state.isPlaying = true;
      updatePlayBtnUI();
      // 若停在最後一期，點擊播放時立即從第一期展開變遷，並立刻切換為嚴重程度色階
      if (state.periodIdx === data.periods.length - 1) {
        state.periodIdx = 0;
      }
      renderMapSection();
      state.timerId = setInterval(function () {
        state.periodIdx = (state.periodIdx + 1) % data.periods.length;
        renderMapSection();
      }, state.speedMs);
    }

    if (elPlayBtn) {
      elPlayBtn.addEventListener('click', function () {
        if (state.isPlaying) {
          stopPlayback();
          sendGA('atlas_timeline_play', { action: 'pause', start_period: getCurrentPeriod().id });
        } else {
          startPlayback();
          sendGA('atlas_timeline_play', { action: 'play', start_period: getCurrentPeriod().id });
        }
      });
    }

    if (elPrevBtn) {
      elPrevBtn.addEventListener('click', function () {
        var prev = getCurrentPeriod().id;
        stopPlayback();
        state.periodIdx = (state.periodIdx - 1 + data.periods.length) % data.periods.length;
        renderMapSection();
        sendGA('atlas_period_change', { period_from: prev, period_to: getCurrentPeriod().id, trigger_type: 'manual' });
      });
    }

    if (elNextBtn) {
      elNextBtn.addEventListener('click', function () {
        var prev = getCurrentPeriod().id;
        stopPlayback();
        state.periodIdx = (state.periodIdx + 1) % data.periods.length;
        renderMapSection();
        sendGA('atlas_period_change', { period_from: prev, period_to: getCurrentPeriod().id, trigger_type: 'manual' });
      });
    }

    elSpeedBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ms = parseInt(btn.dataset.speedMs, 10);
        if (!ms) return;
        state.speedMs = ms;
        elSpeedBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        if (state.isPlaying) {
          clearInterval(state.timerId);
          state.timerId = setInterval(function () {
            state.periodIdx = (state.periodIdx + 1) % data.periods.length;
            renderMapSection();
          }, state.speedMs);
        }
      });
    });

    // ========================================================
    // 功能 B：9 種營養素 × 6 種族群對比儀表板
    // ========================================================
    function renderNutrientPills() {
      if (!elNutrientPills) return;
      elNutrientPills.innerHTML = data.nutrients.map(function (n) {
        var active = n.id === state.nutrientId ? ' is-active' : '';
        return '<button type="button" class="na-pill-btn' + active + '" data-nut-id="' + escapeHtml(n.id) + '" aria-pressed="' + (n.id === state.nutrientId ? 'true' : 'false') + '">' +
          escapeHtml(n.name) + '</button>';
      }).join('');

      elNutrientPills.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextId = btn.dataset.nutId;
          if (!nextId || nextId === state.nutrientId) return;
          state.nutrientId = nextId;
          state.activePointIdx = data.periods.length - 1;
          renderNutrientPills();
          renderNutrientDashboard();
          var nut = getCurrentNutrient();
          sendGA('atlas_nutrient_select', {
            nutrient_key: nut.id,
            nutrient_label: nut.name,
            current_period: getCurrentPeriod().id
          });
        });
      });
    }

    function renderGroupPills() {
      if (!elGroupPills) return;
      elGroupPills.innerHTML = GROUPS.map(function (g) {
        var active = g.id === state.groupId ? ' is-active' : '';
        return '<button type="button" class="na-group-btn' + active + '" data-grp-id="' + escapeHtml(g.id) + '" aria-pressed="' + (g.id === state.groupId ? 'true' : 'false') + '">' +
          escapeHtml(g.label) + '</button>';
      }).join('');

      elGroupPills.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextGrp = btn.dataset.grpId;
          if (!nextGrp || nextGrp === state.groupId) return;
          state.groupId = nextGrp;
          renderGroupPills();
          renderNutrientDashboard();
        });
      });
    }

    function getDriTarget(nut, groupId) {
      if (!nut.dri) return null;
      if (groupId === 'male') return nut.dri.male;
      if (groupId === 'female') return nut.dri.female;
      if (nut.dri.male && nut.dri.female) {
        return Math.round((nut.dri.male + nut.dri.female) / 2);
      }
      return nut.dri.male || nut.dri.female || null;
    }

    function renderTrendSvg(nut) {
      if (!elTrendSvg) return;
      var vals = data.periods.map(function (p) {
        return Number(nut.series[p.id][state.groupId]);
      });
      var driRef = getDriTarget(nut, state.groupId);
      var allNums = vals.slice();
      if (driRef) allNums.push(driRef);

      var maxVal = Math.max.apply(null, allNums) * 1.18;
      var minVal = 0;

      var W = 560;
      var H = 290;
      var padL = 56;
      var padR = 26;
      var padT = 30;
      var padB = 46;
      var plotW = W - padL - padR;
      var plotH = H - padT - padB;

      function xOf(i) {
        return padL + (plotW / data.periods.length) * (i + 0.5);
      }
      function yOf(v) {
        var ratio = (v - minVal) / (maxVal - minVal || 1);
        return padT + plotH - ratio * plotH;
      }

      var parts = [];

      // 水平格線（4 條）
      for (var step = 0; step <= 4; step++) {
        var gv = (maxVal / 4) * step;
        var gy = yOf(gv);
        parts.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#E4EBE5" stroke-width="1"></line>');
        parts.push('<text x="' + (padL - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#6A7C73">' + escapeHtml(formatValue(gv, nut.unit)) + '</text>');
      }

      // 分期柔和長條
      var barW = 44;
      vals.forEach(function (v, i) {
        var bx = xOf(i) - barW / 2;
        var by = yOf(v);
        var bh = (padT + plotH) - by;
        var isFocus = i === state.activePointIdx;
        parts.push(
          '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW + '" height="' + Math.max(0, bh).toFixed(1) + '" rx="6" fill="' + (isFocus ? 'rgba(30,74,56,0.22)' : 'rgba(43,97,80,0.11)') + '"></rect>'
        );
      });

      // DRIs 第八版基準虛線
      if (driRef != null) {
        var dy = yOf(driRef);
        var refText = (nut.direction === 'lower_better' ? '建議上限 ' : 'DRIs 建議 ') + formatValue(driRef, nut.unit) + ' ' + nut.unit;
        parts.push('<line x1="' + padL + '" y1="' + dy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + dy.toFixed(1) + '" stroke="#B53B30" stroke-width="1.8" stroke-dasharray="6 4"></line>');
        parts.push('<rect x="' + (W - padR - 148) + '" y="' + (dy - 21).toFixed(1) + '" width="146" height="19" rx="5" fill="#FDECEB" stroke="#EAB8B3" stroke-width="0.8"></rect>');
        parts.push('<text x="' + (W - padR - 75) + '" y="' + (dy - 8).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#B53B30">' + escapeHtml(refText) + '</text>');
      }

      // 趨勢折線
      var polyPoints = vals.map(function (v, i) {
        return xOf(i).toFixed(1) + ',' + yOf(v).toFixed(1);
      }).join(' ');
      parts.push('<polyline fill="none" stroke="#1E4A38" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="' + polyPoints + '"></polyline>');

      // 數值節點＋X 軸年份標籤
      vals.forEach(function (v, i) {
        var cx = xOf(i);
        var cy = yOf(v);
        var isFocus = i === state.activePointIdx;
        var p = data.periods[i];

        parts.push(
          '<g class="na-point-group" data-pt-idx="' + i + '" style="cursor:pointer;" role="button" tabindex="0" aria-label="' + escapeHtml(p.label + ' ' + formatValue(v, nut.unit) + ' ' + nut.unit) + '">' +
            '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (isFocus ? 7.5 : 5.5) + '" fill="' + (isFocus ? '#C8A96E' : '#FFFFFF') + '" stroke="#1E4A38" stroke-width="2.6"></circle>' +
            '<text x="' + cx.toFixed(1) + '" y="' + (cy - 13).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#1B2A23">' + escapeHtml(formatValue(v, nut.unit)) + '</text>' +
            '<text x="' + cx.toFixed(1) + '" y="' + (H - 16) + '" text-anchor="middle" font-size="11.5" font-weight="' + (isFocus ? '800' : '600') + '" fill="' + (isFocus ? '#1E4A38' : '#586A61') + '">' + escapeHtml(p.shortLabel) + '</text>' +
          '</g>'
        );
      });

      elTrendSvg.innerHTML = parts.join('');

      elTrendSvg.querySelectorAll('.na-point-group').forEach(function (pt) {
        function focusPt() {
          var idx = parseInt(pt.dataset.ptIdx, 10);
          if (isNaN(idx)) return;
          state.activePointIdx = idx;
          renderTrendSvg(nut);
          renderChartTooltip(nut);
        }
        pt.addEventListener('click', focusPt);
        pt.addEventListener('mouseenter', focusPt);
      });
    }

    function renderChartTooltip(nut) {
      if (!elChartTooltip) return;
      var p = data.periods[state.activePointIdx] || data.periods[data.periods.length - 1];
      var grp = GROUPS.find(function (g) { return g.id === state.groupId; }) || GROUPS[0];
      var v = Number(nut.series[p.id][state.groupId]);
      var driRef = getDriTarget(nut, state.groupId);
      var gapText = '';
      if (driRef) {
        var pct = Math.round((v / driRef) * 100);
        gapText = '約為 DRIs 參考基準之 <strong>' + pct + '%</strong>';
      }
      elChartTooltip.innerHTML =
        '<span><strong>' + escapeHtml(p.label) + '</strong> · ' + escapeHtml(grp.label) + '：<strong>' + escapeHtml(formatValue(v, nut.unit)) + ' ' + escapeHtml(nut.unit) + '</strong></span>' +
        '<span>' + gapText + '</span>';
    }

    function renderInsightCard(nut) {
      if (!elInsightCard) return;
      var tipsHtml = nut.taiwanFoodTips.map(function (tip) {
        return '<li><i class="fas fa-leaf" aria-hidden="true"></i><span>' + escapeHtml(tip) + '</span></li>';
      }).join('');

      elInsightCard.innerHTML =
        '<span class="na-status-pill-lg"><i class="fas fa-stethoscope"></i> ' + escapeHtml(nut.statusTag) + '</span>' +
        '<p class="na-insight-text">' + escapeHtml(nut.dietitianInsight) + '</p>' +
        '<div>' +
          '<h4 class="h6 fw-bold mb-2" style="color:var(--na-pine);"><i class="fas fa-bowl-rice me-1"></i>台灣外食日常調整 3 重點</h4>' +
          '<ul class="na-tips-list">' + tipsHtml + '</ul>' +
        '</div>' +
        '<div class="na-action-row">' +
          '<button type="button" id="na-btn-copy-summary" class="btn btn-primary btn-sm" data-ga-handled="1"><i class="fas fa-copy me-1"></i>複製此營養素趨勢摘要</button>' +
          '<button type="button" id="na-btn-share-link" class="btn btn-outline-primary btn-sm" data-ga-handled="1"><i class="fas fa-share-nodes me-1"></i>複製圖鑑分享連結</button>' +
        '</div>' +
        '<div class="na-crosslinks">' +
          '<a class="na-crosslink-item" href="/tdee"><strong>TDEE 餐盤計算機 →</strong><span>先抓準個人每日熱量與六大類份數</span></a>' +
          '<a class="na-crosslink-item" href="/meal-analysis"><strong>餐點營養分析 →</strong><span>檢視今天外食的鈉與纖維比例</span></a>' +
          '<a class="na-crosslink-item" href="/supplement-planner"><strong>保健品規劃員 →</strong><span>飲食優先、檢查補充品交互作用</span></a>' +
        '</div>';

      var copyBtn = document.getElementById('na-btn-copy-summary');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          var vFirst = nut.series['1993-1996'][state.groupId];
          var vLast = nut.series['2017-2020'][state.groupId];
          var grp = GROUPS.find(function (g) { return g.id === state.groupId; }) || GROUPS[0];
          var txt = [
            '【台灣歷次國民營養調查互動圖鑑｜NAHSIT 1993–2020】',
            '營養素：' + nut.name + '（' + grp.label + '）',
            '1993–1996 均值：' + formatValue(vFirst, nut.unit) + ' ' + nut.unit + ' → 2017–2020 均值：' + formatValue(vLast, nut.unit) + ' ' + nut.unit,
            '參考標準：' + nut.driLabel,
            '現況重點：' + nut.statusTag,
            '台灣外食調整建議：\n- ' + nut.taiwanFoodTips.join('\n- '),
            '完整互動圖鑑：https://profile.kidsondietitian.com/' + PAGE_SLUG,
            '※ 僅供一般營養衛教與健康管理參考，不取代醫師診斷與處方治療。'
          ].join('\n');

          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).then(function () {
              copyBtn.innerHTML = '<i class="fas fa-check me-1"></i>已複製趨勢摘要！';
              setTimeout(function () {
                copyBtn.innerHTML = '<i class="fas fa-copy me-1"></i>複製此營養素趨勢摘要';
              }, 2200);
            });
          }
          sendGA('result_share', {
            share_method: 'copy_summary',
            shared_period: getCurrentPeriod().id,
            shared_nutrient: nut.id
          });
        });
      }

      var shareBtn = document.getElementById('na-btn-share-link');
      if (shareBtn) {
        shareBtn.addEventListener('click', function () {
          var url = 'https://profile.kidsondietitian.com/' + PAGE_SLUG;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () {
              shareBtn.innerHTML = '<i class="fas fa-check me-1"></i>已複製連結！';
              setTimeout(function () {
                shareBtn.innerHTML = '<i class="fas fa-share-nodes me-1"></i>複製圖鑑分享連結';
              }, 2200);
            });
          }
          sendGA('result_share', {
            share_method: 'copy_link',
            shared_period: getCurrentPeriod().id,
            shared_nutrient: nut.id
          });
        });
      }
    }

    function renderNutrientDashboard() {
      var nut = getCurrentNutrient();
      var grp = GROUPS.find(function (g) { return g.id === state.groupId; }) || GROUPS[0];
      var vFirst = Number(nut.series['1993-1996'][state.groupId]);
      var vLast = Number(nut.series['2017-2020'][state.groupId]);
      var diffPct = vFirst ? (((vLast - vFirst) / vFirst) * 100).toFixed(1) : '0.0';
      var sign = Number(diffPct) > 0 ? '+' : '';

      if (elChartTitle) {
        elChartTitle.textContent = nut.name + '（' + grp.label + '）30 年趨勢';
      }
      if (elChartDelta) {
        elChartDelta.innerHTML = '<i class="fas fa-chart-line"></i> 1993 → 2020：' + sign + diffPct + '%';
      }
      if (elChartDri) {
        elChartDri.textContent = nut.driLabel;
      }
      if (elChartMethod) {
        elChartMethod.textContent = '資料口徑註記：' + nut.methodologyNote;
      }

      renderTrendSvg(nut);
      renderChartTooltip(nut);
      renderInsightCard(nut);
    }

    // 渲染 30 年四大轉折故事卡
    function renderStoryGrid() {
      if (!elStoryGrid) return;
      elStoryGrid.innerHTML = data.periods.map(function (p) {
        var liHtml = p.highlights.map(function (h) {
          return '<li>' + escapeHtml(h) + '</li>';
        }).join('');
        return '<article class="na-story-card">' +
          '<span class="na-story-era">' + escapeHtml(p.label) + '</span>' +
          '<h3>' + escapeHtml(p.headline) + '</h3>' +
          '<p>' + escapeHtml(p.dietaryContext) + '</p>' +
          '<ul class="na-story-highlights">' + liHtml + '</ul>' +
        '</article>';
      }).join('');
    }

    // 初始化共用名單收集模組
    if (root.KidsonLeadCapture && typeof root.KidsonLeadCapture.init === 'function' && document.getElementById('nahsit-lead-form')) {
      root.KidsonLeadCapture.init({
        cardId: 'nahsit-lead-card',
        formId: 'nahsit-lead-form',
        sourcePage: '/' + PAGE_SLUG,
        toolId: TOOL_ID,
        toolName: '台灣歷次營養調查互動圖鑑',
        getSummary: function () {
          var nut = getCurrentNutrient();
          var reg = getCurrentRegion();
          return '來源分頁：/' + PAGE_SLUG + '｜關注分區：' + reg.shortName + '｜關注營養素：' + nut.name;
        }
      });
    }

    // 依當前頁面存在的模組進行渲染
    if (elLeafletMap || elMapSvg) {
      buildCountySelect();
      renderMetricPills();
      renderMapSection();
      updatePlayBtnUI();
    }
    if (elTrendSvg || elInsightCard) {
      renderNutrientPills();
      renderGroupPills();
      renderNutrientDashboard();
    }
    if (elStoryGrid) {
      renderStoryGrid();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAtlas);
  } else {
    initAtlas();
  }
})(typeof window !== 'undefined' ? window : globalThis);
