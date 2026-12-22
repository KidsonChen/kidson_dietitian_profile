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
 * 綁定匯出按鈕事件
 */
function bindExportEvents() {
  const exportBtn = document.getElementById('btn-export-csv');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      exportCSV(AppState.foodList);
    });
  }
}
