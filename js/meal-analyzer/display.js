/**
 * 營養成分顯示模組
 * 負責分組渲染總計與個別明細，以及切換顯示狀態
 */

// 胺基酸欄位定義（英文 key → 中文標籤）
const AMINO_ACID_LABELS = {
  total: '水解胺基酸總量',
  asp:   '天門冬胺酸 (Asp)',
  ser:   '絲胺酸 (Ser)',
  glu:   '麩胺酸 (Glu)',
  pro:   '脯胺酸 (Pro)',
  gly:   '甘胺酸 (Gly)',
  ala:   '丙胺酸 (Ala)',
  val:   '纈胺酸 (Val)',
  met:   '甲硫胺酸 (Met)',
  ile:   '異白胺酸 (Ile)',
  leu:   '白胺酸 (Leu)',
  tyr:   '酪胺酸 (Tyr)',
  phe:   '苯丙胺酸 (Phe)',
  lys:   '離胺酸 (Lys)',
  his:   '組胺酸 (His)',
  arg:   '精胺酸 (Arg)',
  trp:   '色胺酸 (Trp)',
};

// 一般營養素分組定義
const NUTRIENT_GROUPS = [
  {
    id: 'group-main',
    label: '主要營養素',
    fields: [
      { key: 'protein',  label: '蛋白質',     unit: 'g' },
      { key: 'fat',      label: '脂肪',       unit: 'g' },
      { key: 'carbs',    label: '總碳水化合物', unit: 'g' },
      { key: 'fiber',    label: '膳食纖維',   unit: 'g' },
      { key: 'sugar',    label: '糖質',       unit: 'g' },
    ]
  },
  {
    id: 'group-minerals',
    label: '礦物質',
    fields: [
      { key: 'sodium',     label: '鈉',  unit: 'mg' },
      { key: 'potassium',  label: '鉀',  unit: 'mg' },
      { key: 'calcium',    label: '鈣',  unit: 'mg' },
      { key: 'iron',       label: '鐵',  unit: 'mg' },
      { key: 'zinc',       label: '鋅',  unit: 'mg' },
      { key: 'phosphorus', label: '磷',  unit: 'mg' },
    ]
  },
  {
    id: 'group-vitamins',
    label: '維生素',
    fields: [
      { key: 'vitaminA', label: '維生素 A', unit: 'IU' },
      { key: 'vitaminC', label: '維生素 C', unit: 'mg' },
    ]
  },
  {
    id: 'group-other',
    label: '其他',
    fields: [
      { key: 'cholesterol', label: '膽固醇', unit: 'mg' },
    ]
  }
];

/**
 * 渲染總計與個別明細
 * @param {Object|null} total - NutritionResult 加總結果，null 表示清單為空
 * @param {Array} details - 各食物的 NutritionResult 陣列
 */
