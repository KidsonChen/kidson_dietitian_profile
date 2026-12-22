/**
 * 食物清單管理模組
 * 負責食物清單的新增、移除、清空與份量驗證
 */

// 份量更新防抖計時器（以 foodId 為 key）
const servingDebounceTimers = {};

/**
 * 視覺份量對照表（單位：公克）
 * 參考衛福部食物代換份量與常見估算標準
 */
const VISUAL_SERVINGS = [
  { label: '自訂（g）',   value: null },
  { label: '一口',        value: 15   },
  { label: '一湯匙',      value: 15   },
  { label: '一掌心',      value: 50   },
  { label: '一個拳頭',    value: 100  },
  { label: '一碗',        value: 200  },
  { label: '一盤',        value: 150  },
  { label: '一份（代換）',value: null, useExchange: true },
];

/**
 * 將食物加入清單
 * @param {Object} food - FoodItem 物件
 */
function addFood(food) {
  // 檢查是否已存在於清單中
  const exists = AppState.foodList.some(item => item.food.id === food.id);
  if (exists) {
    showToast(`「${food.name}」已在清單中`);
    return;
  }

  // 從代換索引取得預設份量，無則預設 100g
  const exchangeItem = findExchangeItem(food.name);
  const defaultServingG = (exchangeItem && exchangeItem.serving_weight_g)
    ? Number(exchangeItem.serving_weight_g)
    : 100;

  AppState.foodList.push({
    food,
    servingG: defaultServingG,
    defaultServingG
  });

  renderFoodList();
  updateNutrition();

  if (window.MealAnalyzerTracker) {
    window.MealAnalyzerTracker.trackStart({ trigger: 'add_food' });
    const totalEl = document.getElementById('total-calories');
    const kcalMatch = totalEl ? totalEl.textContent.match(/[\d.]+/) : null;
    window.MealAnalyzerTracker.trackComplete({
      food_count: AppState.foodList.length,
      food_name: food.name,
      total_kcal: kcalMatch ? Math.round(parseFloat(kcalMatch[0])) : 0
    });
  }
}

/**
 * 從清單移除指定食物
 * @param {string} foodId - 食物 ID
 */
function removeFood(foodId) {
  AppState.foodList = AppState.foodList.filter(item => item.food.id !== foodId);
  renderFoodList();
  updateNutrition();
}

/**
 * 清空整個食物清單
 */
function clearAll() {
  AppState.foodList = [];
  renderFoodList();
  updateNutrition();
  if (window.MealAnalyzerTracker) {
    window.MealAnalyzerTracker.resetStart();
  }
}

/**
 * 更新指定食物的份量（含驗證）
 * @param {string} foodId - 食物 ID
 * @param {string|number} rawValue - 使用者輸入的份量值
 * @param {HTMLInputElement} inputEl - 對應的輸入框元素（用於顯示錯誤與恢復值）
 */
function updateServing(foodId, rawValue, inputEl) {
  const listItem = AppState.foodList.find(item => item.food.id === foodId);
  if (!listItem) return;

  const num = parseFloat(rawValue);

  // 驗證：非數字或 ≤ 0
  if (isNaN(num) || num <= 0) {
    showFieldError(inputEl, '請輸入大於 0 的數字');
    // 恢復前一有效值
    if (inputEl) inputEl.value = listItem.servingG;
    return;
  }

  // 驗證：超過 9999g
  if (num > 9999) {
    showFieldError(inputEl, '份量最大為 9999 公克');
    listItem.servingG = 9999;
    if (inputEl) inputEl.value = 9999;
    updateNutrition();
    return;
  }

  // 清除錯誤狀態
  clearFieldError(inputEl);
  listItem.servingG = num;
  updateNutrition();
}

/**
 * 渲染食物清單至 DOM
 */
