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
    milk:      { icon: '🥛', name: '乳品', tip: '每天早晚一杯奶',
      detail: '每天 1.5–2 杯（約 360–480 ml）乳製品，補充鈣質與優質蛋白，幫助骨骼發育。' },
    fruit:     { icon: '🍎', name: '水果', tip: '每餐水果拳頭大',
      detail: '每餐约一個拳頭大小的新鲜水果，避免以果汁取代；均衡攝取不同顏色水果。' },
    vegetable: { icon: '🥬', name: '蔬菜', tip: '菜比水果多一點',
      detail: '每餐蔬菜量比水果多一些，深色蔬菜佔一半，提供纖維與維生素。' },
    grain:     { icon: '🍚', name: '全穀雜糧', tip: '飯跟蔬菜一樣多',
      detail: '每餐主食（飯、麵、全榖雜糧）與蔬菜量相當，優先選糙米、全麥等未精製澱粉。' },
    protein:   { icon: '🐟', name: '豆魚蛋肉', tip: '豆魚蛋肉一掌心',
      detail: '每餐蛋白質約一個掌心大小，順序以「豆→魚→蛋→肉」為優先，減少紅肉與加工肉品。' },
    nuts:      { icon: '🌰', name: '堅果種子', tip: '堅果種子一茶匙',
      detail: '每天一茶匙（約 1 份）無調味堅果種子，補充好的油脂與維生素 E。' },
  };

  /* ---------- 5. 依生長狀態給飲食建議 ---------- */
  // 給定分類與基本資料，回傳 {summary, plate:[六口訣加強項], advice:[具體建議]}
  function buildAdvice(result, input) {
    var cls = classifyBmi(result.percentiles.bmi);
    var advice = [];
    var plateFocus = [];      // 需要加強的「我的餐盤」類別
    var summary = '';

    // 共同基礎：台灣國健署「我的餐盤」均衡原則
    var base = [
      '依國健署「我的餐盤」六口訣均衡攝取六大類：每天早晚一杯奶、每餐水果拳頭大、菜比水果多一點、飯跟蔬菜一樣多、豆魚蛋肉一掌心、堅果種子一茶匙。',
      '以白開水取代含糖飲料，正餐外不額外吃零食、点心。',
      '每天至少 60 分鐘中高强度身體活動（如跑步、游泳、球類運動），減少久坐與螢幕時間。',
    ];

    if (cls.key === 'underweight') {
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（體重過輕）。重點在「營養密度」與「足量蛋白質」，而非單純多吃零食。';
      plateFocus = ['protein', 'milk', 'grain'];
      advice = base.concat([
        '提高蛋白質攝取：每餐豆魚蛋肉一掌心，可另加牛奶、豆漿、優格等優質蛋白來源。',
        '選營養密度高的食物（全脂乳製品、酪梨、堅果醬、雞蛋），少量多餐，避開空熱量零食。',
        '全穀雜糧與油脂適度增加，協助熱量與生長所需；固定記錄身高體重變化。',
        '若長期偏低或伴隨食慾不振，建議由營養師評估是否有缺鐵、生長遲緩等問題。',
      ]);
    } else if (cls.key === 'healthy') {
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（健康體位），生長狀況良好。維持均衡飲食與規律運動即可。';
      plateFocus = ['vegetable', 'fruit', 'nuts'];
      advice = base.concat([
        '維持「我的餐盤」比例，每餐都有蔬菜、蛋白質與全穀雜糧，避免偏食。',
        '乳品每天 1.5–2 杯，幫助青春期骨質密度累積。',
        '固定作息與充足睡眠（學齡童 9–11 小時）對生長激素分泌很重要。',
      ]);
    } else if (cls.key === 'overweight') {
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（過重）。建議從飲食結構與活動量著手，不需極端節食，以免影響生長。';
      plateFocus = ['vegetable', 'grain', 'protein'];
      advice = base.concat([
        '飯跟蔬菜一樣多、菜比水果多一點：增加蔬菜佔比，先吃菜再吃飯，自然減少過量澱粉。',
        '主食改為未精製全穀雜糧（糙米、地瓜、燕麥），放慢血糖上升、增加飽足感。',
        '豆魚蛋肉一掌心，以蒸煮取代油炸；避免炸雞、薯條、含糖飲料等高熱量密度食物。',
        '每天身體活動增加到 60 分鐘以上，減少看螢幕時間；以家庭一起運動效果最好。',
      ]);
    } else { // obese
      summary = '孩子 BMI 落在第 ' + Math.round(result.percentiles.bmi) +
        ' 百分位（肥胖）。這不是靠單次節食能解決，建議在營養師或醫師陪同下調整生活型態。';
      plateFocus = ['vegetable', 'grain', 'protein', 'fruit'];
      advice = base.concat([
        '以「我的餐盤」為框架重新安排餐盤：蔬菜與全穀為主，蛋白質適量，戒除含糖飲料與点心。',
        '採「我的餐盤」份量控制而非挨餓：同樣吃三餐，但調整比例與烹調方式（少油、少糖、多蔬）。',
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
    buildAdvice: buildAdvice,
    standardFor: standardFor,
    MY_PLATE: MY_PLATE,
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
