/* ============================================================
 * 台灣低 FODMAP 食物檢查互動清單 × 三階段追蹤表 — 資料與引擎
 * 收錄 108 項台灣常見食材、外食小吃、超商食物與保健品陷阱
 * 參考實證：
 *   - Monash University Low FODMAP Diet Clinical Protocol (3-Phase)
 *   - Rome IV Diagnostic Criteria & ACG Clinical Guideline for IBS (2021)
 *   - CARIBS Trial (Nybacka S et al., The Lancet Gastroenterology & Hepatology, 2024)
 *   - Halmos EP et al., Gastroenterology, 2014
 * 法規遵循：嚴守食安法第 28 條與營養師法，僅供衛教與飲食自我觀察，
 *          不宣稱食品療效，不取代腸胃科醫師診斷與治療。
 * ============================================================ */
(function (global) {
  'use strict';

  var FODMAP_GROUPS = {
    fructans: { id: 'fructans', name: '果聚醣', en: 'Fructans', color: '#B5473A', short: '蒜/洋蔥/小麥/蔥白/菊苣' },
    gos:      { id: 'gos',      name: '半乳寡糖', en: 'GOS', color: '#A8642A', short: '豆漿/毛豆/腰果/嫩豆腐' },
    lactose:  { id: 'lactose',  name: '乳糖', en: 'Lactose', color: '#3B6F8C', short: '鮮奶/冰淇淋/拿鐵' },
    fructose: { id: 'fructose', name: '過量果糖', en: 'Excess Fructose', color: '#9C4D6E', short: '蘋果/芒果/蜂蜜/手搖果糖' },
    sorbitol: { id: 'sorbitol', name: '山梨醇', en: 'Sorbitol', color: '#6E5A94', short: '無糖口香糖/蘋果/水梨/桃子' },
    mannitol: { id: 'mannitol', name: '甘露醇', en: 'Mannitol', color: '#5A7848', short: '烤地瓜/菇類/白花椰菜' }
  };

  var CATEGORIES = [
    { id: 'all', label: '全部 108 項' },
    { id: 'convenience', label: '超商與台灣外食' },
    { id: 'veg', label: '蔬菜與辛香料' },
    { id: 'protein', label: '豆魚蛋肉蛋白' },
    { id: 'grain', label: '主食與全穀雜糧' },
    { id: 'fruit', label: '台灣常見水果' },
    { id: 'dairy_drink', label: '乳品與手搖飲' },
    { id: 'sauce_sup', label: '醬料・堅果・保健品' }
  ];

  // 輔助建構函式：簡潔定義 108 項台灣食物
  // light: 'green' | 'yellow' | 'red'
  // load: 每個 FODMAP 次族群的「單份負荷值」（0 = 無, 0.35 = 微量, 0.65 = 黃燈邊界, 1.1+ = 單項即超標紅燈）
  // 疊加規則：同餐任一 FODMAP 次族群加總 >= 1.0 即觸發「FODMAP 疊加警告」！
  function item(id, name, cat, light, serving, cutoff, load, swapId, swapText, tip, conv) {
    return {
      id: id,
      name: name,
      category: cat,
      light: light,
      serving: serving,
      cutoff: cutoff,
      load: load || {},
      fodmaps: Object.keys(load || {}),
      swapId: swapId || null,
      swapText: swapText || '',
      tip: tip || '',
      isConvenience: Boolean(conv)
    };
  }

  var FOODS = [
    /* ========== 一、超商與台灣外食（18 項） ========== */
    item('tw_sweet_potato', '超商烤地瓜（夯番薯）', 'convenience', 'yellow', '75g（約半條小地瓜）',
      '≤75g 綠燈；100g 黃燈（甘露醇）；≥150g（整條中大條）轉紅燈！', { mannitol: 0.65 },
      'tw_onigiri_plain', '改選鹽味御飯糰或茶葉蛋＋小份白飯，或嚴格只吃半條小地瓜',
      '超商最常見隱形地雷！很多人以為地瓜很健康，整條 200g 吃下去甘露醇爆表。', true),
    item('tw_tea_egg', '超商茶葉蛋／溫泉蛋', 'convenience', 'green', '1–2 顆',
      '純蛋白質幾乎零 FODMAP，外食族最安心的隨手點心。', {},
      null, '', '注意部分溏心蛋滷汁含洋蔥粉，但一般茶葉蛋安全性極高。', true),
    item('tw_chicken_plain', '超商舒肥雞胸肉（原味／海鹽）', 'convenience', 'green', '1 包（約 100g）',
      '純雞肉＋鹽為零 FODMAP；購買前務必翻背面成分表確認無蒜粉、洋蔥粉。', {},
      null, '', '優先挑選「原味、海鹽、義式香草（無蒜）」口味。', true),
    item('tw_chicken_garlic', '超商舒肥雞胸肉（蒜味／黑胡椒洋蔥）', 'convenience', 'red', '避免（第 1 階段）',
      '調味醃料常含大蒜粉、洋蔥粉（高果聚醣濃縮來源），極易誘發脹氣。', { fructans: 1.1 },
      'tw_chicken_plain', '換成「原味／海鹽舒肥雞胸肉」',
      '外食族最常踩雷！粉狀蒜粉／洋蔥粉比新鮮蒜頭更濃縮。', true),
    item('tw_onigiri_plain', '超商御飯糰（鮭魚／鹽味／鮪魚）', 'convenience', 'green', '1 顆',
      '白米與海苔皆為低 FODMAP；避開含美乃滋洋蔥碎或蒜味燒肉醬口味即可。', {},
      null, '', '早餐趕時間時，鹽味鮭魚飯糰＋茶葉蛋是黃金低 FODMAP 組合。', true),
    item('tw_oden_radish', '超商關東煮（白蘿蔔／蛋／杏鮑菇除外）', 'convenience', 'green', '白蘿蔔 1 塊＋玉米筍',
      '白蘿蔔、水煮蛋、海帶結本身低 FODMAP；但高湯偶含洋蔥萃取，勿整碗喝完湯。', {},
      null, '', '避開高麗菜捲（常含洋蔥碎與豬肉調味）與黑輪火鍋料。', true),
    item('tw_soymilk_unsweet', '超商無糖豆漿（全豆壓榨）', 'convenience', 'red', '避免（第 1 階段）',
      '台灣市售全豆豆漿含大量半乳寡糖（GOS），250ml 即屬紅燈產氣來源！', { gos: 1.2 },
      'dr_lactose_free_milk', '換成「無乳糖鮮奶」或「大豆蛋白分離型豆奶」',
      '許多人戒鮮奶改喝豆漿卻更脹氣，正是因為全豆豆漿高 GOS！', true),
    item('tw_bento_rice', '便當白飯＋主菜去醬（滷雞腿／烤鯖魚）', 'convenience', 'green', '白飯 1 碗＋原味主菜',
      '白米、原味烤魚／白斬雞零 FODMAP；關鍵是避開蒜蓉醬、滷汁洋蔥與高麗菜大量。', {},
      null, '', '點便當請老闆「不要淋滷汁、不要蒜泥」，配菜選青江菜、胡蘿蔔炒蛋、蒸蛋。', true),
    item('tw_yangchun_noodle', '麵攤陽春麵／乾意麵（含油蔥酥）', 'convenience', 'red', '避免（第 1 階段）',
      '小麥麵條（果聚醣）＋紅蔥頭油蔥酥（超高果聚醣）雙重疊加，標準脹氣餐！', { fructans: 1.4 },
      'tw_rice_noodle', '換成「純米粉湯／粄條（請老闆不加蒜泥、不加油蔥酥）」',
      '麵攤點餐口訣：「不要油蔥、不要蒜泥、改加青蔥綠段」。', true),
    item('tw_rice_noodle', '純米粉／粄條／河粉（去油蔥蒜泥）', 'convenience', 'green', '1 碗（熟重約 180g）',
      '100% 純米製品不含小麥果聚醣；提醒店家去油蔥、去蒜泥、改加白胡椒與蔥綠。', {},
      null, '', '外食麵攤最棒的替代主食！搭配清燙小白菜＋滷蛋或切板豆腐。', true),
    item('tw_dumpling', '水餃／鍋貼（高麗菜韭菜豬肉）', 'convenience', 'red', '避免（第 1 階段）',
      '小麥外皮＋韭菜／蔥白／高麗菜／薑蒜調味，幾乎集齊果聚醣大地雷。', { fructans: 1.35 },
      'tw_bento_rice', '改選白飯便當或純米粉＋滷蛋／板豆腐',
      '即使只吃 6 顆水餃，內餡蔥白與麵皮也常讓敏感腸胃半小時內咕嚕作響。', true),
    item('tw_beef_noodle', '紅燒牛肉麵', 'convenience', 'red', '避免（第 1 階段）',
      '紅燒湯頭常以大量洋蔥、大蒜、豆瓣醬熬煮，加上小麥麵條與高油脂刺激。', { fructans: 1.45 },
      'tw_rice_noodle', '改選清燉牛肉湯配白飯或純米粉（不喝蒜香重油湯）',
      'IBS-D 腹瀉型特別容易被紅燒高油＋辣豆瓣誘發飯後急瀉。', true),
    item('tw_oyster_vermicelli', '蚵仔麵線／大腸麵線', 'convenience', 'red', '避免（第 1 階段）',
      '紅麵線為小麥製品，且湯底必加大量蒜泥、紅蔥酥與高油勾芡。', { fructans: 1.3 },
      'tw_rice_noodle', '改選清湯米粉或蛤蜊薑絲湯配白飯',
      '蒜泥是麵線靈魂，卻是低 FODMAP 第 1 階段頭號產氣地雷。', true),
    item('tw_scallion_pancake', '蔥油餅／蛋餅（一般小麥餅皮）', 'convenience', 'red', '避免（第 1 階段）',
      '小麥麵皮＋大量蔥白＋高油脂煎製，雙重果聚醣加上油脂刺激腸蠕動。', { fructans: 1.25 },
      'tw_onigiri_plain', '早餐改選「超商鮭魚飯糰＋茶葉蛋」或「米漢堡（無洋蔥）」',
      '台灣早餐店若想吃蛋餅，可先暫改純米飯糰或歐姆蛋＋生菜。', true),
    item('tw_luwei_prince', '滷味王子麵／科學麵', 'convenience', 'red', '避免（第 1 階段）',
      '油炸小麥麵體（果聚醣）＋滷味蒜汁／酸菜，高油又高果聚醣。', { fructans: 1.2 },
      'gr_glass_noodle', '滷味主食改選「純冬粉」或「白飯」，請店家不加蒜泥酸菜',
      '滷味攤選「板豆腐＋鳥蛋＋白蘿蔔＋小白菜＋純冬粉」就能吃很飽！', true),
    item('tw_fried_chicken', '鹹酥雞／鹽酥雞（含蒜片洋蔥粉）', 'convenience', 'red', '避免（第 1 階段）',
      '醃料含大量蒜粉五香粉＋生蒜片＋高油脂油炸，腹瀉型與脹氣型皆高風險。', { fructans: 1.2 },
      'tw_chicken_plain', '改選原味烤雞串／舒肥雞胸肉（單純海鹽胡椒）',
      '高油脂本身雖非 FODMAP，但會強烈刺激胃結腸反射引發急便。', true),
    item('tw_sweet_potato_ball', '夜市地瓜球（QQ 蛋）', 'convenience', 'yellow', '6–8 顆內',
      '地瓜粉＋少量地瓜泥油炸；小份甘露醇偏低但油炸易脹氣，整包吃易疊加。', { mannitol: 0.55 },
      'fr_strawberry', '點心改選新鮮草莓／奇異果或米餅',
      '油脂含量高，建議第 1 階段盡量少碰油炸點心。', true),
    item('tw_convenience_salad', '超商生菜沙拉（和風柚子／無洋蔥醬）', 'convenience', 'green', '1 盒（挑掉洋蔥絲／蘋果片）',
      '美生菜、小黃瓜、小番茄、胡蘿蔔皆綠燈；務必避開凱撒醬（含蒜）與洋蔥絲。', {},
      null, '', '搭和風醬或單純橄欖油＋少許鹽，再配一包原味雞胸肉就是超商滿分餐！', true),

    /* ========== 二、蔬菜與辛香料（22 項） ========== */
    item('vg_scallion_green', '青蔥（只取綠段）', 'veg', 'green', '75g（一把蔥綠都安全）',
      '【台灣料理救星】果聚醣幾乎全集中在蔥白，青蔥綠段為 Monash 認證綠燈！', {},
      null, '', '自己煮菜或麵攤點餐「只要蔥綠不要蔥白」，保有香氣又不脹氣。', false),
    item('vg_scallion_white', '青蔥（蔥白段）', 'veg', 'red', '避免（第 1 階段）',
      '蔥白富含超高濃度果聚醣，僅 16g（約 1 根蔥白）即紅燈！', { fructans: 1.25 },
      'vg_scallion_green', '一鍵改用「青蔥綠段」取蔥香',
      '蔥白 vs 蔥綠是台灣廚房最實用的低 FODMAP 切點知識。', false),
    item('vg_garlic', '大蒜／蒜頭／蒜泥', 'veg', 'red', '避免（第 1 階段）',
      '大蒜是全球最高果聚醣食材之一，僅 1 瓣（3g）即強烈產氣紅燈！', { fructans: 1.4 },
      'vg_garlic_oil', '一鍵改用「蒜味橄欖油（濾掉蒜粒）」取蒜香！',
      '果聚醣「溶於水、不溶於油」：用油爆香蒜頭後把蒜粒撈掉，油完全零 FODMAP！', false),
    item('vg_garlic_oil', '蒜味橄欖油（爆香後完全濾除蒜粒）', 'veg', 'green', '1–2 湯匙',
      '果聚醣不溶於油脂，濾乾淨蒜塊後的蒜油為 100% 零 FODMAP 綠燈！', {},
      null, '', '低 FODMAP 料理靈魂神器，讓炒青菜與拌飯恢復台灣味！', false),
    item('vg_onion', '洋蔥（白／黃／紫洋蔥）', 'veg', 'red', '避免（第 1 階段）',
      '極高果聚醣，即使煮到軟爛、溶進咖哩或洋蔥湯裡，果聚醣仍完全溶於湯水中。', { fructans: 1.45 },
      'vg_scallion_green', '改用青蔥綠段、薑絲或韭黃以外的香草（九層塔）提香',
      '千萬別以為「把洋蔥挑掉只喝湯」就沒事，果聚醣已全部溶在湯裡！', false),
    item('vg_shallot', '紅蔥頭／油蔥酥', 'veg', 'red', '避免（第 1 階段）',
      '台菜靈魂但果聚醣極高，僅 6g（半茶匙油蔥酥）即紅燈。', { fructans: 1.35 },
      'vg_garlic_oil', '改用「蒜味油＋白胡椒＋青蔥綠段」取代油蔥酥',
      '乾麵、肉燥、燙青菜淋油蔥酥都是台灣外食頭號隱形地雷。', false),
    item('vg_chives_chinese', '韭菜／韭菜花', 'veg', 'red', '避免（第 1 階段）',
      '蔥屬高果聚醣蔬菜（注意：歐美細香蔥 Chives 綠燈，但台灣韭菜 Garlic chives 高風險需小心）。', { fructans: 1.15 },
      'vg_scallion_green', '改選青蔥綠段或九層塔／香菜提味',
      '水餃、蒼蠅頭、炒下水常見韭菜，第 1 階段建議先避開。', false),
    item('vg_cabbage', '台灣高麗菜（綠高麗菜）', 'veg', 'yellow', '≤75g（約煮熟半碗）',
      '≤75g 綠燈；100–130g 黃燈（果聚醣／山梨醇）；≥150g（整盤大火快炒）轉紅燈！', { fructans: 0.6, sorbitol: 0.45 },
      'vg_bokchoy', '想吃滿滿一大盤青菜時，改選「小白菜／青江菜／菠菜」',
      '高麗菜不是不能吃，但便當一大格＋火鍋狂涮很容易超過 75g 切點。', false),
    item('vg_broccoli', '綠花椰菜（只吃花球部）', 'veg', 'yellow', '≤75g 花球（約 4–5 朵）',
      '花球 ≤75g 綠燈，但花椰菜「粗梗」富含過量果糖，切點遠低於花球！', { fructose: 0.55 },
      'vg_spinach', '換成「菠菜／小白菜／胡蘿蔔」可安心吃足量',
      '如果吃花椰菜容易脹氣，先把硬梗削掉、只吃 4–5 朵花球試試。', false),
    item('vg_cauliflower', '白花椰菜（含花椰菜米）', 'veg', 'red', '避免（第 1 階段）',
      '富含甘露醇（Mannitol），半碗即紅燈；減脂族常吃花椰菜米卻狂脹氣就是它！', { mannitol: 1.25 },
      'gr_white_rice', '減醣可改用「白米減半＋櫛瓜／小黃瓜／菠菜」取代花椰菜米',
      '很多減脂上班族把飯換成花椰菜米反而脹氣絞痛，這就是典型甘露醇地雷。', false),
    item('vg_bokchoy', '小白菜／青江菜', 'veg', 'green', '75–100g（煮熟約半～大半碗）',
      '75g 內為清爽綠燈蔬菜，自助餐與滷味最友善的葉菜選擇。', {},
      null, '', '請店家燙青菜時「不要淋蒜泥與油蔥」，改淋少許純醬油與香油。', true),
    item('vg_spinach', '菠菜', 'veg', 'green', '75g（煮熟約半碗）',
      'Monash 認證低 FODMAP 綠燈葉菜，富含葉酸與鎂。', {},
      null, '', '清炒薑絲或燙熟拌芝麻油都很安心。', false),
    item('vg_water_spinach', '空心菜（蕹菜）', 'veg', 'green', '75–100g（煮熟約大半碗）',
      '台灣熱炒與便當常見低 FODMAP 綠燈蔬菜；記得「不加蒜頭炒」改用薑絲！', {},
      null, '', '熱炒空心菜常放大量蒜末，外食可改點薑絲炒或清燙。', true),
    item('vg_sweet_potato_leaf', '地瓜葉', 'veg', 'green', '75g（煮熟約半碗）',
      '台灣自助餐常見綠葉菜，嫩葉清燙耐受度佳（避開蒜泥與肉燥油蔥）。', {},
      null, '', '地瓜葉 ≠ 烤地瓜，地瓜葉本身甘露醇極低，放心吃！', true),
    item('vg_lettuce_a', 'A 菜／大陸妹／美生菜', 'veg', 'green', '75–100g',
      '水分高、發酵性極低的綠燈生菜／葉菜，適合當作每日主要蔬菜基底。', {},
      null, '', '生食若腸胃偏寒易絞痛，可改為快炒或涮湯。', true),
    item('vg_carrot', '胡蘿蔔（紅蘿蔔）', 'veg', 'green', '75–150g（無偵測到 FODMAP）',
      'Monash 實測幾乎零 FODMAP，煮湯、炒蛋、沙拉都能放心大口吃！', {},
      null, '', '非常適合拿來幫排骨湯、雞湯增添自然甜味，取代洋蔥！', false),
    item('vg_cucumber', '小黃瓜／大黃瓜', 'veg', 'green', '75g（約半條）',
      '≤75g 綠燈清爽蔬果（超大份 >150g 才有微量果糖），涼拌記得不加蒜末。', {},
      null, '', '便當配菜或超商沙拉的安全蔬菜。', true),
    item('vg_tomato', '牛番茄（一般大番茄）', 'veg', 'green', '65g（約半顆中型番茄）',
      '≤65g 綠燈；注意聖女小番茄 >5 顆或濃縮番茄糊（紅醬）會因過量果糖轉黃紅燈。', { fructose: 0.3 },
      null, '', '番茄炒蛋用半顆牛番茄非常安全，但義大利麵濃番茄紅醬要小心。', false),
    item('vg_bell_pepper', '紅甜椒／青椒', 'veg', 'yellow', '青椒 75g 綠 / 紅甜椒 43g 綠',
      'Monash 新版更新：紅甜椒 >43g 含過量果糖；青椒耐受度較高（75g 綠燈）。', { fructose: 0.55 },
      'vg_carrot', '改選胡蘿蔔、小黃瓜或青椒絲配色',
      '彩椒切點在 Monash 更新後下修，同餐避免再搭高果糖水果。', false),
    item('vg_enoki', '金針菇／香菇／杏鮑菇', 'veg', 'red', '避免（第 1 階段；僅蠔菇／秀珍菇 75g 綠）',
      '絕大多數台灣火鍋菇類含大量甘露醇，吃幾口就容易脹氣放屁！', { mannitol: 1.3 },
      'vg_baby_corn', '改選「玉米筍」或「秀珍菇／鮑魚菇（75g 內綠燈）」',
      '火鍋族必記！想吃菇類請改挑「秀珍菇（Oyster mushroom）」或罐頭切片洋菇。', false),
    item('vg_baby_corn', '玉米筍（帶殼／去殼）', 'veg', 'green', '75g（約 5–6 根）',
      '75g 內為低 FODMAP 綠燈，口感脆甜、火鍋與超商關東煮好朋友。', {},
      null, '', '比一般甜玉米安全得多（甜玉米半根就含山梨醇）。', true),
    item('vg_asparagus', '蘆筍／秋葵（大量）', 'veg', 'red', '避免（第 1 階段）',
      '蘆筍僅 2–3 根即含過量果糖與果聚醣；秋葵 >75g 含果聚醣。', { fructans: 0.9, fructose: 0.8 },
      'vg_bokchoy', '改選四季豆（75g 綠）、小白菜或菠菜',
      '排餐配菜常見蘆筍，第 1 階段先暫避。', false),

    /* ========== 三、豆魚蛋肉與植物蛋白（14 項） ========== */
    item('pr_firm_tofu', '板豆腐／傳統老豆腐', 'protein', 'green', '170g（約半盒～2/3 塊）',
      '【關鍵差異】板豆腐製作時經過「加壓排水」，把水溶性的半乳寡糖（GOS）大多排掉了，屬綠燈！', {},
      null, '', '素食者與外食滷味最棒的低 FODMAP 植物蛋白來源！', true),
    item('pr_silken_tofu', '嫩豆腐／絹豆腐／雞蛋豆腐', 'protein', 'red', '避免（第 1 階段）',
      '嫩豆腐「未經加壓排水」，完整保留大豆中的水溶性半乳寡糖（GOS），吃半盒即紅燈！', { gos: 1.2 },
      'pr_firm_tofu', '一鍵換成「板豆腐／傳統豆腐」或「原味豆干」',
      '板豆腐（綠）vs 嫩豆腐（紅）是台灣人最容易搞混的經典對照！', true),
    item('pr_dried_tofu', '原味豆干／小方干（去蒜醬）', 'protein', 'green', '2–3 片（約 80–100g）',
      '脫水壓製過程已去除多數 GOS，原味滷豆干為綠燈（避開五香蒜汁與沙茶）。', {},
      null, '', '黑白切、滷味攤點原味豆干＋海帶＋滷蛋非常安心。', true),
    item('pr_edamame', '毛豆（去莢豆仁）', 'protein', 'yellow', '≤90g（約半碗豆仁）',
      '≤90g 綠燈，但居酒屋整盤吃超過 150g 會累積果聚醣與 GOS 轉黃紅燈。', { gos: 0.55, fructans: 0.35 },
      'pr_firm_tofu', '單餐想吃足量植物蛋白時改搭板豆腐或蒸蛋',
      '記得避開「蒜味黑胡椒毛豆」，選原味鹽水毛豆並控制半碗內！', true),
    item('pr_soybeans', '黃豆／黑豆／紅豆／綠豆（全豆）', 'protein', 'red', '避免（第 1 階段）',
      '全穀豆類富含極高半乳寡糖（GOS）與果聚醣，紅豆湯、綠豆湯、豆花都易產氣。', { gos: 1.4, fructans: 0.7 },
      'pr_firm_tofu', '蛋白質換板豆腐／雞蛋；甜湯換愛玉（無蜂蜜）或仙草',
      '豆類中的 GOS 人體缺乏分解酵素，必然進大腸快速發酵產氣。', false),
    item('pr_chicken', '原味雞肉（雞胸／去皮雞腿）', 'protein', 'green', '1–2 掌心（100–150g）',
      '純動物性蛋白質零碳水、零 FODMAP，安全性滿分。', {},
      null, '', '烹調用薑片、米酒、海鹽、迷迭香或蔥綠即可。', false),
    item('pr_pork', '原味豬肉（里肌／瘦絞肉）', 'protein', 'green', '1–2 掌心（100–150g）',
      '純瘦肉零 FODMAP；腹瀉型（IBS-D）避免過肥控肉／三層肉以免油脂誘發急瀉。', {},
      null, '', '自煮瓜仔肉或絞肉拌飯，請用「蔥綠＋薑末＋純醬油」取代蒜末。', false),
    item('pr_fish', '鮭魚／鯖魚／吳郭魚／鯛魚片', 'protein', 'green', '1–2 掌心（100–150g）',
      '零 FODMAP 且富含抗發炎 Omega-3 脂肪酸，對腸道黏膜與整體健康極友善。', {},
      null, '', '清蒸破布子、薑絲魚湯或鹽烤鮭魚皆為滿分選擇。', false),
    item('pr_egg', '雞蛋（水煮／蒸蛋／荷包蛋）', 'protein', 'green', '1–2 顆',
      '零 FODMAP 優質蛋白質，早餐與便當萬用安全牌。', {},
      null, '', '蒸蛋加少許胡蘿蔔丁與柴魚高湯，溫和又好消化。', true),
    item('pr_seafood', '蝦仁／蛤蜊／透抽／花枝', 'protein', 'green', '1 掌心（100g）',
      '純海鮮零 FODMAP；外食炒海鮮記得請店家「不要爆炒蒜頭洋蔥」，改薑絲清燙。', {},
      null, '', '薑絲蛤蜊湯是外食族最溫和暖胃的低 FODMAP 湯品！', true),
    item('pr_meatball', '貢丸／香腸／火鍋丸餃類', 'protein', 'red', '避免（第 1 階段）',
      '加工肉漿常添加大蒜粉、洋蔥粉、小麥澱粉與乳糖保水劑，成分不透明易踩雷。', { fructans: 1.05 },
      'pr_chicken', '火鍋改選「原塊肉片、鯛魚片、蛤蜊、板豆腐、蛋」',
      '看包裝成分表：凡出現「辛香料（蒜粉／洋蔥）、乳清粉、菊糖」都建議先避。', true),
    item('pr_braised_beef', '滷牛腱／滷味肉片（濃滷包）', 'protein', 'yellow', '60–80g（去濃湯汁）',
      '牛肉本身零 FODMAP，但市售滷包常熬入大量洋蔥、大蒜與紅蔥頭。', { fructans: 0.6 },
      'pr_fish', '改選清蒸魚、白斬雞（去蔥油蒜蓉）或原味舒肥肉',
      '若自己滷，用八角、花椒、月桂葉、薑片、純醬油＋冰糖就完全低 FODMAP！', true),
    item('pr_soy_isolate', '無糖大豆分離蛋白粉（Soy Protein Isolate）', 'protein', 'green', '1 匙（30g）',
      '「分離」製程已將豆類碳水與 GOS 徹底移除（注意：非「濃縮」大豆蛋白！）。', {},
      null, '', '乳糖不耐又想補蛋白的健身族，選「分離乳清」或「分離大豆蛋白」皆綠燈。', false),
    item('pr_mock_meat', '素肉／素雞／素火腿（濃縮大豆蛋白）', 'protein', 'red', '避免（第 1 階段）',
      '多以濃縮大豆蛋白（保留 GOS）或小麥麵筋（麵輪／烤麩含果聚醣）加上素食調味料製成。', { gos: 1.1, fructans: 0.8 },
      'pr_firm_tofu', '素食蛋白質改選「板豆腐、原味豆干、雞蛋（蛋奶素）」',
      '吃素卻容易脹氣的人，避開麵輪、烤麩與素肉往往改善非常顯著！', false),

    /* ========== 四、全穀雜糧與主食（14 項） ========== */
    item('gr_white_rice', '白米飯／白粥', 'grain', 'green', '1 碗（160–200g）',
      '幾乎零 FODMAP、最好消化吸收的主食基底，IBS 急性不適期首選。', {},
      null, '', '外食最穩定的安全主食，不論便當或自助餐隨手可得。', true),
    item('gr_brown_rice', '糙米飯／紫米飯', 'grain', 'green', '1 碗（160–180g）',
      '低 FODMAP 綠燈全穀；便祕型（IBS-C）適合，但腹瀉發作期若怕粗糠刺激可先改白飯。', {},
      null, '', '想補纖維又怕產氣，糙米比全麥麵包安全得多！', true),
    item('gr_potato', '馬鈴薯（蒸／烤／水煮）', 'grain', 'green', '1 顆中型（150g）',
      '零 FODMAP 根莖主食（避開洋蔥粉薯條、奶油白醬馬鈴薯泥）。', {},
      null, '', '溫和且含鉀，非常適合腹瀉型 IBS 補充體力。', false),
    item('gr_taro', '台灣芋頭（蒸熟）', 'grain', 'yellow', '≤85g（約半碗切塊）',
      '≤85g 綠燈；超過 120g（如整碗芋頭排骨湯或芋泥甜品）易因過量果糖／果聚醣轉黃紅燈。', { fructans: 0.6 },
      'gr_potato', '改選馬鈴薯或白米飯，或控制芋頭 3–4 小塊以內',
      '火鍋芋頭控制 2–3 塊即可享受口感不脹氣。', false),
    item('gr_pumpkin', '日本南瓜／栗子南瓜', 'grain', 'green', '75g（約半碗）',
      '日本南瓜（Kabocha）75g 綠燈；注意台灣長形金瓜／奶油南瓜超過 45g 含甘露醇與 GOS！', { mannitol: 0.35 },
      null, '', '南瓜種類差異很大，第 1 階段控制半碗以內較穩妥。', false),
    item('gr_oats', '大燕麥片（傳統／即食燕麥）', 'grain', 'yellow', '≤52g（約半杯乾重）',
      '≤52g 綠燈且含水溶性 β-葡聚醣；超過 75g（超大碗）會累積果聚醣與 GOS 轉黃燈！', { fructans: 0.55, gos: 0.45 },
      'gr_white_rice', '控制單次乾重 40–50g（約 5–6 湯匙），並避開加鮮奶改配無乳糖奶',
      '燕麥對便祕型很好，但一次泡太大碗＋加鮮奶就容易脹氣。', true),
    item('gr_pure_rice_noodle', '純米炊粉／新竹純米粉', 'grain', 'green', '1 碗（熟重 180g）',
      '純稻米製成零果聚醣（選購包裝注意「含米量 100%」，調和米粉常混玉米澱粉但通常也低 FODMAP）。', {},
      null, '', '取代小麥麵條的最佳台灣在地主食！', false),
    item('gr_glass_noodle', '純綠豆冬粉／寬粉', 'grain', 'green', '1 把（乾重 40g）',
      '綠豆澱粉經水洗精製已去除 GOS，為低 FODMAP 綠燈（避開重油辣湯與蒜泥）。', {},
      null, '', '滷味攤、火鍋店取代王子麵與烏龍麵的救星！', true),
    item('gr_wheat_bread', '一般白吐司／小麥麵包（2 片以上）', 'grain', 'red', '超過 1 片即黃紅燈',
      '小麥富含果聚醣；1 片薄吐司（24g）屬勉強邊界，2 片以上（一份三明治／厚片）即紅燈！', { fructans: 1.15 },
      'gr_sourdough', '改選「傳統長時間發酵酸種麵包」或「超商白米御飯糰」',
      '重點不是麩質過敏，而是小麥裡的「果聚醣（Fructans）」在產氣！', true),
    item('gr_sourdough', '傳統慢發酵酸種麵包（Sourdough）', 'grain', 'green', '2 片（約 52g）',
      '長時間乳酸菌發酵會自然分解小麥中的果聚醣，獲 Monash 認證低 FODMAP 綠燈！', {},
      null, '', '購買時確認是「天然酵母慢發酵」，而非加醋調味的偽酸種麵包。', false),
    item('gr_wheat_noodle', '小麥麵條（拉麵／烏龍麵／義大利麵）', 'grain', 'red', '超過半碗即紅燈',
      '一般小麥麵 1 碗（150g 熟重）果聚醣明顯超標，外食吃完整碗拉麵／義大利麵常劇烈脹氣。', { fructans: 1.25 },
      'tw_rice_noodle', '改選「純米粉、河粉、冬粉、純蕎麥麵（100% 蕎麥）或白飯」',
      '若非常想吃義大利麵，市售「無麩質糙米／玉米義大利麵」為綠燈！', true),
    item('gr_corn', '甜玉米／玉米罐頭', 'grain', 'yellow', '≤38g（約半根小玉米）',
      '≤38g（約 2 湯匙玉米粒）綠燈；啃完一整根水煮玉米（>75g）山梨醇轉紅燈！', { sorbitol: 0.65 },
      'vg_baby_corn', '改選「玉米筍」（5–6 根皆綠燈）',
      '夜市烤玉米（整根＋蒜味沙茶醬）是雙重紅燈地雷！', true),
    item('gr_quinoa', '紅／白藜麥', 'grain', 'green', '1 碗熟重（155g）',
      'Monash 認證低 FODMAP 綠燈全穀，蛋白質與礦物質豐富。', {},
      null, '', '健康餐盒常見藜麥飯，對 IBS 族群非常友善。', true),
    item('gr_rice_cake', '原味米餅／純米鍋巴（無蒜洋蔥粉）', 'grain', 'green', '2–4 片',
      '純稻米製成零 FODMAP，下午茶嘴饞想咬脆脆零食的安全替代。', {},
      null, '', '注意避開「海苔洋蔥粉、起司蒜味」調味米果！', true),

    /* ========== 五、台灣常見水果（16 項） ========== */
    item('fr_green_kiwi', '綠奇異果', 'fruit', 'green', '2 顆（150g）',
      '【便祕型 IBS-C 實證首選！】Monash 綠燈且臨床研究證實每天 2 顆綠奇異果可溫和改善便祕不產氣！', {},
      null, '', '超商與超市隨手買得到，腸躁便祕族的黃金水果。', true),
    item('fr_gold_kiwi', '黃金奇異果', 'fruit', 'green', '2 顆（150g）',
      '同樣為低 FODMAP 綠燈水果，維生素 C 豐富、口感較甜順口。', {},
      null, '', '不愛綠奇異果酸味者的好選擇。', true),
    item('fr_strawberry', '新鮮草莓', 'fruit', 'green', '5 顆（65g）',
      '≤65g 綠燈（注意一次吃掉一整盒 >100g 會因過量果糖轉黃紅燈）。', { fructose: 0.3 },
      null, '', '控制在 5–6 顆以內當餐後水果很安心。', false),
    item('fr_blueberry', '藍莓', 'fruit', 'green', '40g（約一小把 25–30 顆）',
      '≤40g 綠燈，富含花青素且不易產氣。', {},
      null, '', '搭無乳糖優格或燕麥（50g 內）是很棒的早餐。', false),
    item('fr_orange', '柳丁／茂谷柑／橘子', 'fruit', 'green', '1 顆中型（130g）',
      'Monash 認證低 FODMAP 綠燈水果（切忌打成多顆濃縮柳橙汁，果汁會果糖爆表！）。', {},
      null, '', '吃原型橘瓣保留纖維，不要喝市售還原柳橙汁。', true),
    item('fr_papaya', '木瓜（新鮮切塊）', 'fruit', 'green', '1 碗（140g）',
      '低 FODMAP 綠燈水果，含木瓜酵素且溫和好消化（但木瓜牛奶含鮮奶乳糖需小心！）。', {},
      null, '', '吃原味切塊木瓜很安全；喝木瓜牛奶記得換無乳糖鮮奶。', false),
    item('fr_dragonfruit', '火龍果（白肉／紅肉）', 'fruit', 'green', '1 顆中型（330g）',
      'Monash 認證全綠燈！水分與水溶性纖維高，對便祕型 IBS-C 非常友善。', {},
      null, '', '台灣盛產又便宜的低 FODMAP 寶藏水果！', false),
    item('fr_pineapple', '台灣鳳梨', 'fruit', 'green', '1 碗（140g）',
      '≤140g（約 1 碗切塊）綠燈；一次吃半顆（>200g）會累積果聚醣轉黃燈。', { fructans: 0.3 },
      null, '', '控制在 1 個拳頭大小即可。', false),
    item('fr_guava', '芭樂（熟芭樂 vs 未熟青脆芭樂）', 'fruit', 'yellow', '半顆熟芭樂（約 90g）',
      'Monash 測試顯示熟芭樂 90g 綠燈，但未熟青脆芭樂果聚醣較高且籽粗硬易刺激腸道！', { fructans: 0.55 },
      'fr_green_kiwi', '敏感期可改選綠奇異果、橘子或去籽熟芭樂半顆',
      '吃芭樂怕脹氣便祕的人，記得挖掉硬籽並控制半顆份量。', true),
    item('fr_banana_unripe', '微青未全熟香蕉（蒂頭微綠）', 'fruit', 'green', '1 根中型（100g）',
      '【關鍵熟成度切點】剛轉黃、無黑斑的香蕉幾乎無果聚醣，為超商綠燈水果！', {},
      null, '', '超商挑香蕉記得挑「外皮亮黃、蒂頭微綠、無梅花斑點」的那一根！', true),
    item('fr_banana_ripe', '熟透長斑點香蕉（梅花斑）', 'fruit', 'red', '超過 1/3 根即紅燈',
      '香蕉越熟，澱粉轉化並累積大量果聚醣！整根熟斑點香蕉（100g）直接轉紅燈！', { fructans: 1.15 },
      'fr_banana_unripe', '一鍵換成「微青未全熟香蕉」或「木瓜／橘子」',
      '超商香蕉熟度一念之差，綠燈直接變紅燈！', true),
    item('fr_apple', '蘋果（青／紅蘋果）', 'fruit', 'red', '避免（第 1 階段）',
      '同時含「過量果糖＋山梨醇」雙重高 FODMAP，僅切 2 片（25g）就可能引發絞痛！', { fructose: 1.2, sorbitol: 1.1 },
      'fr_orange', '改選「柳丁／橘子」或「綠奇異果」',
      '「一天一蘋果」對腸躁症急性期反而常是脹氣元兇。', true),
    item('fr_pear', '水梨／蜜梨', 'fruit', 'red', '避免（第 1 階段）',
      '高過量果糖＋超高山梨醇，產氣與促瀉效果極強。', { fructose: 1.25, sorbitol: 1.3 },
      'fr_dragonfruit', '改選「火龍果」或「木瓜」',
      '許多人吃水梨拉肚子，就是典型山梨醇滲透性腹瀉。', false),
    item('fr_watermelon', '西瓜', 'fruit', 'red', '避免（第 1 階段）',
      '同時含「果聚醣＋過量果糖＋甘露醇」三重大地雷，半碗即紅燈！', { fructans: 1.0, fructose: 1.1, mannitol: 1.0 },
      'fr_strawberry', '改選「草莓（5 顆）、哈密瓜（120g 綠）或鳳梨（1 碗）」',
      '夏天解渴別吃西瓜，改吃冰涼火龍果或哈密瓜（3/4 碗內）。', false),
    item('fr_mango', '台灣愛文芒果', 'fruit', 'red', '避免（第 1 階段；≤40g 才綠）',
      '高過量果糖水果，吃 1/3 顆以上即紅燈，芒果冰更疊加煉乳乳糖！', { fructose: 1.25 },
      'fr_papaya', '改選「木瓜」或「鳳梨（1 碗）」',
      '愛文芒果冰＝高果糖＋高乳糖＋冰冷刺激，IBS 絕對大地雷。', false),
    item('fr_lychee_peach', '水蜜桃／櫻桃／荔枝／龍眼', 'fruit', 'red', '避免（第 1 階段）',
      '核果與夏季高甜水果富含山梨醇與過量果糖，吃 3–5 顆就易脹氣。', { sorbitol: 1.2, fructose: 0.9 },
      'fr_blueberry', '改選「藍莓（40g）」、「草莓」或「奇異果」',
      '水果乾（葡萄乾、芒果乾、紅棗）因濃縮糖分，FODMAP 更高務必避開！', false),

    /* ========== 六、乳品與手搖飲（12 項） ========== */
    item('dr_lactose_free_milk', '無乳糖鮮奶（乳糖水解鮮奶）', 'dairy_drink', 'green', '1 杯（250ml）',
      '已以乳糖酶分解乳糖，保留鮮奶完整鈣質與蛋白質，台灣全聯／好市多皆可購得。', {},
      null, '', '台灣成人乳糖不耐盛行率高，換無乳糖鮮奶往往第一週就超有感！', true),
    item('dr_milk', '一般鮮奶／保久乳（全脂／低脂）', 'dairy_drink', 'red', '避免（第 1 階段）',
      '含高量乳糖（Lactose），1 杯 250ml 即紅燈，常導致飯後腹鳴與急瀉。', { lactose: 1.3 },
      'dr_lactose_free_milk', '一鍵換成「無乳糖鮮奶」或「無糖杏仁奶」',
      '拿鐵、鮮奶茶、牛奶麥片都會喝進大量乳糖。', true),
    item('dr_greek_yogurt', '無糖希臘優格（無乳糖／過濾型）', 'dairy_drink', 'yellow', '≤23g 綠 / 無乳糖版 170g 綠',
      '一般無糖優格仍殘留乳糖（>23g 轉黃紅燈）；請優先選標示「無乳糖」版本。', { lactose: 0.7 },
      'dr_lactose_free_milk', '改選「無乳糖優格」或「無乳糖鮮奶」',
      '市售調味優酪乳常額外加高果糖糖漿＋菊苣纖維，雙重紅燈要看成分表！', true),
    item('dr_hard_cheese', '硬質起司（切達／帕瑪森／瑞士起司）', 'dairy_drink', 'green', '2 片（40g）',
      '熟成發酵過程已將乳糖分解殆盡，Monash 認證低 FODMAP 綠燈乳品！', {},
      null, '', '不用為了戒乳糖完全放棄起司，挑硬質起司就對了！', true),
    item('dr_soft_cheese', '冰淇淋／奶油起司／鮮奶油／煉乳', 'dairy_drink', 'red', '避免（第 1 階段）',
      '高乳糖加上高乳脂，冰品同時刺激腸道痙攣。', { lactose: 1.35 },
      'dr_hard_cheese', '起司改選「切達／帕瑪森硬質起司」',
      '早午餐奶油白醬義大利麵＝小麥＋蒜頭＋鮮奶油乳糖，超級組合炸彈。', false),
    item('dr_plain_tea', '無糖手搖純茶（綠茶／青茶／烏龍／淡紅茶）', 'dairy_drink', 'green', '1 杯（500ml，淡泡）',
      '無糖綠茶、清茶、淡烏龍為綠燈；注意「濃紅茶／濃奶茶」單杯超量可能帶微量果聚醣與咖啡因刺激。', {},
      null, '', '手搖店點「無糖微冰／去冰高山青茶或綠茶」最安心！', true),
    item('dr_black_coffee', '美式黑咖啡（無糖無奶）', 'dairy_drink', 'green', '1 杯（視個人耐受）',
      '咖啡本身零 FODMAP，但「咖啡因」會強烈促進結腸蠕動，腹瀉型 IBS-D 建議限量或改低咖啡因。', {},
      null, '', '喝美式若會想跑廁所，通常是咖啡因促蠕動而非 FODMAP，可改餐後喝半杯。', true),
    item('dr_latte', '超商／咖啡店拿鐵（一般鮮奶）', 'dairy_drink', 'red', '避免（第 1 階段）',
      '大杯拿鐵含約 250–300ml 鮮奶（高乳糖）＋咖啡因，上班族早上腹瀉頭號元兇！', { lactose: 1.3 },
      'dr_black_coffee', '換成「無乳糖拿鐵」、「杏仁奶拿鐵」或「餐後小杯美式」',
      '若換燕麥奶注意：市售燕麥奶每杯 >100ml 含果聚醣／GOS，請控制半杯內！', true),
    item('dr_hfcs_tea', '手搖含糖果茶／蜂蜜綠茶／多多綠', 'dairy_drink', 'red', '避免（第 1 階段）',
      '手搖店常用「高果糖玉米糖漿（HFCS）」或蜂蜜調味，過量果糖瞬間超標；多多另含乳糖！', { fructose: 1.4, lactose: 0.6 },
      'dr_plain_tea', '換成「無糖純茶」或指定加「純蔗糖（微糖）」',
      '記住口訣：若一定要甜味，選「純蔗糖（台糖二砂）」遠比果糖／蜂蜜安全！', true),
    item('dr_chamomile_tea', '洋甘菊茶／烏龍濃茶／菊花枸杞茶', 'dairy_drink', 'red', '避免（第 1 階段）',
      '洋甘菊、蒲公英、菊花等花草茶意外富含高果聚醣，很多人喝花茶助眠卻脹氣！', { fructans: 1.15 },
      'dr_plain_tea', '睡前改喝「純薄荷茶（Peppermint tea）」或「國寶茶（Rooibos）」',
      '純薄荷茶（零 FODMAP）反而有助放鬆腸道平滑肌！', false),
    item('dr_sparkling', '無糖氣泡水／碳酸飲料', 'dairy_drink', 'yellow', '少量慢飲（脹氣者避）',
      '無糖氣泡水雖零 FODMAP，但二氧化碳氣體會直接物理撐脹胃腸道，加重腹脹打嗝。', {},
      'dr_plain_tea', '改喝溫白開水或無糖綠茶',
      '易腹脹族群建議減少吸管飲用、氣泡水與嚼口香糖（會吞入空氣）。', true),
    item('dr_boba', '手搖珍珠／波霸（蜜漬黑糖／果糖）', 'dairy_drink', 'yellow', '少量（純黑糖蜜漬）',
      '木薯粉本身為低 FODMAP，但飲料店常以高果糖漿或蜂蜜熬煮蜜漬，加鮮奶更疊加乳糖。', { fructose: 0.65 },
      'dr_plain_tea', '改加「無糖愛玉」或「純寒天晶球」（零 FODMAP）',
      '想咬東西時，無糖愛玉與寒天對腸胃友善許多！', true),

    /* ========== 七、醬料・堅果・保健品陷阱（12 項） ========== */
    item('ss_probiotic_inulin', '益生菌／纖維粉（含菊苣纖維 Inulin／果寡糖 FOS）', 'sauce_sup', 'red', '⚠️ 保健品頭號陷阱！',
      '台灣市售 7 成以上益生菌與順暢粉添加「菊苣纖維（菊糖 Inulin）或果寡糖（FOS）」，屬超高發酵果聚醣，IBS 吃了反而狂脹氣絞痛！', { fructans: 1.45 },
      'ss_psyllium', '換成「無菊糖／無 FOS 單純益生菌」或「洋車前子／PHGG」',
      '【必看成分表】凡標示 Inulin、菊糖、菊苣纖維、FOS、半乳寡糖 GOS、山梨醇，IBS 第 1 階段務必先停！', true),
    item('ss_sugarfree_gum', '無糖口香糖／無糖喉糖（山梨醇／木糖醇）', 'sauce_sup', 'red', '避免（第 1 階段）',
      '糖醇類（Sorbitol 山梨醇、Xylitol 木糖醇、Mannitol、Maltitol）屬於多元醇（P），吃 2–3 顆就可能劇烈脹氣腹瀉！', { sorbitol: 1.35 },
      'dr_plain_tea', '改喝溫薄荷茶或選擇純蔗糖／甜菊糖薄荷糖',
      '嚼口香糖還會吞入大量空氣，對上班族腹脹是雙重打擊。', true),
    item('ss_psyllium', '洋車前子殼粉（Psyllium Husk）', 'sauce_sup', 'green', '每日 5–10g（配足量 300ml 水）',
      'ACG 2021 臨床指引首推水溶性低發酵纖維！腹瀉型可吸水成形、便祕型可軟化糞便且不易產氣。', {},
      null, '', '請從少量（半匙 3–5g）開始並務必多喝水；嚴守食安法，此為膳食纖維補充非藥物。', false),
    item('ss_phgg', '部分水解關華豆膠（PHGG）', 'sauce_sup', 'green', '每日 5g',
      'Monash 認證低 FODMAP 水溶性益生質，發酵極緩慢、幾乎不產氣，能溫和滋養好菌。', {},
      null, '', '相比菊苣纖維（Inulin），PHGG 對腸躁症耐受度高出許多！', false),
    item('ss_soy_sauce', '純釀造醬油／蔭油／白醋／麻油', 'sauce_sup', 'green', '1–2 湯匙（40g 內）',
      '發酵過程分解小麥果聚醣，純醬油、黑醋、白醋、香油皆為低 FODMAP 綠燈調味。', {},
      null, '', '外食沾醬最安全選擇：純醬油＋辣椒（視耐受）＋青蔥綠段＋白醋。', true),
    item('ss_shacha', '沙茶醬（牛頭牌等）', 'sauce_sup', 'red', '避免（第 1 階段）',
      '沙茶醬基底含大量蒜頭、紅蔥頭與高油脂，火鍋沾一匙即紅燈！', { fructans: 1.2 },
      'ss_soy_sauce', '火鍋沾醬改「純醬油＋白醋＋青蔥綠段＋蘿蔔泥＋少許香油」',
      '學會這套低 FODMAP 火鍋沾醬配方，外食吃鍋一樣超美味！', true),
    item('ss_bbq_sauce', '烤肉醬／甜辣醬／市售咖哩塊', 'sauce_sup', 'red', '避免（第 1 階段）',
      '幾乎全數添加大蒜粉、洋蔥粉與高果糖糖漿，是居家與外食最隱蔽的紅燈來源。', { fructans: 1.25, fructose: 0.7 },
      'ss_soy_sauce', '改用純醬油、薑泥、純薑黃／孜然粉、味噌（1 湯匙綠）調味',
      '日式味噌（12g／約 1 湯匙）為綠燈，味噌湯（不加洋蔥）是很棒的替代！', true),
    item('ss_peanut', '原味花生／無糖純花生醬', 'sauce_sup', 'green', '花生 32 顆（28g）／花生醬 2 湯匙',
      'Monash 認證綠燈堅果（純花生＋鹽，確認無加蜂蜜或高果糖漿）。', {},
      null, '', '體重過輕或需要補好油的 IBS 族群很實用的點心。', true),
    item('ss_walnut', '核桃／夏威夷豆／南瓜籽', 'sauce_sup', 'green', '1 湯匙（約 25–30g）',
      '低 FODMAP 綠燈堅果種子，補充 Omega-3 與維生素 E 不易脹氣。', {},
      null, '', '注意堅果每日以 1 份（免洗湯匙平匙）為原則，過量高脂易刺激腸道。', false),
    item('ss_cashew', '腰果／開心果', 'sauce_sup', 'red', '避免（第 1 階段）',
      '堅果界兩大高 GOS＋果聚醣地雷！僅 10 顆腰果或開心果即轉紅燈。', { gos: 1.25, fructans: 0.9 },
      'ss_walnut', '綜合堅果改挑「核桃、夏威夷豆、花生、巴西堅果」',
      '買超商綜合堅果包時，把腰果與開心果挑出來或直接換純核桃／花生！', true),
    item('ss_honey', '蜂蜜／龍舌蘭糖漿', 'sauce_sup', 'red', '避免（第 1 階段）',
      '蜂蜜的果糖比例遠高於葡萄糖（過量果糖），1 湯匙即紅燈！', { fructose: 1.3 },
      'ss_maple', '改用「純楓糖漿」或「少量純蔗糖／黑糖」',
      '蜂蜜檸檬、蜂蜜鬆餅、喉糖含蜂蜜都要留意。', false),
    item('ss_maple', '純楓糖漿／純蔗糖（二砂／白糖）', 'sauce_sup', 'green', '1–2 湯匙（適量）',
      '蔗糖為 1:1 葡萄糖＋果糖（可協同吸收），純楓糖漿為 Monash 綠燈甜味劑。', {},
      null, '', '雖然低 FODMAP，仍建議控制精緻糖總量維持血糖穩定。', false)
  ];

  // 快速建立 ID 索引
  var FOOD_MAP = {};
  FOODS.forEach(function (f) { FOOD_MAP[f.id] = f; });

  /* ---------- Rome IV 5 項消化道警訊症狀 ---------- */
  var RED_FLAGS = [
    { id: 'rf_blood', label: '血便、黑便，或糞便潛血檢查陽性', detail: '可能涉及腸道出血、發炎性腸道疾病（IBD）或息肉病變' },
    { id: 'rf_weight', label: '近 3–6 個月內「非刻意」體重驟減（> 5%）', detail: '純粹功能性 IBS 通常不會造成明顯非預期體重下降' },
    { id: 'rf_nocturnal', label: '半夜經常因腹痛痛醒或夜間腹瀉', detail: 'IBS 症狀多發生於清醒進食或壓力時，夜間痛醒屬器質性警訊' },
    { id: 'rf_age50', label: '年滿 50 歲以上「初次」新發作腸道症狀，或有大腸癌／IBD 家族史', detail: '指引建議 50 歲以上新發作應先完成大腸鏡評估排除病變' },
    { id: 'rf_fever', label: '合併不明原因反覆發燒、缺鐵性貧血或嚴重吞嚥困難', detail: '提示可能存在發炎、感染或吸收不良，需由專科醫師釐清' }
  ];

  /* ---------- IBS 亞型與個別建議 ---------- */
  var IBS_SUBTYPES = {
    ibs_d: {
      id: 'ibs_d', label: 'IBS-D 腹瀉型', sub: '飯後急便、水便或軟便為主',
      tips: [
        '避免單餐過度油膩（油炸、紅燒湯、肥肉），高油脂會強烈觸發胃結腸反射引發飯後急瀉。',
        '留意咖啡因、酒精、冰冷飲品與山梨醇（無糖口香糖／水梨），建議改溫熱無糖茶與白開水。',
        '水溶性纖維可選「洋車前子（Psyllium）」幫助腸腔吸收多餘水分成形；避免高劑量氧化鎂／檸檬酸鎂。'
      ]
    },
    ibs_c: {
      id: 'ibs_c', label: 'IBS-C 便祕型', sub: '排便困難、羊屎便、腹脹為主',
      tips: [
        '每天 2 顆「綠奇異果」＋火龍果為 Monash 認證低 FODMAP 且具臨床實證的順暢好物！',
        '每天確保飲水 2,000 ml 以上，並以「洋車前子或 PHGG」溫和補充水溶性纖維（避開菊苣纖維 Inulin！）。',
        '不要因為低 FODMAP 就都不吃蔬菜，務必用菠菜、小白菜、空心菜、胡蘿蔔、糙米維持足夠纖維量。'
      ]
    },
    ibs_m: {
      id: 'ibs_m', label: 'IBS-M 混合型', sub: '腹瀉與便祕交替出現',
      tips: [
        '定時定量、細嚼慢嚥最重要：避免空腹太久又突然暴食一頓大餐。',
        '先以 2–4 週第 1 階段排除高 FODMAP 觀察症狀基準線，並同步記錄當週壓力與睡眠。',
        '洋車前子具有雙向調節糞便含水量特性，常為混合型較溫和的纖維選擇（需配足量水分）。'
      ]
    },
    bloat: {
      id: 'bloat', label: '飯後脹氣／外食族', sub: '未確診但常飯後肚脹、排氣困擾',
      tips: [
        '先抓出台灣外食「前三大產氣元兇」：油蔥酥／蒜泥、無糖豆漿／嫩豆腐、超商烤地瓜整條＋含菊糖益生菌！',
        '減少邊吃邊講話、用吸管喝飲料、氣泡水與嚼口香糖，避免吞入過多空氣。',
        '可先從「溫和版低 FODMAP（只避開紅燈大魔王）」試 2 週觀察，不一定要全面嚴格限制。'
      ]
    }
  };

  /* ---------- Monash 第 2 階段六大類台灣引入測試方案 ---------- */
  var REINTRO_GROUPS = [
    {
      id: 'fructans_veg',
      name: '1. 果聚醣（蔥蒜蔬菜類）',
      groupKey: 'fructans',
      testFood: '大蒜或青蔥白（清炒）',
      schedule: 'Day 1：1/4 瓣蒜（或半段蔥白）→ Day 2：1/2 瓣蒜 → Day 3：1 整瓣蒜',
      washout: '測完請回第 1 階段飲食休息 2–3 天，待症狀完全歸零再測下一類。'
    },
    {
      id: 'fructans_grain',
      name: '2. 果聚醣（小麥穀物類）',
      groupKey: 'fructans',
      testFood: '白吐司（無蒜無奶）或原味白麵條',
      schedule: 'Day 1：1 片吐司（或 1/3 碗白麵）→ Day 2：1.5 片 → Day 3：2 片（或 1 碗白麵）',
      washout: '注意：很多對大蒜敏感的人，其實對適量小麥麵食是耐受的，因此兩類要分開測！'
    },
    {
      id: 'gos',
      name: '3. 半乳寡糖（GOS・豆類）',
      groupKey: 'gos',
      testFood: '超商無糖豆漿（原味全豆）或原味水煮毛豆',
      schedule: 'Day 1：80 ml 無糖豆漿 → Day 2：150 ml → Day 3：250 ml（1 盒）',
      washout: '測試期間其餘餐點維持綠燈低 FODMAP，才能確定症狀是否來自 GOS。'
    },
    {
      id: 'lactose',
      name: '4. 乳糖（Lactose・乳品）',
      groupKey: 'lactose',
      testFood: '一般全脂或低脂鮮奶',
      schedule: 'Day 1：60 ml 鮮奶 → Day 2：125 ml（半杯）→ Day 3：250 ml（1 整杯）',
      washout: '若僅喝半杯沒事、整杯才拉肚子，代表您屬「限量耐受」，平常喝小杯拿鐵或改無乳糖奶即可！'
    },
    {
      id: 'fructose',
      name: '5. 過量果糖（Excess Fructose）',
      groupKey: 'fructose',
      testFood: '純蜂蜜或愛文芒果切塊',
      schedule: 'Day 1：1 茶匙蜂蜜（或 50g 芒果）→ Day 2：2 茶匙 → Day 3：1 湯匙（或 150g 芒果）',
      washout: '若紅燈，日後手搖飲避開高果糖漿改純蔗糖、水果避開蘋果／芒果／西瓜即可。'
    },
    {
      id: 'polyols',
      name: '6. 多元醇（山梨醇／甘露醇）',
      groupKey: 'mannitol',
      testFood: '烤地瓜（甘露醇）或新鮮蘋果／杏鮑菇（分開測更準）',
      schedule: 'Day 1：半條小地瓜（100g）→ Day 2：1 條（150g）→ Day 3：1 條半（200g）',
      washout: '若烤地瓜沒事但無糖口香糖／水梨會拉，代表只對山梨醇敏感、不需戒地瓜！'
    }
  ];

  /* ---------- 本餐預設情境（方便使用者一鍵體驗疊加效應） ---------- */
  var MEAL_PRESETS = [
    {
      id: 'preset_cvs_trap',
      label: '超商上班族地雷餐',
      desc: '烤地瓜＋蒜味雞胸＋無糖豆漿',
      ids: ['tw_sweet_potato', 'tw_chicken_garlic', 'tw_soymilk_unsweet']
    },
    {
      id: 'preset_stacking',
      label: '黃燈疊加陷阱餐',
      desc: '烤地瓜＋高麗菜＋毛豆＋玉米（單看都黃燈！）',
      ids: ['tw_sweet_potato', 'vg_cabbage', 'pr_edamame', 'gr_corn']
    },
    {
      id: 'preset_noodle',
      label: '麵攤午餐組合',
      desc: '陽春麵＋嫩豆腐＋蜂蜜綠茶',
      ids: ['tw_yangchun_noodle', 'pr_silken_tofu', 'dr_hfcs_tea']
    },
    {
      id: 'preset_safe_cvs',
      label: '超商滿分綠燈餐',
      desc: '鮭魚御飯糰＋原味雞胸＋茶葉蛋＋無糖綠茶',
      ids: ['tw_onigiri_plain', 'tw_chicken_plain', 'tw_tea_egg', 'dr_plain_tea']
    }
  ];

  /* ---------- 核心演算法：本餐 FODMAP 疊加效應分析 ---------- */
  function analyzeMeal(foodIds) {
    var items = (foodIds || []).map(function (id) { return FOOD_MAP[id]; }).filter(Boolean);
    var groupLoads = {};
    var groupContributors = {};
    Object.keys(FODMAP_GROUPS).forEach(function (g) {
      groupLoads[g] = 0;
      groupContributors[g] = [];
    });

    var redItems = [];
    var yellowItems = [];
    var greenItems = [];

    items.forEach(function (f) {
      if (f.light === 'red') redItems.push(f);
      else if (f.light === 'yellow') yellowItems.push(f);
      else greenItems.push(f);

      Object.keys(f.load || {}).forEach(function (g) {
        if (groupLoads[g] !== undefined) {
          groupLoads[g] += f.load[g];
          groupContributors[g].push({ id: f.id, name: f.name, light: f.light, val: f.load[g] });
        }
      });
    });

    var overloadedGroups = [];
    var stackingGroups = []; // 專門偵測「沒有紅燈單品，但多個黃／綠微量疊加導致 >= 1.0」的真疊加效應！
    Object.keys(FODMAP_GROUPS).forEach(function (g) {
      var total = Math.round(groupLoads[g] * 100) / 100;
      if (total >= 1.0) {
        var contribs = groupContributors[g];
        var hasRed = contribs.some(function (c) { return c.light === 'red'; });
        var info = {
          group: FODMAP_GROUPS[g],
          total: total,
          contributors: contribs,
          isPureStacking: !hasRed && contribs.length >= 2
        };
        overloadedGroups.push(info);
        if (info.isPureStacking) stackingGroups.push(info);
      }
    });

    // 另外偵測「同餐含 2 個以上不同黃燈食材」（跨族群總滲透負荷疊加）
    var totalAllLoad = Object.keys(groupLoads).reduce(function (acc, g) { return acc + groupLoads[g]; }, 0);
    var multiYellowStack = redItems.length === 0 && yellowItems.length >= 2 && totalAllLoad >= 1.2;

    var status = 'empty';
    var headline = '尚未加入本餐食物';
    var summary = '請從左側清單點選「＋加入本餐」，系統將即時計算六大 FODMAP 次族群累積負荷與疊加效應。';

    if (items.length > 0) {
      if (redItems.length > 0) {
        status = 'danger';
        headline = '紅燈高風險：含 ' + redItems.length + ' 項高 FODMAP 地雷食材';
        summary = '本餐包含單項即超標的紅燈食物，建議使用下方「一鍵換成低 FODMAP 替代」立即避雷。';
      } else if (stackingGroups.length > 0 || multiYellowStack) {
        status = 'stacking';
        headline = '⚠️ 偵測到 FODMAP 疊加效應（Stacking）！';
        summary = stackingGroups.length > 0
          ? '雖然單看都不是紅燈，但同餐多項食材累積了同類 FODMAP（' + stackingGroups.map(function (s) { return s.group.name; }).join('、') + '），總負荷已達易產氣門檻！建議替換或減半其中 1–2 項。'
          : '本餐同時組合了 ' + yellowItems.length + ' 項黃燈邊界食材，總滲透負荷偏高（' + totalAllLoad.toFixed(1) + '），敏感腸胃仍可能脹氣，建議將其中 1–2 項換成綠燈食材！';
      } else if (yellowItems.length === 1) {
        status = 'caution';
        headline = '黃燈注意份量（尚未超標）';
        summary = '本餐僅有 1 項黃燈邊界食物，只要嚴格遵守安全份量切點（不續加同類），多數人可安全耐受。';
      } else {
        status = 'safe';
        headline = '✅ 低 FODMAP 綠燈安心餐！';
        summary = '本餐所有食材皆屬低 FODMAP 綠燈且無疊加風險，適合第 1 階段排除期與腸胃敏感日享用。';
      }
    }

    return {
      items: items,
      redItems: redItems,
      yellowItems: yellowItems,
      greenItems: greenItems,
      groupLoads: groupLoads,
      overloadedGroups: overloadedGroups,
      stackingGroups: stackingGroups,
      multiYellowStack: multiYellowStack,
      totalAllLoad: Math.round(totalAllLoad * 100) / 100,
      status: status,
      headline: headline,
      summary: summary
    };
  }

  global.FodmapApp = {
    FODMAP_GROUPS: FODMAP_GROUPS,
    CATEGORIES: CATEGORIES,
    FOODS: FOODS,
    FOOD_MAP: FOOD_MAP,
    RED_FLAGS: RED_FLAGS,
    IBS_SUBTYPES: IBS_SUBTYPES,
    REINTRO_GROUPS: REINTRO_GROUPS,
    MEAL_PRESETS: MEAL_PRESETS,
    analyzeMeal: analyzeMeal
  };
})(window);
