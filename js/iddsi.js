/* ============================================================
   IDDSI 國際吞嚥障礙飲食標準（0–7 級）互動介紹元件
   點擊任何帶有 data-iddsi="..." 的文字或按鈕即可開啟該等級詳細介紹
   ============================================================ */
(function () {
  const LEVELS = [
    {
      id: '0',
      code: 'Level 0',
      zh: '稀薄液體',
      en: 'Thin',
      group: '飲品（Drinks）',
      color: '#64748B',
      bg: '#F8FAFC',
      border: '#CBD5E1',
      textDark: true,
      summary: '流動速度最快、完全沒有稠度，像白開水一樣的液體。',
      features: '不需添加增稠劑，入口後會迅速流向咽喉；對於吞嚥反射較慢者最容易發生嗆咳。',
      examples: '白開水、清茶、黑咖啡、清湯、澄清果汁、一般牛奶、無糖豆漿。',
      test: '【10ml 針筒流動測試】將 10 ml 液體注入標準針筒，放開底部計時 10 秒後，液體完全流光（剩餘 0 ml）。',
      tips: '若喝水或喝清湯經常咳嗽、聲音變濕啞，建議先做 EAT-10 評估，並諮詢語言治療師或營養師是否需要調稠至 Level 1–2。'
    },
    {
      id: '1',
      code: 'Level 1',
      zh: '極微稠／略稠',
      en: 'Slightly Thick',
      group: '飲品（Drinks）',
      color: '#6B7280',
      bg: '#F3F4F6',
      border: '#9CA3AF',
      textDark: false,
      summary: '比白開水略微濃稠一點，流動速度稍慢，常用於嬰幼兒或輕度嗆咳族群。',
      features: '能微微附著在湯匙表面，仍可用一般吸管輕鬆吸吮，入口負擔低。',
      examples: '稀米湯、市售部分營養配方奶、加入極少量增稠劑的開水或茶飲。',
      test: '【10ml 針筒流動測試】計時 10 秒後，針筒內剩餘 1～4 ml。',
      tips: '不同品牌增稠劑用量比例不同，調製時務必靜置至完全穩定再飲用，避免越放越稠。'
    },
    {
      id: '2',
      code: 'Level 2',
      zh: '低度稠',
      en: 'Mildly Thick',
      group: '飲品（Drinks）',
      color: '#DB2777',
      bg: '#FDF2F8',
      border: '#F472B6',
      textDark: false,
      summary: '類似濃湯、花蜜或優酪乳的滑順稠度，可減緩液體流向氣管的速度。',
      features: '用湯匙舀起傾倒時會呈細流緩慢滴落；使用一般吸管需要稍微費力吸吮。',
      examples: '濃郁果昔、優酪乳、米漿、玉米濃湯（無顆粒）、依比例調稠之茶水與果汁。',
      test: '【10ml 針筒流動測試】計時 10 秒後，針筒內剩餘 4～8 ml。',
      tips: '適合喝水容易嗆咳、需要更多吞嚥準備時間的長輩；建議改用開口杯小口慢飲，避免用吸管猛吸。'
    },
    {
      id: '3',
      code: 'Level 3',
      zh: '中度稠／流質食物',
      en: 'Moderately Thick / Liquidised',
      group: '飲品與食物重疊',
      color: '#CA8A04',
      bg: '#FEFCE8',
      border: '#FACC15',
      textDark: false,
      summary: '飲品與食物的過渡等級，完全無顆粒、質地滑順如稠狀濃湯或米糊。',
      features: '可用杯子直接飲用或以湯匙進食，完全不需要咀嚼，且無法在盤子上堆疊塑形。',
      examples: '細緻無顆粒南瓜濃湯、稀釋米糊／十穀糊、蘋果泥汁、中度增稠飲品。',
      test: '【10ml 針筒流動測試】10 秒後剩餘超過 8 ml；【餐叉滴漏測試】食物會以團狀緩慢持續從叉縫滴下，不會大量殘留在叉子上。',
      tips: '若作為主要餐點來源，流質食物含水量高、熱量易不足，建議由營養師協助添加高熱量蛋白質粉或植物油提升營養密度。'
    },
    {
      id: '4',
      code: 'Level 4',
      zh: '高度稠／糊狀食物',
      en: 'Extremely Thick / Pureed',
      group: '飲品與食物重疊',
      color: '#16A34A',
      bg: '#F0FDF4',
      border: '#4ADE80',
      textDark: false,
      summary: '俗稱「糊餐／泥餐」，質地極為細緻均勻、無任何顆粒或水份析出，完全不需咀嚼。',
      features: '必須用湯匙食用，無法用吸管或杯子直接喝；可稍微在盤中堆疊塑形，不黏牙、不結塊。',
      examples: '均質地瓜泥、細緻蒸蛋（無湯水）、市售滑順布丁、打泥過篩的魚肉泥與青菜泥。',
      test: '【湯匙傾斜測試】舀起一匙後將湯匙傾斜，食物能整塊滑落且湯匙上幾乎無殘留；【餐叉壓印測試】輕壓可留叉印且不從叉縫滴落。',
      tips: '糊餐切忌「油水分離」或殘留菜渣筋膜；可利用塑形模具或分開擺盤保留食物原色原味，提升長輩食慾。'
    },
    {
      id: '5',
      code: 'Level 5',
      zh: '細碎及濕軟',
      en: 'Minced & Moist',
      group: '食物（Foods）',
      color: '#EA580C',
      bg: '#FFF7ED',
      border: '#FB923C',
      textDark: false,
      summary: '食材切成極細小且濕潤柔軟的顆粒，靠舌頭就能輕易壓碎，不需用力咬合。',
      features: '成人顆粒大小不超過 4 mm（約一般餐叉縫隙寬度），整體濕潤成團、不會乾散掉屑，也不會有過多清湯流出。',
      examples: '軟爛碎絞肉拌稠醬汁、壓碎嫩豆腐、細碎燉軟瓜類（冬瓜／絲瓜）、軟嫩炒蛋碎、稠粥（無清湯分離）。',
      test: '【餐叉壓碎測試】用叉子輕壓顆粒即可輕易壓扁不回彈；【湯匙傾斜測試】整團可輕鬆滑落且不黏匙。',
      tips: '避免「液固混合」（例如清湯配碎肉、稀飯配清湯），因為液體會比固體先流入咽喉引發嗆咳。'
    },
    {
      id: '6',
      code: 'Level 6',
      zh: '軟質及一口量',
      en: 'Soft & Bite-Sized',
      group: '食物（Foods）',
      color: '#2563EB',
      bg: '#EFF6FF',
      border: '#60A5FA',
      textDark: false,
      summary: '食材烹調至十分軟嫩，並預先切成「一口大小」，適合具基本咀嚼力但牙口較弱者。',
      features: '成人切塊尺寸不超過 1.5 × 1.5 公分（約大拇指指甲大小）；用叉子或湯匙側面即可輕鬆切斷，不需要刀子。',
      examples: '去刺清蒸魚塊、燉煮軟嫩蘿蔔塊、板豆腐切丁、熟透香蕉塊、軟質燉肉丁（無筋膜軟骨）。',
      test: '【餐叉側面壓碎測試】以餐叉側面施壓至大拇指指甲發白（約 150 g 力道），食物能輕易被壓碎斷開且不回彈。',
      tips: '避開有硬皮、粗纖維、帶籽、帶骨或乾硬易碎的食物（如堅果、生菜沙拉、年糕、烤吐司邊）。'
    },
    {
      id: '7EC',
      code: 'Level 7EC',
      zh: '容易咀嚼',
      en: 'Easy to Chew',
      group: '食物（Foods）',
      color: '#334155',
      bg: '#F1F5F9',
      border: '#64748B',
      textDark: false,
      summary: '保留食物原本形狀與大小，但透過烹調讓質地軟嫩好咬，適合牙口退化但無明顯嗆咳風險者。',
      features: '不限制切塊尺寸，但排除堅硬、酥脆、黏牙或需要費力撕咬的食材，能用日常餐具輕鬆切開。',
      examples: '軟飯、燉煮軟嫩雞腿肉、滷豆腐、熟軟蔬菜嫩葉、軟熟水果（木瓜、去皮水蜜桃、香蕉）。',
      test: '【餐叉側面壓碎測試】用叉子側面按壓至指甲泛白時，可順利將食物壓碎且不恢復原狀。',
      tips: '這是銀髮族「日常軟質飲食」最常採用的起點，可透過電鍋多蒸一次、切斷肉類肌纖維或使用天然鳳梨／木瓜酵素軟化肉質。'
    },
    {
      id: '7',
      code: 'Level 7',
      zh: '原型食物／一般飲食',
      en: 'Regular',
      group: '食物（Foods）',
      color: '#111827',
      bg: '#F3F4F6',
      border: '#374151',
      textDark: false,
      summary: '一般日常飲食，對食物硬度、大小與質地無特別限制。',
      features: '可自由攝取各種質地，包含酥脆、有嚼勁、乾爽、黏性或液固混合的餐點。',
      examples: '一般米飯、牛排、堅果、蘋果、餅乾、湯麵、麻糬等所有日常餐點。',
      test: '無特殊質地限制；適合吞嚥與咀嚼功能皆正常者。',
      tips: '即使目前為一般飲食，仍建議細嚼慢嚥、專心進食，並定期觀察是否有吃飯變慢、常清喉嚨或體重減輕的變化。'
    }
  ];

  const LEVEL_MAP = {};
  LEVELS.forEach((l, idx) => { LEVEL_MAP[l.id] = { ...l, idx }; });

  let modalEl = null;
  let currentIdx = 0;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.className = 'iddsi-modal-backdrop';
    modalEl.id = 'iddsi-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-labelledby', 'iddsi-modal-title');
    modalEl.innerHTML = `
      <div class="iddsi-modal-card">
        <div class="iddsi-modal-accent" id="iddsi-m-accent"></div>
        <div class="iddsi-modal-head">
          <div>
            <div class="iddsi-modal-meta">
              <span class="iddsi-modal-code" id="iddsi-m-code"></span>
              <span class="iddsi-modal-group" id="iddsi-m-group"></span>
            </div>
            <h3 class="iddsi-modal-title" id="iddsi-modal-title"></h3>
            <div class="iddsi-modal-en" id="iddsi-m-en"></div>
          </div>
          <button type="button" class="iddsi-modal-close" id="iddsi-m-close" aria-label="關閉視窗">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="iddsi-modal-body">
          <p class="iddsi-modal-summary" id="iddsi-m-summary"></p>
          <dl class="iddsi-modal-dl">
            <div><dt><i class="fas fa-shapes me-1"></i>質地特徵</dt><dd id="iddsi-m-features"></dd></div>
            <div><dt><i class="fas fa-bowl-food me-1"></i>常見範例</dt><dd id="iddsi-m-examples"></dd></div>
            <div><dt><i class="fas fa-vial me-1"></i>簡易測試</dt><dd id="iddsi-m-test"></dd></div>
            <div><dt><i class="fas fa-user-doctor me-1"></i>營養師提醒</dt><dd id="iddsi-m-tips"></dd></div>
          </dl>
        </div>
        <div class="iddsi-modal-foot">
          <button type="button" class="iddsi-nav-btn" id="iddsi-m-prev"><i class="fas fa-chevron-left me-1"></i>上一級</button>
          <span class="iddsi-foot-hint">點擊可依序瀏覽 0–7 級</span>
          <button type="button" class="iddsi-nav-btn" id="iddsi-m-next">下一級<i class="fas fa-chevron-right ms-1"></i></button>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeModal();
    });
    document.getElementById('iddsi-m-close').addEventListener('click', closeModal);
    document.getElementById('iddsi-m-prev').addEventListener('click', () => {
      if (currentIdx > 0) openLevel(LEVELS[currentIdx - 1].id);
    });
    document.getElementById('iddsi-m-next').addEventListener('click', () => {
      if (currentIdx < LEVELS.length - 1) openLevel(LEVELS[currentIdx + 1].id);
    });
    document.addEventListener('keydown', (e) => {
      if (!modalEl.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft' && currentIdx > 0) openLevel(LEVELS[currentIdx - 1].id);
      if (e.key === 'ArrowRight' && currentIdx < LEVELS.length - 1) openLevel(LEVELS[currentIdx + 1].id);
    });

    return modalEl;
  }

  function openLevel(id) {
    const key = String(id).toUpperCase();
    const item = LEVEL_MAP[key] || LEVEL_MAP['4'];
    currentIdx = item.idx;
    ensureModal();

    document.getElementById('iddsi-m-accent').style.background = item.color;
    const codeEl = document.getElementById('iddsi-m-code');
    codeEl.textContent = item.code;
    codeEl.style.background = item.color;
    codeEl.style.color = '#fff';

    document.getElementById('iddsi-m-group').textContent = item.group;
    document.getElementById('iddsi-modal-title').textContent = item.zh;
    document.getElementById('iddsi-m-en').textContent = item.en;
    document.getElementById('iddsi-m-summary').textContent = item.summary;
    document.getElementById('iddsi-m-features').textContent = item.features;
    document.getElementById('iddsi-m-examples').textContent = item.examples;
    document.getElementById('iddsi-m-test').textContent = item.test;
    document.getElementById('iddsi-m-tips').textContent = item.tips;

    const prevBtn = document.getElementById('iddsi-m-prev');
    const nextBtn = document.getElementById('iddsi-m-next');
    prevBtn.disabled = currentIdx === 0;
    nextBtn.disabled = currentIdx === LEVELS.length - 1;
    if (currentIdx > 0) prevBtn.innerHTML = `<i class="fas fa-chevron-left me-1"></i>${LEVELS[currentIdx - 1].code}`;
    if (currentIdx < LEVELS.length - 1) nextBtn.innerHTML = `${LEVELS[currentIdx + 1].code}<i class="fas fa-chevron-right ms-1"></i>`;

    modalEl.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function renderFramework(target) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;

    const drinks = ['0', '1', '2', '3', '4'];
    const foods = ['3', '4', '5', '6', '7EC', '7'];

    const renderBtn = (id) => {
      const l = LEVEL_MAP[id];
      return `
        <button type="button" class="iddsi-level-btn" data-iddsi="${l.id}" style="--iddsi-c:${l.color};--iddsi-bg:${l.bg};">
          <span class="iddsi-lv-badge">${l.id}</span>
          <span class="iddsi-lv-info">
            <strong>${l.zh}</strong>
            <small>${l.en}</small>
          </span>
          <i class="fas fa-circle-info iddsi-lv-ic" aria-hidden="true"></i>
        </button>
      `;
    };

    el.innerHTML = `
      <div class="iddsi-board">
        <div class="iddsi-board-head">
          <div>
            <span class="iddsi-board-eyebrow">Interactive IDDSI Guide</span>
            <h4>IDDSI 國際吞嚥障礙飲食分級（0–7 級）</h4>
          </div>
          <p class="iddsi-board-tip"><i class="fas fa-hand-pointer me-1"></i>點擊任一等級，即可查看質地特徵、食物範例與居家測試法</p>
        </div>
        <div class="iddsi-columns">
          <div class="iddsi-col">
            <div class="iddsi-col-title"><i class="fas fa-glass-water me-2"></i>飲品濃稠度（Level 0–4）</div>
            <div class="iddsi-stack">${drinks.map(renderBtn).join('')}</div>
          </div>
          <div class="iddsi-col">
            <div class="iddsi-col-title"><i class="fas fa-utensils me-2"></i>食物質地（Level 3–7）</div>
            <div class="iddsi-stack">${foods.map(renderBtn).join('')}</div>
          </div>
        </div>
        <div class="iddsi-overlap-note">
          <i class="fas fa-layer-group me-1"></i><strong>Level 3（中度稠／流質）</strong>與 <strong>Level 4（高度稠／糊狀）</strong>為飲品與食物的重疊過渡等級。
        </div>
      </div>
    `;
  }

  // 全域委派點擊監聽
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-iddsi]');
    if (!trigger) return;
    e.preventDefault();
    openLevel(trigger.getAttribute('data-iddsi'));
  });

  // 自動初始化頁面上所有 .iddsi-framework-mount 容器
  function autoMount() {
    document.querySelectorAll('[data-iddsi-board]').forEach(renderFramework);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoMount);
  } else {
    autoMount();
  }

  window.IDDSI = { openLevel, closeModal, renderFramework, LEVELS };
})();
