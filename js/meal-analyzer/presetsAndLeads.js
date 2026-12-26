/**
 * 台灣常見套餐一鍵試算 ＋ 名單收集（Email / FB / LINE）模組
 * 負責冷流量 1 鍵載入真實 TFDA 餐點組合，並處理 Email 訂閱送出至 /api/leads
 */

const PRESET_MEALS = {
  bento_classic: {
    label: '雞腿便當組合',
    items: [
      {
        query: '白飯',
        matchTerms: ['白飯', '蓬萊米飯', '稉米飯'],
        servingG: 200,
        fallback: {
          id: 'preset_rice',
          category: '穀物類',
          name: '白飯（蓬萊米飯）',
          alias: '白飯',
          per100g: {
            calories: 183, protein: 3.1, fat: 0.3, carbs: 41.0, fiber: 0.6, sugar: 0.1,
            sodium: 2, potassium: 42, calcium: 5, iron: 0.2, zinc: 0.6, phosphorus: 43,
            vitaminA: 0, vitaminC: 0, cholesterol: 0,
            aminoAcids: { total: 2900, asp: 265, ser: 152, glu: 545, pro: 138, gly: 132, ala: 168, val: 175, met: 68, ile: 122, leu: 242, tyr: 105, phe: 154, lys: 108, his: 72, arg: 240, trp: 36 }
          }
        }
      },
      {
        query: '雞腿',
        matchTerms: ['雞腿', '肉雞棒棒腿', '棒棒腿', '清腿'],
        servingG: 150,
        fallback: {
          id: 'preset_chicken_leg',
          category: '肉類',
          name: '雞腿（帶皮平均值）',
          alias: '雞腿',
          per100g: {
            calories: 181, protein: 18.6, fat: 11.4, carbs: 0.0, fiber: 0.0, sugar: 0.0,
            sodium: 78, potassium: 245, calcium: 11, iron: 0.9, zinc: 1.7, phosphorus: 176,
            vitaminA: 98, vitaminC: 0, cholesterol: 88,
            aminoAcids: { total: 17800, asp: 1620, ser: 740, glu: 2740, pro: 760, gly: 1080, ala: 1090, val: 870, met: 480, ile: 830, leu: 1410, tyr: 590, phe: 720, lys: 1560, his: 530, arg: 1180, trp: 205 }
          }
        }
      },
      {
        query: '高麗菜',
        matchTerms: ['甘藍', '高麗菜'],
        servingG: 100,
        fallback: {
          id: 'preset_cabbage',
          category: '蔬菜類',
          name: '甘藍平均值（高麗菜）',
          alias: '高麗菜',
          per100g: {
            calories: 23, protein: 1.3, fat: 0.1, carbs: 4.8, fiber: 1.1, sugar: 2.5,
            sodium: 14, potassium: 187, calcium: 47, iron: 0.3, zinc: 0.2, phosphorus: 27,
            vitaminA: 34, vitaminC: 37.7, cholesterol: 0,
            aminoAcids: { total: 980, asp: 120, ser: 52, glu: 260, pro: 48, gly: 42, ala: 54, val: 48, met: 14, ile: 36, leu: 56, tyr: 26, phe: 38, lys: 52, his: 24, arg: 62, trp: 12 }
          }
        }
      },
      {
        query: '滷蛋',
        matchTerms: ['滷蛋', '雞蛋', '蛋'],
        servingG: 55,
        fallback: {
          id: 'preset_braised_egg',
          category: '蛋類',
          name: '滷蛋',
          alias: '雞蛋',
          per100g: {
            calories: 148, protein: 13.5, fat: 9.2, carbs: 2.8, fiber: 0.0, sugar: 0.6,
            sodium: 540, potassium: 135, calcium: 52, iron: 1.8, zinc: 1.3, phosphorus: 192,
            vitaminA: 560, vitaminC: 0, cholesterol: 390,
            aminoAcids: { total: 12800, asp: 1320, ser: 970, glu: 1680, pro: 510, gly: 430, ala: 720, val: 850, met: 410, ile: 690, leu: 1110, tyr: 530, phe: 680, lys: 920, his: 310, arg: 810, trp: 165 }
          }
        }
      },
      {
        query: '豆干',
        matchTerms: ['豆干', '小方豆干', '五香豆干'],
        servingG: 60,
        fallback: {
          id: 'preset_tofu_dry',
          category: '豆類',
          name: '五香豆干',
          alias: '豆干',
          per100g: {
            calories: 161, protein: 17.5, fat: 8.4, carbs: 4.5, fiber: 1.8, sugar: 1.2,
            sodium: 620, potassium: 155, calcium: 273, iron: 2.6, zinc: 1.4, phosphorus: 215,
            vitaminA: 0, vitaminC: 0, cholesterol: 0,
            aminoAcids: { total: 16500, asp: 1920, ser: 890, glu: 3250, pro: 860, gly: 710, ala: 730, val: 820, met: 225, ile: 790, leu: 1340, tyr: 610, phe: 860, lys: 1050, his: 440, arg: 1250, trp: 215 }
          }
        }
      },
      {
        query: '大豆油',
        preferredId: 'M1100101',
        matchTerms: ['大豆油', '沙拉油'],
        servingG: 15,
        fallback: {
          id: 'M1100101',
          category: '油脂類',
          name: '大豆油（烹調用油）',
          alias: '黃豆油,沙拉油',
          per100g: {
            calories: 883.9, protein: 0.0, fat: 100.0, carbs: 0.0, fiber: 0.0, sugar: 0.0,
            sodium: 0, potassium: 0, calcium: 0, iron: 0, zinc: 0, phosphorus: 0,
            vitaminA: 0, vitaminC: 0, cholesterol: 0,
            aminoAcids: { total: 0, asp: 0, ser: 0, glu: 0, pro: 0, gly: 0, ala: 0, val: 0, met: 0, ile: 0, leu: 0, tyr: 0, phe: 0, lys: 0, his: 0, arg: 0, trp: 0 }
          }
        }
      },
      {
        query: null,
        servingG: 2,
        fallback: {
          id: 'preset_table_salt',
          category: '調味料及香辛料類',
          name: '食鹽（烹調用鹽）',
          alias: '精鹽,鹽巴',
          per100g: {
            calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugar: 0,
            sodium: 38758, potassium: 8, calcium: 24, iron: 0.3, zinc: 0.1, phosphorus: 0,
            vitaminA: 0, vitaminC: 0, cholesterol: 0,
            aminoAcids: { total: 0, asp: 0, ser: 0, glu: 0, pro: 0, gly: 0, ala: 0, val: 0, met: 0, ile: 0, leu: 0, tyr: 0, phe: 0, lys: 0, his: 0, arg: 0, trp: 0 }
          }
        }
      }
    ]
  },

  convenience_cut: {
    label: '超商減脂餐',
    items: [
      {
        query: '地瓜',
        matchTerms: ['甘藷', '地瓜', '烤地瓜', '黃肉甘藷'],
        servingG: 150,
        fallback: {
          id: 'preset_sweet_potato',
          category: '澱粉類',
          name: '黃肉甘藷（烤地瓜）',
          alias: '地瓜',
          per100g: {
            calories: 124, protein: 1.4, fat: 0.2, carbs: 29.5, fiber: 2.4, sugar: 6.2,
            sodium: 43, potassium: 296, calcium: 34, iron: 0.5, zinc: 0.3, phosphorus: 44,
            vitaminA: 126, vitaminC: 24.5, cholesterol: 0,
            aminoAcids: { total: 1200, asp: 225, ser: 70, glu: 145, pro: 52, gly: 56, ala: 68, val: 74, met: 24, ile: 54, leu: 86, tyr: 42, phe: 66, lys: 62, his: 28, arg: 64, trp: 22 }
          }
        }
      },
      {
        query: '雞胸肉',
        matchTerms: ['雞胸肉', '肉雞去皮清胸肉', '清胸肉'],
        servingG: 100,
        fallback: {
          id: 'preset_chicken_breast',
          category: '肉類',
          name: '去皮雞胸肉',
          alias: '雞胸肉',
          per100g: {
            calories: 117, protein: 23.3, fat: 1.9, carbs: 0.0, fiber: 0.0, sugar: 0.0,
            sodium: 58, potassium: 340, calcium: 6, iron: 0.4, zinc: 0.7, phosphorus: 228,
            vitaminA: 22, vitaminC: 0, cholesterol: 64,
            aminoAcids: { total: 22500, asp: 2080, ser: 890, glu: 3460, pro: 810, gly: 1060, ala: 1320, val: 1150, met: 620, ile: 1140, leu: 1840, tyr: 780, phe: 910, lys: 2050, his: 740, arg: 1420, trp: 265 }
          }
        }
      },
      {
        query: '雞蛋',
        matchTerms: ['雞蛋', '茶葉蛋', '水煮蛋'],
        servingG: 55,
        fallback: {
          id: 'preset_tea_egg',
          category: '蛋類',
          name: '茶葉蛋／水煮蛋',
          alias: '雞蛋',
          per100g: {
            calories: 135, protein: 12.6, fat: 8.9, carbs: 1.2, fiber: 0.0, sugar: 0.3,
            sodium: 142, potassium: 132, calcium: 48, iron: 1.7, zinc: 1.2, phosphorus: 188,
            vitaminA: 540, vitaminC: 0, cholesterol: 385,
            aminoAcids: { total: 12100, asp: 1260, ser: 920, glu: 1610, pro: 490, gly: 410, ala: 690, val: 810, met: 390, ile: 660, leu: 1060, tyr: 500, phe: 650, lys: 880, his: 295, arg: 780, trp: 158 }
          }
        }
      },
      {
        query: '無糖豆漿',
        matchTerms: ['無糖豆漿', '豆漿'],
        servingG: 300,
        fallback: {
          id: 'preset_soy_milk',
          category: '豆類',
          name: '無糖豆漿',
          alias: '豆漿',
          per100g: {
            calories: 32, protein: 3.4, fat: 1.6, carbs: 1.2, fiber: 0.4, sugar: 0.4,
            sodium: 18, potassium: 122, calcium: 14, iron: 0.5, zinc: 0.3, phosphorus: 46,
            vitaminA: 0, vitaminC: 0, cholesterol: 0,
            aminoAcids: { total: 3200, asp: 375, ser: 175, glu: 635, pro: 168, gly: 138, ala: 142, val: 162, met: 45, ile: 156, leu: 262, tyr: 118, phe: 168, lys: 205, his: 86, arg: 245, trp: 42 }
          }
        }
      }
    ]
  },

  muscle_gain: {
    label: '健身增肌餐',
    items: [
      {
        query: '糙米飯',
        matchTerms: ['糙米飯', '糙米', '白飯'],
        servingG: 200,
        fallback: {
          id: 'preset_brown_rice',
          category: '穀物類',
          name: '糙米飯',
          alias: '糙米飯',
          per100g: {
            calories: 164, protein: 3.5, fat: 1.1, carbs: 35.1, fiber: 1.8, sugar: 0.2,
            sodium: 3, potassium: 108, calcium: 10, iron: 0.6, zinc: 0.9, phosphorus: 112,
            vitaminA: 0, vitaminC: 0, cholesterol: 0,
            aminoAcids: { total: 3200, asp: 298, ser: 168, glu: 612, pro: 152, gly: 155, ala: 188, val: 192, met: 74, ile: 136, leu: 268, tyr: 118, phe: 168, lys: 126, his: 82, arg: 265, trp: 42 }
          }
        }
      },
      {
        query: '鮭魚',
        matchTerms: ['鮭魚', '大西洋鮭魚', '鮭魚腹'],
        servingG: 120,
        fallback: {
          id: 'preset_salmon',
          category: '魚貝類',
          name: '鮭魚（切片）',
          alias: '鮭魚',
          per100g: {
            calories: 208, protein: 20.4, fat: 13.4, carbs: 0.0, fiber: 0.0, sugar: 0.0,
            sodium: 59, potassium: 363, calcium: 9, iron: 0.4, zinc: 0.4, phosphorus: 240,
            vitaminA: 149, vitaminC: 0, cholesterol: 55,
            aminoAcids: { total: 19800, asp: 2030, ser: 810, glu: 2960, pro: 700, gly: 950, ala: 1200, val: 1020, met: 590, ile: 915, leu: 1610, tyr: 670, phe: 775, lys: 1820, his: 585, arg: 1190, trp: 220 }
          }
        }
      },
      {
        query: '青花菜',
        matchTerms: ['青花菜', '花椰菜', '綠花椰'],
        servingG: 120,
        fallback: {
          id: 'preset_broccoli',
          category: '蔬菜類',
          name: '青花菜（綠花椰）',
          alias: '花椰菜',
          per100g: {
            calories: 28, protein: 3.7, fat: 0.2, carbs: 4.9, fiber: 3.1, sugar: 1.5,
            sodium: 25, potassium: 339, calcium: 44, iron: 0.7, zinc: 0.5, phosphorus: 74,
            vitaminA: 632, vitaminC: 75.3, cholesterol: 0,
            aminoAcids: { total: 2700, asp: 285, ser: 138, glu: 515, pro: 122, gly: 105, ala: 132, val: 142, met: 42, ile: 106, leu: 162, tyr: 78, phe: 108, lys: 156, his: 68, arg: 185, trp: 36 }
          }
        }
      },
      {
        query: '毛豆',
        matchTerms: ['毛豆', '毛豆仁'],
        servingG: 80,
        fallback: {
          id: 'preset_edamame',
          category: '豆類',
          name: '毛豆仁',
          alias: '毛豆',
          per100g: {
            calories: 125, protein: 13.8, fat: 4.5, carbs: 10.6, fiber: 5.0, sugar: 2.1,
            sodium: 7, potassium: 620, calcium: 62, iron: 2.8, zinc: 1.1, phosphorus: 190,
            vitaminA: 245, vitaminC: 19.6, cholesterol: 0,
            aminoAcids: { total: 12600, asp: 1450, ser: 675, glu: 2380, pro: 640, gly: 540, ala: 585, val: 650, met: 178, ile: 605, leu: 1020, tyr: 455, phe: 645, lys: 825, his: 345, arg: 960, trp: 165 }
          }
        }
      }
    ]
  }
};

