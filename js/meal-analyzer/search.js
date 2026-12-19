/**
 * 食物搜尋模組
 * 負責關鍵字搜尋、防抖處理與搜尋結果渲染
 */

// 防抖計時器
let searchDebounceTimer = null;

// 上一次成功的搜尋結果（搜尋失敗時保留）
let lastSearchResults = [];

/**
 * 透過 Supabase ilike 查詢搜尋食物
 * @param {string} keyword - 搜尋關鍵字
 * @returns {Promise<Array>} 符合的食物項目陣列（最多 50 筆）
 */
async function searchFoods(keyword) {
  if (!keyword || keyword.trim() === '') return [];

  const { data, error } = await supabaseClient
    .from('nutrition_foods')
    .select('id, category, name, alias, calories, protein, fat, carbs, fiber, sugar, sodium, potassium, calcium, iron, zinc, phosphorus, vitamin_a, vitamin_c, cholesterol, amino_total, asp, ser, glu, pro, gly, ala, val, met, ile, leu, tyr, phe, lys, his, arg, trp')
    .or(`name.ilike.%${keyword}%,alias.ilike.%${keyword}%`)
    .limit(50);

  if (error) throw error;
  return data || [];
}

/**
 * 將食物資料轉換為前端 FoodItem 格式
 * @param {Object} row - 來自 Supabase 的原始資料列
 * @returns {Object} FoodItem 物件
 */
function toFoodItem(row) {
  return {
    id: row.id,
    category: row.category || '',
    name: row.name || '',
    alias: row.alias || '',
    per100g: {
      calories:    row.calories    ?? null,
      protein:     row.protein     ?? null,
      fat:         row.fat         ?? null,
      carbs:       row.carbs       ?? null,
      fiber:       row.fiber       ?? null,
      sugar:       row.sugar       ?? null,
      sodium:      row.sodium      ?? null,
      potassium:   row.potassium   ?? null,
      calcium:     row.calcium     ?? null,
      iron:        row.iron        ?? null,
      zinc:        row.zinc        ?? null,
      phosphorus:  row.phosphorus  ?? null,
      vitaminA:    row.vitamin_a   ?? null,
      vitaminC:    row.vitamin_c   ?? null,
      cholesterol: row.cholesterol ?? null,
      aminoAcids: {
        total: row.amino_total ?? null,
        asp:   row.asp  ?? null,
        ser:   row.ser  ?? null,
        glu:   row.glu  ?? null,
        pro:   row.pro  ?? null,
        gly:   row.gly  ?? null,
        ala:   row.ala  ?? null,
        val:   row.val  ?? null,
        met:   row.met  ?? null,
        ile:   row.ile  ?? null,
        leu:   row.leu  ?? null,
        tyr:   row.tyr  ?? null,
        phe:   row.phe  ?? null,
        lys:   row.lys  ?? null,
        his:   row.his  ?? null,
        arg:   row.arg  ?? null,
        trp:   row.trp  ?? null,
      }
    }
  };
}

/**
 * 渲染搜尋結果至 DOM 下拉清單
 * @param {Array} results - FoodItem 陣列
 * @param {string} keyword - 原始搜尋關鍵字（用於顯示提示）
 */