function renderDisplay(total, details) {
  const container = document.getElementById('nutrition-display');
  const emptyEl   = document.getElementById('nutrition-empty');
  const exportBtn = document.getElementById('btn-export-csv');
  const copyBtn   = document.getElementById('btn-copy-summary');
  const leadBadge = document.getElementById('lead-meal-badge');

  if (!container) return;

  // 清單為空時顯示空白狀態
  if (!total || AppState.foodList.length === 0) {
    container.style.display = 'none';
    if (emptyEl) emptyEl.style.display = 'block';
    if (exportBtn) exportBtn.disabled = true;
    if (copyBtn) copyBtn.disabled = true;
    if (leadBadge) leadBadge.style.display = 'none';
    return;
  }

  container.style.display = 'block';
  if (emptyEl) emptyEl.style.display = 'none';
  if (exportBtn) exportBtn.disabled = false;
  if (copyBtn) copyBtn.disabled = false;
  if (leadBadge) {
    leadBadge.textContent = `將自動附帶本餐分析（${total.calories} kcal｜蛋白質 ${total.protein}g）`;
    leadBadge.style.display = 'inline-flex';
  }

  // 渲染總熱量（視覺突出）
  const caloriesEl = document.getElementById('total-calories');
  if (caloriesEl) {
    caloriesEl.textContent = `${total.calories} kcal`;
  }

  // 渲染三大營養素摘要條（若頁面存在）
  const macroEl = document.getElementById('meal-macro-summary');
  if (macroEl) {
    const cKcal = (total.carbs || 0) * 4;
    const pKcal = (total.protein || 0) * 4;
    const fKcal = (total.fat || 0) * 9;
    const sumK = cKcal + pKcal + fKcal;
    const pctC = sumK > 0 ? Math.round((cKcal / sumK) * 100) : 0;
    const pctP = sumK > 0 ? Math.round((pKcal / sumK) * 100) : 0;
    const pctF = sumK > 0 ? Math.max(0, 100 - pctC - pctP) : 0;
    macroEl.innerHTML = `
      <div class="ma-macro-bar" aria-hidden="true">
        <div style="width:${pctC}%;background:#C8A96E;"></div>
        <div style="width:${pctP}%;background:#D97B59;"></div>
        <div style="width:${pctF}%;background:#5B8C70;"></div>
      </div>
      <div class="ma-macro-grid">
        <div class="ma-macro-item"><small><i style="background:#C8A96E;"></i>碳水化合物</small><strong>${total.carbs} g<span>(${pctC}%)</span></strong></div>
        <div class="ma-macro-item"><small><i style="background:#D97B59;"></i>蛋白質</small><strong>${total.protein} g<span>(${pctP}%)</span></strong></div>
        <div class="ma-macro-item"><small><i style="background:#5B8C70;"></i>脂肪</small><strong>${total.fat} g<span>(${pctF}%)</span></strong></div>
      </div>
    `;
  }

  // 渲染各分組營養素
  const groupsContainer = document.getElementById('nutrient-groups');
  if (groupsContainer) {
    groupsContainer.innerHTML = '';
    NUTRIENT_GROUPS.forEach(group => {
      groupsContainer.appendChild(renderNutrientGroup(group, total, details));
    });
  }

  // 渲染胺基酸分組
  const aaContainer = document.getElementById('amino-acids-group');
  if (aaContainer) {
    aaContainer.innerHTML = '';
    aaContainer.appendChild(renderAminoAcidsGroup(total.aminoAcids, details));
    // 依狀態決定是否顯示
    aaContainer.style.display = AppState.showAminoAcids ? 'block' : 'none';
  }

  // 渲染個別明細
  renderDetails(details);
}

/**
 * 渲染單一營養素分組
 * @param {Object} group - 分組定義
 * @param {Object} total - 加總結果
 * @param {Array} details - 個別明細陣列
 * @returns {HTMLElement}
 */
function renderNutrientGroup(group, total, details) {
  const section = document.createElement('section');
  section.className = 'nutrient-group';
  section.id = group.id;

  const heading = document.createElement('h3');
  heading.className = 'group-label';
  heading.textContent = group.label;
  section.appendChild(heading);

  const table = document.createElement('table');
  table.className = 'nutrient-table';

  group.fields.forEach(field => {
    const isAllMissing = total.missingFields && total.missingFields.includes(field.key);
    const isPartial = total.partialMissingFields && total.partialMissingFields.includes(field.key);
    const tr = document.createElement('tr');

    const tdLabel = document.createElement('td');
    tdLabel.className = 'nutrient-label';
    tdLabel.textContent = field.label;

    const tdValue = document.createElement('td');
    tdValue.className = 'nutrient-value';
    if (isAllMissing) {
      tdValue.innerHTML = `<span class="missing-data">資料不足</span>`;
    } else if (isPartial) {
      tdValue.innerHTML = `${total[field.key]} ${field.unit} <span class="missing-data">（部分食材未測）</span>`;
    } else {
      tdValue.textContent = `${total[field.key]} ${field.unit}`;
    }

    tr.appendChild(tdLabel);
    tr.appendChild(tdValue);
    table.appendChild(tr);
  });

  section.appendChild(table);
  return section;
}