function renderFoodList() {
  const listEl = document.getElementById('food-list');
  const emptyEl = document.getElementById('food-list-empty');
  const clearBtn = document.getElementById('btn-clear-all');

  if (!listEl) return;

  listEl.innerHTML = '';

  if (AppState.foodList.length === 0) {
    if (emptyEl) emptyEl.style.display = 'block';
    if (clearBtn) clearBtn.disabled = true;
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (clearBtn) clearBtn.disabled = false;

  AppState.foodList.forEach(item => {
    const li = document.createElement('li');
    li.className = 'food-list-item';
    li.dataset.foodId = item.food.id;

    // 食物名稱與分類
    const infoDiv = document.createElement('div');
    infoDiv.className = 'food-info';

    const nameEl = document.createElement('span');
    nameEl.className = 'food-name';
    nameEl.textContent = item.food.name;

    const catEl = document.createElement('span');
    catEl.className = 'food-category';
    catEl.textContent = item.food.category || '未分類';

    infoDiv.appendChild(nameEl);
    infoDiv.appendChild(catEl);

    // 份量輸入區
    const servingDiv = document.createElement('div');
    servingDiv.className = 'serving-input-group';

    // 視覺份量下拉選單
    const visualSelect = document.createElement('select');
    visualSelect.className = 'serving-visual-select';
    visualSelect.setAttribute('aria-label', `${item.food.name} 視覺份量`);

    const exchangeItem = findExchangeItem(item.food.name);
    console.log(`[exchange] "${item.food.name}" →`, exchangeItem || '無對應');
    const exchangeG = exchangeItem && exchangeItem.serving_weight_g
      ? Number(exchangeItem.serving_weight_g) : null;
    const exchangeDesc = exchangeItem && exchangeItem.serving_description
      ? exchangeItem.serving_description : null;

    VISUAL_SERVINGS.forEach(opt => {
      const option = document.createElement('option');
      if (opt.useExchange) {
        if (!exchangeG) return; // 無代換資料則不顯示此選項
        option.value = exchangeG;
        // 優先顯示代換表的份量描述（如「1/4碗」），否則顯示公克數
        const descLabel = exchangeDesc ? `${exchangeDesc}（${exchangeG}g）` : `${exchangeG}g`;
        option.textContent = `一份 — ${descLabel}`;
      } else if (opt.value === null) {
        option.value = '';
        option.textContent = opt.label;
      } else {
        option.value = opt.value;
        option.textContent = `${opt.label}（約 ${opt.value}g）`;
      }
      visualSelect.appendChild(option);
    });

    const servingInput = document.createElement('input');
    servingInput.type = 'number';
    servingInput.className = 'serving-input';
    servingInput.value = item.servingG;
    servingInput.min = '0.1';
    servingInput.max = '9999';
    servingInput.step = '0.1';
    servingInput.setAttribute('aria-label', `${item.food.name} 份量（公克）`);

    const servingUnit = document.createElement('span');
    servingUnit.className = 'serving-unit';
    servingUnit.textContent = 'g';

    const errorMsg = document.createElement('span');
    errorMsg.className = 'field-error';
    errorMsg.setAttribute('aria-live', 'polite');

    // 視覺份量選單變更 → 更新數字輸入框
    visualSelect.addEventListener('change', () => {
      const val = visualSelect.value;
      if (val === '') return; // 自訂，不動輸入框
      servingInput.value = val;
      clearFieldError(servingInput);
      updateServing(item.food.id, val, servingInput);
    });

    // 份量輸入防抖（200ms）
    servingInput.addEventListener('input', () => {
      // 手動輸入時重設下拉為「自訂」
      visualSelect.value = '';
      clearTimeout(servingDebounceTimers[item.food.id]);
      servingDebounceTimers[item.food.id] = setTimeout(() => {
        updateServing(item.food.id, servingInput.value, servingInput);
      }, 200);
    });

    // 若預設份量來自代換表，預選「一份」選項
    if (exchangeG && item.servingG === exchangeG) {
      visualSelect.value = String(exchangeG);
    }

    servingDiv.appendChild(visualSelect);
    servingDiv.appendChild(servingInput);
    servingDiv.appendChild(servingUnit);
    servingDiv.appendChild(errorMsg);

    // 移除按鈕
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '移除';
    removeBtn.setAttribute('aria-label', `移除 ${item.food.name}`);
    removeBtn.addEventListener('click', () => removeFood(item.food.id));

    li.appendChild(infoDiv);
    li.appendChild(servingDiv);
    li.appendChild(removeBtn);
    listEl.appendChild(li);
  });
}

/**
 * 顯示欄位錯誤訊息
 * @param {HTMLInputElement} inputEl - 輸入框元素
 * @param {string} message - 錯誤訊息
 */
function showFieldError(inputEl, message) {
  if (!inputEl) return;
  inputEl.classList.add('input-error');
  const errorEl = inputEl.parentElement?.querySelector('.field-error');
  if (errorEl) errorEl.textContent = message;
}

/**
 * 清除欄位錯誤狀態
 * @param {HTMLInputElement} inputEl - 輸入框元素
 */
function clearFieldError(inputEl) {
  if (!inputEl) return;
  inputEl.classList.remove('input-error');
  const errorEl = inputEl.parentElement?.querySelector('.field-error');
  if (errorEl) errorEl.textContent = '';
}

/**
 * 顯示短暫提示訊息（Toast）
 * @param {string} message - 提示訊息
 */
function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

/**
 * 綁定食物清單相關事件
 */
function bindFoodListEvents() {
  const clearBtn = document.getElementById('btn-clear-all');
  if (clearBtn) {
    clearBtn.addEventListener('click', clearAll);
  }
}
