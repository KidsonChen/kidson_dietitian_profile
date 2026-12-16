/* ============================================================
   台灣「我的餐盤」TDEE 與六大類份量計算引擎
   公式：Mifflin-St Jeor + 台灣食物代換表（六大類）
   ============================================================ */
(function () {
  const ACTIVITY_LEVELS = [
    { id: '1.2', mult: 1.2, label: '久坐少動', desc: '辦公室為主，幾乎沒有規律運動' },
    { id: '1.375', mult: 1.375, label: '輕度活動', desc: '每週輕度運動 1–3 天或日常多走動' },
    { id: '1.55', mult: 1.55, label: '中度活動', desc: '每週中等強度運動 3–5 天' },
    { id: '1.725', mult: 1.725, label: '高度活動', desc: '每週高強度訓練 6–7 天或勞力工作' },
    { id: '1.9', mult: 1.9, label: '極高活動', desc: '運動員等級或重度體力勞動' }
  ];

  const GOALS = {
    cut_mild: { id: 'cut_mild', delta: -300, label: '溫和減脂', sub: '−300 大卡／天（穩健不餓）', defaultPro: 'cut' },
    cut_std:  { id: 'cut_std',  delta: -500, label: '標準減脂', sub: '−500 大卡／天（約每週 −0.5 kg）', defaultPro: 'cut' },
    maintain: { id: 'maintain', delta: 0,    label: '維持體重', sub: '等於 TDEE（健康維持）', defaultPro: 'general' },
    bulk:     { id: 'bulk',     delta: 300,  label: '增肌成長', sub: '+300 大卡／天（搭配重訓）', defaultPro: 'bulk' }
  };

  const PROTEIN_MODES = {
    general: { id: 'general', factor: 1.0, label: '一般健康成人', range: '1.0 g/kg', desc: '維持基礎代謝與日常組織修復' },
    cut:     { id: 'cut',     factor: 1.4, label: '減脂保肌',     range: '1.4 g/kg', desc: '熱量赤字期間守住肌肉、提升飽足感' },
    bulk:    { id: 'bulk',    factor: 1.7, label: '增肌訓練',     range: '1.7 g/kg', desc: '配合阻力訓練促進肌肉蛋白合成' },
    sugar:   { id: 'sugar',   factor: 1.2, label: '控糖穩血糖',   range: '1.2 g/kg', desc: '減緩餐後血糖波動、避免肌肉流失' },
    senior:  { id: 'senior',  factor: 1.2, label: '銀髮抗肌少',   range: '1.2 g/kg', desc: '依亞洲肌少症建議（未洗腎 CKD 請另諮詢）' }
  };

  const DIET_PLANS = {
    myplate: {
      id: 'myplate',
      name: '我的餐盤（國健署均衡）',
      short: '均衡餐盤',
      carbRatio: 0.50,
      maxOil: 8,
      tagline: '符合國健署六大口訣，外食族最容易長期執行的黃金比例。',
      plateSlices: [
        { label: '全穀雜糧', pct: 25, color: '#C8A96E' },
        { label: '豆魚蛋肉', pct: 25, color: '#D97B59' },
        { label: '蔬菜類',   pct: 30, color: '#2E7D52' },
        { label: '水果＋乳品', pct: 20, color: '#6AA884' }
      ],
      tips: [
        '遵循台灣國健署六口訣：「每天早晚一杯奶、每餐水果拳頭大、菜比水果多一點、飯跟蔬菜一樣多、豆魚蛋肉一掌心、堅果種子一茶匙」。',
        '全穀雜糧至少 1/3 選未精製（糙米、五穀飯、地瓜、燕麥），飽足感更久。',
        '外食自助餐時，直接用「餐盤一半蔬菜、1/4 主食、1/4 蛋白質」目測最省力。'
      ],
      sampleMeals: (p) => [
        { meal: '早餐', text: `鮮奶或無糖優酪乳 ${fmtNum(Math.min(1, p.dairy))} 杯 ＋ 全麥吐司或地瓜（主食約 ${fmtNum(Math.max(1, Math.round(p.grain * 0.25)))} 份）＋ 水煮蛋 1–2 顆` },
        { meal: '午餐（外食）', text: `糙米飯 ${fmtBowls(p.grain * 0.4)} ＋ 滷雞腿去皮／清蒸魚（約 ${fmtPalms(p.meat * 0.45)}）＋ 燙青菜與配菜 ${fmtBowls(p.veg * 0.5, 2)} ＋ 水果 1 拳頭` },
        { meal: '晚餐', text: `雜糧飯或麵 ${fmtBowls(p.grain * 0.35)} ＋ 豆腐／魚／瘦肉（約 ${fmtPalms(p.meat * 0.45)}）＋ 炒時蔬 ${fmtBowls(p.veg * 0.5, 2)} ＋ 無調味堅果 1 湯匙` }
      ]
    },
    '211': {
      id: '211',
      name: '211 餐盤（高纖控醣）',
      short: '211 餐盤',
      carbRatio: 0.36,
      maxOil: 8,
      tagline: '蔬菜佔餐盤 1/2、蛋白質 1/4、全穀澱粉 1/4；吃得飽、血糖穩，減脂人氣首選。',
      plateSlices: [
        { label: '蔬菜類 (2)',   pct: 50, color: '#2E7D52' },
        { label: '蛋白質 (1)',   pct: 25, color: '#D97B59' },
        { label: '全穀澱粉 (1)', pct: 25, color: '#C8A96E' }
      ],
      tips: [
        '進食順序建議「水 → 菜 → 肉 → 飯」，先用大量蔬菜墊胃，餐後血糖上升最平緩。',
        '每餐熟青菜至少 1–1.5 碗（優先選深綠葉菜、菇類、藻類、瓜類），別把玉米、南瓜、馬鈴薯算成青菜（它們屬於全穀雜糧）。',
        '水果控制在餐後 1–1.5 個拳頭，避開果汁與果乾。'
      ],
      sampleMeals: (p) => [
        { meal: '早餐', text: `無糖豆漿或鮮奶 ${fmtNum(Math.min(1, p.dairy))} 杯 ＋ 雙蛋蔬菜蛋餅／烤雞生菜沙拉 ＋ 小條地瓜（主食約 ${fmtNum(Math.max(1, Math.round(p.grain * 0.25)))} 份）` },
        { meal: '午餐（外食）', text: `自助餐半盤青菜（${fmtBowls(p.veg * 0.5, 2)}）＋ 1/4 盤主菜去皮雞／魚（約 ${fmtPalms(p.meat * 0.45)}）＋ 1/4 盤五穀飯（${fmtBowls(p.grain * 0.4)}）` },
        { meal: '晚餐', text: `火鍋清湯或健康餐盒：大量葉菜菇類（${fmtBowls(p.veg * 0.5, 2)}）＋ 嫩豆腐與海鮮／瘦肉（約 ${fmtPalms(p.meat * 0.45)}）＋ 少量主食（${fmtBowls(p.grain * 0.35)}）＋ 芭樂 1 拳頭` }
      ]
    },
    lowcarb: {
      id: 'lowcarb',
      name: '溫和低碳飲食（控糖減脂）',
      short: '溫和低碳',
      carbRatio: 0.25,
      maxOil: 11,
      tagline: '碳水比例約 25%，提高優質蛋白與好油脂，適合血糖偏高、容易餐後想睡或減脂停滯者。',
      plateSlices: [
        { label: '蔬菜類',   pct: 40, color: '#2E7D52' },
        { label: '豆魚蛋肉', pct: 32, color: '#D97B59' },
        { label: '好油脂堅果', pct: 16, color: '#B0894A' },
        { label: '低GI澱粉', pct: 12, color: '#C8A96E' }
      ],
      tips: [
        '「溫和低碳」保留每日至少半碗～1 碗以上的低 GI 全穀雜糧，比極端生酮更安全且不易掉髮或復胖。',
        '碳水額度集中放在「白天或運動前後」，晚餐可減少澱粉、以蔬菜＋蛋白質＋好油為主。',
        '若正在服用降血糖藥物（特別是胰島素或磺醯脲類），執行低碳前請先與醫師及營養師確認劑量，避免低血糖。'
      ],
      sampleMeals: (p) => [
        { meal: '早餐', text: `無糖希臘優格或無糖豆漿 ＋ 兩顆水煮蛋／煎蛋 ＋ 橄欖油淋烤時蔬 ＋ 無調味堅果 1 湯匙` },
        { meal: '午餐（外食）', text: `健康餐盒「飯減半」（${fmtBowls(p.grain * 0.6)}）＋ 雙主菜（烤雞胸＋豆腐或鮭魚，約 ${fmtPalms(p.meat * 0.5)}）＋ 雙份青菜（${fmtBowls(p.veg * 0.5, 2)}）` },
        { meal: '晚餐', text: `清湯涮肉與海鮮（約 ${fmtPalms(p.meat * 0.5)}）＋ 大碗蔬菜菇類（${fmtBowls(p.veg * 0.5, 2)}）＋ 酪梨或苦茶油淋青菜 ＋ 低糖水果（芭樂／小番茄 ${fmtNum(p.fruit)} 拳頭）` }
      ]
    },
    highpro: {
      id: 'highpro',
      name: '高蛋白增肌飲食',
      short: '高蛋白增肌',
      carbRatio: 0.45,
      maxOil: 8,
      tagline: '拉高優質蛋白質與訓練前後碳水補給，搭配阻力訓練有效增加肌肉量、減少脂肪囤積。',
      plateSlices: [
        { label: '全穀碳水', pct: 35, color: '#C8A96E' },
        { label: '優質蛋白', pct: 35, color: '#D97B59' },
        { label: '蔬菜水果', pct: 22, color: '#2E7D52' },
        { label: '好油脂',   pct: 8,  color: '#B0894A' }
      ],
      tips: [
        '蛋白質建議「平均分散在 3–4 餐」（每餐約 25–40 克），比集中在晚餐一次吃光更能刺激肌肉合成。',
        '訓練後 1–2 小時內補充「碳水＋蛋白質」（例如：地瓜＋無糖豆漿／雞胸飯糰），修復效率最好。',
        '優先挑選低脂白肉、魚貝、雞蛋、板豆腐與鮮奶，降低飽和脂肪負擔。'
      ],
      sampleMeals: (p) => [
        { meal: '早餐', text: `鮮奶 ${fmtNum(Math.min(1, p.dairy))} 杯 ＋ 燕麥或全麥吐司（主食約 ${fmtNum(Math.max(2, Math.round(p.grain * 0.25)))} 份）＋ 2 顆蛋＋雞胸肉片` },
        { meal: '午餐', text: `五穀飯 ${fmtBowls(p.grain * 0.4)} ＋ 雙份低脂蛋白（雞胸／鮭魚／板豆腐，約 ${fmtPalms(p.meat * 0.45)}）＋ 青菜 ${fmtBowls(p.veg * 0.5, 2)}` },
        { meal: '訓後／晚餐', text: `飯或地瓜 ${fmtBowls(p.grain * 0.35)} ＋ 瘦牛肉／魚排／蛋（約 ${fmtPalms(p.meat * 0.45)}）＋ 青菜 ${fmtBowls(p.veg * 0.5, 2)} ＋ 香蕉或蘋果 ${fmtNum(Math.min(1, p.fruit))} 拳頭` }
      ]
    },
    med: {
      id: 'med',
      name: '地中海／得舒護心飲食',
      short: '地中海護心',
      carbRatio: 0.43,
      maxOil: 10,
      tagline: '高纖蔬果、全穀豆類、魚貝白肉搭配橄欖油與堅果，專為三高預防、護心與抗發炎設計。',
      plateSlices: [
        { label: '蔬菜水果', pct: 40, color: '#2E7D52' },
        { label: '全穀豆類', pct: 25, color: '#C8A96E' },
        { label: '魚貝白肉', pct: 20, color: '#D97B59' },
        { label: '橄欖油堅果', pct: 15, color: '#B0894A' }
      ],
      tips: [
        '蛋白質來源以「魚類（每週至少 2–3 次富含 Omega-3 的鯖魚、鮭魚、秋刀魚）、黃豆製品、家禽」優先，減少紅肉與加工肉。',
        '烹調油脂改用初榨橄欖油、苦茶油或芥花油，每日搭配 1–2 份原味堅果（核桃、杏仁）。',
        '減少精製糖與過量鹽分，有助降低血壓、三酸甘油酯與 LDL 膽固醇。'
      ],
      sampleMeals: (p) => [
        { meal: '早餐', text: `無糖優格 ${fmtNum(Math.min(1, p.dairy))} 杯 ＋ 燕麥＋原味核桃堅果 ＋ 藍莓或蘋果 1 拳頭 ＋ 水煮蛋 1 顆` },
        { meal: '午餐', text: `十穀飯 ${fmtBowls(p.grain * 0.45)} ＋ 烤鯖魚或清蒸鯛魚（約 ${fmtPalms(p.meat * 0.45)}）＋ 橄欖油炒雙色時蔬 ${fmtBowls(p.veg * 0.5, 2)}` },
        { meal: '晚餐', text: `地瓜或全穀飯 ${fmtBowls(p.grain * 0.35)} ＋ 毛豆板豆腐／去皮雞腿（約 ${fmtPalms(p.meat * 0.45)}）＋ 番茄洋蔥深綠蔬菜 ${fmtBowls(p.veg * 0.5, 2)}` }
      ]
    }
  };

  function roundHalf(x) {
    return Math.round(x * 2) / 2;
  }

  function fmtNum(n) {
    const r = roundHalf(n);
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  }

  function fmtGrainBowls(exchanges) {
    const bowls = Math.round((exchanges / 4) * 4) / 4; // 精準到 1/4 碗（= 1 份）
    if (bowls === 0.5) return '半碗';
    return `${Number.isInteger(bowls) ? bowls : bowls} 碗`;
  }

  function fmtBowls(exchanges, perBowl = 4) {
    const bowls = roundHalf(exchanges / perBowl);
    if (bowls <= 0.5) return '約半碗';
    return `約 ${fmtNum(bowls)} 碗`;
  }

  function fmtPalms(exchanges) {
    const palms = roundHalf(exchanges / 2);
    return `${fmtNum(Math.max(0.5, palms))} 個掌心`;
  }

  // Mifflin-St Jeor + 六大類代換計算
  function calculate({ sex, age, height, weight, activityMult, goalId, proteinId, dietId }) {
    const bmrRaw = sex === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;
    const bmr = Math.round(bmrRaw);
    const tdee = Math.round(bmrRaw * activityMult);

    const bmi = weight / Math.pow(height / 100, 2);
    const ibw = 22 * Math.pow(height / 100, 2);
    // 臨床慣例：若 BMI >= 27 改用調整體重（AjBW）計算蛋白質，避免嚴重高估
    const useAdjustedWeight = bmi >= 27;
    const refWeight = useAdjustedWeight ? (ibw + 0.25 * (weight - ibw)) : weight;

    const goal = GOALS[goalId] || GOALS.maintain;
    const rawTarget = tdee + goal.delta;
    const minSafe = sex === 'male' ? 1500 : 1200;
    const floorWarning = rawTarget < Math.max(bmr, minSafe);
    const targetKcal = Math.max(minSafe, Math.round(rawTarget / 10) * 10);

    const proMode = PROTEIN_MODES[proteinId] || PROTEIN_MODES.general;
    const plan = DIET_PLANS[dietId] || DIET_PLANS.myplate;

    // 1. 乳品、蔬菜、水果基礎配置
    let dairy = (plan.id === 'myplate' || plan.id === 'highpro') && targetKcal >= 1500 ? 1.5 : 1;
    let veg = (plan.id === '211' || plan.id === 'med') ? (targetKcal >= 1450 ? 6 : 5)
            : (plan.id === 'lowcarb' ? 5 : (targetKcal >= 2200 ? 5 : 4));
    let fruit = plan.id === 'lowcarb' ? 1
              : plan.id === '211' ? 1.5
              : (plan.id === 'highpro' && targetKcal >= 2500 ? 3 : 2);

    // 2. 全穀雜糧依飲食法碳水比例
    const carbBase = dairy * 12 + veg * 5 + fruit * 15;
    const desiredCarbG = (targetKcal * plan.carbRatio) / 4;
    let grain = Math.max(2, roundHalf((desiredCarbG - carbBase) / 15));

    // 3. 豆魚蛋肉類依蛋白質係數（g/kg）
    const targetProG = Math.round(refWeight * proMode.factor);
    const proOther = dairy * 8 + veg * 1 + grain * 2;
    let meat = Math.max(3, roundHalf((targetProG - proOther) / 7));

    // 4. 剩餘熱量配給油脂與堅果類（確保安全範圍）
    const calcUsed = () => dairy * 120 + veg * 25 + fruit * 60 + grain * 70 + meat * 65;
    let oil = roundHalf((targetKcal - calcUsed()) / 45);

    // 若油脂不足 3 份，適度微調澱粉或豆魚蛋肉
    while (oil < 3 && grain > 2) {
      grain = roundHalf(grain - 0.5);
      oil = roundHalf((targetKcal - calcUsed()) / 45);
    }
    while (oil < 3 && meat > 3.5) {
      meat = roundHalf(meat - 0.5);
      oil = roundHalf((targetKcal - calcUsed()) / 45);
    }
    if (oil < 3) oil = 3;

    // 若油脂超過該飲食法上限，轉移至全穀或蛋白質避免過油
    while (oil > plan.maxOil) {
      if (plan.id === 'highpro' || plan.id === 'lowcarb') {
        meat = roundHalf(meat + 0.5);
      } else {
        grain = roundHalf(grain + 0.5);
      }
      oil = roundHalf((targetKcal - calcUsed()) / 45);
      if (oil <= plan.maxOil || grain > 22 || meat > 18) break;
    }
    if (oil < 3) oil = 3;

    // 5. 依六大類反算實際精準營養素與熱量（確保表格與總卡路里完全一致）
    const actualC = Math.round(dairy * 12 + veg * 5 + fruit * 15 + grain * 15);
    const actualP = Math.round(dairy * 8 + veg * 1 + grain * 2 + meat * 7);
    const actualF = Math.round(dairy * 4 + meat * 4 + oil * 5);
    const actualKcal = Math.round(dairy * 120 + veg * 25 + fruit * 60 + grain * 70 + meat * 65 + oil * 45);

    const macroKcal = actualC * 4 + actualP * 4 + actualF * 9;
    const pctC = Math.round((actualC * 4 / macroKcal) * 100);
    const pctP = Math.round((actualP * 4 / macroKcal) * 100);
    const pctF = 100 - pctC - pctP;

    const waterMin = Math.round((weight * 30) / 50) * 50;
    const waterMax = Math.round((weight * 35) / 50) * 50;

    return {
      bmr,
      tdee,
      bmi,
      ibw,
      useAdjustedWeight,
      refWeight,
      targetKcal,
      rawTarget: Math.round(rawTarget),
      floorWarning,
      minSafe,
      goal,
      proMode,
      plan,
      portions: { grain, meat, veg, fruit, dairy, oil },
      macros: { c: actualC, p: actualP, f: actualF, pctC, pctP, pctF, kcal: actualKcal },
      water: { min: waterMin, max: waterMax }
    };
  }

  // 取得六大類的台灣視覺化量具卡片資料
  function formatSixGroups(p) {
    const nutPortion = p.oil >= 4 ? 1 : 0.5;
    const cookOil = roundHalf(p.oil - nutPortion);
    return [
      {
        key: 'grain',
        icon: 'fa-bowl-rice',
        color: '#B58D4C',
        bg: '#FBF7EE',
        name: '全穀雜糧類',
        exchanges: `${fmtNum(p.grain)} 份`,
        visual: `約 ${fmtGrainBowls(p.grain)}飯`,
        detail: `1 碗飯＝4 份；可自由代換為糙米飯、地瓜（中型 1 條≈2 份）、燕麥（3 湯匙≈1 份）或全麥吐司（1 片≈1 份）。`
      },
      {
        key: 'meat',
        icon: 'fa-drumstick-bite',
        color: '#C25E44',
        bg: '#FDF4F1',
        name: '豆魚蛋肉類',
        exchanges: `${fmtNum(p.meat)} 份`,
        visual: `約 ${fmtPalms(p.meat)}`,
        detail: `1 個掌心（不含手指）≈2 份；雞蛋 1 顆＝1 份、無糖豆漿 190 ml＝1 份、嫩豆腐半盒＝1 份。建議以「豆＞魚＞蛋＞肉」優先。`
      },
      {
        key: 'veg',
        icon: 'fa-leaf',
        color: '#2B6E49',
        bg: '#F1F9F4',
        name: '蔬菜類',
        exchanges: `${fmtNum(p.veg)} 份`,
        visual: `${fmtBowls(p.veg, 2)} 熟青菜`,
        detail: `煮熟半碗（生重 100 g）＝1 份；多挑選深綠葉菜、菇類、海帶與彩椒，外食自助餐每餐至少夾滿 1 碗以上。`
      },
      {
        key: 'fruit',
        icon: 'fa-apple-whole',
        color: '#D96B27',
        bg: '#FFF6EF',
        name: '水果類',
        exchanges: `${fmtNum(p.fruit)} 份`,
        visual: `${fmtNum(p.fruit)} 個拳頭`,
        detail: `1 個女性拳頭（或切塊 8 分滿碗）＝1 份；控糖／減脂優先選芭樂、小番茄、奇異果、蘋果等低 GI 水果。`
      },
      {
        key: 'dairy',
        icon: 'fa-mug-hot',
        color: '#3B6E9C',
        bg: '#F2F7FC',
        name: '乳品類',
        exchanges: `${fmtNum(p.dairy)} 份`,
        visual: `${fmtNum(p.dairy)} 杯（240ml／杯）`,
        detail: `鮮奶 240 ml、無糖優格 210 g 或起司 2 片皆為 1 份；乳糖不耐者可改無糖優格、優酪乳或高鈣無糖豆漿。`
      },
      {
        key: 'oil',
        icon: 'fa-droplet',
        color: '#8C6D3F',
        bg: '#F8F4EC',
        name: '油脂與堅果種子',
        exchanges: `${fmtNum(p.oil)} 份`,
        visual: `油 ${fmtNum(cookOil)} 茶匙 ＋ 堅果 ${fmtNum(nutPortion)} 湯匙`,
        detail: `1 茶匙油（5 g）或原味堅果 1 塑膠湯匙（杏仁約 5 顆／腰果 5 顆）＝1 份；外食烹調多已含油，炒菜油請減量。`
      }
    ];
  }

  const DIET_PLAN_ORDER = ['myplate', '211', 'lowcarb', 'highpro', 'med'];

  window.TDEEApp = {
    ACTIVITY_LEVELS,
    GOALS,
    PROTEIN_MODES,
    DIET_PLANS,
    DIET_PLAN_ORDER,
    calculate,
    formatSixGroups,
    fmtNum
  };
})();
