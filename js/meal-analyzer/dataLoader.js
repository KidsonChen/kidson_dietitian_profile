/**
 * 資料載入模組
 * 負責在應用程式啟動時從 Supabase 載入代換資料，並建立查詢索引
 */

/**
 * 初始化資料：從 exchange_foods 載入代換資料並建立查詢索引
 * @returns {Promise<void>}
 */
async function initData() {
  const statusEl = document.getElementById('data-status');
  if (statusEl) statusEl.textContent = '載入代換資料中…';

  try {
    const { data, error } = await supabaseClient
      .from('exchange_foods')
      .select('*');

    if (error) throw error;

    AppState.exchangeDB = data || [];

    // 建立精確索引（name 和 nutrition_db_name 都當 key）
    AppState.exchangeIndex = {};
    for (const item of AppState.exchangeDB) {
      if (item.name && !AppState.exchangeIndex[item.name]) {
        AppState.exchangeIndex[item.name] = item;
      }
      if (item.nutrition_db_name && !AppState.exchangeIndex[item.nutrition_db_name]) {
        AppState.exchangeIndex[item.nutrition_db_name] = item;
      }
    }

    if (statusEl) {
      statusEl.textContent = `代換資料已載入（${AppState.exchangeDB.length} 筆）`;
    }
  } catch (err) {
    console.warn('[dataLoader] 代換資料載入失敗：', err.message);
    if (statusEl) {
      statusEl.textContent = '⚠ 代換資料載入失敗，預設份量將使用 100g';
      statusEl.classList.add('warning');
    }
    AppState.exchangeDB = [];
    AppState.exchangeIndex = {};
  }
}

/**
 * 查找食物對應的代換資料（支援模糊比對）
 * 比對順序：精確 → 包含 → 被包含
 * @param {string} foodName - nutrition_foods 的食物名稱
 * @returns {Object|null}
 */
function findExchangeItem(foodName) {
  if (!foodName) return null;

  // 1. 精確比對
  if (AppState.exchangeIndex[foodName]) return AppState.exchangeIndex[foodName];

  // 2. exchangeDB 的 name 或 nutrition_db_name 包含在 foodName 中
  for (const item of AppState.exchangeDB) {
    const keys = [item.name, item.nutrition_db_name].filter(Boolean);
    for (const key of keys) {
      if (key.length >= 2 && foodName.includes(key)) return item;
    }
  }

  // 3. foodName 包含在 name 或 nutrition_db_name 中
  for (const item of AppState.exchangeDB) {
    const keys = [item.name, item.nutrition_db_name].filter(Boolean);
    for (const key of keys) {
      if (key.includes(foodName)) return item;
    }
  }

  return null;
}
