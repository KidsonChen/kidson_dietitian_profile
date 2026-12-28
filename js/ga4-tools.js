/* ============================================================
 * Kidson 營養師網站 — 共用 GA4 / GTM 事件追蹤模組
 * Measurement IDs: G-0JX194EGE5（主資源）、G-PT5XRLG9SY（第二資源）
 *   兩個 ID 共用同一次 gtag.js 載入；gtag('event') 會自動送往所有已 config 的資源。
 * 支援四大工具關鍵事件（Key Events）：
 *   1. tool_start     — 開始輸入數值或勾選項目（每次測驗僅觸發 1 次）
 *   2. tool_complete  — 按下計算／產出排程看到結果（用於計算完測率）
 *   3. result_share   — 點「複製結果／下載圖卡／列印 PDF」
 *   4. cta_line_click — 點擊「加 LINE@／預約營養師諮詢」
 * 同時保存社群導流 UTM 參數於 sessionStorage，跨頁保留歸因。
 * ============================================================ */
(function (root) {
  'use strict';

  var MEASUREMENT_ID = 'G-0JX194EGE5';
  var MEASUREMENT_IDS = ['G-0JX194EGE5', 'G-PT5XRLG9SY'];
  var UTM_STORAGE_KEY = 'kidson_utm_v1';
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  var PAGE_TOOL_MAP = {
    'supplement-planner.html': { toolId: 't01_supplement_planner', toolName: '保健品防護與規劃員' },
    'tdee.html': { toolId: 't03_tdee_myplate', toolName: '我的餐盤 TDEE 計算機' },
    'growth.html': { toolId: 't02_growth_chart', toolName: '孩童生長曲線評估' },
    'quiz.html': { toolId: 't04_supplement_quiz', toolName: '營養需求檢測' },
    'eat10.html': { toolId: 't05_eat10', toolName: 'EAT-10 吞嚥困難評估' },
    'mna.html': { toolId: 't06_mna', toolName: 'MNA 迷你營養評估' },
    'sarcf.html': { toolId: 't07_sarcf', toolName: 'SARC-F 肌少症風險快篩' },
    'maternal.html': { toolId: 't08_maternal_nutrition', toolName: '產孕婦飲食建議' },
    'meal-analysis.html': { toolId: 't09_meal_analysis', toolName: '餐點營養分析' },
    'fodmap.html': { toolId: 't10_fodmap_checker', toolName: '台灣低 FODMAP 食物清單與三階段追蹤' },
    'nahsit-taiwan.html': { toolId: 't11_nahsit_atlas', toolName: '台灣歷次營養調查互動地圖' },
    'nahsit-nutrients.html': { toolId: 't11_nahsit_atlas', toolName: '台灣歷次營養調查9種營養素趨勢' },
    'nahsit-story.html': { toolId: 't11_nahsit_atlas', toolName: '台灣飲食30年四大轉折與方法論' },
    'nahsit-faq.html': { toolId: 't11_nahsit_atlas', toolName: '台灣國民營養調查攻略與FAQ' },
    'contact.html': { toolId: 'booking_contact', toolName: '營養諮詢預約頁' }
  };

  function getPageFilename(pathname) {
    var path = String(pathname || (root.location && root.location.pathname) || '');
    var clean = path.split('?')[0].split('#')[0].replace(/\/+$/, '');
    var seg = clean.split('/').pop() || 'index.html';
    if (seg && seg.indexOf('.') === -1) {
      seg = seg + '.html';
    }
    return seg || 'index.html';
  }

  function detectCurrentTool(pathname) {
    var file = getPageFilename(pathname);
    return PAGE_TOOL_MAP[file] || { toolId: file.replace(/\.html$/i, '') || 'site', toolName: (root.document && root.document.title) || file };
  }

  function readUtmFromSearch(search) {
    var found = {};
    var hasAny = false;
    try {
      var params = new URLSearchParams(search || (root.location && root.location.search) || '');
      UTM_KEYS.forEach(function (key) {
        var val = params.get(key);
        if (val && val.trim()) {
          found[key] = val.trim();
          hasAny = true;
        }
      });
    } catch (_) {
      // 忽略舊瀏覽器或非標準環境
    }
    return hasAny ? found : null;
  }

  function getUtmContext() {
    var fromUrl = readUtmFromSearch();
    if (fromUrl) {
      try {
        if (root.sessionStorage) {
          root.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fromUrl));
        }
      } catch (_) { /* 忽略私密模式 storage 限制 */ }
      return fromUrl;
    }
    try {
      if (root.sessionStorage) {
        var saved = root.sessionStorage.getItem(UTM_STORAGE_KEY);
        if (saved) return JSON.parse(saved);
      }
    } catch (_) { /* 忽略 */ }
    return {};
  }

  function buildUtmUrl(baseUrl, opts) {
    var o = opts || {};
    var url = new URL(String(baseUrl || ''));
    if (o.source) url.searchParams.set('utm_source', String(o.source).trim());
    if (o.medium) url.searchParams.set('utm_medium', String(o.medium).trim());
    if (o.campaign) url.searchParams.set('utm_campaign', String(o.campaign).trim());
    if (o.content) url.searchParams.set('utm_content', String(o.content).trim());
    if (o.term) url.searchParams.set('utm_term', String(o.term).trim());
    return url.toString();
  }

  function sendEvent(eventName, params) {
    if (!eventName) return null;
    var utm = getUtmContext();
    var payload = Object.assign(
      {
        page_path: (root.location && root.location.pathname) || '',
        page_title: (root.document && root.document.title) || ''
      },
      utm,
      params || {}
    );

    if (typeof root.gtag === 'function') {
      root.gtag('event', eventName, payload);
    } else if (Array.isArray(root.dataLayer)) {
      root.dataLayer.push(Object.assign({ event: eventName }, payload));
    }
    return payload;
  }

  function createToolTracker(config) {
    var fallback = detectCurrentTool();
    var toolId = (config && config.toolId) || fallback.toolId;
    var toolName = (config && config.toolName) || fallback.toolName;
    var started = false;

    return {
      toolId: toolId,
      toolName: toolName,
      trackStart: function (extra) {
        if (started) return null;
        started = true;
        return sendEvent('tool_start', Object.assign({
          event_category: 'nutrition_tool',
          tool_id: toolId,
          tool_name: toolName
        }, extra || {}));
      },
      resetStart: function () {
        started = false;
      },
      trackComplete: function (extra) {
        return sendEvent('tool_complete', Object.assign({
          event_category: 'nutrition_tool',
          tool_id: toolId,
          tool_name: toolName
        }, extra || {}));
      },
      trackShare: function (method, extra) {
        return sendEvent('result_share', Object.assign({
          event_category: 'nutrition_tool',
          tool_id: toolId,
          tool_name: toolName,
          share_method: method || 'copy_text'
        }, extra || {}));
      },
      trackLineCta: function (placement, href, extra) {
        return sendEvent('cta_line_click', Object.assign({
          event_category: 'conversion',
          tool_id: toolId,
          tool_name: toolName,
          cta_placement: placement || 'result_banner',
          link_url: href || ''
        }, extra || {}));
      }
    };
  }

  // 啟動時立即捕獲落地 UTM，並以事件委派自動追蹤所有 LINE@ 與標註 data-ga-* 的按鈕
  function initAutoDelegation() {
    if (!root.document) return;
    getUtmContext();

    root.document.addEventListener('click', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('a, button') : null;
      if (!target || target.dataset.gaHandled === '1') return;

      var tool = detectCurrentTool();
      var toolId = target.dataset.gaTool || tool.toolId;
      var toolName = target.dataset.gaToolName || tool.toolName;

      // 1) 分享／複製／列印事件
      if (target.dataset.gaShare) {
        sendEvent('result_share', {
          event_category: 'nutrition_tool',
          tool_id: toolId,
          tool_name: toolName,
          share_method: target.dataset.gaShare
        });
        return;
      }

      // 2) LINE@、預約諮詢（contact.html）或社群導流（FB / IG）CTA 點擊事件
      var href = target.getAttribute('href') || '';
      var isLineLink = /lin\.ee|line\.me/i.test(href);
      var isBookingLink = /(?:^|\/)contact(?:\.html)?(?:[?#]|$)/i.test(href) && getPageFilename() !== 'contact.html';
      var isFacebookLink = /facebook\.com|fb\.me/i.test(href);
      var isInstagramLink = /instagram\.com/i.test(href);
      var explicitCta = target.dataset.gaCta;
      var placement = target.dataset.gaPlacement ||
        (target.closest('footer') ? 'footer'
          : (target.closest('nav') ? 'navbar'
            : (target.closest('.eeat-card') ? 'eeat_author_card' : 'page_body')));
      var ctaText = (target.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);

      if (isLineLink || isBookingLink || explicitCta === 'line' || explicitCta === 'booking') {
        sendEvent('cta_line_click', {
          event_category: 'conversion',
          tool_id: toolId,
          tool_name: toolName,
          cta_type: (isLineLink || explicitCta === 'line') ? 'line_official' : 'booking_consultation',
          cta_placement: placement,
          cta_text: ctaText,
          link_url: href
        });
      } else if (isFacebookLink || isInstagramLink || explicitCta === 'facebook' || explicitCta === 'instagram') {
        sendEvent('cta_social_click', {
          event_category: 'conversion',
          tool_id: toolId,
          tool_name: toolName,
          cta_type: (isFacebookLink || explicitCta === 'facebook') ? 'facebook_page' : 'instagram_profile',
          cta_placement: placement,
          cta_text: ctaText,
          link_url: href
        });
      }
    }, true);
  }

  if (typeof root.document !== 'undefined') {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', initAutoDelegation);
    } else {
      initAutoDelegation();
    }
  }

  var api = {
    MEASUREMENT_ID: MEASUREMENT_ID,
    MEASUREMENT_IDS: MEASUREMENT_IDS,
    PAGE_TOOL_MAP: PAGE_TOOL_MAP,
    getPageFilename: getPageFilename,
    detectCurrentTool: detectCurrentTool,
    readUtmFromSearch: readUtmFromSearch,
    getUtmContext: getUtmContext,
    buildUtmUrl: buildUtmUrl,
    sendEvent: sendEvent,
    createToolTracker: createToolTracker
  };

  root.KidsonGA4 = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
