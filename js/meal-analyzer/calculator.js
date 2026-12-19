/**
 * 營養成分計算模組
 * 負責依份量計算單一食物的營養成分，以及加總整個食物清單
 */

/**
 * 四捨五入至小數點後一位
 * @param {number} value
 * @returns {number}
 */
function roundOne(value) {
  return Math.round(value * 10) / 10;
}

/**
 * 計算單一食物的營養成分
 * 公式：(servingG / 100) * per100g_value，null 以 0 代入
 * @param {Object} food - FoodItem 物件
 * @param {number} servingG - 份量（公克）
 * @returns {Object} NutritionResult 物件
 */
function calcNutrition(food, servingG) {
  const ratio = servingG / 100;
  const p = food.per100g;
  const aa = p.aminoAcids || {};

  // 記錄資料不足的欄位（原始值為 null）
  const missingFields = [];

  /**
   * 計算單一欄位值，null 以 0 代入並記錄缺失
   * @param {number|null} val - 每 100g 的數值
   * @param {string} fieldName - 欄位名稱（用於記錄缺失）
   * @returns {number}
   */
  function calc(val, fieldName) {
    if (val === null || val === undefined) {
      missingFields.push(fieldName);
      return 0;
    }
    return roundOne(ratio * val);
  }

  return {
    calories:    calc(p.calories,    'calories'),
    protein:     calc(p.protein,     'protein'),
    fat:         calc(p.fat,         'fat'),
    carbs:       calc(p.carbs,       'carbs'),
    fiber:       calc(p.fiber,       'fiber'),
    sugar:       calc(p.sugar,       'sugar'),
    sodium:      calc(p.sodium,      'sodium'),
    potassium:   calc(p.potassium,   'potassium'),
    calcium:     calc(p.calcium,     'calcium'),
    iron:        calc(p.iron,        'iron'),
    zinc:        calc(p.zinc,        'zinc'),
    phosphorus:  calc(p.phosphorus,  'phosphorus'),
    vitaminA:    calc(p.vitaminA,    'vitaminA'),
    vitaminC:    calc(p.vitaminC,    'vitaminC'),
    cholesterol: calc(p.cholesterol, 'cholesterol'),
    aminoAcids: {
      total: calc(aa.total, 'aminoAcids.total'),
      asp:   calc(aa.asp,   'aminoAcids.asp'),
      ser:   calc(aa.ser,   'aminoAcids.ser'),
      glu:   calc(aa.glu,   'aminoAcids.glu'),
      pro:   calc(aa.pro,   'aminoAcids.pro'),
      gly:   calc(aa.gly,   'aminoAcids.gly'),
      ala:   calc(aa.ala,   'aminoAcids.ala'),
      val:   calc(aa.val,   'aminoAcids.val'),
      met:   calc(aa.met,   'aminoAcids.met'),
      ile:   calc(aa.ile,   'aminoAcids.ile'),
      leu:   calc(aa.leu,   'aminoAcids.leu'),
      tyr:   calc(aa.tyr,   'aminoAcids.tyr'),
      phe:   calc(aa.phe,   'aminoAcids.phe'),
      lys:   calc(aa.lys,   'aminoAcids.lys'),
      his:   calc(aa.his,   'aminoAcids.his'),
      arg:   calc(aa.arg,   'aminoAcids.arg'),
      trp:   calc(aa.trp,   'aminoAcids.trp'),
    },
    missingFields
  };
}

/**
 * 加總食物清單中所有食物的營養成分
 * @param {Array} foodList - FoodListItem 陣列 [{ food, servingG }]
 * @returns {Object} NutritionResult 加總結果
 */
function calcTotal(foodList) {
  // 初始化加總物件
  const total = {
    calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugar: 0,
    sodium: 0, potassium: 0, calcium: 0, iron: 0, zinc: 0, phosphorus: 0,
    vitaminA: 0, vitaminC: 0, cholesterol: 0,
    aminoAcids: {
      total: 0, asp: 0, ser: 0, glu: 0, pro: 0, gly: 0, ala: 0,
      val: 0, met: 0, ile: 0, leu: 0, tyr: 0, phe: 0, lys: 0,
      his: 0, arg: 0, trp: 0
    },
    missingFields: []
  };

  const missingCounts = {};
  const totalCount = foodList.length;

  for (const item of foodList) {
    const result = calcNutrition(item.food, item.servingG);

    // 加總一般營養素
    total.calories    += result.calories;
    total.protein     += result.protein;
    total.fat         += result.fat;
    total.carbs       += result.carbs;
    total.fiber       += result.fiber;
    total.sugar       += result.sugar;
    total.sodium      += result.sodium;
    total.potassium   += result.potassium;
    total.calcium     += result.calcium;
    total.iron        += result.iron;
    total.zinc        += result.zinc;
    total.phosphorus  += result.phosphorus;
    total.vitaminA    += result.vitaminA;
    total.vitaminC    += result.vitaminC;
    total.cholesterol += result.cholesterol;

    // 加總胺基酸
    const aa = result.aminoAcids;
    total.aminoAcids.total += aa.total;
    total.aminoAcids.asp   += aa.asp;
    total.aminoAcids.ser   += aa.ser;
    total.aminoAcids.glu   += aa.glu;
    total.aminoAcids.pro   += aa.pro;
    total.aminoAcids.gly   += aa.gly;
    total.aminoAcids.ala   += aa.ala;
    total.aminoAcids.val   += aa.val;
    total.aminoAcids.met   += aa.met;
    total.aminoAcids.ile   += aa.ile;
    total.aminoAcids.leu   += aa.leu;
    total.aminoAcids.tyr   += aa.tyr;
    total.aminoAcids.phe   += aa.phe;
    total.aminoAcids.lys   += aa.lys;
    total.aminoAcids.his   += aa.his;
    total.aminoAcids.arg   += aa.arg;
    total.aminoAcids.trp   += aa.trp;

    // 統計每個欄位缺失的食材數量
    result.missingFields.forEach(f => {
      missingCounts[f] = (missingCounts[f] || 0) + 1;
    });
  }

  // 對加總結果四捨五入至一位小數
  const numFields = ['calories','protein','fat','carbs','fiber','sugar',
    'sodium','potassium','calcium','iron','zinc','phosphorus',
    'vitaminA','vitaminC','cholesterol'];
  for (const f of numFields) {
    total[f] = roundOne(total[f]);
  }
  const aaFields = ['total','asp','ser','glu','pro','gly','ala',
    'val','met','ile','leu','tyr','phe','lys','his','arg','trp'];
  for (const f of aaFields) {
    total.aminoAcids[f] = roundOne(total.aminoAcids[f]);
  }

  // 只有當「全部食材」都缺該欄位時才列為 missingFields；僅部分缺漏則列為 partialMissingFields
  total.missingFields = Object.keys(missingCounts).filter(f => missingCounts[f] >= totalCount);
  total.partialMissingFields = Object.keys(missingCounts).filter(f => missingCounts[f] > 0 && missingCounts[f] < totalCount);
  return total;
}

/**
 * 觸發重新計算並更新顯示
 * 由 foodList.js 與 search.js 呼叫
 */
function updateNutrition() {
  if (AppState.foodList.length === 0) {
    renderDisplay(null, []);
    return;
  }

  const details = AppState.foodList.map(item =>
    calcNutrition(item.food, item.servingG)
  );
  const total = calcTotal(AppState.foodList);
  renderDisplay(total, details);
}
