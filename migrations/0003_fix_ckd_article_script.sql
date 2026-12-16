UPDATE articles SET extra_js = '<script>
        AOS.init({ duration: 800, once: true });
        const navbarEl = document.querySelector(''.navbar'');
        const onScroll = () => navbarEl.classList.toggle(''scrolled'', window.scrollY > 24);
        window.addEventListener(''scroll'', onScroll, { passive: true });
        onScroll();

        // 1. CKD 分期互動切換
        const STAGES = {
            s12: {
                title: ''第 1–2 期（早期保養期）：控好三高與減鹽最重要'',
                protein: ''約 0.8 g/kg（不需過度限蛋白）'',
                electrolyte: ''減鈉優先；血鉀血磷正常者不需嚴格限制'',
                water: ''無水腫時正常喝水（約 1500–2000 ml）'',
                note: ''重點在穩定血壓、血糖與體重，避免長期大魚大肉、高鈉加工食品與來路不明的止痛藥或偏方，就能有效延緩腎功能退化。''
            },
            s3: {
                title: ''第 3 期（中度減緩期）：開始「適度低蛋白」＋避開無機磷'',
                protein: ''約 0.6–0.8 g/kg（優質蛋白佔一半以上）'',
                electrolyte: ''減鈉、少吃加工無機磷；依抽血決定是否控鉀'',
                water: ''無水腫時正常喝水'',
                note: ''進入護腎黃金期！減少紅肉與過量蛋白，同時一定要補夠熱量（可適度搭配低氮澱粉），避免體重減輕與肌肉流失。''
            },
            s45: {
                title: ''第 4–5 期（未洗腎積極期）：嚴格落實低蛋白、低磷、低鉀、低鈉'',
                protein: ''約 0.6 g/kg（須確保熱量達 30–35 kcal/kg）'',
                electrolyte: ''嚴控磷、鈉；血鉀偏高或尿量減少時嚴格限鉀'',
                water: ''依每日尿量＋500 ml 與醫師指示調整'',
                note: ''建議與腎臟科醫師及營養師密切配合，蔬菜務必川燙棄湯、禁喝濃湯與雞精，必要時搭配低蛋白營養品維持體力。''
            },
            dialysis: {
                title: ''洗腎／透析期（血液透析／腹膜透析）：蛋白質要「提高」！'',
                protein: ''提高至 1.0–1.2 g/kg（優先吃魚、肉、蛋、黃豆）'',
                electrolyte: ''仍須嚴格控磷（配合磷結合劑）、控鉀與控鈉'',
                water: ''血液透析須嚴控兩次洗腎間體重增加 &lt; 乾體重 5%'',
                note: ''洗腎會流失胺基酸，千萬別再沿用「低蛋白飲食」！同時注意隨餐正確嚼碎／服用磷結合劑，把血磷與血鉀顧穩。''
            }
        };

        function renderStage(key) {
            const d = STAGES[key];
            document.getElementById(''ckd-stage-content'').innerHTML = `
                <strong style="color:var(--ink);font-size:1rem;">${d.title}</strong>
                <div class="ckd-stage-grid">
                    <div class="ckd-kpi"><small>每日蛋白質建議</small><strong>${d.protein}</strong></div>
                    <div class="ckd-kpi"><small>電解質控管重點</small><strong>${d.electrolyte}</strong></div>
                    <div class="ckd-kpi"><small>水分攝取原則</small><strong>${d.water}</strong></div>
                </div>
                <p class="mb-0 small" style="color:var(--color-text);line-height:1.75;">${d.note}</p>
            `;
        }

        document.getElementById(''ckd-stage-tabs'').addEventListener(''click'', (e) => {
            const btn = e.target.closest(''.ckd-tab'');
            if (!btn) return;
            document.querySelectorAll(''#ckd-stage-tabs .ckd-tab'').forEach(b => b.classList.remove(''active''));
            btn.classList.add(''active'');
            renderStage(btn.dataset.stage);
        });
        renderStage(''s12'');

        // 2. 護腎紅黃綠燈資料
        const TRAFFIC = {
            k: {
                green: {
                    sub: ''低鉀食材，川燙後更安心'',
                    items: [''高麗菜'', ''大白菜'', ''冬瓜'', ''絲瓜'', ''小黃瓜'', ''胡瓜'', ''木耳'', ''蘋果'', ''葡萄'', ''鳳梨'', ''蓮霧'', ''水梨'', ''白飯'', ''冬粉'']
                },
                yellow: {
                    sub: ''中鉀食材，控制份量並川燙棄湯'',
                    items: [''青花菜'', ''四季豆'', ''紅蘿蔔'', ''洋蔥'', ''玉米筍'', ''橘子'', ''木瓜'', ''芒果'', ''芭樂'', ''西瓜'', ''地瓜'']
                },
                red: {
                    sub: ''高鉀／濃縮湯汁，限鉀者應避開'',
                    items: [''楊桃（絕對禁忌）'', ''香蕉'', ''奇異果'', ''聖女番茄'', ''釋迦'', ''榴槤'', ''果乾'', ''菠菜'', ''空心菜'', ''紫菜／海帶'', ''菇類乾貨'', ''雞精／滴雞精'', ''濃菜湯／肉湯'', ''低鈉鹽／薄鹽醬油'', ''精力湯／咖啡'']
                },
                tip: ''去鉀秘訣：鉀離子溶於水！蔬菜切小段「滾水川燙 3 分鐘、撈起棄湯」再油炒或涼拌，可減少 30–50% 鉀；水果切塊吃原形、不喝果汁。''
            },
            p: {
                green: {
                    sub: ''低磷天然食材，吸收率負擔低'',
                    items: [''白米飯'', ''冬粉／米粉'', ''蛋白'', ''去皮雞肉'', ''新鮮魚肉'', ''嫩豆腐'', ''高麗菜'', ''冬瓜'', ''蘋果'', ''植物油'']
                },
                yellow: {
                    sub: ''天然有機磷（吸收率約 40–60%），控制份量'',
                    items: [''全蛋（蛋黃含磷）'', ''新鮮豬牛瘦肉'', ''糙米／五穀飯'', ''燕麥'', ''鮮奶／優格'', ''黃豆／毛豆'']
                },
                red: {
                    sub: ''無機磷加工品（吸收率近 100%！）與高磷食材'',
                    items: [''火鍋丸餃／貢丸'', ''火腿／培根／香腸'', ''泡麵'', ''可樂／汽水'', ''三合一咖啡／奶茶'', ''加工起司片'', ''動物內臟'', ''吻仔魚／蝦米'', ''堅果／花生／芝麻'', ''巧克力'', ''發粉麵包／酥餅'']
                },
                tip: ''控磷頭號原則：優先戒掉「無機磷添加物」（丸子、加工肉、泡麵、汽水、起司片），這類加工磷幾乎 100% 會被腸道吸收；若有處方磷結合劑務必「隨餐咬碎」服用。''
            },
            na: {
                green: {
                    sub: ''天然原味與辛香料，提味零負擔'',
                    items: [''蔥／薑／蒜'', ''九層塔／香菜'', ''洋蔥'', ''新鮮檸檬汁'', ''白醋／烏醋少許'', ''八角／花椒／胡椒'', ''新鮮原型肉魚菜'']
                },
                yellow: {
                    sub: ''一般調味料減量使用，每餐算好份量'',
                    items: [''一般食鹽（限量）'', ''一般醬油（沾著吃不淋汁）'', ''番茄醬少許'', ''無鹽奶油／植物油'']
                },
                red: {
                    sub: ''高鈉地雷，容易水腫、血壓飆高'',
                    items: [''滷味／肉燥拌飯'', ''火鍋湯底／拉麵湯'', ''醬瓜／豆腐乳／鹹蛋'', ''泡菜／酸菜／梅干菜'', ''沙茶醬／豆瓣醬／味噌'', ''麵線／油麵／鍋燒意麵'', ''洋芋片／海苔／肉乾'', ''罐頭／調理包'']
                },
                tip: ''外食減鈉技巧：醬汁請店家「分開裝」、麵湯與火鍋湯「不喝」、優先選白飯勝過油麵或麵線（麵條本身常含高鈉）。''
            },
            pro: {
                green: {
                    sub: ''高生理價優質蛋白＋低氮補熱量好幫手'',
                    items: [''新鮮魚肉'', ''去皮雞肉'', ''豬里肌'', ''雞蛋／蛋白'', ''豆腐／豆干／無糖豆漿'', ''冬粉（低氮補熱量）'', ''米粉／粄條（低氮）'', ''藕粉／西谷米（低氮）'', ''橄欖油／苦茶油'']
                },
                yellow: {
                    sub: ''含植物性低生理價蛋白，未洗腎須算入份量'',
                    items: [''一般白飯／麵條'', ''紅豆／綠豆／薏仁'', ''麵筋／烤麩／素料'', ''全麥吐司'']
                },
                red: {
                    sub: ''過量紅肉、加工肉與來路不明高蛋白粉'',
                    items: [''吃到飽燒肉／牛排'', ''肉鬆／肉乾／臘肉'', ''內臟類'', ''未經評估自行喝乳清蛋白'', ''高湯／大骨湯／滴雞精'']
                },
                tip: ''蛋白質記住一句話：「未洗腎要限量（0.6–0.8 g/kg）且重質不重量；已洗腎要增量（1.0–1.2 g/kg）！」同時確保熱量足夠，身體才不會消耗自身肌肉。''
            }
        };

        function renderTraffic(key) {
            const d = TRAFFIC[key];
            const makeCard = (cls, label, obj) => `
                <div class="tl-card ${cls}">
                    <div class="tl-title"><span class="tl-dot"></span>${label}</div>
                    <div class="tl-sub">${obj.sub}</div>
                    <div class="tl-tags">${obj.items.map(i => `<span class="tl-tag">${i}</span>`).join('''')}</div>
                </div>
            `;
            document.getElementById(''ckd-tl-content'').innerHTML = `
                <div class="tl-grid">
                    ${makeCard(''tl-card--green'', ''綠燈・安心優先選'', d.green)}
                    ${makeCard(''tl-card--yellow'', ''黃燈・限量適量吃'', d.yellow)}
                    ${makeCard(''tl-card--red'', ''紅燈・建議避開'', d.red)}
                </div>
                <div class="tl-tip-bar"><i class="fas fa-lightbulb me-1" style="color:var(--brass);"></i><strong>營養師實戰技巧：</strong>${d.tip}</div>
            `;
        }

        document.getElementById(''ckd-tl-tabs'').addEventListener(''click'', (e) => {
            const btn = e.target.closest(''.ckd-tab'');
            if (!btn) return;
            document.querySelectorAll(''#ckd-tl-tabs .ckd-tab'').forEach(b => b.classList.remove(''active''));
            btn.classList.add(''active'');
            renderTraffic(btn.dataset.tl);
        });
        renderTraffic(''k'');
    </script>' WHERE slug = 'article-8-ckd-diet';
