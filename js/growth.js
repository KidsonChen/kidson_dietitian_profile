/* ============================================================
 * 孩童生長曲線與飲食建議 — 核心計算引擎
 * 參考標準：
 *   1) CDC 2000 Growth Charts LMS 參數（年齡 24–240 月，男女）
 *      —— 用於計算 BMI / 身高 / 體重的百分位與 Z 分數
 *   2) 台灣國民健康署「我的餐盤」六口訣（107 年最新版）
 *      —— 用於生成均衡飲食建議
 * 資料來源：CDC LMS 表（cdcanthro R 套件 / CDC 2000 原始表），
 *          經 Python rdata 解析後內嵌於 growth-data.js。
 * 免責聲明：本工具僅供衛教與初步篩檢，不能取代兒科醫師或
 *          營養師之專業診斷。
 * ============================================================ */

(function (global) {
  'use strict';

  /* ---------- 1. 常態分配工具 ---------- */
  // 標準常態累積分佈函數 CDF（Abramowitz & Stegun 7.1.26 近似）
  function normCdf(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989422804014327 * Math.exp(-z * z / 2);
    var p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 +
            t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? 1 - p : p;
  }
  // 標準常態反函數（百分位 -> Z），Acklam 演算法
  function normInv(p) {
    if (p <= 0) return -3.9;
    if (p >= 1) return 3.9;
    var a = [-3.969683028665376e+01, 2.209460984245205e+02,
             -2.759285104469687e+02, 1.383577518672690e+02,
             -3.066479806614716e+01, 2.506628277459239e+00];
    var b = [-5.447609879822406e+01, 1.615858368580409e+02,
             -1.556989798598866e+02, 6.680131188771972e+01,
             -1.328068155288572e+01];
    var c = [-7.784894002430293e-03, -3.223964580411365e-01,
             -2.400758277161838e+00, -2.549732539343734e+00,
             4.374664141464968e+00, 2.938163982698783e+00];
    var d = [7.784695709041462e-03, 3.224671290700398e-01,
             2.445134137142996e+00, 3.754408661907416e+00];
    var pl = 0.02425, ph = 1 - pl;
    var q, r, x;
    if (p < pl) {
      q = Math.sqrt(-2 * Math.log(p));
      x = (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) /
          ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
    } else if (p <= ph) {
      q = p - 0.5; r = q * q;
      x = (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q /
          (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
    } else {
      q = Math.sqrt(-2 * Math.log(1 - p));
      x = -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) /
           ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
    }
    return x;
  }

  /* ---------- 2. LMS 百分位計算 ---------- */
  // 決定使用哪一套生長標準：0–24 月用 WHO 2006 兒童生長標準，
  //               >24 月用 CDC 2000 生長曲線（兩者不可混在同一張圖）。
  function standardFor(ageMonths) { return ageMonths <= 24 ? 'who' : 'cdc'; }

  // 在內嵌 LMS 表中，找出最接近該年齡的參數列。
  // WHO 表以「日齡」為單位（本工具取週採樣 0–728 天）；CDC 表以「月齡」為單位。
  function getLMS(sex, metric, ageMonths, standard) {
    standard = standard || standardFor(ageMonths);
    var table, q;
    if (standard === 'who') {
      table = (global.WHO_LMS && global.WHO_LMS[String(sex)] &&
               global.WHO_LMS[String(sex)][metric]) || null;
      if (!table) return null;
      q = ageMonths * 30.4375;                       // 月齡 → 日齡
    } else {
      table = (global.CDC_LMS && global.CDC_LMS[String(sex)] &&
               global.CDC_LMS[String(sex)][metric]) || null;
      if (!table) return null;
      q = ageMonths;                                 // CDC 以月齡為單位
    }
    if (q < table[0][0]) q = table[0][0];
    if (q > table[table.length - 1][0]) q = table[table.length - 1][0];
    var best = table[0], bestDiff = Math.abs(table[0][0] - q);
    for (var i = 1; i < table.length; i++) {
      var diff = Math.abs(table[i][0] - q);
      if (diff < bestDiff) { best = table[i]; bestDiff = diff; }
    }
    return { L: best[1], M: best[2], S: best[3], ageRow: best[0], standard: standard };
  }

  // 由量測值 X 計算 Z 分數（LMS 法）
  function calcZ(X, L, M, S) {
    if (Math.abs(L) < 1e-7) return Math.log(X / M) / S;          // L=0 對數型
    return (Math.pow(X / M, L) - 1) / (L * S);
  }
  // 由 Z 分數反推對應量測值（畫曲線用）
  function calcXfromZ(Z, L, M, S) {
    if (Math.abs(L) < 1e-7) return M * Math.exp(S * Z);
    return M * Math.pow(1 + L * S * Z, 1 / L);
  }

  // 主計算：輸入 {sex, ageMonths, heightCm, weightKg} → 結果物件
  function evaluate(input) {
    var sex = input.sex === 'female' ? 2 : 1;       // 1=男, 2=女
    var age = input.ageMonths;
    if (age < 0 || age >= 240) {
      return { error: '本工具適用年齡為 0–20 歲（0–240 月）。' };
    }
    var std = standardFor(age);
    var h = input.heightCm, w = input.weightKg;
    var bmi = w / Math.pow(h / 100, 2);

    var hLMS = getLMS(sex, 'height', age, std);
    var wLMS = getLMS(sex, 'weight', age, std);
    var bLMS = getLMS(sex, 'bmi', age, std);
    if (!hLMS || !wLMS || !bLMS) {
      return { error: '目前暫無此年齡層的參考數據。' };
    }

    var zH = calcZ(h, hLMS.L, hLMS.M, hLMS.S);
    var zW = calcZ(w, wLMS.L, wLMS.M, wLMS.S);
    var zB = calcZ(bmi, bLMS.L, bLMS.M, bLMS.S);

    return {
      ageMonths: age,
      sex: sex,
      standard: std,
      standardName: std === 'who' ? 'WHO 2006 兒童生長標準（0–2 歲）' : 'CDC 2000 生長曲線（2–20 歲）',
      bmi: bmi,
      height: h, weight: w,
      percentiles: {
        height: normCdf(zH) * 100,
        weight: normCdf(zW) * 100,
        bmi: normCdf(zB) * 100,
      },
      zscores: { height: zH, weight: zW, bmi: zB },
      lms: { height: hLMS, weight: wLMS, bmi: bLMS },
    };
  }

  /* ---------- 3. 生長狀態分類（台灣國健署兒童青少年 BMI 標準） ----------
   * 採用 BMI 百分位：
   *   < 3     → 過輕（生長遲緩/體重過輕）
   *   3–<85   → 健康體位（適中）
   *   85–<95  → 過重
   *   ≥ 95    → 肥胖
   * （WHO 國際標準則為 -2SD/+1SD/+2SD，與上述百分位相近；此處採台灣學校
   *   衛生常用之 85/95 百分位切點，對齊國健署兒童肥胖定義。）
   */
  function classifyBmi(pct) {
    if (pct < 3) return { key: 'underweight', label: '體重過輕', tone: 'warn',
      desc: 'BMI 落於第 3 百分位以下，建議進一步評估營養攝取與生長狀況。' };
    if (pct < 85) return { key: 'healthy', label: '健康體位', tone: 'good',
      desc: 'BMI 落於適中範圍，維持目前均衡飲食與活動習慣即可。' };
    if (pct < 95) return { key: 'overweight', label: '過重', tone: 'warn',
      desc: 'BMI 介於第 85–95 百分位，已屬過重範圍，建議調整飲食與增加活動量。' };
    return { key: 'obese', label: '肥胖', tone: 'alert',
      desc: 'BMI 達第 95 百分位以上，屬肥胖，建議尋求營養師或醫師協助。' };
  }

  /* ---------- 4. 台灣國健署「我的餐盤」六口訣 ---------- */
  var MY_PLATE = {
    grain:     { icon: '🍚', name: '全穀雜糧', tip: '飯跟蔬菜一樣多', color: '#B07D3E', bg: '#FBF7F0',
      detail: '每餐主食（飯、麵、全穀雜糧）與蔬菜量相當，優先選糙米、地瓜、燕麥等未精製澱粉。' },
    protein:   { icon: '🐟', name: '豆魚蛋肉', tip: '豆魚蛋肉一掌心', color: '#A84A3B', bg: '#FDF4F2',
      detail: '每餐蛋白質約一個掌心大小，順序以「豆→魚→蛋→肉」為優先，減少紅肉與加工肉品。' },
    milk:      { icon: '🥛', name: '乳品類', tip: '每天早晚一杯奶', color: '#3D6E8F', bg: '#F2F7FA',
      detail: '每天 1.5–2 杯（每杯 240 ml）鮮奶、無糖優酪乳或保久乳，補充鈣質與優質蛋白，幫助骨骼發育。' },
    vegetable: { icon: '🥬', name: '蔬菜類', tip: '菜比水果多一點', color: '#2E6B4E', bg: '#F2F8F4',
      detail: '每餐蔬菜量比水果多一些，深色蔬菜至少佔一半，提供膳食纖維、葉酸與維生素。' },
    fruit:     { icon: '🍎', name: '水果類', tip: '每餐水果拳頭大', color: '#C46835', bg: '#FEF6F1',
      detail: '以新鮮切塊水果為主，避免以果汁取代；均衡攝取不同顏色當季水果。' },
    nuts:      { icon: '🌰', name: '油脂與堅果種子', tip: '堅果種子一茶匙', color: '#7D6A46', bg: '#F8F6F0',
      detail: '使用植物好油烹調，並每天搭配 1 份無調味堅果種子（幼兒請磨成粉或堅果醬防嗆咳）。' },
  };

  /* ---------- 4.5 兒科熱量、三大營養素與六大類份量計算（台灣 DRIs 第八版 + IOM EER） ---------- */
  var ACTIVITY_LEVELS = {
    sedentary:   { id: 'sedentary',   label: '靜態／活動偏少', desc: '課業或靜態活動為主，較少跑跳運動', boyPA: 1.00, girlPA: 1.00, adultAF: 1.2 },
    low_active:  { id: 'low_active',  label: '低度活動',       desc: '日常上學步行、體育課，每週運動 1–2 次', boyPA: 1.13, girlPA: 1.16, adultAF: 1.375 },
    active:      { id: 'active',      label: '適度活動',       desc: '每日戶外跑跳或運動達 60 分鐘以上', boyPA: 1.26, girlPA: 1.31, adultAF: 1.55 },
    very_active: { id: 'very_active', label: '高度活動',       desc: '校隊訓練或每日高強度體能活動', boyPA: 1.42, girlPA: 1.56, adultAF: 1.725 },
  };

  // 台灣國健署《幼兒期營養參考手冊》&《每日飲食指南》各熱量階梯之六大類份數對照
  // [kcal, 全穀雜糧(份), 豆魚蛋肉(份), 乳品(杯), 蔬菜(份), 水果(份), 油脂(茶匙), 堅果(份)]
  var PORTION_TIERS = [
    [950,   6.0, 2.5, 2.0, 2.0, 1.5, 2.0, 1.0],
    [1150,  7.0, 3.0, 2.0, 2.0, 2.0, 2.5, 1.0],
    [1200,  6.0, 3.0, 1.5, 3.0, 2.0, 3.0, 1.0],
    [1500, 10.0, 4.0, 1.5, 3.0, 2.0, 3.0, 1.0],
    [1800, 12.0, 5.0, 1.5, 3.0, 2.0, 4.0, 1.0],
    [2000, 12.0, 6.0, 1.5, 4.0, 3.0, 5.0, 1.0],
    [2200, 14.0, 6.0, 1.5, 4.0, 3.5, 5.0, 1.0],
    [2500, 16.0, 7.0, 1.5, 5.0, 4.0, 6.0, 1.0],
    [2700, 16.0, 8.0, 2.0, 5.0, 4.0, 7.0, 1.0],
  ];

  function roundHalf(n) { return Math.round(n * 2) / 2; }
  function round50(n) { return Math.round(n / 50) * 50; }

  // 兒科 Holliday-Segar 每日基礎液體需求估算（ml）
  function calcPediatricWater(weightKg, ageMonths) {
    if (ageMonths < 6) return { min: Math.round(weightKg * 130), max: Math.round(weightKg * 150), note: '6 個月內以母乳或配方奶為主，無需額外灌白開水' };
    var base;
    if (weightKg <= 10) base = weightKg * 100;
    else if (weightKg <= 20) base = 1000 + (weightKg - 10) * 50;
    else base = 1500 + (weightKg - 20) * 20;
    var minMl = Math.round(base / 50) * 50;
    var maxMl = Math.round((base * 1.15) / 50) * 50;
    if (maxMl > 2800) maxMl = 2800;
    if (minMl > 2400) minMl = 2400;
    return {
      min: minMl,
      max: maxMl,
      note: ageMonths < 12 ? '含奶量與副食品水分，兩餐間可少量練習喝白開水' : '以白開水為主（運動流汗多時再酌量增加），避免含糖飲料'
    };
  }

  // 台灣 DRIs 第八版兒童青少年蛋白質 RDA（g/天）
  function proteinRdaTaiwan(ageMonths, isFemale) {
    var y = ageMonths / 12;
    if (y < 0.5) return 10;
    if (y < 1)   return 15;
    if (y < 4)   return 20;
    if (y < 7)   return 30;
    if (y < 10)  return 40;
    if (y < 13)  return isFemale ? 50 : 55;
    if (y < 16)  return isFemale ? 55 : 65;
    if (y < 19)  return isFemale ? 55 : 70;
    return isFemale ? 60 : 70;
  }

  // 台灣 DRIs 第八版各年齡層成長關鍵微量營養素
  function keyNutrientsForAge(ageMonths, isFemale) {
    var y = ageMonths / 12;
    if (y < 1) {
      return [
        { name: '鐵質（Iron）', val: y < 0.5 ? '7 mg' : '10 mg', note: '4–6 個月開始加副食品時，優先加入紅肉泥、蛋黃泥、深綠菜泥防缺鐵' },
        { name: '維生素 D', val: '10 μg (400 IU)', note: '純母乳或配方奶未達 1000 ml／天，兒科醫學會建議每日補充 400 IU' },
        { name: '鈣質（Calcium）', val: y < 0.5 ? '200 mg' : '260 mg', note: '主要來自母乳或嬰兒配方奶，支持骨骼與牙胚發育' },
        { name: 'DHA（Omega-3）', val: '母乳／魚泥', note: '7 個月後可加入低汞鮭魚、鯖魚泥（每週 1–2 次），助視網膜與腦部發育' },
      ];
    }
    if (y < 4) {
      return [
        { name: '鈣質（Calcium）', val: '500 mg', note: '每天 1.5–2 杯鮮奶或保久乳，加上板豆腐、黑芝麻糊' },
        { name: '鐵質（Iron）', val: '10 mg', note: '瘦紅肉、雞蛋、深綠葉菜，搭配水果維生素 C 提升吸收率' },
        { name: '維生素 D', val: '10 μg (400 IU)', note: '適度戶外日曬 15 分鐘，搭配鮭魚、蛋黃與強化乳品' },
        { name: '鋅（Zinc）', val: '5 mg', note: '瘦肉、蛋黃、嫩豆腐；缺鋅容易影響食慾與身高成長' },
      ];
    }
    if (y < 7) {
      return [
        { name: '鈣質（Calcium）', val: '600 mg', note: '每天早晚 1 杯奶（共 480 ml），預防學齡前鈣質不足' },
        { name: '鐵質（Iron）', val: '10 mg', note: '牛肉、豬瘦肉、蛋、紫菜；少喝茶飲以免影響鐵吸收' },
        { name: '維生素 D', val: '10 μg (400 IU)', note: '日曬菇類、蛋黃、深海魚與每日戶外活動' },
        { name: '鋅（Zinc）', val: '5 mg', note: '促進味覺正常與細胞分裂，幫助穩定長高' },
      ];
    }
    if (y < 10) {
      return [
        { name: '鈣質（Calcium）', val: '800 mg', note: '學齡期骨骼快速拉長，每天 1.5–2 杯乳品＋小魚乾／板豆腐' },
        { name: '鐵質（Iron）', val: '10 mg', note: '紅肉、鴨血、蛋黃與深綠蔬菜，維持專注力與體力' },
        { name: '維生素 D', val: '10 μg (400 IU)', note: '幫助腸道鈣吸收，每週吃 2 次鮭魚或鯖魚並適度曬太陽' },
        { name: '鋅（Zinc）', val: '8 mg', note: '牛肉、海鮮、南瓜籽；支持成長發育與免疫力' },
      ];
    }
    if (y < 13) {
      return [
        { name: '鈣質（Calcium）', val: '1,000 mg', note: '進入青春期前骨本儲蓄期！每天早晚一杯奶＋高鈣豆製品' },
        { name: '鐵質（Iron）', val: '15 mg', note: '血容量隨身高快速增加，女孩初經前後尤須注意紅肉與蛋類' },
        { name: '維生素 D', val: '10 μg (400 IU)', note: '課業忙少曬太陽易缺乏，建議由鮭魚、蛋黃、香菇補強' },
        { name: '鋅（Zinc）', val: '10 mg', note: '參與生長激素合成與青春期性徵發育' },
      ];
    }
    // 13–19 歲青春期衝刺
    return [
      { name: '鈣質（Calcium）', val: '1,200 mg', note: '一生中鈣需求最高峰（13–18 歲）！早晚一杯奶＋小魚乾、芥藍、板豆腐' },
      { name: '鐵質（Iron）', val: isFemale ? '15 mg' : '15 mg', note: isFemale ? '生理期鐵流失高，建議紅肉、豬肝、蛤蜊並配芭樂／奇異果促吸收' : '肌肉量與紅血球快速增加，需足量紅肉與深綠蔬菜' },
      { name: '維生素 D', val: '10 μg (400 IU)', note: '補習熬夜族群常偏低，影響骨質密度與免疫調節' },
      { name: '鋅（Zinc）', val: isFemale ? '12 mg' : '15 mg', note: '支持肌肉合成、青春期發育與皮膚修復' },
    ];
  }

  // 0–12 個月嬰兒專屬奶量與副食品階段指南
  function buildInfantFeedingPlan(ageMonths, weightKg, targetKcal) {
    if (ageMonths < 4) {
      var milkMin = Math.round((weightKg * 130) / 10) * 10;
      var milkMax = Math.round((weightKg * 150) / 10) * 10;
      return {
        stageTitle: '0–3 個月・純母乳／嬰兒配方奶期',
        summary: '此階段寶寶腎臟與腸胃尚未發育完全，全部熱量與水分皆來自母乳或嬰兒配方奶，尚不需給予副食品或額外開水。',
        items: [
          { icon: '🍼', title: '每日建議總奶量', amount: milkMin + '–' + milkMax + ' ml／天', note: '約每公斤體重 130–150 ml（每 3–4 小時餵一次，依寶寶飽足訊號彈性調整）' },
          { icon: '☀️', title: '維生素 D 補充', amount: '400 IU／天', note: '純母乳哺育或配方奶未達 1000 ml／天，建議依兒科醫囑每日補充 400 IU' },
          { icon: '💧', title: '副食品與開水', amount: '暫不需添加', note: '母乳與正確沖泡之配方奶水分已足夠，滿 4 個月後再評估副食品時機' },
        ],
      };
    }
    if (ageMonths < 7) {
      var milkMin2 = Math.round((weightKg * 110) / 10) * 10;
      var milkMax2 = Math.round((weightKg * 140) / 10) * 10;
      return {
        stageTitle: '4–6 個月・副食品探索期（十倍粥與泥狀）',
        summary: '滿 4 個月且脖子硬挺、對食物有興趣即可少量嘗試副食品，重點在「練習吞嚥、補鐵、少量多樣化降低過敏」，奶仍是主食。',
        items: [
          { icon: '🍼', title: '每日建議總奶量', amount: milkMin2 + '–' + milkMax2 + ' ml／天', note: '奶仍占約 80–90% 熱量來源（約 4–5 餐）' },
          { icon: '🥣', title: '副食品餐次與份量', amount: '每天 1 餐（15–60 ml）', note: '從十倍粥、強化鐵米精開始，逐步加入紅肉泥、蛋黃泥與蔬菜水果泥' },
          { icon: '⚠️', title: '關鍵安全提醒', amount: '1 歲前禁蜂蜜', note: '不加鹽糖調味；每次試 1 種新食材觀察 2–3 天有無過敏反應' },
        ],
      };
    }
    if (ageMonths < 10) {
      return {
        stageTitle: '7–9 個月・副食品進階期（七～五倍粥、細碎軟食）',
        summary: '寶寶鐵儲備在 6 個月後快速下降，副食品應正式納入「高鐵豆魚蛋肉＋全穀＋蔬菜＋少許植物油」，練習牙齦抿碎食物。',
        items: [
          { icon: '🍼', title: '每日建議總奶量', amount: '600–800 ml／天', note: '約占每日熱量 60–70%，逐步拉開與副食品間隔' },
          { icon: '🥣', title: '副食品餐次與份量', amount: '每天 2 餐（每餐 80–150 ml）', note: '每餐含五～七倍粥＋1–2 湯匙碎肉／魚／豆腐／蛋黃＋2 湯匙軟菜＋半茶匙植物油' },
          { icon: '🍎', title: '水果與手指食物', amount: '每天 1–2 湯匙果泥', note: '可給蒸熟軟地瓜條、香蕉塊練習抓握咀嚼，兩餐間少量練習喝水' },
        ],
      };
    }
    return {
      stageTitle: '10–12 個月・銜接大人軟食期（三倍粥／軟飯）',
      summary: '副食品已進展為主要營養來源之一，可配合家庭三餐作息，準備剪碎軟食與手指食物，培養自主進食習慣。',
      items: [
        { icon: '🍼', title: '每日建議總奶量', amount: '450–600 ml／天', note: '滿 1 歲後可逐步改以吸管杯喝全脂鮮奶，戒除奶瓶護牙' },
        { icon: '🍚', title: '三餐正餐份量', amount: '每天 3 餐（每餐半碗～7 分滿）', note: '每餐含軟飯／麵＋2 湯匙豆魚蛋肉＋2 湯匙切碎蔬菜＋少許好油烹調' },
        { icon: '🍓', title: '點心與禁忌提醒', amount: '新鮮軟水果 1–2 次／天', note: '仍維持無鹽無糖原味飲食，1 歲內絕對避免蜂蜜、整顆堅果與生食' },
      ],
    };
  }

  // 1 歲以上依目標熱量插值換算台灣六大類食物份量
  function calcSixFoodPortions(targetKcal, ageMonths, bmiKey) {
    var y = ageMonths / 12;
    // 1–3 歲幼兒優先從 950/1150 幼兒階梯對應；4 歲以上從 1200–2700 飲食指南階梯對應
    var tiers = y < 4 ? PORTION_TIERS.slice(0, 4) : PORTION_TIERS.slice(2);
    var row;
    if (targetKcal <= tiers[0][0]) {
      row = tiers[0].slice(1);
    } else if (targetKcal >= tiers[tiers.length - 1][0]) {
      row = tiers[tiers.length - 1].slice(1);
    } else {
      for (var i = 0; i < tiers.length - 1; i++) {
        if (targetKcal >= tiers[i][0] && targetKcal <= tiers[i + 1][0]) {
          var t = (targetKcal - tiers[i][0]) / (tiers[i + 1][0] - tiers[i][0]);
          row = [];
          for (var c = 1; c < tiers[i].length; c++) {
            row.push(tiers[i][c] + (tiers[i + 1][c] - tiers[i][c]) * t);
          }
          break;
        }
      }
    }

    var grainEx = roundHalf(row[0]);
    var protEx  = roundHalf(row[1]);
    var milkCup = roundHalf(row[2]);
    var vegEx   = Math.round(row[3] * 2) / 2;
    var fruitEx = roundHalf(row[4]);
    var oilTsp  = roundHalf(row[5]);
    var nutEx   = 1;

    // 依體位微調：過重／肥胖稍微提高蔬菜與優質蛋白、微減精製主食
    if ((bmiKey === 'overweight' || bmiKey === 'obese') && y >= 4) {
      if (grainEx > 6) grainEx = roundHalf(grainEx - 1);
      vegEx = roundHalf(vegEx + 0.5);
    }
    // 13–18 歲青春期乳品保證 2 杯顧骨本
    if (y >= 10 && y <= 18 && milkCup < 2) {
      milkCup = 2;
    }

    var grainBowls = (Math.round((grainEx / 4) * 10) / 10).toFixed(1).replace(/\.0$/, '');
    var grainPerMeal = (grainEx / 12).toFixed(1).replace(/\.0$/, '');
    var protPalms = (protEx / 2).toFixed(1).replace(/\.0$/, '');
    var vegBowls = (vegEx * 0.5).toFixed(1).replace(/\.0$/, '');

    return [
      {
        key: 'grain',
        name: MY_PLATE.grain.name,
        icon: MY_PLATE.grain.icon,
        color: MY_PLATE.grain.color,
        bg: MY_PLATE.grain.bg,
        exchanges: grainEx + ' 份',
        visual: '約 ' + grainBowls + ' 碗飯／天',
        detail: '約每餐 ' + grainPerMeal + ' 碗（1 碗熟飯＝4 份）；建議至少 1/3 選糙米、地瓜、燕麥等未精製全穀。'
      },
      {
        key: 'protein',
        name: MY_PLATE.protein.name,
        icon: MY_PLATE.protein.icon,
        color: MY_PLATE.protein.color,
        bg: MY_PLATE.protein.bg,
        exchanges: protEx + ' 份',
        visual: '約 ' + protPalms + ' 個掌心／天',
        detail: '1 份≈1 顆蛋＝半盒嫩豆腐＝30g 魚／雞肉；優先順序「豆 → 魚 → 蛋 → 肉」，少油炸加工品。'
      },
      {
        key: 'milk',
        name: MY_PLATE.milk.name,
        icon: MY_PLATE.milk.icon,
        color: MY_PLATE.milk.color,
        bg: MY_PLATE.milk.bg,
        exchanges: milkCup + ' 杯',
        visual: Math.round(milkCup * 240) + ' ml／天',
        detail: '早晚各一杯鮮奶、保久乳或無糖優酪乳（1 杯＝240 ml），過重兒童可選低脂鮮奶。'
      },
      {
        key: 'vegetable',
        name: MY_PLATE.vegetable.name,
        icon: MY_PLATE.vegetable.icon,
        color: MY_PLATE.vegetable.color,
        bg: MY_PLATE.vegetable.bg,
        exchanges: vegEx + ' 份',
        visual: '煮熟約 ' + vegBowls + ' 碗／天',
        detail: '1 份＝煮熟半碗青菜（約 100g 生重）；深綠色與紅黃色蔬菜至少佔一半。'
      },
      {
        key: 'fruit',
        name: MY_PLATE.fruit.name,
        icon: MY_PLATE.fruit.icon,
        color: MY_PLATE.fruit.color,
        bg: MY_PLATE.fruit.bg,
        exchanges: fruitEx + ' 份',
        visual: '約 ' + fruitEx + ' 個拳頭／天',
        detail: '1 份＝切塊水果 8 分滿碗或 1 個拳頭大；吃原型水果不喝果汁，避免糖分過量。'
      },
      {
        key: 'nuts',
        name: MY_PLATE.nuts.name,
        icon: MY_PLATE.nuts.icon,
        color: MY_PLATE.nuts.color,
        bg: MY_PLATE.nuts.bg,
        exchanges: (oilTsp + nutEx) + ' 份',
        visual: oilTsp + ' 茶匙油 ＋ 1 份堅果',
        detail: y < 5
          ? '烹調用植物油 ' + oilTsp + ' 茶匙（每茶匙 5g），堅果種子 1 茶匙請磨粉或選無糖堅果醬以防嗆咳。'
          : '烹調用橄欖油／芥花油等植物油 ' + oilTsp + ' 茶匙，搭配每日 1 湯匙（免洗湯匙平匙）無調味堅果。'
      },
    ];
  }

  // 主營養計算函式：依評估結果與活動量算出熱量、三大營養素、份量與成長關鍵營養素
  function calcNutrition(result, activityId) {
    var ageMonths = result.ageMonths;
    var ageY = ageMonths / 12;
    var isFemale = result.sex === 2;
    var hCm = result.height;
    var hM = hCm / 100;
    var wKg = result.weight;
    var cls = classifyBmi(result.percentiles.bmi);
    var act = ACTIVITY_LEVELS[activityId] || ACTIVITY_LEVELS.low_active;

    // 計算「參考體重」（若過重／肥胖，依臨床兒科原則不強制減重，改以 P50~P75 參考體重計算生長維持熱量，避免過高估計）
    var calcWeight = wKg;
    var strategyLabel = '均衡成長維持';
    var strategyNote = '依孩子目前年齡、身高、體重與活動量估算每日成長所需熱量。';
    var refBmi50 = result.lms && result.lms.bmi ? result.lms.bmi.M : (wKg / (hM * hM));
    var idealWeightAtHeight = refBmi50 * hM * hM;

    if (ageY >= 3 && (cls.key === 'overweight' || cls.key === 'obese')) {
      // 兒科體重管理：使用調整體重（理想體重 + 0.25 * 超出體重），目標為「穩住體重、讓身高拉高」而非節食
      if (wKg > idealWeightAtHeight) {
        calcWeight = idealWeightAtHeight + (wKg - idealWeightAtHeight) * 0.25;
      }
      strategyLabel = cls.key === 'obese' ? '穩重追高・溫和控管' : '減緩增重・讓身高追上';
      strategyNote = '成長期孩童不建議嚴格節食以免影響長高！此熱量採「調整參考體重」估算，目標是維持營養並穩住體重、讓身高自然追上標準曲線。';
    } else if (ageY >= 1 && cls.key === 'underweight') {
      strategyLabel = '追趕成長・高營養密度';
      strategyNote = '孩子目前體重偏輕，建議熱量已納入約 10–15% 追趕成長加成，請透過優質蛋白、全脂乳品與好油脂補足，而非餅乾糖果。';
    } else if (ageY < 1) {
      strategyLabel = '嬰兒期快速成長';
      strategyNote = '1 歲內為人生生長最快速時期，依體重與月齡計算每日熱量與奶量／副食品階段建議。';
    }

    // IOM Pediatric EER 公式
    var rawEer;
    var formulaName;
    if (ageMonths < 4) {
      rawEer = (89 * wKg - 100) + 175;
      formulaName = 'IOM 嬰兒 EER（0–3 個月）';
    } else if (ageMonths < 7) {
      rawEer = (89 * wKg - 100) + 56;
      formulaName = 'IOM 嬰兒 EER（4–6 個月）';
    } else if (ageMonths < 13) {
      rawEer = (89 * wKg - 100) + 22;
      formulaName = 'IOM 嬰兒 EER（7–12 個月）';
    } else if (ageMonths < 36) {
      rawEer = (89 * calcWeight - 100) + 20;
      formulaName = 'IOM 幼兒 EER（1–2 歲）';
    } else if (ageY < 19) {
      var pa = isFemale ? act.girlPA : act.boyPA;
      var growthAdd = ageY < 9 ? 20 : 25;
      if (isFemale) {
        rawEer = 135.3 - (30.8 * ageY) + pa * (10.0 * calcWeight + 934 * hM) + growthAdd;
      } else {
        rawEer = 88.5 - (61.9 * ageY) + pa * (26.7 * calcWeight + 903 * hM) + growthAdd;
      }
      formulaName = 'IOM 兒童青少年 EER（' + act.label + '）';
    } else {
      // 19–20 歲青年：Mifflin-St Jeor
      var bmr = 10 * calcWeight + 6.25 * hCm - 5 * ageY + (isFemale ? -161 : 5);
      rawEer = bmr * act.adultAF;
      formulaName = 'Mifflin-St Jeor 公式（' + act.label + '）';
    }

    // 過輕追趕加成（1 歲以上）
    if (ageY >= 1 && cls.key === 'underweight') {
      var catchUp = Math.min(250, Math.max(100, Math.round(rawEer * 0.12)));
      rawEer += catchUp;
    }

    // 安全下限與四捨五入
    var minFloor = ageMonths < 6 ? 350 : (ageMonths < 12 ? 600 : (ageY < 3 ? 850 : (ageY < 7 ? 1100 : 1200)));
    var targetKcal = Math.max(minFloor, ageMonths < 12 ? Math.round(rawEer / 10) * 10 : round50(rawEer));

    // 三大營養素比例（依台灣 DRIs 第八版 AMDR + 蛋白質 RDA 下限保障）
    var pPct, fPct, cPct;
    if (ageMonths < 12) {
      pPct = 11; fPct = 46; cPct = 43;
    } else if (ageY < 4) {
      pPct = 15; fPct = 33; cPct = 52;
    } else if (cls.key === 'overweight' || cls.key === 'obese') {
      pPct = 18; fPct = 28; cPct = 54;
    } else if (cls.key === 'underweight') {
      pPct = 16; fPct = 32; cPct = 52;
    } else {
      pPct = 16; fPct = 30; cPct = 54;
    }

    var rdaPro = proteinRdaTaiwan(ageMonths, isFemale);
    var proG = Math.max(rdaPro, Math.round((targetKcal * (pPct / 100)) / 4));
    var proKcal = proG * 4;
    var actualPPct = Math.round((proKcal / targetKcal) * 100);
    var fatG = Math.round((targetKcal * (fPct / 100)) / 9);
    var fatKcal = fatG * 9;
    var carbKcal = Math.max(0, targetKcal - proKcal - fatKcal);
    var carbG = Math.round(carbKcal / 4);
    var actualFPct = Math.round((fatKcal / targetKcal) * 100);
    var actualCPct = 100 - actualPPct - actualFPct;

    var water = calcPediatricWater(wKg, ageMonths);
    var isInfant = ageMonths < 12;
    var portions = isInfant ? null : calcSixFoodPortions(targetKcal, ageMonths, cls.key);
    var infantPlan = isInfant ? buildInfantFeedingPlan(ageMonths, wKg, targetKcal) : null;
    var keyNutrients = keyNutrientsForAge(ageMonths, isFemale);

    return {
      isInfant: isInfant,
      targetKcal: targetKcal,
      kcalPerKg: (targetKcal / wKg).toFixed(0),
      formulaName: formulaName,
      activityLabel: ageY < 3 ? '嬰幼兒期免填活動量' : act.label,
      strategyLabel: strategyLabel,
      strategyNote: strategyNote,
      proteinRda: rdaPro,
      macros: {
        carb:    { g: carbG, kcal: carbG * 4, pct: actualCPct },
        protein: { g: proG,  kcal: proG * 4,  pct: actualPPct },
        fat:     { g: fatG,  kcal: fatG * 9,  pct: actualFPct },
      },
      water: water,
      portions: portions,
      infantPlan: infantPlan,
      keyNutrients: keyNutrients,
    };
  }

  /* ---------- 5. 依生長狀態給飲食建議 ---------- */
  // 給定分類與基本資料，回傳 {summary, plate:[六口訣加強項], advice:[具體建議]}
  function buildAdvice(result, input) {
    var cls = classifyBmi(result.percentiles.bmi);
    var advice = [];
    var plateFocus = [];      // 需要加強的「我的餐盤」類別
    var summary = '';

    // 共同基礎：台灣國健署「我的餐盤」均衡原則
    var base = result.ageMonths < 12 ? [
      '1 歲內嬰兒請以母乳或嬰兒配方奶為主食，滿 4–6 個月後依吞嚥發展循序加入含鐵副食品（紅肉泥、蛋黃泥、深綠菜泥）。',
      '1 歲內嚴格避免蜂蜜、生食、整顆堅果，並維持原味不額外加鹽加糖。',
      '定期回兒科健兒門診追蹤身高、體重與頭圍曲線，觀察長期趨勢比單次數字更重要。',
    ] : [
      '依國健署「我的餐盤」六口訣均衡攝取六大類：每天早晚一杯奶、每餐水果拳頭大、菜比水果多一點、飯跟蔬菜一樣多、豆魚蛋肉一掌心、堅果種子一茶匙。',
      '以白開水取代含糖飲料，正餐外不額外吃高油糖零食、點心。',
      '每天至少 60 分鐘中高強度身體活動（如跑步、游泳、球類運動），減少久坐與螢幕時間。',
    ];

    if (cls.key === 'underweight') {
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（體重過輕）。重點在「營養密度」與「足量蛋白質」，而非單純多吃零食。';
      plateFocus = ['protein', 'milk', 'grain'];
      advice = base.concat([
        '提高蛋白質攝取：每餐豆魚蛋肉一掌心，可另加牛奶、豆漿、優格等優質蛋白來源。',
        '選營養密度高的食物（全脂乳製品、酪梨、堅果醬、雞蛋），少量多餐，避開空熱量零食。',
        '全穀雜糧與油脂適度增加，協助熱量與生長所需；固定記錄身高體重變化。',
        '若長期偏低或伴隨食慾不振，建議由營養師評估是否有缺鐵、缺鋅或生長遲緩等問題。',
      ]);
    } else if (cls.key === 'healthy') {
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（健康體位），生長狀況良好。維持均衡飲食與規律運動即可。';
      plateFocus = ['vegetable', 'milk', 'nuts'];
      advice = base.concat([
        '維持「我的餐盤」比例，每餐都有蔬菜、蛋白質與全穀雜糧，避免偏食。',
        '乳品每天 1.5–2 杯，幫助學齡期與青春期骨質密度累積。',
        '固定作息與充足睡眠（學齡童 9–11 小時）對生長激素分泌很重要。',
      ]);
    } else if (cls.key === 'overweight') {
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（過重）。建議從飲食結構與活動量著手，不需極端節食，以免影響身高成長。';
      plateFocus = ['vegetable', 'grain', 'protein'];
      advice = base.concat([
        '飯跟蔬菜一樣多、菜比水果多一點：增加蔬菜佔比，先吃菜再吃飯，自然減少過量澱粉。',
        '主食改為未精製全穀雜糧（糙米、地瓜、燕麥），放慢血糖上升、增加飽足感。',
        '豆魚蛋肉一掌心，以蒸煮取代油炸；避免炸雞、薯條、含糖飲料等高熱量密度食物。',
        '每天身體活動增加到 60 分鐘以上，減少看螢幕時間；以家庭一起運動效果最好。',
      ]);
    } else { // obese
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（肥胖）。重點在於全家一起調整飲食結構與活動量，切勿讓孩子挨餓節食。';
      plateFocus = ['vegetable', 'grain', 'protein', 'fruit'];
      advice = base.concat([
        '以「我的餐盤」為框架重新安排餐盤：蔬菜與全穀為主，蛋白質適量，戒除含糖飲料與零食點心。',
        '採「份量結構調整」而非挨餓：同樣吃三餐，但減少油炸勾芡與精製糖，讓體重穩住、身高繼續長高。',
        '建立家庭共同飲食環境——全家一起執行，比要求孩子單獨改變更有效。',
        '建議預約營養諮詢，由專業營養師依身高體重與活動量給個別化菜單與追蹤。',
      ]);
    }

    // 身高百分位過低提示（生長遲緩篩檢）
    if (result.percentiles.height < 3) {
      advice.push('⚠️ 身高百分位也偏低（第 ' + Math.round(result.percentiles.height) +
        ' 百分位），建議同時留意生長曲線與骨齡，必要時就醫評估。');
    }

    return { classification: cls, summary: summary, plateFocus: plateFocus, advice: advice };
  }

  /* ---------- 6. 匯出 ---------- */
  global.GrowthEngine = {
    normCdf: normCdf,
    normInv: normInv,
    evaluate: evaluate,
    classifyBmi: classifyBmi,
    calcNutrition: calcNutrition,
    buildAdvice: buildAdvice,
    standardFor: standardFor,
    MY_PLATE: MY_PLATE,
    ACTIVITY_LEVELS: ACTIVITY_LEVELS,
    // 取得某指標、某百分位曲線上的取樣點（畫圖用）
    // ageFrom/ageTo 為月齡；standard 會自動依年齡決定（who/cdc）
    curvePoints: function (sex, metric, percentile, ageFrom, ageTo, step, standard) {
      var p = percentile / 100;
      var z = normInv(p);
      var pts = [];
      for (var age = ageFrom; age <= ageTo; age += step) {
        var lms = getLMS(sex, metric, age, standard || standardFor(age));
        if (!lms) continue;
        pts.push([age, calcXfromZ(z, lms.L, lms.M, lms.S)]);
      }
      return pts;
    },
    // 將百分比百分位對應到顏色（綠=健康, 黃=過重, 紅=肥胖/過輕）
    toneColor: function (key) {
      return { good: '#2D6A4F', warn: '#C9A962', alert: '#E76F51', underweight: '#E9A23B' }[key] || '#6B7280';
    },
  };
})(window);
