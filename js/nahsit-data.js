/* ============================================================
 * 台灣歷次國民營養健康狀況變遷調查（NAHSIT 1993–2020）前端資料庫
 * 資料來源：衛福部國民健康署 NAHSIT 公開報告、DRIs 第八版、APJCN 2011
 * 僅供一般營養衛教與健康管理參考，不取代醫師診斷與處方治療
 * ============================================================ */
(function (root) {
  'use strict';

  var NAHSIT_DATA = {
  "meta": {
    "title": "台灣歷次國民營養健康狀況變遷調查（NAHSIT）互動圖鑑資料庫",
    "version": "1.0.0",
    "lastUpdated": "2026-12-28",
    "sources": [
      "衛生福利部國民健康署《國民營養健康狀況變遷調查成果報告》（1993-1996、2005-2008、2013-2016、2017-2020）",
      "衛生福利部國民健康署《國人膳食營養素參考攝取量（DRIs）第八版》",
      "Wu SJ, Pan WH, Yeh NH, Chang HY. Trends in nutrient and dietary intake among adults and the elderly: from NAHSIT 1993-1996 to 2005-2008. Asia Pac J Clin Nutr. 2011;20(2):251-265.",
      "Yeh CJ, Chang HY, Pan WH. Time trend of obesity, the metabolic syndrome and related dietary pattern in Taiwan: from NAHSIT 1993-1996 to NAHSIT 2005-2008. Asia Pac J Clin Nutr. 2011;20(2):292-300."
    ],
    "dataMethodology": "本圖鑑全國數值彙整自衛福部國健署歷次 NAHSIT 24 小時飲食回憶法與身體測量公開報告（19 歲以上成人）。分區地圖係依 NAHSIT 多階段分層集束抽樣架構（北部、中部、南部、東部、離島／偏遠分層）對應台灣 22 縣市呈現；凡公開報告未逐期釋出獨立分區均值者，均於資料欄位誠實標註 estimatedFromNational: true，係依全國公開基準與 NAHSIT 文獻發表之區域梯度推估，絕非單一縣市獨立抽樣實測值。",
    "disclaimer": "本圖鑑與營養師解讀文案僅供一般營養衛教與健康管理參考，不取代醫師診斷與處方治療。若有慢性病史（如慢性腎臟病分期、血壓或血糖異常）、處方用藥需求或身體警訊症狀，請回診與醫師、藥師及營養師討論個人化飲食計畫，切勿自行調整或停藥。"
  },
  "periods": [
    {
      "id": "1993-1996",
      "label": "1993–1996 年",
      "shortLabel": "1993-96",
      "headline": "經濟起飛與飲食西化起點：油脂佔比攀升、缺鈣與高鈉初現端倪",
      "highlights": [
        "19 歲以上成人過重及肥胖盛行率（BMI ≥ 24）為 32.7%，尚處於三成出頭。",
        "19–64 歲成人平均每日鈉攝取量已逾 3,500 毫克，鈣攝取量僅約 500 毫克，兩極化營養缺口正式浮現。",
        "三大營養素中脂肪佔總熱量比達 33%–34%，傳統高澱粉、低脂飲食型態開始明顯轉向。"
      ],
      "dietaryContext": "1990 年代中期台灣家庭仍以開伙與傳統市場採買為主，但連鎖速食、西式早餐店與超商開始普及；烹調用油量增加，加上傳統醬油、醃漬物與湯品習慣，使飲食呈現「高鈉、油脂偏高、乳品極少」的初期轉型特徵。"
    },
    {
      "id": "2005-2008",
      "label": "2005–2008 年",
      "shortLabel": "2005-08",
      "headline": "外食與手搖飲擴張期：過重肥胖躍升逾四成、精緻澱粉取代全穀",
      "highlights": [
        "成人過重及肥胖盛行率由 32.7% 大幅躍升至 43.4%，十餘年間增加逾 10 個百分點。",
        "都會區上升坡度相對趨緩，但中部、南部與非高度都會分層之體位超標增幅顯著。",
        "傳統米食與雜糧攝取下滑，烘焙點心、含糖飲料與便利加工食品成為熱量與油脂新來源。"
      ],
      "dietaryContext": "2000 年代後期超商鮮食全面成熟、手搖飲與連鎖餐飲林立，上班族外食與久坐工時拉長。飲食特色為肉類與加工蛋白充裕、精緻醣類與含糖飲品攀升，同時蔬果與全穀攝取相對萎縮。"
    },
    {
      "id": "2013-2016",
      "label": "2013–2016 年",
      "shortLabel": "2013-16",
      "headline": "隱性飢餓浮上檯面：熱量不缺卻嚴重缺鈣、缺纖維與缺維生素 D",
      "highlights": [
        "成人過重及肥胖盛行率續升至 45.4%，健檢紅字與腰圍超標成為中壯年常見議題。",
        "乳品攝取不足 1 份比例高達八至九成，鈣穩居國人攝取最不足礦物質，鎂次之。",
        "13 歲以上全齡膳食纖維攝取量全面低於建議標準，脂溶性維生素 D 不足亦高度普遍。"
      ],
      "dietaryContext": "行動網路與現代都市生活型態定型，多數人三餐高度仰賴便當、麵攤與便利商店，形成「吃得飽、蛋白質夠、但微量營養素與膳食纖維長期入不敷出」的典型隱性飢餓結構。"
    },
    {
      "id": "2017-2020",
      "label": "2017–2020 年",
      "shortLabel": "2017-20",
      "headline": "體位超標正式突破五成：每 2 位成人就有 1 人過重或肥胖",
      "highlights": [
        "19 歲以上成人過重及肥胖盛行率達 50.3%（男性逾六成、女性約四成），首度跨過半數門檻。",
        "19–44 歲成人為鈉攝取最高族群，同時膳食纖維平均僅約 13.9–14.6 公克，約達建議量一半。",
        "19 歲以上成人近六成（約 59.8%）血中 25(OH)D 濃度未達充足標準，育齡女性亦須關注鐵質營養。"
      ],
      "dietaryContext": "美食外送平台興起、居家辦公與室內久坐時間再拉長，日曬機會減少。雖然減醣與健身風氣帶動雞胸肉、無糖茶需求，但整體外食高鈉、少菜、少乳品的結構性落差仍待突破。"
    }
  ],
  "mapMetrics": [
    {
      "id": "overweight_pct",
      "label": "成人過重及肥胖盛行率",
      "unit": "%",
      "referenceLabel": "體位標準：BMI ≥ 24（2017-2020 全國 50.3%）",
      "direction": "lower_better"
    },
    {
      "id": "sodium_mg",
      "label": "成人每日平均鈉攝取量",
      "unit": "mg",
      "referenceLabel": "參考上限：2,400 mg（DRIs 第八版 CDRR 2,300 mg）",
      "direction": "lower_better"
    },
    {
      "id": "calcium_mg",
      "label": "成人每日平均鈣攝取量",
      "unit": "mg",
      "referenceLabel": "DRIs 第八版建議量（AI）：1,000 mg",
      "direction": "higher_better"
    },
    {
      "id": "fiber_g",
      "label": "成人每日平均膳食纖維",
      "unit": "g",
      "referenceLabel": "DRIs 第八版建議量（AI）：25–35 g",
      "direction": "higher_better"
    }
  ],
  "regions": [
    {
      "id": "north",
      "name": "北部都會分層",
      "shortName": "北部",
      "nahsitStrataNote": "對應 NAHSIT 北部第一層（高度都會區）與北部第二層抽樣分層；非單一縣市獨立抽樣實測值。",
      "counties": [
        "基隆市",
        "臺北市",
        "新北市",
        "桃園市",
        "新竹市",
        "新竹縣",
        "宜蘭縣"
      ],
      "regionalInsight": "NAHSIT 追蹤文獻顯示北部高度都會區過重與肥胖上升坡度相對趨緩，乳品與多元生鮮通路可近性較高；但上班族高度外食與久坐，鈉攝取與膳食纖維缺口依然明顯。",
      "metrics": {
        "1993-1996": {
          "overweight_pct": { "value": 31.2, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3620, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 525, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 15.8, "status": "alert", "estimatedFromNational": true }
        },
        "2005-2008": {
          "overweight_pct": { "value": 40.2, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3880, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 545, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 14.4, "status": "alert", "estimatedFromNational": true }
        },
        "2013-2016": {
          "overweight_pct": { "value": 43.1, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3820, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 555, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 14.2, "status": "alert", "estimatedFromNational": true }
        },
        "2017-2020": {
          "overweight_pct": { "value": 47.6, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3860, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 545, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 14.8, "status": "alert", "estimatedFromNational": true }
        }
      }
    },
    {
      "id": "central",
      "name": "中部地區分層",
      "shortName": "中部",
      "nahsitStrataNote": "對應 NAHSIT 中部地區抽樣分層（含部分客家聚落分層）；非單一縣市獨立抽樣實測值。",
      "counties": [
        "苗栗縣",
        "臺中市",
        "彰化縣",
        "南投縣",
        "雲林縣"
      ],
      "regionalInsight": "2005–2008 調查起中部與客家分層體位超標增幅加快，反映飲食與生活型態快速都會化；農業大縣雖鄰近蔬果產地，但日常外食便當與重口味烹調仍使鈉攝取偏高。",
      "metrics": {
        "1993-1996": {
          "overweight_pct": { "value": 32.5, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3710, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 495, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 15.5, "status": "alert", "estimatedFromNational": true }
        },
        "2005-2008": {
          "overweight_pct": { "value": 44.1, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 3960, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 510, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 14.0, "status": "alert", "estimatedFromNational": true }
        },
        "2013-2016": {
          "overweight_pct": { "value": 46.2, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 3910, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 520, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.8, "status": "alert", "estimatedFromNational": true }
        },
        "2017-2020": {
          "overweight_pct": { "value": 51.0, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 3950, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 515, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 14.2, "status": "alert", "estimatedFromNational": true }
        }
      }
    },
    {
      "id": "south",
      "name": "南部地區分層",
      "shortName": "南部",
      "nahsitStrataNote": "對應 NAHSIT 南部地區抽樣分層；非單一縣市獨立抽樣實測值。",
      "counties": [
        "嘉義市",
        "嘉義縣",
        "臺南市",
        "高雄市",
        "屏東縣"
      ],
      "regionalInsight": "南部小吃、羹湯、滷味與手搖飲文化興盛，加上氣候炎熱帶動含糖冷飲頻率，NAHSIT 歷年分析顯示南部成人體位超標增幅明顯，且高鈉湯汁與缺鈣乳品問題並存。",
      "metrics": {
        "1993-1996": {
          "overweight_pct": { "value": 33.4, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3740, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 490, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 15.2, "status": "alert", "estimatedFromNational": true }
        },
        "2005-2008": {
          "overweight_pct": { "value": 45.2, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4010, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 505, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.7, "status": "alert", "estimatedFromNational": true }
        },
        "2013-2016": {
          "overweight_pct": { "value": 47.0, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 3960, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 515, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.6, "status": "alert", "estimatedFromNational": true }
        },
        "2017-2020": {
          "overweight_pct": { "value": 52.1, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4020, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 505, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 14.0, "status": "alert", "estimatedFromNational": true }
        }
      }
    },
    {
      "id": "east",
      "name": "東部地區分層",
      "shortName": "東部",
      "nahsitStrataNote": "對應 NAHSIT 東部地區與部分山地原鄉分層；非單一縣市獨立抽樣實測值。",
      "counties": [
        "花蓮縣",
        "臺東縣"
      ],
      "regionalInsight": "東部與原鄉分層在歷次 NAHSIT 體位統計中過重及肥胖盛行率長期居前段，與城鄉資源落差、高熱量加工食品與飲品普及有關；建議善用在地深色蔬菜與豆製品強化日常膳食纖維與鈣質。",
      "metrics": {
        "1993-1996": {
          "overweight_pct": { "value": 37.8, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3890, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 465, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 14.8, "status": "alert", "estimatedFromNational": true }
        },
        "2005-2008": {
          "overweight_pct": { "value": 48.5, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4120, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 480, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.5, "status": "alert", "estimatedFromNational": true }
        },
        "2013-2016": {
          "overweight_pct": { "value": 50.8, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4080, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 490, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.4, "status": "alert", "estimatedFromNational": true }
        },
        "2017-2020": {
          "overweight_pct": { "value": 55.2, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4100, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 485, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.6, "status": "alert", "estimatedFromNational": true }
        }
      }
    },
    {
      "id": "islands",
      "name": "離島分層（澎湖／金門／連江）",
      "shortName": "離島",
      "nahsitStrataNote": "對應 NAHSIT 澎湖分層及後續納管離島樣本；因樣本數較小，數值係依全國基準與區域特性彙整，非單一縣市獨立實測值。",
      "counties": [
        "澎湖縣",
        "金門縣",
        "連江縣"
      ],
      "regionalInsight": "離島地區受海運物流與氣候限制，冬季生鮮葉菜選擇較有限、醃漬與乾貨保存食材比例較高，易呈現高鈉與膳食纖維不足；相對地，在地小魚乾與海產若善加搭配，有助補充日常鈣質與蛋白質。",
      "metrics": {
        "1993-1996": {
          "overweight_pct": { "value": 34.5, "status": "caution", "estimatedFromNational": true },
          "sodium_mg": { "value": 3850, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 510, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.9, "status": "alert", "estimatedFromNational": true }
        },
        "2005-2008": {
          "overweight_pct": { "value": 44.8, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4050, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 520, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 12.9, "status": "alert", "estimatedFromNational": true }
        },
        "2013-2016": {
          "overweight_pct": { "value": 47.4, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4010, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 525, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 12.8, "status": "alert", "estimatedFromNational": true }
        },
        "2017-2020": {
          "overweight_pct": { "value": 51.8, "status": "alert", "estimatedFromNational": true },
          "sodium_mg": { "value": 4030, "status": "alert", "estimatedFromNational": true },
          "calcium_mg": { "value": 520, "status": "alert", "estimatedFromNational": true },
          "fiber_g": { "value": 13.2, "status": "alert", "estimatedFromNational": true }
        }
      }
    }
  ],
  "nutrients": [
    {
      "id": "calories",
      "name": "每日總熱量",
      "unit": "kcal",
      "dri": {
        "male": 2250,
        "female": 1750,
        "ul": null
      },
      "driLabel": "成人稍低至適度活動量參考：男 2,100–2,400 / 女 1,650–1,900 kcal",
      "direction": "range",
      "statusTag": "青壯年偏高、活動量不足",
      "methodologyNote": "1993-1996 與 2017-2020 採 NAHSIT 24 小時飲食回憶公開平均值（2017-2020 19-44 歲男 2,471 / 女 1,848 kcal；45-64 歲男 2,371 / 女 1,752 kcal；65+ 採 65-74 與 75+ 加權彙整）。",
      "series": {
        "1993-1996": { "all": 1886, "male": 2203, "female": 1569, "19-44": 1955, "45-64": 1820, "65+": 1590 },
        "2005-2008": { "all": 1985, "male": 2310, "female": 1660, "19-44": 2080, "45-64": 1915, "65+": 1650 },
        "2013-2016": { "all": 2045, "male": 2365, "female": 1725, "19-44": 2125, "45-64": 1995, "65+": 1715 },
        "2017-2020": { "all": 2095, "male": 2380, "female": 1810, "19-44": 2160, "45-64": 2062, "65+": 1745 }
      },
      "dietitianInsight": "從 1993 年到 2020 年，台灣成人每日平均熱量呈現溫和上升，其中 19–44 歲青壯年男性平均達 2,471 大卡為各年齡之冠。然而過重及肥胖率突破 50.3% 的關鍵，往往不是單純吃得極多，而是外食油脂與含糖飲料推高熱量密度，疊加現代人久坐少動造成的能量失衡。",
      "taiwanFoodTips": [
        "手搖飲改選無糖茶或鮮奶茶（無額外加糖與珍珠），單杯即可減少約 200–350 大卡空熱量。",
        "自助餐主菜優先挑滷雞腿、蒸魚或白斬雞，避開裹粉油炸與糖醋勾芡，輕鬆省下 150–250 大卡。",
        "65 歲以上長輩總熱量隨年齡遞減，反而要留意「吃不夠」，可採少量多餐確保營養密度。"
      ]
    },
    {
      "id": "fat_pct",
      "name": "脂肪佔總熱量比",
      "unit": "%",
      "dri": {
        "male": 30,
        "female": 30,
        "ul": 30
      },
      "driLabel": "DRIs 第八版 AMDR 建議區間：佔總熱量 20%–30%",
      "direction": "range",
      "statusTag": "長期高於建議上限",
      "methodologyNote": "依據 NAHSIT 1993-1996（男 33.5%、女 34.4%）至 2017-2020（全齡多落於 28%–35%，65+ 降至約 28%）公開產熱比彙整。",
      "series": {
        "1993-1996": { "all": 34.0, "male": 33.5, "female": 34.4, "19-44": 34.8, "45-64": 33.1, "65+": 29.8 },
        "2005-2008": { "all": 33.2, "male": 32.8, "female": 33.6, "19-44": 34.2, "45-64": 32.0, "65+": 28.9 },
        "2013-2016": { "all": 32.6, "male": 32.1, "female": 33.1, "19-44": 33.8, "45-64": 31.5, "65+": 28.5 },
        "2017-2020": { "all": 32.4, "male": 31.9, "female": 32.9, "19-44": 33.6, "45-64": 31.4, "65+": 28.4 }
      },
      "dietitianInsight": "三十年來台灣成人脂肪產熱比長期盤旋在 31%–34%，高於 DRIs 建議的 20%–30% 上限。這並非全是炒菜油所致，很大比例藏在蛋餅、蔥抓餅、烘焙麵包、三層肉便當與油炸小吃中的隱藏油脂與飽和脂肪。",
      "taiwanFoodTips": [
        "早餐店減少蔥抓餅、鐵板麵與美乃滋塗醬，改選里肌蛋吐司（去醬）或超商地瓜配無糖豆漿。",
        "麵攤小菜以豆干、海帶、燙青菜（少肉燥）取代炸豆腐、控肉或大腸，減少額外飽和脂肪。",
        "日常適量以原味無調味堅果（每日 1 湯匙）或鯖魚、鮭魚作為優質不飽和脂肪酸來源。"
      ]
    },
    {
      "id": "protein",
      "name": "蛋白質",
      "unit": "g",
      "dri": {
        "male": 70,
        "female": 60,
        "ul": null
      },
      "driLabel": "DRIs 第八版：1.1 g/kg 體重（約男 70 g / 女 60 g；71 歲以上 1.2 g/kg）",
      "direction": "higher_better",
      "statusTag": "整體充裕、高齡層須留意",
      "methodologyNote": "1993-1996 公開均值為男 82.6 g、女 61.6 g；2017-2020 蛋白質約佔總熱量 16%–17%，各年齡層克數依對應熱量與產熱比彙整。",
      "series": {
        "1993-1996": { "all": 72.1, "male": 82.6, "female": 61.6, "19-44": 76.0, "45-64": 68.5, "65+": 58.2 },
        "2005-2008": { "all": 76.5, "male": 87.2, "female": 65.8, "19-44": 81.4, "45-64": 72.6, "65+": 61.0 },
        "2013-2016": { "all": 80.2, "male": 91.5, "female": 68.9, "19-44": 85.2, "45-64": 76.8, "65+": 63.8 },
        "2017-2020": { "all": 83.4, "male": 94.8, "female": 72.0, "19-44": 88.6, "45-64": 80.5, "65+": 65.4 }
      },
      "dietitianInsight": "蛋白質有助於組織的修復、可用於肌肉生長。台灣青壯年整體蛋白質攝取量多數充裕甚至偏高，但來源常過度集中於紅肉與加工肉品；相對地，65 歲以上長輩因牙口或食慾下降，仍需注意三餐均勻攝取優質蛋白。",
      "taiwanFoodTips": [
        "依「豆魚蛋肉一掌心」優先順序，多用板豆腐、毛豆、魚類與雞蛋取代香腸、培根等加工肉。",
        "超商快速補蛋白可選無糖高纖豆漿、茶葉蛋、蒸蛋或舒肥雞胸肉，方便控制油脂。",
        "銀髮族每餐都要有至少 1 份軟質蛋白（如蒸魚、嫩豆腐、豆花），幫助維持日常體力。"
      ]
    },
    {
      "id": "sodium",
      "name": "鈉",
      "unit": "mg",
      "dri": {
        "male": 2300,
        "female": 2300,
        "ul": 2400
      },
      "driLabel": "衛福部參考上限 2,400 mg（約 6 g 鹽）；DRIs 第八版 CDRR 2,300 mg",
      "direction": "lower_better",
      "statusTag": "全齡普遍嚴重超標",
      "methodologyNote": "1993-1996 公開均值男 3,821 mg、女 3,569 mg；2017-2020 19-44 歲為全齡最高族群（年輕成人可達 4,100–4,600 mg），65+ 略降但仍超標。",
      "series": {
        "1993-1996": { "all": 3695, "male": 3821, "female": 3569, "19-44": 3890, "45-64": 3610, "65+": 3180 },
        "2005-2008": { "all": 3960, "male": 4280, "female": 3640, "19-44": 4210, "45-64": 3820, "65+": 3290 },
        "2013-2016": { "all": 3910, "male": 4210, "female": 3610, "19-44": 4180, "45-64": 3760, "65+": 3210 },
        "2017-2020": { "all": 3940, "male": 4260, "female": 3620, "19-44": 4250, "45-64": 3780, "65+": 3150 }
      },
      "dietitianInsight": "鈉是台灣歷次 NAHSIT 最頑強的「超標紅字」指標，成人平均長期落在建議上限的 1.5 至 1.8 倍，尤其 19–44 歲外食青壯年最為顯著。除了食鹽本身，麵湯、滷汁、沙茶醬、火鍋料與超商微波食品才是看不見的鈉大宗。",
      "taiwanFoodTips": [
        "吃牛肉麵、拉麵或鍋燒意麵時「吃料不喝湯」，單碗即可少攝取 800–1,500 毫克鈉。",
        "自助餐與便當避免把滷汁淋滿白飯，沾醬（醬油膏、辣椒醬）改用沾取而非直接淋灑。",
        "採買超商食品養成看「營養標示」的習慣，單餐主食鈉含量盡量挑選 800–1,000 毫克以下品項。"
      ]
    },
    {
      "id": "calcium",
      "name": "鈣",
      "unit": "mg",
      "dri": {
        "male": 1000,
        "female": 1000,
        "ul": 2500
      },
      "driLabel": "DRIs 第八版 AI：男女成人皆為 1,000 mg（上限 UL 2,500 mg）",
      "direction": "higher_better",
      "statusTag": "全台缺乏最嚴重礦物質",
      "methodologyNote": "1993-1996 公開均值男 504 mg、女 496 mg；2017-2020 19-44 歲男約 530–550 mg、女約 480–505 mg，30 年來幾乎停滯在建議量五成左右。",
      "series": {
        "1993-1996": { "all": 500, "male": 504, "female": 496, "19-44": 495, "45-64": 510, "65+": 485 },
        "2005-2008": { "all": 520, "male": 538, "female": 502, "19-44": 512, "45-64": 532, "65+": 515 },
        "2013-2016": { "all": 528, "male": 546, "female": 510, "19-44": 518, "45-64": 542, "65+": 525 },
        "2017-2020": { "all": 518, "male": 538, "female": 498, "19-44": 508, "45-64": 535, "65+": 518 }
      },
      "dietitianInsight": "鈣有助於維持骨骼與牙齒的正常發育及健康，並幫助血液正常的凝固功能與肌肉心臟的正常收縮。然而跨度近 30 年的四次 NAHSIT 顯示，國人平均鈣攝取量始終卡在 500 毫克上下，僅達建議量一半，主因是高達八至九成成人每日乳品攝取不足 1 份。",
      "taiwanFoodTips": [
        "落實「早晚一杯奶」：超商買 240 mL 鮮奶、無糖優酪乳或起司片，每份可補約 240–260 毫克鈣。",
        "豆製品優先選「傳統板豆腐、五香豆干、小方豆干」（以硫酸鈣凝固，鈣含量遠高於嫩豆腐與豆漿）。",
        "麵攤與自助餐多點深綠色蔬菜（芥藍、莧菜、小白菜）並搭配小魚乾或黑芝麻粉（1 湯匙約 140 毫克鈣）。"
      ]
    },
    {
      "id": "fiber",
      "name": "膳食纖維",
      "unit": "g",
      "dri": {
        "male": 32,
        "female": 26,
        "ul": null
      },
      "driLabel": "DRIs 第八版 AI：每 1,000 kcal 建議 14 g（成人約 25–35 g）",
      "direction": "higher_better",
      "statusTag": "全齡全面未達標",
      "methodologyNote": "1993-1996 原始報告僅列粗纖維（男 5.0 g、女 5.2 g），此處依當年蔬果與穀類結構對應膳食纖維估計呈現；2017-2020 採國健署公開 19-44 歲男 14.6 g、女 13.9 g 及中高齡分層彙整。",
      "series": {
        "1993-1996": { "all": 15.4, "male": 16.0, "female": 14.8, "19-44": 15.2, "45-64": 16.1, "65+": 14.6 },
        "2005-2008": { "all": 14.0, "male": 14.5, "female": 13.5, "19-44": 13.6, "45-64": 14.8, "65+": 13.8 },
        "2013-2016": { "all": 13.8, "male": 14.2, "female": 13.4, "19-44": 13.5, "45-64": 14.6, "65+": 13.9 },
        "2017-2020": { "all": 14.3, "male": 14.6, "female": 13.9, "19-44": 14.2, "45-64": 15.1, "65+": 14.4 }
      },
      "dietitianInsight": "膳食纖維可促進腸道蠕動、增加飽足感，並使糞便比較柔軟而易於排出。NAHSIT 2017–2020 顯示 19–44 歲成人每日僅攝取約 13.9–14.6 公克，距離建議值仍有超過 10 公克的巨大缺口，與白飯、白麵等精緻澱粉過多、外食蔬菜份量偏少直接相關。",
      "taiwanFoodTips": [
        "主食至少三分之一替換為未精製全穀雜糧：如自助餐選糙米飯、五穀飯，或超商烤地瓜、玉米。",
        "外食每餐刻意加點一份燙青菜或滷味青菜（如木耳、金針菇、花椰菜、地瓜葉），補齊蔬菜份數。",
        "水果優先選帶皮或高纖品項（如芭樂、奇異果、蘋果、火龍果），每次 1 拳頭大，不以果汁取代。"
      ]
    },
    {
      "id": "vitamin_d",
      "name": "維生素 D（飲食攝取）",
      "unit": "µg",
      "dri": {
        "male": 10,
        "female": 10,
        "ul": 50
      },
      "driLabel": "DRIs 第八版 AI：19–50 歲 10 µg（400 IU）／51 歲以上 15 µg（600 IU）；UL 50 µg",
      "direction": "higher_better",
      "statusTag": "近六成成人血中不足",
      "methodologyNote": "1993-1996 與 2005-2008 台灣食物成分資料庫尚未全面完整建置維生素 D 飲食欄位，早期數值標記為推估參考；2017-2020 除飲食攝取外，血液檢驗顯示 19 歲以上約 59.8% 血中 25(OH)D < 30 ng/mL。",
      "series": {
        "1993-1996": { "all": 5.4, "male": 5.9, "female": 4.9, "19-44": 5.3, "45-64": 5.6, "65+": 5.1 },
        "2005-2008": { "all": 5.8, "male": 6.4, "female": 5.2, "19-44": 5.7, "45-64": 6.0, "65+": 5.5 },
        "2013-2016": { "all": 6.2, "male": 6.9, "female": 5.5, "19-44": 6.4, "45-64": 6.2, "65+": 5.8 },
        "2017-2020": { "all": 6.5, "male": 7.4, "female": 5.6, "19-44": 7.1, "45-64": 6.3, "65+": 5.9 }
      },
      "dietitianInsight": "維生素 D 能增進鈣吸收、幫助骨骼與牙齒的生長發育，並有助於維持神經、肌肉的正常生理。雖然台灣位於亞熱帶，但室內辦公、通勤撐傘防曬與天然維生素 D 食材吃得少，導致 2017–2020 調查中近六成成人血中濃度未達理想標準，女性族群又較男性更需留意。",
      "taiwanFoodTips": [
        "每週安排 2–3 次富含油脂的魚類（如鮭魚、鯖魚、秋刀魚），為日常天然維生素 D 優質來源。",
        "日常多利用日曬乾香菇、黑木耳與全蛋（含蛋黃），搭配少量油脂烹調有助脂溶性營養素吸收。",
        "避開正午烈日，每週數次於上午 10 點前或下午 3 點後適度戶外日曬 10–15 分鐘（手腳未塗防曬）。"
      ]
    },
    {
      "id": "magnesium",
      "name": "鎂",
      "unit": "mg",
      "dri": {
        "male": 380,
        "female": 320,
        "ul": 350
      },
      "driLabel": "DRIs 第八版 RDA：男 380 mg / 女 320 mg（非食物補充劑 UL 350 mg）",
      "direction": "higher_better",
      "statusTag": "缺口僅次於鈣的礦物質",
      "methodologyNote": "依據 NAHSIT 2013-2016 與 2017-2020 報告（19-44 歲平均約達 RDA 60%–70%，45-64 歲略高）及歷次全穀蔬果趨勢彙整。",
      "series": {
        "1993-1996": { "all": 248, "male": 272, "female": 224, "19-44": 242, "45-64": 258, "65+": 236 },
        "2005-2008": { "all": 236, "male": 259, "female": 213, "19-44": 228, "45-64": 248, "65+": 229 },
        "2013-2016": { "all": 234, "male": 256, "female": 212, "19-44": 225, "45-64": 246, "65+": 231 },
        "2017-2020": { "all": 238, "male": 261, "female": 215, "19-44": 230, "45-64": 250, "65+": 234 }
      },
      "dietitianInsight": "鎂有助於骨骼與牙齒的正常發育、有助於維持醣類的正常代謝，以及心臟、肌肉及神經的正常功能。NAHSIT 顯示鎂是國人缺乏嚴重度僅次於鈣的礦物質，19–44 歲外食族平均僅達建議量六至七成，反映精製白米取代全穀與堅果攝取不足。",
      "taiwanFoodTips": [
        "每日吃一小把（約 1 湯匙）原味無調味堅果種子，特別是南瓜籽、腰果、杏仁與黑芝麻。",
        "葉綠素核心即含鎂，每餐至少夾取一份深綠色葉菜（菠菜、莧菜、地瓜葉、空心菜）。",
        "主食多輪替糙米、燕麥、紫米與紅豆、毛豆等豆類，同時補齊鎂與膳食纖維。"
      ]
    },
    {
      "id": "iron",
      "name": "鐵",
      "unit": "mg",
      "dri": {
        "male": 10,
        "female": 15,
        "ul": 40
      },
      "driLabel": "DRIs 第八版 RDA：男 10 mg / 育齡女 15 mg（51 歲以上女 10 mg；UL 40 mg）",
      "direction": "range",
      "statusTag": "育齡女性須關注鐵質需求",
      "methodologyNote": "24 小時飲食回憶顯示成人平均攝取量表面多接近建議值，但 2017-2020 血液指標指出 15-44 歲育齡女性仍有約二成面臨貧血風險，須兼顧吸收率。",
      "series": {
        "1993-1996": { "all": 13.0, "male": 14.5, "female": 11.5, "19-44": 12.6, "45-64": 13.4, "65+": 11.8 },
        "2005-2008": { "all": 13.2, "male": 14.8, "female": 11.6, "19-44": 12.8, "45-64": 13.6, "65+": 12.0 },
        "2013-2016": { "all": 13.4, "male": 15.0, "female": 11.8, "19-44": 13.0, "45-64": 13.8, "65+": 12.2 },
        "2017-2020": { "all": 13.5, "male": 15.1, "female": 11.9, "19-44": 13.1, "45-64": 13.9, "65+": 12.4 }
      },
      "dietitianInsight": "鐵有助於正常紅血球的形成，也是構成血紅素與肌紅素的重要成分，有助於氧氣的輸送與利用。雖然台灣成年男性飲食鐵普遍充足，但 19–44 歲育齡女性平均攝取仍低於 15 毫克建議值，加上生理期流失與茶飲單寧影響吸收，常出現體內鐵存量偏低情形。",
      "taiwanFoodTips": [
        "育齡女性可適量攝取吸收率較佳的血基質鐵來源，如瘦牛肉、豬血湯、文蛤、牡蠣或鴨血。",
        "素食或偏好吃植物鐵（紅莧菜、黑豆、紫菜）時，餐後搭配富含維生素 C 的芭樂、奇異果或柑橘增進吸收。",
        "飯前飯後 1 小時內盡量避開濃茶與黑咖啡，減少單寧酸與多酚干擾膳食鐵質吸收。"
      ]
    }
  ]
};

  root.NAHSIT_DATA = NAHSIT_DATA;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NAHSIT_DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);