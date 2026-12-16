/* ============================================================
   Kidson 營養師 — 保健品防護與規劃員引擎
   功能：
   1. 處方藥 × 保健品（整合 Dr. Nutri 嚴選系列 + 常見他牌）交互作用檢查
   2. 台灣 TFDA 法定限量 & 國健署 DRIs UL 上限重疊自動加總
   3. 避開互撞之「早／中／晚／睡前」不打架吃法時間表自動排程
   ============================================================ */
(function () {
  const SHOP_URL = 'https://drnutrii.1shop.tw/HUG';

  // 一、常見慢性病處方藥
  const MEDICATIONS = [
    { id: 'warfarin', name: '抗凝血劑（Warfarin 可邁丁）', cat: '心血管', slot: 'dinner', slotNote: '依醫囑固定時間服用', short: 'Warfarin' },
    { id: 'antiplatelet', name: '抗血小板藥（阿斯匹靈 / 保栓通）', cat: '心血管', slot: 'breakfast', slotNote: '隨餐或飯後減少腸胃刺激', short: '抗血小板藥' },
    { id: 'statin', name: '降血脂藥（Statin 類，如立普妥 / 冠脂妥）', cat: '心血管', slot: 'bedtime', slotNote: '多數 Statin 建議晚上或睡前服用', short: 'Statin 降血脂' },
    { id: 'thyroid', name: '甲狀腺素（Levothyroxine / 昂特欣）', cat: '內分泌', slot: 'wake', slotNote: '起床空腹單獨配開水，間隔 30–60 分鐘再進食', short: '甲狀腺藥' },
    { id: 'ppi', name: '胃藥／PPI（耐適恩 / 百抑潰 / 泰克胃通）', cat: '腸胃', slot: 'wake', slotNote: '早餐前 30–60 分鐘空腹服用效果最佳', short: 'PPI 胃藥' },
    { id: 'diabetes', name: '降血糖藥（Metformin / 排糖藥 / 胰島素）', cat: '代謝', slot: 'breakfast', slotNote: '依醫囑隨餐或餐後服用', short: '降血糖藥' },
    { id: 'bp', name: '降血壓藥（脈優 / 可悅您等）', cat: '心血管', slot: 'breakfast', slotNote: '多為早上固定時間服用', short: '降血壓藥' },
    { id: 'antibiotic', name: '抗生素（四環黴素 / 氟喹諾酮類）', cat: '短期治療', slot: 'lunch', slotNote: '與礦物質及益生菌至少間隔 2 小時', short: '抗生素' },
    { id: 'bisphosphonate', name: '骨鬆雙磷酸鹽藥（福善美等）', cat: '骨骼', slot: 'wake', slotNote: '晨起空腹配大量白開水，30 分鐘內勿躺平或吃礦物質', short: '骨鬆雙磷酸鹽' }
  ];

  // 二、特殊生理族群／情境
  const CONDITIONS = [
    { id: 'pregnant', name: '懷孕或哺乳中' },
    { id: 'child15', name: '15 歲以下孩童／青少年' },
    { id: 'ckd', name: '慢性腎臟病（未洗腎）' },
    { id: 'surgery', name: '近期 2 週內預計手術或拔牙' }
  ];

  // 三、台灣 TFDA 每日限量 & 國健署 DRIs 上限（UL）
  const TFDA_LIMITS = {
    omega3:    { name: '魚油 EPA+DHA 總量', limit: 2000, unit: 'mg', source: 'TFDA 食品原料每日上限' },
    coq10:     { name: '輔酵素 Q10',         limit: 30,   unit: 'mg', source: 'TFDA 法定每日食用限量' },
    gsh:       { name: '穀胱甘肽（GSH）',    limit: 250,  unit: 'mg', source: 'TFDA 法定每日食用限量' },
    lutein:    { name: '葉黃素（Lutein）',   limit: 30,   unit: 'mg', source: 'TFDA 膠囊錠狀每日上限' },
    monacolin: { name: '紅麴 Monacolin K',   limit: 15,   unit: 'mg', source: 'TFDA 紅麴規格每日上限' },
    vitD:      { name: '維生素 D',           limit: 2000, unit: 'IU', source: '國健署 DRIs 每日上限 (UL)' },
    calcium:   { name: '鈣（Calcium）',      limit: 2500, unit: 'mg', source: '國健署 DRIs 每日上限 (UL)' },
    iron:      { name: '鐵（Iron）',         limit: 40,   unit: 'mg', source: '國健署 DRIs 每日上限 (UL)' },
    magnesium: { name: '鎂（補充品來源）',   limit: 700,  unit: 'mg', source: '國健署 DRIs 補充品上限 (UL)' },
    zinc:      { name: '鋅（Zinc）',         limit: 35,   unit: 'mg', source: '國健署 DRIs 每日上限 (UL)' },
    vitC:      { name: '維生素 C',           limit: 2000, unit: 'mg', source: '國健署 DRIs 每日上限 (UL)' }
  };

  // 四、保健食品清單（以 Kidson 賣場 Dr. Nutri 芯漾生醫為主 + 常見他牌疊吃檢測）
  const SUPPLEMENTS = [
    // --- Kidson 嚴選系列（Dr. Nutri 芯漾生醫） ---
    {
      id: 'dr_epa', brand: 'kidson', cat: '循環活力',
      name: 'EPA 85% 高濃度魚油',
      sub: '高純度 rTG 魚油 · 循環代謝',
      tags: ['omega3', 'fat_soluble', 'blood_thin'],
      nutrients: { omega3: 1000 },
      prefSlot: 'breakfast',
      slotReason: '脂溶性，隨餐或飯後配油脂吸收最佳；亦有助提振白天專注力'
    },
    {
      id: 'dr_algae', brand: 'kidson', cat: '循環活力',
      name: '高濃度藻油',
      sub: '植物性 DHA · 孕哺與銀髮安心選',
      tags: ['omega3', 'fat_soluble', 'blood_thin_mild'],
      nutrients: { omega3: 400 },
      prefSlot: 'lunch',
      slotReason: '脂溶性，飯後補充吸收佳；素食與孕哺族群友善'
    },
    {
      id: 'dr_coq10', brand: 'kidson', cat: '循環活力',
      name: 'CoQ10 輔酵素',
      sub: '細胞能量工廠 · 單份足量 30mg',
      tags: ['coq10', 'fat_soluble'],
      nutrients: { coq10: 30 },
      prefSlot: 'lunch',
      slotReason: '脂溶性，建議早餐或午餐飯後吃，避免晚上吃過於提神影響入睡'
    },
    {
      id: 'dr_redyeast', brand: 'kidson', cat: '循環活力',
      name: '悠醇紅麴複合膠囊',
      sub: '紅麴 Monacolin K ＋ 納豆複方',
      tags: ['redyeast', 'blood_thin', 'fat_soluble'],
      nutrients: { monacolin: 10 },
      prefSlot: 'dinner',
      slotReason: '人體膽固醇合成在夜間最活躍，晚餐飯後補充效果最好'
    },
    {
      id: 'dr_b', brand: 'kidson', cat: '循環活力',
      name: '綜合 B 群 PREMIUM',
      sub: '9 種維生素 B ＋ 牛磺酸 ＋ 刺五加',
      tags: ['bcomplex', 'energizing'],
      nutrients: {},
      prefSlot: 'breakfast',
      slotReason: '水溶性＋含牛磺酸刺五加，早餐飯後吃提神不擾眠'
    },
    {
      id: 'dr_sleep', brand: 'kidson', cat: '好眠舒壓',
      name: '晚安膠囊',
      sub: '南非醉茄 ＋ GABA ＋ 芝麻素',
      tags: ['sleep', 'ashwagandha'],
      nutrients: {},
      prefSlot: 'bedtime',
      slotReason: '建議睡前 1 小時搭配溫開水食用，幫助入睡與放鬆'
    },
    {
      id: 'dr_mg', brand: 'kidson', cat: '好眠舒壓',
      name: '胺基酸鎂',
      sub: '高吸收螯合鎂 · 放鬆肌肉助眠',
      tags: ['magnesium', 'mineral'],
      nutrients: { magnesium: 150 },
      prefSlot: 'bedtime',
      slotReason: '睡前 1 小時食用可協助神經與肌肉放鬆，提升睡眠品質'
    },
    {
      id: 'dr_ca', brand: 'kidson', cat: '骨骼關鍵',
      name: '海藻鈣複合錠',
      sub: '海藻鈣 ＋ 維生素 D ＋ K2',
      tags: ['calcium', 'vitk', 'mineral'],
      nutrients: { calcium: 400, vitD: 400 },
      prefSlot: 'bedtime',
      slotReason: '夜間血鈣濃度低且具穩定神經作用，睡前吃吸收佳又能避開早午鐵劑與魚油'
    },
    {
      id: 'dr_vitd', brand: 'kidson', cat: '骨骼關鍵',
      name: '非活性高單位維生素 D3',
      sub: '羊毛脂來源 800 IU',
      tags: ['vitd', 'fat_soluble'],
      nutrients: { vitD: 800 },
      prefSlot: 'lunch',
      slotReason: '脂溶性維生素，安排在油脂較豐富的正餐（午餐）飯後吸收率最高'
    },
    {
      id: 'dr_uc2', brand: 'kidson', cat: '骨骼關鍵',
      name: 'UC-II 關鍵二型膠原',
      sub: '非變性二型膠原 ＋ 玻尿酸',
      tags: ['uc2'],
      nutrients: {},
      prefSlot: 'bedtime',
      slotReason: '空腹或睡前食用較不易受胃酸與其他食物干擾'
    },
    {
      id: 'dr_iron', brand: 'kidson', cat: '美麗養護',
      name: '雙效鐵複合膠囊',
      sub: '溫和高吸收鐵 · 紅潤氣色',
      tags: ['iron', 'mineral'],
      nutrients: { iron: 15 },
      prefSlot: 'breakfast',
      slotReason: '配維生素 C 吸收更好；務必與鈣、茶、咖啡至少間隔 2 小時'
    },
    {
      id: 'dr_lutein', brand: 'kidson', cat: '美麗養護',
      name: '黃金比例葉黃素',
      sub: '葉黃素 5:1 玉米黃素 ＋ 蝦紅素',
      tags: ['lutein', 'fat_soluble'],
      nutrients: { lutein: 15 },
      prefSlot: 'breakfast',
      slotReason: '脂溶性類胡蘿蔔素，白天飯後搭配餐中油脂吸收最佳'
    },
    {
      id: 'dr_vitc', brand: 'kidson', cat: '美麗養護',
      name: 'PureWay C 750',
      sub: '長效型維生素 C 750 mg',
      tags: ['vitc'],
      nutrients: { vitC: 750 },
      prefSlot: 'breakfast',
      slotReason: '餐後補充減少胃部刺激，與雙效鐵同吃可加乘鐵質吸收'
    },
    {
      id: 'dr_gsh', brand: 'kidson', cat: '美麗養護',
      name: '穀胱甘肽複合膠囊',
      sub: '98% 圓酵母 GSH 250 mg',
      tags: ['gsh'],
      nutrients: { gsh: 250 },
      prefSlot: 'wake',
      slotReason: '空腹或睡前食用吸收效率最佳（避開熱飲與酒精）'
    },
    {
      id: 'dr_snow', brand: 'kidson', cat: '美麗養護',
      name: '雪淬（賽洛美＋玻尿酸）',
      sub: '由內而外水潤保養',
      tags: ['beauty'],
      nutrients: {},
      prefSlot: 'dinner',
      slotReason: '隨餐或飯後皆可，搭配足量飲水鎖水更有感'
    },
    {
      id: 'dr_probiotic', brand: 'kidson', cat: '消化纖體',
      name: '機能益生菌',
      sub: '五大益生菌 ＋ 三大益生質',
      tags: ['probiotic'],
      nutrients: {},
      prefSlot: 'wake',
      slotReason: '空腹或餐前配常溫開水食用，有助菌株順利通過胃酸定殖'
    },
    {
      id: 'dr_enzyme', brand: 'kidson', cat: '消化纖體',
      name: '綜合酵素',
      sub: '80 種植物發酵酵素 · 幫助消化',
      tags: ['enzyme'],
      nutrients: {},
      prefSlot: 'lunch',
      slotReason: '正餐（尤其是大餐或外食）飯後立即食用，協助分解澱粉蛋白質'
    },
    {
      id: 'dr_fiber', brand: 'kidson', cat: '消化纖體',
      name: '飽足感 Fiber',
      sub: '4 大植物膳食纖維 · 順暢排便',
      tags: ['fiber'],
      nutrients: {},
      prefSlot: 'pre_lunch',
      slotReason: '午餐前 30 分鐘配 300 ml 以上開水喝，增加飽足並與他品錯開'
    },
    {
      id: 'dr_doublefiber', brand: 'kidson', cat: '消化纖體',
      name: '飽飽雙纖',
      sub: '魔芋纖維 ＋ 白腎豆 ＋ 藤黃果',
      tags: ['fiber', 'garcinia', 'carb_blocker'],
      nutrients: {},
      prefSlot: 'pre_dinner',
      slotReason: '澱粉量較多的一餐前 30 分鐘配水吃；切勿與脂溶性保健品同吞'
    },
    {
      id: 'dr_fucoidan', brand: 'kidson', cat: '循環活力',
      name: '褐藻醣膠',
      sub: '海藻多醣體 · 調整體質',
      tags: ['iodine', 'blood_thin_mild'],
      nutrients: {},
      prefSlot: 'lunch',
      slotReason: '餐前或餐後皆可，依體質調整'
    },

    // --- 常見他牌／家中現有品（用於檢查重複疊吃超標） ---
    {
      id: 'ext_multi', brand: 'other', cat: '常見他牌',
      name: '綜合維他命（他牌）',
      sub: '含維生素 D 400IU、鈣、鐵、鎂、鋅、葉黃素',
      tags: ['iron', 'calcium', 'magnesium', 'zinc', 'vitd', 'lutein', 'bcomplex', 'mineral', 'energizing'],
      nutrients: { vitD: 400, calcium: 200, iron: 14, magnesium: 100, zinc: 15, lutein: 6, vitC: 100 },
      prefSlot: 'breakfast',
      slotReason: '含水溶與脂溶性維生素，安排早餐飯後食用最穩妥'
    },
    {
      id: 'ext_fishoil', brand: 'other', cat: '常見他牌',
      name: '他牌高濃度魚油',
      sub: '約含 EPA+DHA 1,200 mg',
      tags: ['omega3', 'fat_soluble', 'blood_thin'],
      nutrients: { omega3: 1200 },
      prefSlot: 'dinner',
      slotReason: '脂溶性，隨餐吃；若已吃高濃度魚油請留意 EPA+DHA 總量'
    },
    {
      id: 'ext_lutein', brand: 'other', cat: '常見他牌',
      name: '他牌葉黃素',
      sub: '約含葉黃素 20 mg',
      tags: ['lutein', 'fat_soluble'],
      nutrients: { lutein: 20 },
      prefSlot: 'lunch',
      slotReason: '脂溶性，飯後食用吸收佳'
    },
    {
      id: 'ext_coq10', brand: 'other', cat: '常見他牌',
      name: '他牌 CoQ10 輔酵素',
      sub: '約含 CoQ10 30 mg',
      tags: ['coq10', 'fat_soluble'],
      nutrients: { coq10: 30 },
      prefSlot: 'lunch',
      slotReason: '脂溶性，中午前飯後吃'
    },
    {
      id: 'ext_calcium', brand: 'other', cat: '常見他牌',
      name: '他牌鈣片（含 D3）',
      sub: '約含鈣 500 mg ＋ 維生素 D 400 IU',
      tags: ['calcium', 'mineral'],
      nutrients: { calcium: 500, vitD: 400 },
      prefSlot: 'bedtime',
      slotReason: '建議晚餐後或睡前，避免與鐵劑同吃'
    },
    {
      id: 'ext_zinc', brand: 'other', cat: '常見他牌',
      name: '單方鋅／瑪卡複方（他牌）',
      sub: '約含鋅 25 mg',
      tags: ['zinc', 'mineral'],
      nutrients: { zinc: 25 },
      prefSlot: 'lunch',
      slotReason: '餐後吃避免空腹反胃，並與高劑量鈣鐵錯開'
    },
    {
      id: 'ext_ginkgo', brand: 'other', cat: '常見他牌',
      name: '銀杏／他牌納豆紅麴',
      sub: '活血循環成分',
      tags: ['blood_thin', 'redyeast'],
      nutrients: { monacolin: 10 },
      prefSlot: 'dinner',
      slotReason: '晚餐飯後食用；有服用抗凝血或降血脂藥者須特別留意'
    }
  ];

  const MED_MAP = Object.fromEntries(MEDICATIONS.map(m => [m.id, m]));
  const SUP_MAP = Object.fromEntries(SUPPLEMENTS.map(s => [s.id, s]));

  const SLOTS = [
    { id: 'wake',       icon: 'fa-sun',        time: '起床空腹',      sub: '餐前 30–60 分鐘配白開水' },
    { id: 'breakfast',  icon: 'fa-mug-saucer', time: '早餐飯後',      sub: '提神、水溶性與白天吸收佳' },
    { id: 'pre_lunch',  icon: 'fa-clock',      time: '午餐前 30 分鐘', sub: '高纖配足量 300ml 開水' },
    { id: 'lunch',      icon: 'fa-utensils',   time: '午餐飯後',      sub: '油脂較豐盛，脂溶性首選' },
    { id: 'pre_dinner', icon: 'fa-clock',      time: '晚餐前 30 分鐘', sub: '控澱粉／膳食纖維錯開吃' },
    { id: 'dinner',     icon: 'fa-moon',       time: '晚餐飯後',      sub: '夜間代謝與美容養護' },
    { id: 'bedtime',    icon: 'fa-bed',        time: '睡前 1 小時',    sub: '放鬆助眠、礦物質與空腹保養' }
  ];

  function analyze({ medIds, condIds, supIds }) {
    const meds = medIds.map(id => MED_MAP[id]).filter(Boolean);
    const sups = supIds.map(id => SUP_MAP[id]).filter(Boolean);
    const hasMed = (id) => medIds.includes(id);
    const hasCond = (id) => condIds.includes(id);
    const supsWithTag = (tag) => sups.filter(s => s.tags.includes(tag));

    const redAlerts = [];    // 絕對禁忌／建議暫停先問醫師
    const yellowAlerts = []; // 需間隔時間或監測
    const blockedSupIds = new Set(); // 列入紅燈暫停，不排入時間表

    const addRed = (title, pair, desc, blockIds = []) => {
      redAlerts.push({ title, pair, desc });
      blockIds.forEach(id => blockedSupIds.add(id));
    };
    const addYellow = (title, pair, desc) => {
      yellowAlerts.push({ title, pair, desc });
    };

    // ==================== 1. 處方藥 × 保健品交互作用 ====================
    if (hasMed('warfarin')) {
      const q10s = supsWithTag('coq10');
      if (q10s.length) {
        addRed('抗凝血藥 Warfarin × CoQ10（TFDA 法定禁忌）',
          `Warfarin ＋ ${q10s.map(s => s.name).join('、')}`,
          'CoQ10 化學結構近似維生素 K，會拮抗 Warfarin 抗凝血藥效、增加血栓風險。TFDA 規定服用 Warfarin 患者不宜食用 CoQ10。',
          q10s.map(s => s.id));
      }
      const bloodThins = supsWithTag('blood_thin');
      if (bloodThins.length) {
        addRed('抗凝血藥 Warfarin × 活血／高濃度魚油／紅麴納豆',
          `Warfarin ＋ ${bloodThins.map(s => s.name).join('、')}`,
          '高濃度魚油、納豆紅麴與銀杏具抗血小板或溶血栓作用，與 Warfarin 併用會顯著增加瘀青與內出血風險，請先與心臟科醫師確認再決定是否使用。',
          bloodThins.map(s => s.id));
      }
      const vitks = supsWithTag('vitk');
      if (vitks.length) {
        addRed('抗凝血藥 Warfarin × 含維生素 K2 鈣片',
          `Warfarin ＋ ${vitks.map(s => s.name).join('、')}`,
          '海藻鈣複合錠含有納豆發酵維生素 K2，可能干擾 Warfarin 凝血數值（INR）穩定度，建議改選不含 K2 之單純鈣源或由醫師評估。',
          vitks.map(s => s.id));
      }
    }

    if (hasMed('statin')) {
      const rys = supsWithTag('redyeast');
      if (rys.length) {
        addRed('降血脂藥 Statin × 紅麴（機轉重疊禁忌）',
          `Statin 降血脂藥 ＋ ${rys.map(s => s.name).join('、')}`,
          '紅麴有效成分 Monacolin K 與 Statin 類藥物結構相同，併用等同「重複吃雙倍降血脂藥」，大幅增加肌肉痠痛、橫紋肌溶解與肝功能異常風險！',
          rys.map(s => s.id));
      }
    }

    if (hasMed('antiplatelet')) {
      const bts = supsWithTag('blood_thin');
      if (bts.length) {
        addYellow('抗血小板藥 × 魚油／紅麴納豆／銀杏（留意出血徵兆）',
          `阿斯匹靈／保栓通 ＋ ${bts.map(s => s.name).join('、')}`,
          '併用可能輕微增加出血傾向；一般日常劑量魚油（≤ 2g）多數人可安全使用，但若出現不明瘀青、牙齦流血或黑便請暫停並告知醫師。');
      }
    }

    if (hasMed('thyroid')) {
      const mins = supsWithTag('mineral');
      const fibs = supsWithTag('fiber');
      const iodines = supsWithTag('iodine');
      if (mins.length || fibs.length) {
        addYellow('甲狀腺素 × 礦物質（鈣／鐵／鎂／鋅）／高纖（必須間隔 4 小時！）',
          `甲狀腺藥 ＋ ${[...mins, ...fibs].map(s => s.name).join('、')}`,
          '鈣、鐵、鎂、鋅與高膳食纖維會在腸道與甲狀腺藥結合，導致藥效大幅下降。已自動將甲狀腺藥排在「起床空腹」，礦物質與纖維移至中／晚／睡前！');
      }
      if (iodines.length) {
        addRed('甲狀腺用藥 × 褐藻醣膠（含天然碘）',
          `甲狀腺藥 ＋ ${iodines.map(s => s.name).join('、')}`,
          '褐藻來源保健品可能含微量天然碘，甲狀腺功能異常或服藥患者食用前務必先與內分泌科醫師確認。',
          iodines.map(s => s.id));
      }
    }

    if (hasMed('ppi')) {
      const mins = supsWithTag('mineral');
      if (mins.length) {
        addYellow('PPI 胃藥 × 鈣／鐵／鎂（錯開服用、選高吸收劑型）',
          `PPI 胃藥 ＋ ${mins.map(s => s.name).join('、')}`,
          'PPI 抑制胃酸會降低傳統碳酸鈣與一般鐵劑吸收；建議 PPI 排「早餐前空腹」，並優先選擇海藻鈣、胺基酸鎂與雙效鐵等吸收率較高的劑型錯開補充。');
      }
    }

    if (hasMed('antibiotic')) {
      const mins = supsWithTag('mineral');
      const probs = supsWithTag('probiotic');
      if (mins.length) {
        addYellow('抗生素 × 鈣／鐵／鎂／鋅（必須間隔 2–4 小時）',
          `抗生素 ＋ ${mins.map(s => s.name).join('、')}`,
          '金屬離子會與四環黴素／氟喹諾酮類抗生素產生螯合，使抗生素失效。請務必與礦物質間隔至少 2–4 小時！');
      }
      if (probs.length) {
        addYellow('抗生素 × 機能益生菌（需間隔 2 小時以上）',
          `抗生素 ＋ ${probs.map(s => s.name).join('、')}`,
          '抗生素會同時殺死益生菌；建議兩者至少間隔 2 小時，仍有助於減少抗生素引起的腹瀉。');
      }
    }

    if (hasMed('bisphosphonate')) {
      const mins = supsWithTag('mineral');
      if (mins.length) {
        addYellow('骨鬆雙磷酸鹽藥 × 鈣／鎂／鐵（至少間隔 2 小時）',
          `骨鬆藥 ＋ ${mins.map(s => s.name).join('、')}`,
          '骨鬆藥須晨起單獨配白開水空腹吃，若與海藻鈣或礦物質同吞會讓吸收率趨近於零；已自動將海藻鈣排在睡前。');
      }
    }

    if (hasMed('diabetes')) {
      const cbs = supsWithTag('carb_blocker');
      if (cbs.length) {
        addYellow('降血糖藥 × 飽飽雙纖（留意血糖監測）',
          `降血糖藥 ＋ ${cbs.map(s => s.name).join('、')}`,
          '白腎豆與高纖會減緩餐後澱粉吸收，若同時使用胰島素或促胰島素分泌劑，請多留意餐後血糖數值、避免低血糖。');
      }
    }

    if (hasMed('bp')) {
      const cals = supsWithTag('calcium');
      const mgs = supsWithTag('magnesium');
      if (cals.length || mgs.length) {
        addYellow('降血壓藥 × 鈣／鎂（建議錯開 2 小時）',
          `降血壓藥 ＋ ${[...cals, ...mgs].map(s => s.name).join('、')}`,
          '高劑量礦物質可能輕微影響部分鈣離子阻斷劑吸收，降血壓藥通常早上吃，已自動將海藻鈣與胺基酸鎂排於睡前完美錯開。');
      }
    }

    // ==================== 2. 特殊生理族群警示 ====================
    if (hasCond('pregnant')) {
      const pregBanTags = [
        { tag: 'coq10', reason: 'TFDA 規定孕婦與哺乳婦女不宜食用 CoQ10。' },
        { tag: 'gsh', reason: 'TFDA 規定孕婦與哺乳婦女應避免食用穀胱甘肽（GSH）。' },
        { tag: 'redyeast', reason: '紅麴 Monacolin K 不適合孕婦與哺乳婦女食用。' },
        { tag: 'ashwagandha', reason: '南非醉茄（晚安膠囊成分）依台灣法規警語，孕婦與哺乳期應避免食用。' },
        { tag: 'garcinia', reason: '藤黃果（飽飽雙纖成分）不建議懷孕與哺乳期間減重使用。' }
      ];
      pregBanTags.forEach(rule => {
        const hits = supsWithTag(rule.tag);
        if (hits.length) {
          addRed(`孕哺期禁忌：${hits.map(s => s.name).join('、')}`,
            `懷孕／哺乳期 ＋ ${hits.map(s => s.name).join('、')}`,
            rule.reason,
            hits.map(s => s.id));
        }
      });
    }

    if (hasCond('child15')) {
      const q10s = supsWithTag('coq10');
      if (q10s.length) {
        addRed('15 歲以下不宜食用 CoQ10',
          `15 歲以下 ＋ ${q10s.map(s => s.name).join('、')}`,
          'TFDA 法定警語：15 歲以下小孩不宜食用輔酵素 Q10。',
          q10s.map(s => s.id));
      }
      const gshs = supsWithTag('gsh');
      if (gshs.length) {
        addYellow('孩童／青少年食用穀胱甘肽提醒',
          `15 歲以下 ＋ ${gshs.map(s => s.name).join('、')}`,
          '嬰幼兒應避免食用穀胱甘肽，青少年亦無常規補充必要。');
      }
    }

    if (hasCond('surgery')) {
      const bts = [...supsWithTag('blood_thin'), ...supsWithTag('blood_thin_mild')];
      if (bts.length) {
        addRed('手術／拔牙前 1–2 週建議暫停活血成分',
          `近期手術 ＋ ${bts.map(s => s.name).join('、')}`,
          '魚油、藻油、紅麴納豆與銀杏可能延長凝血時間，建議手術或拔牙前 7–14 天主動暫停並告知主治醫師。',
          bts.map(s => s.id));
      }
    }

    if (hasCond('ckd')) {
      const ckdRisk = [...supsWithTag('magnesium'), ...supsWithTag('vitc'), ...supsWithTag('iodine')];
      if (ckdRisk.length) {
        addYellow('慢性腎臟病（未洗腎）補充品提醒',
          `慢性腎臟病 ＋ ${ckdRisk.map(s => s.name).join('、')}`,
          '腎功能衰退會影響鎂與高劑量維生素 C（易代謝為草酸）排除；未洗腎腎友補充礦物質與高劑量維生素 C 前務必先由腎臟科醫師與營養師評估。');
      }
    }

    // ==================== 3. 保健品彼此「不打架」檢查 ====================
    const irons = supsWithTag('iron');
    const cals = supsWithTag('calcium');
    const omegas = supsWithTag('omega3');
    const fibers = supsWithTag('fiber');
    const fatSols = supsWithTag('fat_soluble');

    if (irons.length && cals.length) {
      addYellow('鐵與鈣會競爭吸收（時間表已自動錯開）',
        `${irons.map(s => s.name).join('、')} ⇄ ${cals.map(s => s.name).join('、')}`,
        '高劑量鈣與鐵在腸道共用吸收通道，同時間吃吸收率會互打折扣！下方時間表已為您將鐵排在早上、海藻鈣排在睡前。');
    }

    if (cals.length && omegas.length) {
      addYellow('高劑量鈣 × 魚油／藻油建議錯開',
        `${cals.map(s => s.name).join('、')} ⇄ ${omegas.map(s => s.name).join('、')}`,
        '鈣離子與魚油脂肪酸同服易在腸道形成皂化沉澱，降低吸收並可能引起腸胃不適；已自動錯開於不同時段。');
    }

    if (fibers.length && (fatSols.length || supsWithTag('mineral').length)) {
      addYellow('高膳食纖維會吸附油脂與礦物質（已排在餐前錯開）',
        `${fibers.map(s => s.name).join('、')} ⇄ 脂溶性／礦物質保健品`,
        '飽足感 Fiber 與飽飽雙纖富含水溶性纖維，若與魚油、葉黃素、維生素 D、鐵或鈣同時吞，可能把營養素一起包覆排出；建議餐前 30 分鐘吃纖維，脂溶性與礦物質改在別餐或間隔 2 小時後補充。');
    }

    // ==================== 4. 台灣 TFDA / DRIs 上限重疊加總 ====================
    const totals = {};
    const contributors = {};
    sups.forEach(s => {
      if (!s.nutrients) return;
      Object.entries(s.nutrients).forEach(([key, val]) => {
        totals[key] = (totals[key] || 0) + val;
        if (!contributors[key]) contributors[key] = [];
        contributors[key].push(`${s.name}（${val}${TFDA_LIMITS[key].unit}）`);
      });
    });

    const limitChecks = Object.entries(totals).map(([key, total]) => {
      const cfg = TFDA_LIMITS[key];
      const pct = Math.round((total / cfg.limit) * 100);
      let status = 'ok';
      if (total > cfg.limit) status = 'over';
      else if (pct >= 85) status = 'near';
      return {
        key,
        name: cfg.name,
        total,
        limit: cfg.limit,
        unit: cfg.unit,
        source: cfg.source,
        pct,
        status,
        contributors: contributors[key]
      };
    }).sort((a, b) => b.pct - a.pct);

    // ==================== 5. 智慧排程「早／中／晚／睡前不打架時間表」 ====================
    const schedule = {};
    SLOTS.forEach(sl => { schedule[sl.id] = []; });

    // 先放處方藥
    meds.forEach(m => {
      schedule[m.slot].push({
        type: 'med',
        name: m.short,
        fullName: m.name,
        note: m.slotNote
      });
    });

    // 再排未列入紅燈禁忌的保健品（動態避開衝突！）
    const activeSups = sups.filter(s => !blockedSupIds.has(s.id));
    activeSups.forEach(s => {
      let slot = s.prefSlot;
      let note = s.slotReason;

      // 規則 A：有吃甲狀腺藥或骨鬆藥（起床空腹）→ 礦物質與纖維絕不排早餐前/早餐，移至午或睡前
      if ((hasMed('thyroid') || hasMed('bisphosphonate')) && (s.tags.includes('mineral') || s.tags.includes('fiber'))) {
        if (slot === 'wake' || slot === 'breakfast') {
          slot = s.tags.includes('iron') ? 'lunch' : 'bedtime';
          note = '已為您錯開晨起處方藥（間隔 4 小時以上），確保藥效與營養吸收兩不誤';
        }
      }

      // 規則 B：有吃抗生素（排午餐）→ 礦物質與益生菌避開午餐
      if (hasMed('antibiotic') && (s.tags.includes('mineral') || s.tags.includes('probiotic'))) {
        if (slot === 'lunch') {
          slot = s.tags.includes('probiotic') ? 'wake' : 'bedtime';
          note = '已與午餐抗生素間隔 2–4 小時以上，避免互相抵銷';
        }
      }

      // 規則 C：同時吃雙效鐵 + PureWay C → 放同一餐（早餐或午餐）加乘吸收
      if (s.id === 'dr_vitc' && activeSups.some(x => x.id === 'dr_iron') && (hasMed('thyroid') || hasMed('bisphosphonate'))) {
        slot = 'lunch';
        note = '隨雙效鐵一起於午餐後補充，維生素 C 可顯著提升鐵質吸收率';
      }

      // 規則 D：有吃餐前纖維（pre_lunch）→ 脂溶性魚油／D3／葉黃素若也在 lunch，移到 breakfast 或 dinner
      if (s.tags.includes('fat_soluble') && slot === 'lunch' && activeSups.some(x => x.id === 'dr_fiber')) {
        slot = s.id === 'dr_coq10' ? 'breakfast' : 'dinner';
        note = '已避開午餐前膳食纖維，改於他餐飯後補充以防油脂被纖維吸附';
      }

      // 規則 E：如果同一時段已有海藻鈣（睡前），魚油／藻油絕不放睡前
      if (s.tags.includes('omega3') && slot === 'bedtime') {
        slot = 'breakfast';
      }

      schedule[slot].push({
        type: 'sup',
        brand: s.brand,
        name: s.name,
        note
      });
    });

    // ==================== 6. 針對用藥族群的營養師「聰明補缺」提醒 ====================
    const smartSuggestions = [];
    if (hasMed('statin') && !hasMed('warfarin') && !hasCond('pregnant') && !hasCond('child15') && !supsWithTag('coq10').length) {
      smartSuggestions.push({
        title: '長期服用 Statin 降血脂藥：易消耗體內 CoQ10',
        product: 'CoQ10 輔酵素',
        reason: 'Statin 抑制膽固醇合成路徑時，會同步減少體內輔酵素 Q10 生成，部分人容易感到疲倦或肌肉痠痛。若無使用 Warfarin，可於回診時與醫師討論搭配補充 CoQ10。'
      });
    }
    if (hasMed('diabetes') && !supsWithTag('bcomplex').length) {
      smartSuggestions.push({
        title: '長期服用 Metformin 降血糖藥：易耗損維生素 B12',
        product: '綜合 B 群 PREMIUM',
        reason: '研究顯示長期服用 Metformin 可能降低腸道對維生素 B12 的吸收，適度補充完整 B 群有助維持神經與紅血球健康。'
      });
    }
    if (hasMed('ppi') && !supsWithTag('magnesium').length && !hasCond('ckd')) {
      smartSuggestions.push({
        title: '長期服用 PPI 胃藥：留意鎂、鈣與 B12 缺乏風險',
        product: '胺基酸鎂 / 綜合 B 群 PREMIUM',
        reason: '長期抑酸會影響礦物質與 B12 吸收，建議優先選擇不需高度胃酸解離的「胺基酸螯合鎂」或「海藻鈣」，並與胃藥錯開時段。'
      });
    }

    return {
      meds,
      sups,
      redAlerts,
      yellowAlerts,
      blockedSups: sups.filter(s => blockedSupIds.has(s.id)),
      limitChecks,
      schedule,
      SLOTS,
      smartSuggestions,
      SHOP_URL
    };
  }

  window.SupplementPlanner = {
    MEDICATIONS,
    CONDITIONS,
    SUPPLEMENTS,
    TFDA_LIMITS,
    SLOTS,
    SHOP_URL,
    analyze
  };
})();