function renderSearchResults(results) {
  const dropdown = document.getElementById('search-dropdown');
  if (!dropdown) return;

  dropdown.innerHTML = '';

  if (results.length === 0) {
    const li = document.createElement('li');
    li.className = 'search-no-result';
    li.textContent = '查無符合的食物';
    dropdown.appendChild(li);
    dropdown.style.display = 'block';
    return;
  }

  // 超過 50 筆時顯示提示（實際上 Supabase 已限制 50 筆）
  if (results.length >= 50) {
    const hint = document.createElement('li');
    hint.className = 'search-hint';
    hint.textContent = `顯示前 50 筆結果，請縮小搜尋範圍以取得更精確的結果`;
    dropdown.appendChild(hint);
  }

  const MICRO_KEYS = ['sodium','potassium','calcium','iron','zinc','phosphorus','vitaminA','vitaminC'];

  function scoreFoodCompleteness(food) {
    const id = String(food.id || '');
    const isTFDA = /^[A-R]\d/.test(id);
    const isCsv = id.startsWith('csv_');
    const isNF = id.startsWith('NF');
    const nonZeroMicros = MICRO_KEYS.reduce((acc, k) => acc + (food.per100g[k] > 0 ? 1 : 0), 0);
    const nonNullMicros = MICRO_KEYS.reduce((acc, k) => acc + (food.per100g[k] !== null && food.per100g[k] !== undefined ? 1 : 0), 0);
    return { isTFDA, isCsv, isNF, nonZeroMicros, nonNullMicros };
  }

  // 智慧排序與去重：優先把衛福部 TFDA 完整檢驗資料（含礦物質／維生素／胺基酸）排在最前面
  const byName = new Map();
  results.forEach(food => {
    const meta = scoreFoodCompleteness(food);
    food._meta = meta;
    const prev = byName.get(food.name);
    if (!prev) {
      byName.set(food.name, food);
    } else {
      const rank = (m) => (m.isTFDA ? 1000 : (m.isNF ? 100 : 0)) + m.nonZeroMicros * 10 + m.nonNullMicros;
      if (rank(meta) > rank(prev._meta)) byName.set(food.name, food);
    }
  });

  const sorted = Array.from(byName.values()).sort((a, b) => {
    const rank = (m) => (m.isTFDA ? 1000 : (m.isNF ? 100 : 0)) + m.nonZeroMicros * 10 + m.nonNullMicros;
    return rank(b._meta) - rank(a._meta);
  });

  const currentKeyword = (document.getElementById('search-input')?.value || '').trim();

  sorted.forEach(food => {
    const li = document.createElement('li');
    li.className = 'search-result-item';
    li.dataset.foodId = food.id;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'food-name';
    // 若使用者以俗名（例如「高麗菜」）搜到學名（例如「甘藍平均值」），括號顯示俗名更直覺
    const matchedByAlias = currentKeyword && !food.name.includes(currentKeyword) && food.alias && food.alias.includes(currentKeyword);
    nameSpan.textContent = matchedByAlias ? `${food.name}（${currentKeyword}）` : food.name;

    const categorySpan = document.createElement('span');
    categorySpan.className = 'food-category';
    categorySpan.textContent = food._meta.isTFDA
      ? (food.category || 'TFDA 完整')
      : `${food.category || '一般'} · 簡易資料`;

    li.appendChild(nameSpan);
    li.appendChild(categorySpan);

    // 點選後加入食物清單
    li.addEventListener('click', () => {
      addFood(food);
      // 清空搜尋框並隱藏下拉
      const input = document.getElementById('search-input');
      if (input) input.value = '';
      dropdown.style.display = 'none';
      dropdown.innerHTML = '';
    });

    dropdown.appendChild(li);
  });

  dropdown.style.display = 'block';
}

/**
 * 綁定搜尋輸入框事件（含 300ms 防抖）
 */
function bindSearchEvents() {
  const input = document.getElementById('search-input');
  const dropdown = document.getElementById('search-dropdown');
  if (!input) return;

  input.addEventListener('input', () => {
    clearTimeout(searchDebounceTimer);
    const keyword = input.value.trim();

    if (keyword.length === 0) {
      if (dropdown) {
        dropdown.style.display = 'none';
        dropdown.innerHTML = '';
      }
      return;
    }

    searchDebounceTimer = setTimeout(async () => {
      try {
        const rawResults = await searchFoods(keyword);
        const results = rawResults.map(toFoodItem);
        lastSearchResults = results;
        renderSearchResults(results);
      } catch (err) {
        console.error('[search] 搜尋失敗：', err.message);
        // 搜尋失敗時顯示錯誤提示，保留上一次結果
        if (dropdown) {
          const errLi = document.createElement('li');
          errLi.className = 'search-error';
          errLi.textContent = `搜尋失敗：${err.message}`;
          dropdown.innerHTML = '';
          dropdown.appendChild(errLi);
          dropdown.style.display = 'block';
        }
      }
    }, 300);
  });

  // 點擊頁面其他區域時隱藏下拉
  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && dropdown && !dropdown.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });
}