/**
 * 渲染胺基酸分組
 * @param {Object} aminoAcids - 胺基酸加總結果
 * @param {Array} details - 個別明細陣列
 * @returns {HTMLElement}
 */
function renderAminoAcidsGroup(aminoAcids, details) {
  const section = document.createElement('section');
  section.className = 'nutrient-group amino-acids-section';
  section.setAttribute('aria-label', '胺基酸');

  const heading = document.createElement('h3');
  heading.className = 'group-label';
  heading.textContent = '胺基酸';
  section.appendChild(heading);

  const table = document.createElement('table');
  table.className = 'nutrient-table';

  Object.entries(AMINO_ACID_LABELS).forEach(([key, label]) => {
    const tr = document.createElement('tr');

    const tdLabel = document.createElement('td');
    tdLabel.className = 'nutrient-label';
    tdLabel.textContent = label;

    const tdValue = document.createElement('td');
    tdValue.className = 'nutrient-value';
    const val = aminoAcids[key];
    tdValue.textContent = `${val} mg`;

    tr.appendChild(tdLabel);
    tr.appendChild(tdValue);
    table.appendChild(tr);
  });

  section.appendChild(table);
  return section;
}

/**
 * 渲染個別食物明細
 * @param {Array} details - 各食物的 NutritionResult 陣列
 */
function renderDetails(details) {
  const detailsContainer = document.getElementById('food-details');
  if (!detailsContainer) return;

  detailsContainer.innerHTML = '';
  detailsContainer.style.display = AppState.showDetails ? 'block' : 'none';

  AppState.foodList.forEach((item, idx) => {
    const result = details[idx];
    if (!result) return;

    const div = document.createElement('div');
    div.className = 'food-detail-item';

    const title = document.createElement('h4');
    title.className = 'food-detail-title';
    title.textContent = `${item.food.name}（${item.servingG}g）`;
    div.appendChild(title);

    const table = document.createElement('table');
    table.className = 'nutrient-table detail-table';

    // 顯示主要營養素
    const mainFields = [
      { key: 'calories',  label: '熱量',   unit: 'kcal' },
      { key: 'protein',   label: '蛋白質', unit: 'g' },
      { key: 'fat',       label: '脂肪',   unit: 'g' },
      { key: 'carbs',     label: '碳水化合物', unit: 'g' },
    ];
    mainFields.forEach(field => {
      const tr = document.createElement('tr');
      const tdL = document.createElement('td');
      tdL.textContent = field.label;
      const tdV = document.createElement('td');
      tdV.textContent = `${result[field.key]} ${field.unit}`;
      tr.appendChild(tdL);
      tr.appendChild(tdV);
      table.appendChild(tr);
    });

    div.appendChild(table);
    detailsContainer.appendChild(div);
  });
}

/**
 * 切換個別明細顯示
 * @param {boolean} show
 */
function toggleDetails(show) {
  AppState.showDetails = show;
  const detailsContainer = document.getElementById('food-details');
  if (detailsContainer) {
    detailsContainer.style.display = show ? 'block' : 'none';
  }
}

/**
 * 切換胺基酸分組顯示
 * @param {boolean} show
 */
function toggleAminoAcids(show) {
  AppState.showAminoAcids = show;
  const aaContainer = document.getElementById('amino-acids-group');
  if (aaContainer) {
    aaContainer.style.display = show ? 'block' : 'none';
  }
}

/**
 * 綁定顯示切換事件
 */
function bindDisplayEvents() {
  // 胺基酸切換按鈕
  const aaToggle = document.getElementById('btn-toggle-amino');
  if (aaToggle) {
    aaToggle.addEventListener('click', () => {
      const newState = !AppState.showAminoAcids;
      toggleAminoAcids(newState);
      aaToggle.textContent = newState ? '隱藏胺基酸資料' : '顯示胺基酸資料';
      aaToggle.setAttribute('aria-expanded', String(newState));
    });
  }

  // 個別明細切換開關
  const detailsToggle = document.getElementById('toggle-details');
  if (detailsToggle) {
    detailsToggle.addEventListener('change', () => {
      toggleDetails(detailsToggle.checked);
    });
  }
}
