/* ============================================================
   產孕婦飲食建議計算引擎（台灣 DRIs 第八版 × IOM 孕期增重 × GDM 指引）
   ============================================================ */
(function () {
  const STAGES = {
    t1: { id: 't1', label: '懷孕第 1 孕期', sub: '1 – 12 週', isPreg: true,  kcalAdd: 0,   twinAdd: 200, proAdd: 10, twinProAdd: 20, folate: '600 μg', iron: '15 mg', calcium: '1,000 mg', iodine: '225 μg', vitD: '10 μg (400 IU)', dha: '200–300 mg' },
    t2: { id: 't2', label: '懷孕第 2 孕期', sub: '13 – 28 週', isPreg: true, kcalAdd: 300, twinAdd: 500, proAdd: 10, twinProAdd: 25, folate: '600 μg', iron: '15 mg', calcium: '1,000 mg', iodine: '225 μg', vitD: '10 μg (400 IU)', dha: '200–300 mg' },
    t3: { id: 't3', label: '懷孕第 3 孕期', sub: '29 週 – 分娩', isPreg: true, kcalAdd: 300, twinAdd: 600, proAdd: 10, twinProAdd: 30, folate: '600 μg', iron: '45 mg', calcium: '1,000 mg', iodine: '225 μg', vitD: '10 μg (400 IU)', dha: '200–300 mg' },
    lactation: { id: 'lactation', label: '產後哺乳期', sub: '親餵／瓶餵母乳', isPreg: false, kcalAdd: 500, twinAdd: 500, proAdd: 15, twinProAdd: 15, folate: '500 μg', iron: '45 mg（產後前2個月）', calcium: '1,000 mg', iodine: '250 μg', vitD: '10 μg (400 IU)', dha: '200–300 mg' }
  };

  // IOM 2009 / 台灣孕婦健康手冊孕期增重標準
  function getWeightGainGuide(preBmi, isTwin) {
    let bmiCat, bmiLabel;
    if (preBmi < 18.5) { bmiCat = 'under'; bmiLabel = '體重過輕（BMI < 18.5）'; }
    else if (preBmi < 25) { bmiCat = 'normal'; bmiLabel = '正常體位（BMI 18.5–24.9）'; }
    else if (preBmi < 30) { bmiCat = 'over'; bmiLabel = '體重過重（BMI 25.0–29.9）'; }
    else { bmiCat = 'obese'; bmiLabel = '肥胖（BMI ≥ 30.0）'; }

    const SINGLE = {
      under:  { totalMin: 12.5, totalMax: 18.0, wkMin: 0.44, wkMax: 0.58, wkAvg: 0.51 },
      normal: { totalMin: 11.5, totalMax: 16.0, wkMin: 0.35, wkMax: 0.50, wkAvg: 0.42 },
      over:   { totalMin: 7.0,  totalMax: 11.5, wkMin: 0.23, wkMax: 0.33, wkAvg: 0.28 },
      obese:  { totalMin: 5.0,  totalMax: 9.0,  wkMin: 0.17, wkMax: 0.27, wkAvg: 0.22 }
    };

    const TWIN = {
      under:  { totalMin: 17.0, totalMax: 25.0, wkMin: 0.60, wkMax: 0.75, wkAvg: 0.68, note: '雙胞胎且孕前過輕，建議不低於正常體位增重並由產科團隊個別追蹤' },
      normal: { totalMin: 17.0, totalMax: 25.0, wkMin: 0.55, wkMax: 0.70, wkAvg: 0.62 },
      over:   { totalMin: 14.0, totalMax: 23.0, wkMin: 0.45, wkMax: 0.60, wkAvg: 0.52 },
      obese:  { totalMin: 11.0, totalMax: 19.0, wkMin: 0.38, wkMax: 0.50, wkAvg: 0.44 }
    };

    const rec = isTwin ? TWIN[bmiCat] : SINGLE[bmiCat];
    return { bmiCat, bmiLabel, ...rec };
  }

  function roundHalf(x) {
    return Math.round(x * 2) / 2;
  }

  function calculate({ stageId, isTwin, age, height, preWeight, curWeight, week, activityMult, hasGDM }) {
    const stage = STAGES[stageId] || STAGES.t2;
    const preBmi = preWeight / Math.pow(height / 100, 2);
    const ibw = 22 * Math.pow(height / 100, 2);

    // 基礎代謝（Mifflin-St Jeor 女性公式，以孕前體重為基準）
    const bmrRaw = 10 * preWeight + 6.25 * height - 5 * age - 161;
    const preTdee = Math.round(bmrRaw * activityMult);

    // 計算額外熱量（考慮孕前肥胖與 GDM 的臨床調整）
    let extraKcal = (stage.isPreg && isTwin) ? stage.twinAdd : stage.kcalAdd;
    let kcalNote = '';

    if (stage.isPreg && hasGDM && preBmi >= 27) {
      // 孕前體位偏高合併 GDM：適度控管增幅，不額外過度加卡，但確保安全下限
      extraKcal = Math.max(0, extraKcal - 150);
      kcalNote = '因孕前 BMI 偏高且合併 GDM，已溫和調控熱量增幅並維持胎兒安全下限。';
    } else if (stage.id === 't1') {
      kcalNote = isTwin ? '雙胞胎第一孕期可溫和增加約 200 大卡，以質代量' : '第一孕期胎兒尚小，不需刻意增加熱量，重點在葉酸與優質蛋白';
    } else if (stage.id === 'lactation') {
      kcalNote = '哺乳期每日建議比孕前多 500 大卡以支援泌乳（若產後想溫和減重，每週降幅勿超過 0.5 kg）';
    } else {
      kcalNote = `孕前 TDEE ${preTdee.toLocaleString()} 大卡 ＋ ${stage.label}${isTwin ? '（雙胞胎）' : ''} 建議增量 ${extraKcal} 大卡`;
    }

    const minSafe = stage.isPreg ? (hasGDM ? 1600 : 1500) : 1800;
    const targetKcal = Math.max(minSafe, Math.round((preTdee + extraKcal) / 10) * 10);

    // 蛋白質計算：DRIs 第八版基礎 1.1 g/kg（BMI>=27 用調整體重避免過高） + 孕/哺增量
    const refW = preBmi >= 27 ? (ibw + 0.25 * (preWeight - ibw)) : preWeight;
    const proExtra = (stage.isPreg && isTwin) ? stage.twinProAdd : stage.proAdd;
    let proteinG = Math.round(refW * 1.1 + proExtra);

    // 三大營養素分配（GDM vs 一般孕哺）
    let carbG, fatG, pctC, pctP, pctF;
    if (hasGDM && stage.isPreg) {
      // GDM 原則：碳水 40–45% 且不得低於 175g（防飢餓酮體），蛋白 ~20–23%，好油脂 ~32–35%
      const minCarbG = 175;
      const targetCarb42 = Math.round((targetKcal * 0.43) / 4);
      carbG = Math.max(minCarbG, targetCarb42);
      // 確保蛋白質至少佔 20%
      proteinG = Math.max(proteinG, Math.round((targetKcal * 0.20) / 4));
      const remKcal = Math.max(targetKcal * 0.25, targetKcal - carbG * 4 - proteinG * 4);
      fatG = Math.round(remKcal / 9);
    } else {
      // 一般孕哺：碳水 50–55%，蛋白依 DRIs（通常 16–20%），油脂 27–30%
      const proKcal = proteinG * 4;
      const fatKcal = Math.round(targetKcal * 0.28);
      fatG = Math.round(fatKcal / 9);
      carbG = Math.max(175, Math.round((targetKcal - proKcal - fatG * 9) / 4));
    }

    const macroKcal = carbG * 4 + proteinG * 4 + fatG * 9;
    pctC = Math.round((carbG * 4 / macroKcal) * 100);
    pctP = Math.round((proteinG * 4 / macroKcal) * 100);
    pctF = 100 - pctC - pctP;

    // 換算台灣「六大類食物份量」（依衛福部食物代換表）
    const dairy = (stage.id === 'lactation' || (!hasGDM && targetKcal >= 2100)) ? 2 : 1.5;
    const veg = (hasGDM && stage.isPreg) ? 5 : (stage.id === 't3' || stage.id === 'lactation' ? 5 : 4);
    const fruit = (hasGDM && stage.isPreg) ? 2 : (stage.id === 'lactation' && targetKcal >= 2200 ? 3 : 2);

    const carbFromBase = dairy * 12 + veg * 5 + fruit * 15;
    const grain = Math.max(4, roundHalf((carbG - carbFromBase) / 15));

    const proFromOthers = dairy * 8 + veg * 1 + grain * 2;
    const meat = Math.max(4, roundHalf((proteinG - proFromOthers) / 7));

    const fatFromOthers = dairy * 4 + meat * 4;
    const oil = Math.max(3, roundHalf((fatG - fatFromOthers) / 5));

    const sixKcal = Math.round(dairy * 120 + veg * 25 + fruit * 60 + grain * 70 + meat * 65 + oil * 45);

    const fmtN = (n) => Number.isInteger(n) ? String(n) : n.toFixed(1);
    const fmtGrainBowls = (ex) => {
      const b = Math.round((ex / 4) * 4) / 4;
      return `約 ${Number.isInteger(b) ? b : b} 碗飯`;
    };
    const fmtVegBowls = (ex) => {
      const b = roundHalf(ex / 2);
      return `約 ${fmtN(b)} 碗熟青菜`;
    };
    const fmtPalms = (ex) => `約 ${fmtN(Math.max(1, roundHalf(ex / 2)))} 個掌心`;
    const nutEx = oil >= 4 ? 1 : 0.5;
    const cookOilEx = Math.max(2, roundHalf(oil - nutEx));

    const sixGroups = [
      {
        icon: 'fa-bowl-rice', color: '#B58D4C', bg: '#FBF7EE',
        name: '全穀雜糧類',
        exchanges: `${fmtN(grain)} 份`,
        visual: fmtGrainBowls(grain),
        detail: (hasGDM && stage.isPreg)
          ? '1 碗飯＝4 份；GDM 優先選糙米、五穀飯、燕麥、地瓜等低 GI 主食，並分散於 3 正餐與點心。'
          : '1 碗飯＝4 份；至少 1/3 選未精製全穀（糙米、地瓜、燕麥），兼顧葉酸與膳食纖維。'
      },
      {
        icon: 'fa-drumstick-bite', color: '#C25E44', bg: '#FDF4F1',
        name: '豆魚蛋肉類',
        exchanges: `${fmtN(meat)} 份`,
        visual: fmtPalms(meat),
        detail: '1 掌心≈2 份、雞蛋 1 顆＝1 份；優先選低汞魚（鮭魚、鯖魚補 DHA）、瘦紅肉（補鐵）、雞蛋與板豆腐。'
      },
      {
        icon: 'fa-leaf', color: '#2B6E49', bg: '#F1F9F4',
        name: '蔬菜類',
        exchanges: `${fmtN(veg)} 份`,
        visual: fmtVegBowls(veg),
        detail: '煮熟半碗＝1 份；多吃深綠葉菜（菠菜、青江菜、花椰菜）補葉酸與纖維，防便秘並穩血糖。'
      },
      {
        icon: 'fa-apple-whole', color: '#D96B27', bg: '#FFF6EF',
        name: '水果類',
        exchanges: `${fmtN(fruit)} 份`,
        visual: `${fmtN(fruit)} 個拳頭`,
        detail: (hasGDM && stage.isPreg)
          ? '1 拳頭＝1 份醣；GDM 每次限吃 1 份放餐間點心，選芭樂、奇異果、小番茄，切忌喝果汁。'
          : '1 拳頭＝1 份；選富含維生素 C 的芭樂、奇異果、柑橘類，隨餐有助提升鐵質吸收。'
      },
      {
        icon: 'fa-mug-hot', color: '#3B6E9C', bg: '#F2F7FC',
        name: '乳品類',
        exchanges: `${fmtN(dairy)} 份`,
        visual: `${fmtN(dairy)} 杯（240ml／杯）`,
        detail: '補鈣主力！選無糖鮮奶或無糖優格（乳糖不耐可改無糖優酪乳或高鈣無糖豆漿）；GDM 建議放點心喝。'
      },
      {
        icon: 'fa-droplet', color: '#8C6D3F', bg: '#F8F4EC',
        name: '油脂與堅果種子',
        exchanges: `${fmtN(oil)} 份`,
        visual: `油 ${fmtN(cookOilEx)} 茶匙 ＋ 堅果 ${fmtN(nutEx)} 湯匙`,
        detail: '1 茶匙植物油（橄欖油／苦茶油）或原味堅果 1 塑膠湯匙＝1 份，供應胎兒神經發育所需好油脂。'
      }
    ];

    // 孕期增重指引 & 目前增重進度評估
    const weightGuide = getWeightGainGuide(preBmi, stage.isPreg && isTwin);
    let progressEval = null;
    if (stage.isPreg && !isNaN(curWeight) && curWeight > 30) {
      const gained = Math.round((curWeight - preWeight) * 10) / 10;
      let expectedMin = null, expectedMax = null, status = 'info', msg = '';
      if (!isNaN(week) && week >= 1 && week <= 42) {
        if (week <= 12) {
          expectedMin = 0.5;
          expectedMax = isTwin ? 3.0 : 2.0;
        } else {
          const wAfter12 = week - 12;
          expectedMin = Math.round((0.5 + wAfter12 * weightGuide.wkMin) * 10) / 10;
          expectedMax = Math.round(((isTwin ? 3.0 : 2.0) + wAfter12 * weightGuide.wkMax) * 10) / 10;
        }
        if (gained < expectedMin) {
          status = 'low';
          msg = `目前第 ${week} 週累計增重 ${gained} kg，略低於建議參考區間（${expectedMin}–${expectedMax} kg）。建議檢視是否因孕吐或食慾不佳導致熱量不足，採少量多餐補足營養。`;
        } else if (gained > expectedMax) {
          status = 'high';
          msg = `目前第 ${week} 週累計增重 ${gained} kg，略高於建議參考區間（${expectedMin}–${expectedMax} kg）。孕期切勿節食減重，建議調整為低 GI 澱粉、減少含糖飲料與勾芡油炸，讓後續每週增重放緩至目標速度即可。`;
        } else {
          status = 'ok';
          msg = `目前第 ${week} 週累計增重 ${gained} kg，完美落在建議區間（${expectedMin}–${expectedMax} kg）內！請繼續保持均衡飲食。`;
        }
      } else {
        msg = `目前已累計增重 ${gained} kg（全孕期建議總增重 ${weightGuide.totalMin}–${weightGuide.totalMax} kg）。若補填「目前懷孕週數」可更精準判斷當下進度。`;
      }
      progressEval = { gained, expectedMin, expectedMax, status, msg };
    }

    // GDM 醣類份數分配（1 份醣 = 15 g 碳水；採 3 正餐 + 3 點心，早餐醣份較低！）
    let gdmPlan = null;
    if (hasGDM) {
      const totalCarbEx = roundHalf(carbG / 15);
      // 比例：早餐 15%、早點 8%、午餐 27%、午點 11%、晚餐 27%、睡前 12%
      const bf = Math.max(1.5, roundHalf(totalCarbEx * 0.16));
      const sn1 = Math.max(0.5, roundHalf(totalCarbEx * 0.08));
      const ln = Math.max(2.5, roundHalf(totalCarbEx * 0.27));
      const sn2 = Math.max(1.0, roundHalf(totalCarbEx * 0.11));
      const dn = Math.max(2.5, roundHalf(totalCarbEx * 0.26));
      const sn3 = Math.max(1.0, roundHalf(totalCarbEx - bf - sn1 - ln - sn2 - dn));
      gdmPlan = {
        totalCarbEx,
        meals: [
          { time: '早餐',     ex: bf,  tip: '清晨荷爾蒙阻抗最高，澱粉量最少，優先搭蛋、無糖豆漿與蔬菜（避開稀飯、白吐司、甜豆漿）' },
          { time: '上午點心', ex: sn1, tip: '例如 1 個拳頭低 GI 水果（芭樂／小番茄）或 1 杯無糖優格' },
          { time: '午餐',     ex: ln,  tip: '順序：蔬菜 → 豆魚蛋肉 → 糙米／五穀飯；餐後散步 15–20 分鐘穩血糖' },
          { time: '下午點心', ex: sn2, tip: '例如無糖鮮奶 240 ml 或半條地瓜＋無糖堅果一小把' },
          { time: '晚餐',     ex: dn,  tip: '原型全穀主食搭足量深綠蔬菜與優質蛋白，避開濃湯勾芡與炸物' },
          { time: '睡前點心', ex: sn3, tip: '少量複合澱粉＋蛋白（如無糖鮮奶 1 杯或蘇打餅 3 片配起司），預防夜間低血糖與早晨飢餓酮體' }
        ]
      };
    }

    // 高齡產婦判斷（台灣衛福部國健署標準：滿 34 歲以上）
    const isAMA = age >= 34;
    const amaInfo = isAMA ? {
      age,
      isPreg: stage.isPreg,
      badge: age >= 35 ? `高齡產婦（${age} 歲 · 台灣標準 ≥ 34 歲）` : `高齡產婦（${age} 歲 · 台灣國健署標準 ≥ 34 歲）`,
      risks: stage.isPreg ? [
        { title: '妊娠糖尿病（GDM）風險較高', desc: '隨年齡增長胰島素敏感度下降，24–28 週務必準時完成 75g 糖水篩檢，並提早控管精緻糖與白澱粉。' },
        { title: '妊娠高血壓／子癇前症風險', desc: '血管彈性隨年齡略降，建議定期居家量血壓；若出現收縮壓 ≥ 140、嚴重水腫、頭痛或視力模糊須立即就醫。' },
        { title: '胎兒染色體與早產／體重追蹤', desc: '台灣國健署對滿 34 歲以上孕婦提供產前遺傳診斷（羊膜穿刺）補助，請配合產科醫師安排 NIPT／羊穿與高層次超音波。' },
        { title: '母體骨質流失與缺鐵疲勞', desc: '34 歲後骨密度與代謝修復較慢，若鈣、維生素 D 與鐵攝取不足，更易夜間抽筋、貧血與產後腰痠。' }
      ] : [
        { title: '產後骨質密度與肌力恢復', desc: '高齡產後加上哺乳期每日鈣流失量高，需確保足量鈣、維生素 D 與蛋白質，預防骨質疏鬆與肩頸腰背痠痛。' },
        { title: '產後代謝與三高追蹤', desc: '34 歲以上產後基礎代謝略降，建議循序漸進恢復體重（每週 ≤ 0.5 kg），並定期追蹤血壓與血糖。' }
      ],
      dietTips: stage.isPreg ? [
        '<strong>提早落實低 GI 控糖飲食</strong>：即使尚未確診 GDM，也建議以糙米、五穀飯、地瓜、燕麥取代白米麵包，採「菜 → 肉 → 飯」進食順序，大幅降低妊娠糖尿病與體重暴增風險。',
        '<strong>護血管「減鈉高鉀鎂」防妊娠高血壓</strong>：減少滷味湯汁、麵湯、加工肉與重鹹醬料，每餐多吃深綠蔬菜（菠菜、地瓜葉、花椰菜）與適量原味堅果，穩定血壓與胎盤血流。',
        '<strong>足量鈣（1,000 mg）＋ 維生素 D 雙效保護</strong>：每日 1.5–2 杯無糖乳品搭配板豆腐、小魚乾、黑芝麻與適度日曬；充足鈣質不僅護骨、減緩抽筋，臨床亦證實有助降低子癇前症風險。',
        '<strong>優質 Omega-3（DHA）與葉酸／鐵不缺席</strong>：每週 2 次低汞小型深海魚（鮭魚、鯖魚）或植物藻油，搭配葉酸 600 μg 與孕後期鐵 45 mg（分餐配維生素 C 吸收更佳）。',
        '<strong>精準控重、把熱量留給優質蛋白質</strong>：高齡代謝較慢，更忌「一人吃兩人補」吃進過多甜食油炸物；守住每週建議增重速度，能讓生產更順利且產後恢復更快。'
      ] : [
        '<strong>高鈣＋維生素 D 守住母體骨本</strong>：每日 2 杯無糖乳品（或高鈣豆漿／板豆腐／黑芝麻）搭配適度日曬，彌補孕哺期大量消耗的鈣質。',
        '<strong>每餐一掌心優質蛋白質助修復</strong>：魚肉、雞蛋、去皮雞肉、豆製品與瘦紅肉輪替，既維持乳汁營養品質，也能加快產後傷口與體力復原。',
        '<strong>抗氧化蔬果與 Omega-3 護心血管</strong>：每日 2.5 碗以上各色蔬菜搭配原味堅果與低汞深海魚，降低發炎反應並穩定產後情緒與血壓。',
        '<strong>產後 6–12 週回診檢視血紅素與血糖血壓</strong>：若孕期曾有 GDM 或血壓偏高，務必按時回診追蹤，讓健康無縫銜接。'
      ]
    } : null;

    // 每日建議飲水量
    const waterText = stage.id === 'lactation' ? '2500–3000' : '2000–2500';

    return {
      stage,
      isTwin: stage.isPreg && isTwin,
      isAMA,
      amaInfo,
      preBmi,
      preTdee,
      bmr: Math.round(bmrRaw),
      extraKcal,
      kcalNote,
      targetKcal,
      macros: { carbG, proteinG, fatG, pctC, pctP, pctF },
      sixGroups,
      sixKcal,
      weightGuide,
      progressEval,
      hasGDM,
      gdmPlan,
      waterText
    };
  }

  window.MaternalApp = { STAGES, calculate };
})();
