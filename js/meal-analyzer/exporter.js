/**
 * CSV 匯出模組
 * 負責產生包含完整營養成分（含胺基酸）的 CSV 並觸發瀏覽器下載
 */

// CSV 欄位標題定義（順序固定）
const CSV_HEADERS = [
  '食物名稱', '食品分類', '份量(g)',
  '熱量(kcal)', '蛋白質(g)', '脂肪(g)', '總碳水化合物(g)',
  '膳食纖維(g)', '糖質(g)', '鈉(mg)', '鉀(mg)', '鈣(mg)',
  '鐵(mg)', '鋅(mg)', '磷(mg)', '維生素A(IU)', '維生素C(mg)', '膽固醇(mg)',
  '水解胺基酸總量(mg)', '天門冬胺酸Asp(mg)', '絲胺酸Ser(mg)',
  '麩胺酸Glu(mg)', '脯胺酸Pro(mg)', '甘胺酸Gly(mg)', '丙胺酸Ala(mg)',
  '纈胺酸Val(mg)', '甲硫胺酸Met(mg)', '異白胺酸Ile(mg)', '白胺酸Leu(mg)',
  '酪胺酸Tyr(mg)', '苯丙胺酸Phe(mg)', '離胺酸Lys(mg)', '組胺酸His(mg)',
  '精胺酸Arg(mg)', '色胺酸Trp(mg)'
];

/**
 * 將單一食物清單項目轉換為 CSV 資料列
 * @param {Object} item - FoodListItem { food, servingG }
 * @returns {Array} 對應 CSV_HEADERS 的數值陣列
 */
function foodItemToRow(item) {
  const result = calcNutrition(item.food, item.servingG);
  const aa = result.aminoAcids;

  return [
    item.food.name,
    item.food.category || '',
    item.servingG,
    result.calories,
    result.protein,
    result.fat,
    result.carbs,
    result.fiber,
    result.sugar,
    result.sodium,
    result.potassium,
    result.calcium,
    result.iron,
    result.zinc,
    result.phosphorus,
    result.vitaminA,
    result.vitaminC,
    result.cholesterol,
    aa.total,
    aa.asp,
    aa.ser,
    aa.glu,
    aa.pro,
    aa.gly,
    aa.ala,
    aa.val,
    aa.met,
    aa.ile,
    aa.leu,
    aa.tyr,
    aa.phe,
    aa.lys,
    aa.his,
    aa.arg,
    aa.trp,
  ];
}

/**
 * 將值陣列轉換為 CSV 行字串（處理逗號與引號跳脫）
 * @param {Array} row
 * @returns {string}
 */
function rowToCsvLine(row) {
  return row.map(val => {
    const str = String(val ?? '');
    // 若包含逗號、引號或換行，以雙引號包覆並跳脫內部引號
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }).join(',');
}

/**
 * 產生 CSV 字串並觸發瀏覽器下載
 * @param {Array} foodList - FoodListItem 陣列
 */
