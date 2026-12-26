/* ============================================================
 * Kidson 營養師網站 — 共用 Email 名單收集模組
 * 送出至 Cloudflare Worker 安全端點 POST /api/leads（D1 儲存）
 * 並觸發 GA4 標準名單事件 generate_lead（保留 UTM 歸因）
 * ============================================================ */
(function (root) {
  'use strict';

  function initLeadCapture(opts) {
    var cfg = opts || {};
    var card = document.getElementById(cfg.cardId || 'lead-card');
    var form = document.getElementById(cfg.formId || 'lead-form');
    if (!card || !form) return null;

    var emailEl = form.querySelector('input[name="email"]');
    var nameEl = form.querySelector('input[name="display_name"]');
    var goalInput = form.querySelector('input[name="goal_tag"]');
    var consentEl = form.querySelector('input[name="consent_marketing"]');
    var hpEl = form.querySelector('input[name="website"]');
    var submitBtn = form.querySelector('button[type="submit"]');
    var msgEl = card.querySelector('.ma-lead-msg');
    var successBox = card.querySelector('.ma-lead-success');
    var chips = card.querySelectorAll('.ma-goal-chip');

    function setGoal(goalValue) {
      if (!goalValue) return;
      var matched = false;
      chips.forEach(function (c) {
        var isMatch = c.dataset.goal === goalValue;
        if (isMatch) matched = true;
        c.classList.toggle('is-selected', isMatch);
        c.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      });
      if (matched && goalInput) {
        goalInput.value = goalValue;
      }
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        setGoal(chip.dataset.goal || '');
      });
    });

    function showFormMsg(text, isError) {
      if (!msgEl) return;
      msgEl.textContent = text;
      msgEl.className = isError ? 'ma-lead-msg is-error' : 'ma-lead-msg is-ok';
      msgEl.style.display = text ? 'block' : 'none';
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      showFormMsg('', false);

      var email = (emailEl ? emailEl.value : '').trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showFormMsg('請輸入有效的電子信箱（例如 name@example.com）', true);
        if (emailEl) emailEl.focus();
        return;
      }

      if (!consentEl || !consentEl.checked) {
        showFormMsg('請先勾選同意接收免費攻略與營養衛教資訊', true);
        if (consentEl) consentEl.focus();
        return;
      }

      var utm = (root.KidsonGA4 && typeof root.KidsonGA4.getUtmContext === 'function')
        ? root.KidsonGA4.getUtmContext()
        : {};
      var summary = typeof cfg.getSummary === 'function' ? String(cfg.getSummary() || '').slice(0, 300) : '';

      var payload = {
        email: email,
        display_name: (nameEl ? nameEl.value : '').trim(),
        goal_tag: (goalInput ? goalInput.value : '') || '外食減脂控糖',
        source_page: cfg.sourcePage || root.location.pathname || '/',
        utm_source: utm.utm_source || '',
        utm_medium: utm.utm_medium || '',
        utm_campaign: utm.utm_campaign || '',
        utm_content: utm.utm_content || '',
        meal_summary: summary,
        consent_marketing: true,
        website: hpEl ? hpEl.value : ''
      };

      var origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>資料送出中…';
      }

      try {
        var res = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        var data = await res.json().catch(function () { return {}; });

        if (!res.ok || !data.ok) {
          showFormMsg(data.error || '送出失敗，請檢查信箱格式或稍後再試。', true);
          return;
        }

        form.style.display = 'none';
        if (successBox) {
          successBox.style.display = 'block';
        }

        if (root.KidsonGA4 && typeof root.KidsonGA4.sendEvent === 'function') {
          root.KidsonGA4.sendEvent('generate_lead', {
            event_category: 'conversion',
            tool_id: cfg.toolId || 'site',
            tool_name: cfg.toolName || document.title,
            lead_channel: 'email_guide',
            goal_tag: payload.goal_tag,
            has_meal_data: Boolean(summary)
          });
        }
      } catch (_) {
        showFormMsg('網路連線暫時中斷，請稍後再試，或直接追蹤 FB／LINE 取得攻略。', true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origBtnHtml;
        }
      }
    });

    return { setGoal: setGoal };
  }

  root.KidsonLeadCapture = { init: initLeadCapture };
})(typeof window !== 'undefined' ? window : globalThis);
