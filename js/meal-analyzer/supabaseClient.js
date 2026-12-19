/**
 * Supabase Client 初始化模組
 * 負責建立並匯出 Supabase 單例，供其他模組共用
 */

/**
 * 初始化 Supabase Client
 * @returns {import('@supabase/supabase-js').SupabaseClient} Supabase client 實例
 * @throws {Error} 若 SUPABASE_URL 或 SUPABASE_ANON_KEY 未設定則拋出錯誤
 */
function initSupabaseClient() {
  // 檢查必要設定是否存在
  if (!SUPABASE_URL || SUPABASE_URL.trim() === '') {
    const msg = '設定錯誤：缺少 SUPABASE_URL。請在 js/config.js 中填入您的 Supabase Project URL。';
    showConfigError(msg);
    throw new Error(msg);
  }

  if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.trim() === '') {
    const msg = '設定錯誤：缺少 SUPABASE_ANON_KEY。請在 js/config.js 中填入您的 Supabase Anon Key。';
    showConfigError(msg);
    throw new Error(msg);
  }

  // 使用 Supabase CDN 提供的 createClient 建立 client
  const { createClient } = supabase;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

/**
 * 在頁面上顯示設定錯誤訊息
 * @param {string} message - 錯誤訊息內容
 */
function showConfigError(message) {
  // 等待 DOM 載入後再顯示錯誤
  const show = () => {
    const container = document.getElementById('error-banner');
    if (container) {
      container.textContent = message;
      container.style.display = 'block';
    } else {
      // 若錯誤橫幅元素不存在，建立一個
      const banner = document.createElement('div');
      banner.id = 'error-banner';
      banner.style.cssText = 'background:#c0392b;color:#fff;padding:16px;text-align:center;font-size:16px;position:fixed;top:0;left:0;right:0;z-index:9999;';
      banner.textContent = message;
      document.body.prepend(banner);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', show);
  } else {
    show();
  }
}

// 建立並匯出 Supabase 單例
// 使用 var 以便在非模組環境（直接引入 script）中全域存取
var supabaseClient = (function () {
  try {
    return initSupabaseClient();
  } catch (e) {
    console.error('[supabaseClient]', e.message);
    return null;
  }
})();