function exportCSV(foodList) {
  if (!foodList || foodList.length === 0) {
    showToast('請先加入食物才能匯出');
    return;
  }

  const lines = [
    rowToCsvLine(CSV_HEADERS),
    ...foodList.map(item => rowToCsvLine(foodItemToRow(item)))
  ];

  // 加入 BOM 以確保 Excel 正確顯示中文
  const bom = '\uFEFF';
  const csvContent = bom + lines.join('\r\n');

  // 建立下載連結並觸發點擊
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;

  // 以當前日期時間作為檔名
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 19).replace(/[T:]/g, '-');
  link.download = `nutrition-${dateStr}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  if (window.MealAnalyzerTracker) {
    const totalEl = document.getElementById('total-calories');
    const kcalMatch = totalEl ? totalEl.textContent.match(/[\d.]+/) : null;
    window.MealAnalyzerTracker.trackShare('export_csv', {
      food_count: foodList.length,
      total_kcal: kcalMatch ? Math.round(parseFloat(kcalMatch[0])) : 0
    });
  }
}

/**
 * 產生適合貼到 FB 私訊 / LINE / 備忘錄的本餐營養文字摘要
 * @param {Array} foodList - FoodListItem 陣列
 * @returns {string}
 */
function buildMealSummaryText(foodList) {
  if (!foodList || foodList.length === 0) return '';
  const total = calcTotal(foodList);
  const cKcal = (total.carbs || 0) * 4;
  const pKcal = (total.protein || 0) * 4;
  const fKcal = (total.fat || 0) * 9;
  const sumK = cKcal + pKcal + fKcal;
  const pctC = sumK > 0 ? Math.round((cKcal / sumK) * 100) : 0;
  const pctP = sumK > 0 ? Math.round((pKcal / sumK) * 100) : 0;
  const pctF = sumK > 0 ? Math.max(0, 100 - pctC - pctP) : 0;

  const itemsLine = foodList
    .map(item => `${item.food.name} ${item.servingG}g`)
    .join('、');

  const lines = [
    '【我的餐點營養分析｜Kidson 營養師】',
    `🍽️ 本餐食材：${itemsLine}`,
    `🔥 總熱量：${total.calories} kcal`,
    `📊 三大營養素：碳水 ${total.carbs}g (${pctC}%)｜蛋白質 ${total.protein}g (${pctP}%)｜脂肪 ${total.fat}g (${pctF}%)`,
    `🥗 膳食纖維：${total.fiber}g｜🧂 鈉：${total.sodium} mg｜🍌 鉀：${total.potassium} mg`,
    '👉 免費餐點分析工具：https://profile.kidsondietitian.com/meal-analysis'
  ];
  return lines.join('\n');
}

/**
 * 產生精簡單行摘要供 Email 名單附帶紀錄（上限 300 字）
 * @param {Array} foodList
 * @returns {string}
 */
function buildCompactLeadMealSummary(foodList) {
  if (!foodList || foodList.length === 0) return '';
  const total = calcTotal(foodList);
  const items = foodList.map(i => `${i.food.name}${i.servingG}g`).join('、');
  return `${total.calories}kcal(P:${total.protein}g/C:${total.carbs}g/F:${total.fat}g/Na:${total.sodium}mg)｜${items}`.slice(0, 300);
}

/**
 * 一鍵複製本餐營養摘要至剪貼簿
 * @param {Array} foodList
 */
async function copyMealSummary(foodList) {
  if (!foodList || foodList.length === 0) {
    showToast('請先加入食物或點選上方套餐範例');
    return;
  }

  const text = buildMealSummaryText(foodList);
  let copied = false;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (_) {
      copied = false;
    }
  }

  if (!copied) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      copied = document.execCommand('copy');
    } catch (_) {
      copied = false;
    }
    document.body.removeChild(ta);
  }

  if (copied) {
    showToast('已複製本餐摘要！可直接貼到 FB 私訊或 LINE 討論');
    const copyBtn = document.getElementById('btn-copy-summary');
    if (copyBtn) {
      const origHtml = copyBtn.innerHTML;
      copyBtn.innerHTML = '<i class="fas fa-check me-1"></i>已複製摘要';
      setTimeout(() => { copyBtn.innerHTML = origHtml; }, 2200);
    }
    if (window.MealAnalyzerTracker) {
      const total = calcTotal(foodList);
      window.MealAnalyzerTracker.trackShare('copy_summary', {
        food_count: foodList.length,
        total_kcal: Math.round(total.calories || 0)
      });
    }
  } else {
    showToast('複製失敗，請改用截圖或匯出 CSV');
  }
}

/**
 * 綁定匯出與複製按鈕事件
 */
function bindExportEvents() {
  const exportBtn = document.getElementById('btn-export-csv');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      exportCSV(AppState.foodList);
    });
  }

  const copyBtn = document.getElementById('btn-copy-summary');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      copyMealSummary(AppState.foodList);
    });
  }
}