/**
 * 從搜尋結果挑出資料最完整且符合關鍵字的 TFDA 食材
 */
function pickBestPresetFood(rows, matchTerms, preferredId) {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  if (preferredId) {
    const exact = rows.find(r => String(r.id) === String(preferredId));
    if (exact) return toFoodItem(exact);
  }
  const microKeys = ['sodium', 'potassium', 'calcium', 'iron', 'zinc', 'phosphorus', 'vitaminA', 'vitaminC'];

  const candidates = rows.map(toFoodItem).map(food => {
    const id = String(food.id || '');
    const isTFDA = /^[A-R]\d/.test(id);
    const isNF = id.startsWith('NF');
    const nonZeroMicros = microKeys.reduce((acc, k) => acc + (food.per100g[k] > 0 ? 1 : 0), 0);
    const termBoost = (matchTerms || []).some(t =>
      (food.name && food.name.includes(t)) || (food.alias && food.alias.includes(t))
    ) ? 500 : 0;
    const score = (isTFDA ? 1000 : (isNF ? 100 : 0)) + termBoost + nonZeroMicros * 10;
    return { food, score };
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].food;
}

/**
 * 載入指定台灣常見套餐至餐點清單
 * @param {string} presetId
 * @param {HTMLButtonElement} triggerBtn
 */
async function loadPresetMeal(presetId, triggerBtn) {
  const preset = PRESET_MEALS[presetId];
  if (!preset) return;

  const allBtns = document.querySelectorAll('.preset-meal-btn');
  allBtns.forEach(b => {
    b.disabled = true;
    b.classList.remove('is-active');
  });
  if (triggerBtn) triggerBtn.classList.add('is-loading');

  try {
    const resolvedItems = await Promise.all(
      preset.items.map(async (item) => {
        if (item.query && typeof supabaseClient !== 'undefined' && supabaseClient && typeof searchFoods === 'function') {
          try {
            const rows = await searchFoods(item.query);
            const matched = pickBestPresetFood(rows, item.matchTerms, item.preferredId);
            if (matched) {
              return { food: matched, servingG: item.servingG, defaultServingG: item.servingG };
            }
          } catch (_) {
            // 網路異常時改用內建 TFDA 參考數值
          }
        }
        return { food: item.fallback, servingG: item.servingG, defaultServingG: item.servingG };
      })
    );

    AppState.foodList = resolvedItems;
    renderFoodList();
    updateNutrition();

    if (triggerBtn) triggerBtn.classList.add('is-active');
    showToast(`已載入「${preset.label}」，可直接增減食物或修改份量`);

    if (window.MealAnalyzerTracker) {
      window.MealAnalyzerTracker.trackStart({ trigger: 'preset_meal', preset: presetId });
      const total = calcTotal(AppState.foodList);
      window.MealAnalyzerTracker.trackComplete({
        food_count: AppState.foodList.length,
        preset_meal: presetId,
        total_kcal: Math.round(total.calories || 0)
      });
    }

    // 手機版自動平順捲動至右側營養分析結果卡片
    if (window.innerWidth < 992) {
      const resultCard = document.getElementById('nutrition-result-card');
      if (resultCard) {
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  } finally {
    allBtns.forEach(b => {
      b.disabled = false;
      b.classList.remove('is-loading');
    });
  }
}

/**
 * 綁定 3 組台灣套餐按鈕與 Email 名單收集表單
 */
function bindPresetsAndLeads() {
  // 1) 一鍵試算套餐按鈕
  document.querySelectorAll('.preset-meal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      loadPresetMeal(btn.dataset.preset, btn);
    });
  });

  // 2) 營養目標分眾標籤（表單用）
  const goalInput = document.getElementById('lead-goal');
  document.querySelectorAll('.ma-goal-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.ma-goal-chip').forEach(c => {
        c.classList.remove('is-selected');
        c.setAttribute('aria-pressed', 'false');
      });
      chip.classList.add('is-selected');
      chip.setAttribute('aria-pressed', 'true');
      if (goalInput) goalInput.value = chip.dataset.goal || '';
    });
  });

  // 3) Email 名單表單送出
  const form = document.getElementById('meal-lead-form');
  if (!form) return;

  const emailEl = document.getElementById('lead-email');
  const nameEl = document.getElementById('lead-name');
  const consentEl = document.getElementById('lead-consent');
  const hpEl = document.getElementById('lead-website');
  const submitBtn = document.getElementById('btn-lead-submit');
  const msgEl = document.getElementById('lead-form-msg');
  const successBox = document.getElementById('lead-form-success');

  function showFormMsg(text, isError) {
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.className = isError ? 'ma-lead-msg is-error' : 'ma-lead-msg is-ok';
    msgEl.style.display = text ? 'block' : 'none';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showFormMsg('', false);

    const email = (emailEl ? emailEl.value : '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showFormMsg('請輸入有效的電子信箱（例如 name@example.com）', true);
      if (emailEl) emailEl.focus();
      return;
    }

    if (!consentEl || !consentEl.checked) {
      showFormMsg('請先勾選同意接收免費攻略與營養衛教資訊', true);
      if (consentEl) consentEl.focus();
      return;
    }

    const utm = (window.KidsonGA4 && typeof window.KidsonGA4.getUtmContext === 'function')
      ? window.KidsonGA4.getUtmContext()
      : {};
    const mealSummary = typeof buildCompactLeadMealSummary === 'function'
      ? buildCompactLeadMealSummary(AppState.foodList)
      : '';

    const payload = {
      email,
      display_name: (nameEl ? nameEl.value : '').trim(),
      goal_tag: (goalInput ? goalInput.value : '') || '外食減脂控糖',
      source_page: '/meal-analysis',
      utm_source: utm.utm_source || '',
      utm_medium: utm.utm_medium || '',
      utm_campaign: utm.utm_campaign || '',
      utm_content: utm.utm_content || '',
      meal_summary: mealSummary,
      consent_marketing: true,
      website: hpEl ? hpEl.value : ''
    };

    const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>資料送出中…';
    }

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        showFormMsg(data.error || '送出失敗，請檢查信箱格式或稍後再試。', true);
        return;
      }

      // 成功：解鎖攻略區塊並觸發 GA4 標準名單事件 generate_lead
      form.style.display = 'none';
      if (successBox) {
        successBox.style.display = 'block';
      }
      showToast('訂閱成功！免費外食攻略已為您解鎖');

      if (window.KidsonGA4 && typeof window.KidsonGA4.sendEvent === 'function') {
        window.KidsonGA4.sendEvent('generate_lead', {
          event_category: 'conversion',
          tool_id: 't09_meal_analysis',
          tool_name: '餐點營養分析',
          lead_channel: 'email_guide',
          goal_tag: payload.goal_tag,
          has_meal_data: Boolean(mealSummary)
        });
      }
    } catch (_) {
      showFormMsg('網路連線暫時中斷，請稍後再試，或直接追蹤 FB／LINE 取得攻略。', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origBtnHtml;
      }
    }
  });
}
