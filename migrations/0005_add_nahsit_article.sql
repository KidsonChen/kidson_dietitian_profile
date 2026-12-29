-- 新增衛教文章：台灣最新國民營養調查（NAHSIT）深度分析與飲食建議
INSERT OR REPLACE INTO articles (
  slug, title, summary, category, cover_image, body_html, extra_css, extra_js,
  published_at, updated_at, reading_minutes, keywords, is_published, sort_order
) VALUES (
  'article-9-nahsit-nutrition-survey',
  '台灣最新國民營養調查深度解析：過重破五成、缺鈣缺纖維、鈉超標，營養師 5 大日常飲食建議',
  '從國健署最新 NAHSIT 國民營養健康狀況變遷調查一次看懂台灣人飲食現況：成人過重及肥胖首度破 50.3%、鈣與膳食纖維僅達建議量一半、血中維生素 D 不足近六成、鈉長期超標。Kidson 營養師整理 5 個外食族立刻做得到的實證調整策略。',
  '國人營養趨勢',
  'https://res.cloudinary.com/dv4m2q1i8/image/upload/f_auto,q_auto/v1785922277/fhtkvloxac6cmq0gn4sg.png',
  '<p class="lead-p">你是否覺得自己三餐都有吃飽，健檢報告卻還是出現紅字，或總覺得容易疲倦？翻開衛生福利部國民健康署最新公布的<strong>《國民營養健康狀況變遷調查（NAHSIT）》</strong>，就能發現台灣人的飲食正處於典型的<strong>「熱量過剩、微量營養素卻嚴重不足（隱性飢餓）」</strong>結構失衡。這篇文章由 Kidson 營養師帶你一次看懂最新調查重點，並轉化為台灣外食族今天就能開始執行的 5 大飲食調整建議。</p>

<div class="nahsit-kpi-strip">
  <div class="nahsit-kpi-box">
    <span class="nk-label">成人過重及肥胖（BMI ≥ 24）</span>
    <strong class="nk-val">50.3%</strong>
    <span class="nk-sub">1993 年為 32.7%，首度過半</span>
  </div>
  <div class="nahsit-kpi-box">
    <span class="nk-label">成人每日平均鈉攝取</span>
    <strong class="nk-val">3,940 mg</strong>
    <span class="nk-sub">達上限 2,400 mg 的 1.6 倍</span>
  </div>
  <div class="nahsit-kpi-box">
    <span class="nk-label">成人每日平均鈣攝取</span>
    <strong class="nk-val">518 mg</strong>
    <span class="nk-sub">僅達 DRIs 1,000 mg 約五成</span>
  </div>
  <div class="nahsit-kpi-box">
    <span class="nk-label">成人每日膳食纖維</span>
    <strong class="nk-val">14.3 g</strong>
    <span class="nk-sub">遠低於建議 25–35 g</span>
  </div>
</div>

<h2>一、最新國民營養調查 4 大關鍵發現</h2>
<p>跨度近 30 年（1993–1996、2005–2008、2013–2016 至最新 2017–2020）的四次 NAHSIT 調查，清楚記錄了台灣從「家庭開伙」走向「超商、外食與外送」的餐桌劇變：</p>

<div class="nahsit-table-wrap">
  <table class="nahsit-article-table">
    <thead>
      <tr>
        <th>關鍵營養／體位指標</th>
        <th>1993–1996</th>
        <th>2017–2020 最新</th>
        <th>國健署 DRIs 第八版參考</th>
        <th>現況判讀</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>成人過重及肥胖盛行率</strong></td>
        <td>32.7%</td>
        <td><strong>50.3%</strong></td>
        <td>健康體位 BMI 18.5–23.9</td>
        <td>每 2 位成人就有 1 人體位超標</td>
      </tr>
      <tr>
        <td><strong>每日平均鈉攝取量</strong></td>
        <td>約 3,660 mg</td>
        <td><strong>約 3,940 mg</strong></td>
        <td>建議上限 2,400 mg（6g 鹽）</td>
        <td>外食湯汁與加工醬料導致長期超標</td>
      </tr>
      <tr>
        <td><strong>每日平均鈣攝取量</strong></td>
        <td>約 500 mg</td>
        <td><strong>約 518 mg</strong></td>
        <td>1,000 mg／天</td>
        <td>全台缺乏最嚴重的礦物質，三十年停滯五成</td>
      </tr>
      <tr>
        <td><strong>每日平均膳食纖維</strong></td>
        <td>約 14.0 g</td>
        <td><strong>約 14.3 g</strong></td>
        <td>25–35 g／天</td>
        <td>高達九成以上國人蔬果與全穀未達標</td>
      </tr>
      <tr>
        <td><strong>血中維生素 D 狀態</strong></td>
        <td>早期未全面檢驗</td>
        <td><strong>不足比率 59.8%</strong></td>
        <td>AI 10–15 µg／天</td>
        <td>室內久坐＋防曬＋高脂魚攝取偏低</td>
      </tr>
    </tbody>
  </table>
</div>

<p>想直接看台灣五大分區（北、中、南、東、離島）30 年動態變化，或是查詢男性、女性、銀髮族等不同年齡層的 9 種營養素趨勢，推薦直接操作本站互動工具：<a href="/nahsit-taiwan">台灣歷次國民營養調查互動地圖（可自動播放）</a> 與 <a href="/nahsit-nutrients">9 種營養素 30 年趨勢對比儀表板</a>。</p>

<h2>二、為什麼台灣人「吃得很飽卻營養不均」？</h2>
<p>台灣外食的便利度全球數一數二，但多數便當、炒飯、乾麵、鍋貼與手搖飲都具有<strong>「高熱量密度、高油脂、高鈉、低營養密度」</strong>的特徵：</p>
<ul>
  <li><strong>油脂比例悄悄超標</strong>：最新調查顯示國人脂肪佔總熱量比例已逼近甚至超過 35%（建議上限約 30%），單一個帶皮炸雞腿便當含炒菜油就可能接近 950–1,000 大卡。</li>
  <li><strong>乳品與全穀類幾乎缺席</strong>：高達八至九成成人每日乳品攝取不足 1 份，主食又多以精緻白飯、白麵為主，導致鈣、鎂與膳食纖維長期腰斬。</li>
  <li><strong>久坐與室內生活拉低維生素 D</strong>：台灣日照充足，但上班族白天多待在冷氣房且外出習慣撐傘防曬，飲食中鮭魚、鯖魚、日曬香菇等來源也偏少。</li>
</ul>

<h2>三、營養師 5 大實證日常飲食建議（外食族直接套用）</h2>

<h3>1. 補鈣先顧好「早晚 1 杯乳品＋傳統豆製品」</h3>
<p>鈣有助於維持骨骼與牙齒的正常發育及健康，並幫助血液正常的凝固功能與肌肉心臟正常收縮。外食族不需要喝油膩的大骨湯，最有效率的方式是：</p>
<ul>
  <li>超商每天固定補 <strong>1–2 份乳品</strong>（240 mL 鮮奶、無糖優酪乳或起司片，每份約提供 240–260 mg 鈣）。</li>
  <li>乳糖不耐或全素族群，改選以硫酸鈣凝固的<strong>傳統板豆腐、五香豆干、小方豆干</strong>（含鈣量遠高於嫩豆腐與一般豆漿），並搭配深綠色蔬菜（芥藍、莧菜、小白菜）或 1 湯匙黑芝麻粉。</li>
</ul>

<h3>2. 把膳食纖維從 14g 拉向 25g：全穀換 1/3 ＋ 菜量加倍</h3>
<p>膳食纖維可促進腸道蠕動、增加飽足感，使糞便比較柔軟而易於排出。外食族每天只要做 2 個小動作就能多出 8–10g 纖維：</p>
<ul>
  <li>一天至少把一餐的白飯換成<strong>烤地瓜、糙米飯、五穀飯或無糖燕麥</strong>。</li>
  <li>自助餐或麵攤必加點一份「不淋肉燥的燙青菜」，並留意便當常見的<strong>玉米、冬粉、南瓜、馬鈴薯、芋頭</strong>其實屬於全穀雜糧（澱粉），不要誤當成蔬菜。</li>
</ul>

<h3>3. 外食減鈉最有感的 3 個開關</h3>
<p>不需要立刻改吃無味水煮餐，先鎖定鈉含量最高的 3 個來源即可大幅下降：</p>
<ul>
  <li><strong>吃料不喝湯</strong>：一碗拉麵、牛肉麵或火鍋湯底常含超過 1,500–2,500 mg 鈉，少喝一半湯就能省下驚人鈉量。</li>
  <li><strong>滷汁不淋飯、醬料用沾的</strong>：避開沙茶醬、醬油膏與濃稠勾芡羹湯。</li>
  <li><strong>超商看背面營養標示</strong>：挑選便當、飯糰或湯品時，盡量把單餐主食的鈉控制在 800–1,000 mg 以內。</li>
</ul>

<h3>4. 補齊維生素 D 與鎂，讓日常飲食更完整</h3>
<p>維生素 D 可增進鈣吸收、幫助骨骼與牙齒的生長發育；鎂有助於骨骼與牙齒的正常發育，以及維持醣類正常代謝與心臟、肌肉及神經的正常功能。</p>
<ul>
  <li>每週安排 <strong>2–3 次富含油脂的魚類</strong>（如鮭魚、鯖魚、秋刀魚）與蛋黃、日曬香菇，並於避開正午烈日時段適度戶外日曬 10–15 分鐘。</li>
  <li>下午茶用<strong>1 湯匙無調味綜合堅果（杏仁、腰果、南瓜籽）</strong>取代餅乾與含糖手搖飲，同時補充好油與鎂。</li>
</ul>

<h3>5. 把「全國平均」換算成你自己的碗、掌心與拳頭</h3>
<p>每個人的身高、體重、活動量與目標（減脂、增肌或控糖）都不同。建議先用免費工具算出個人基準，再檢視自己平常外食的實際落差：</p>
<ul>
  <li><a href="/tdee"><strong>步驟 1｜台灣「我的餐盤」TDEE 與六大類份量計算機</strong></a>：一鍵換算你每天該吃幾碗飯、幾掌心蛋白質、幾碗菜（支援 211 餐盤與低碳模式）。</li>
  <li><a href="/meal-analysis"><strong>步驟 2｜台灣外食餐點熱量與營養素分析</strong></a>：點一下內建的「雞腿便當」或「超商減脂餐」，直接看懂蛋白質、油脂與鈉含量差多少。</li>
</ul>

<div class="article-cta-inline">
  <p>看完最新國民營養調查，想知道自己的日常飲食或健檢報告該從哪裡先調整？歡迎預約 Kidson 營養師一對一線上諮詢，為你量身規劃外食也做得到的飲食計畫。</p>
  <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px;">
    <a href="/nahsit-taiwan" class="btn btn-outline-primary">探索國民營養調查互動地圖</a>
    <a href="/contact" class="btn btn-primary">預約一對一營養諮詢</a>
  </div>
</div>

<p class="nahsit-ref-note"><strong>參考依據與免責聲明：</strong>本文數據彙整自衛生福利部國民健康署《國民營養健康狀況變遷調查成果報告（1993–2020）》與《國人膳食營養素參考攝取量（DRIs）第八版》。內容僅供一般營養衛教與健康管理參考，不取代醫師診斷與處方治療；若有慢性腎臟病分期、三高處方用藥或特殊疾病史，請攜帶健檢報告與醫師、藥師及營養師共同擬定個人化飲食方案。</p>',
  '.nahsit-kpi-strip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:20px 0 26px}.nahsit-kpi-box{background:#F4F7F3;border:1px solid #D5E0D5;border-top:3px solid #1E4A38;border-radius:10px;padding:14px 16px}.nahsit-kpi-box .nk-label{display:block;font-size:0.8rem;color:#4E5F56;font-weight:600}.nahsit-kpi-box .nk-val{display:block;font-size:1.55rem;color:#1E4A38;font-weight:800;margin:4px 0 2px;line-height:1.2}.nahsit-kpi-box .nk-sub{display:block;font-size:0.78rem;color:#62736A}.nahsit-table-wrap{overflow-x:auto;margin:16px 0 22px;border:1px solid #D5E0D5;border-radius:10px}.nahsit-article-table{width:100%;border-collapse:collapse;font-size:0.9rem;min-width:540px}.nahsit-article-table th{background:#1E4A38;color:#fff;padding:10px 12px;text-align:left;white-space:nowrap}.nahsit-article-table td{padding:10px 12px;border-top:1px solid #E2E8E2;vertical-align:top}.nahsit-article-table tr:nth-child(even){background:#FAFBF9}.nahsit-ref-note{margin-top:22px;padding:14px 16px;background:#F6F8F5;border-left:3px solid #C8A96E;border-radius:6px;font-size:0.84rem;color:#55665D;line-height:1.65}@media(max-width:576px){.nahsit-kpi-strip{grid-template-columns:1fr}}',
  '',
  '2026-12-30',
  '2026-12-30',
  7,
  '國民營養調查,NAHSIT,最新國民營養調查分析,台灣人缺什麼營養素,台灣人鈣攝取不足,台灣鈉攝取量,膳食纖維不足,維生素D不足,外食飲食建議,DRIs第八版',
  1,
  0
);
