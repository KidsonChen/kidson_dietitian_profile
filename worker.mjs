const ARTICLE_COLUMNS = `
  slug, title, summary, category, cover_image, body_html, extra_css,
  extra_js, published_at, updated_at, reading_minutes, keywords
`;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function render(template, values) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match
  );
}

function jsonForHtml(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function htmlResponse(request, html, status = 200) {
  return new Response(request.method === "HEAD" ? null : html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
}

function textResponse(request, content, contentType) {
  return new Response(request.method === "HEAD" ? null : content, {
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=300",
      "x-content-type-options": "nosniff",
    },
  });
}

const STATIC_SITEMAP_PAGES = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/services_info", priority: "0.9", changefreq: "monthly" },
  { path: "/contact", priority: "0.9", changefreq: "monthly" },
  { path: "/about", priority: "0.8", changefreq: "monthly" },
  { path: "/tdee", priority: "0.9", changefreq: "monthly" },
  { path: "/maternal", priority: "0.9", changefreq: "monthly" },
  { path: "/fodmap", priority: "0.9", changefreq: "monthly" },
  { path: "/nahsit-taiwan", priority: "0.9", changefreq: "monthly" },
  { path: "/nahsit-nutrients", priority: "0.9", changefreq: "monthly" },
  { path: "/nahsit-story", priority: "0.8", changefreq: "monthly" },
  { path: "/nahsit-faq", priority: "0.8", changefreq: "monthly" },
  { path: "/meal-analysis", priority: "0.9", changefreq: "monthly" },
  { path: "/supplement-planner", priority: "0.9", changefreq: "monthly" },
  { path: "/quiz", priority: "0.8", changefreq: "monthly" },
  { path: "/growth", priority: "0.8", changefreq: "monthly" },
  { path: "/eat10", priority: "0.8", changefreq: "monthly" },
  { path: "/mna", priority: "0.8", changefreq: "monthly" },
  { path: "/sarcf", priority: "0.8", changefreq: "monthly" },
  { path: "/service_1", priority: "0.7", changefreq: "monthly" },
  { path: "/service_2", priority: "0.7", changefreq: "monthly" },
  { path: "/service_3", priority: "0.7", changefreq: "monthly" },
  { path: "/service_4", priority: "0.7", changefreq: "monthly" },
];

function renderSitemap(articles, origin) {
  const lastmod = articles.reduce(
    (latest, article) => article.updated_at > latest ? article.updated_at : latest,
    "2026-04-20"
  );
  const entries = [
    ...STATIC_SITEMAP_PAGES.map((page) => ({
      path: page.path,
      lastmod,
      changefreq: page.changefreq,
      priority: page.priority,
    })),
    { path: "/articles.html", lastmod, changefreq: "weekly", priority: "0.9" },
    ...articles.map((article) => ({
      path: `/${encodeURIComponent(article.slug)}.html`,
      lastmod: article.updated_at,
      changefreq: "monthly",
      priority: "0.8",
    })),
  ].map(({ path, lastmod: modified, changefreq, priority }) => `
  <url>
    <loc>${escapeHtml(`${origin}${path}`)}</loc>
    ${modified ? `<lastmod>${escapeHtml(modified)}</lastmod>` : ""}
    ${changefreq ? `<changefreq>${changefreq}</changefreq>` : ""}
    ${priority ? `<priority>${priority}</priority>` : ""}
  </url>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}
</urlset>`;
}

async function loadTemplate(env, name) {
  const response = await env.ASSETS.fetch(
    new Request(`https://assets.invalid/blog-templates/${name}`)
  );
  if (!response.ok) {
    console.error(`Unable to load blog template ${name}: ${response.status}`);
    return null;
  }
  return response.text();
}

function articleSchema(article, canonicalUrl) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    image: article.cover_image,
    datePublished: article.published_at,
    dateModified: article.updated_at,
    author: { "@type": "Person", name: "Kidson營養師" },
    publisher: {
      "@type": "Organization",
      name: "Kidson營養師",
      logo: {
        "@type": "ImageObject",
        url: "https://res.cloudinary.com/dv4m2q1i8/image/upload/f_auto,q_auto/kidson/photo",
      },
    },
    mainEntityOfPage: canonicalUrl,
    articleSection: article.category,
    inLanguage: "zh-TW",
  };
}

function renderArticle(template, article, articles, origin) {
  const canonicalUrl = `${origin}/${article.slug}.html`;
  const related = articles
    .filter((item) => item.slug !== article.slug)
    .sort((left, right) =>
      Number(right.category === article.category) -
      Number(left.category === article.category)
    )
    .slice(0, 3)
    .map((item) => `
      <a class="related-item" href="/${encodeURIComponent(item.slug)}.html">
        <img class="related-thumb" src="${escapeHtml(item.cover_image)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async">
        <span>${escapeHtml(item.title)}</span>
      </a>`)
    .join("");

  return render(template, {
    TITLE: escapeHtml(article.title),
    DESCRIPTION: escapeHtml(article.summary),
    KEYWORDS: escapeHtml(article.keywords || ""),
    CANONICAL_URL: escapeHtml(canonicalUrl),
    COVER_IMAGE: escapeHtml(article.cover_image),
    CATEGORY: escapeHtml(article.category),
    PUBLISHED_AT: escapeHtml(article.published_at),
    READING_MINUTES: escapeHtml(article.reading_minutes),
    BODY_HTML: article.body_html,
    EXTRA_CSS: article.extra_css || "",
    CUSTOM_JS: article.extra_js || "",
    RELATED_ARTICLES: related,
    SCHEMA_JSON: jsonForHtml(articleSchema(article, canonicalUrl)),
  });
}

function renderIndex(template, articles, origin) {
  const cards = articles.map((article, idx) => `
    <div class="col-lg-4 col-md-6 mb-4"${idx >= 3 ? ' data-aos="fade-up"' : ""}>
      <article class="article-card">
        <div class="article-card-img">
          <img src="${escapeHtml(article.cover_image)}" alt="${escapeHtml(article.title)}"${idx < 3 ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">
          <span class="article-badge">${escapeHtml(article.category)}</span>
        </div>
        <div class="article-card-body">
          <div class="article-meta"><i class="far fa-calendar me-1"></i>${escapeHtml(article.published_at)} · 閱讀 ${escapeHtml(article.reading_minutes)} 分鐘</div>
          <h3 class="article-card-title">${escapeHtml(article.title)}</h3>
          <p class="article-excerpt">${escapeHtml(article.summary)}</p>
          <div class="article-toggle mt-auto pt-3">
            <a href="/${encodeURIComponent(article.slug)}.html" class="btn btn-link article-toggle-btn p-0">閱讀全文 <i class="fas fa-arrow-right"></i></a>
          </div>
        </div>
      </article>
    </div>`).join("");

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "營養衛教文章｜Kidson營養師",
    description: "由 Kidson 營養師撰寫的營養與照護指南。",
    url: `${origin}/articles.html`,
    inLanguage: "zh-TW",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: articles.length,
      itemListElement: articles.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Article",
          headline: article.title,
          author: { "@type": "Person", name: "Kidson營養師" },
          datePublished: article.published_at,
          articleSection: article.category,
        },
      })),
    },
  };

  return render(template, {
    COUNT: String(articles.length),
    CARDS: cards,
    CANONICAL_URL: escapeHtml(`${origin}/articles.html`),
    SCHEMA_JSON: jsonForHtml(schema),
  });
}

async function getPublishedArticles(env) {
  const result = await env.ARTICLES_DB.prepare(
    `SELECT ${ARTICLE_COLUMNS} FROM articles WHERE is_published = 1 ORDER BY sort_order, published_at DESC`
  ).all();
  return result.results || [];
}

function errorResponse(request, status, message) {
  return new Response(request.method === "HEAD" ? null : message, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

const MAX_LEAD_BODY_BYTES = 4096;
const LEAD_EMAIL_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const LEAD_SENDER = {
  email: "contact@kidsondietitian.com",
  name: "Kidson 營養師",
};
const OWNER_NOTIFY_EMAIL = "kidson7911@gmail.com";
const LEAD_EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;
const ALLOWED_LEAD_GOALS = new Set([
  "外食減脂控糖",
  "增肌算蛋白質",
  "三高／腎臟控鈉",
  "日常營養紀錄",
  "其他",
]);

function parseSqliteUtcMs(timestamp) {
  if (typeof timestamp !== "string" || !timestamp.trim()) return 0;
  const iso = timestamp.includes("T") ? timestamp : `${timestamp.replace(" ", "T")}Z`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function buildLeadWelcomeEmail({ email, displayName, goalTag, sourcePage, mealSummary, origin }) {
  const safeOrigin = origin || "https://profile.kidsondietitian.com";
  const greetingName = displayName ? `${displayName} 您好` : "您好";
  const guideUrl = `${safeOrigin}/article-2-eating-out.html`;
  const tdeeUrl = `${safeOrigin}/tdee`;
  const mealUrl = `${safeOrigin}/meal-analysis`;
  const contactUrl = `${safeOrigin}/contact`;
  const fbUrl = "https://www.facebook.com/kidson1128";
  const sourceLabel = sourcePage === "/tdee" ? "台灣「我的餐盤」TDEE 計算機" : "台灣餐點營養分析工具";

  const summaryHtml = mealSummary
    ? `<div style="margin:18px 0;padding:14px 16px;background:#F2F6F1;border-left:4px solid #1E4A38;border-radius:6px;">
         <div style="font-size:12px;font-weight:700;color:#1E4A38;letter-spacing:0.06em;margin-bottom:4px;">您剛剛的營養試算摘要</div>
         <div style="font-size:14px;color:#10261D;line-height:1.6;">${escapeHtml(mealSummary)}</div>
       </div>`
    : "";

  const goalHtml = goalTag
    ? `<p style="margin:0 0 12px;font-size:14px;color:#4A5B52;">您選擇的重點方向：<strong style="color:#1E4A38;">${escapeHtml(goalTag)}</strong></p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="zh-TW">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#F4F6F3;font-family:-apple-system,BlinkMacSystemFont,'Noto Sans TC','Microsoft JhengHei',sans-serif;color:#1C2B23;">
  <div style="max-width:600px;margin:24px auto;background:#FFFFFF;border:1px solid #DCE4DC;border-radius:12px;overflow:hidden;">
    <div style="background:#1E4A38;padding:26px 28px;color:#FFFFFF;">
      <div style="font-size:12px;letter-spacing:0.12em;color:#D6BE8A;font-weight:700;">KIDSON 營養師 · 免費外食資源</div>
      <h1 style="margin:8px 0 0;font-size:21px;line-height:1.4;font-weight:700;">您的《台灣外食挑菜攻略》已送達</h1>
    </div>
    <div style="padding:26px 28px;font-size:15px;line-height:1.75;color:#1C2B23;">
      <p style="margin:0 0 12px;">${escapeHtml(greetingName)}，</p>
      <p style="margin:0 0 14px;">感謝您使用「${escapeHtml(sourceLabel)}」並訂閱 Kidson 營養師的實證飲食資源！以下為您整理好外食族最實用的挑菜重點與免費工具連結，建議存起來隨時對照：</p>
      ${goalHtml}
      ${summaryHtml}
      <div style="margin:20px 0;padding:18px 20px;background:#FAFBF9;border:1px solid #DCE4DC;border-radius:10px;">
        <div style="font-weight:700;color:#1E4A38;margin-bottom:8px;">外食 3 步驟不踩雷口訣</div>
        <ol style="margin:0;padding-left:20px;font-size:14px;color:#2E3F36;line-height:1.8;">
          <li><strong>先看蛋白質</strong>：便當主菜優先挑去皮雞腿、清蒸魚、滷雞腿，避開裹粉油炸與絞肉（排骨、控肉、獅子頭）。</li>
          <li><strong>蔬菜補到 2 拳頭</strong>：便當配菜常含大量炒菜油與澱粉（玉米、冬粉、南瓜、馬鈴薯），可額外加點一份燙青菜不淋肉燥。</li>
          <li><strong>把醬料與湯汁分開</strong>：減少淋滷汁與濃稠勾芡，往往一餐就能直接少掉 200–300 大卡與超過 600 mg 鈉。</li>
        </ol>
      </div>
      <p style="margin:18px 0;">
        <a href="${escapeHtml(guideUrl)}" style="display:inline-block;padding:12px 22px;background:#1E4A38;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:700;font-size:15px;">立即閱讀完整《外食族減脂挑菜指南》</a>
      </p>
      <p style="margin:16px 0 8px;font-size:14px;color:#4A5B52;">其他免費營養工具：</p>
      <ul style="margin:0 0 18px;padding-left:20px;font-size:14px;line-height:1.8;">
        <li><a href="${escapeHtml(mealUrl)}" style="color:#1E4A38;font-weight:600;">台灣餐點營養分析工具</a>（查單餐熱量、蛋白質與鈉含量）</li>
        <li><a href="${escapeHtml(tdeeUrl)}" style="color:#1E4A38;font-weight:600;">我的餐盤 TDEE 與六大類份量計算機</a>（換算碗、掌心、拳頭份數）</li>
        <li><a href="${escapeHtml(fbUrl)}" style="color:#1E4A38;font-weight:600;">追蹤 Kidson 營養師 Facebook 粉專</a>（每週外食實測圖文）</li>
      </ul>
      <p style="margin:0;font-size:14px;color:#4A5B52;">如果您對剛剛算出的數據有疑問，<strong>直接回覆這封信</strong>，或是前往 <a href="${escapeHtml(contactUrl)}" style="color:#1E4A38;">預約一對一線上營養諮詢</a>，我們一起幫您調整成做得到的日常飲食！</p>
    </div>
    <div style="padding:16px 28px;background:#F4F6F3;border-top:1px solid #E2E8E2;font-size:12px;color:#62736A;line-height:1.6;">
      本信件由 Kidson 營養師網站（profile.kidsondietitian.com）自動寄出。<br>
      若未來不希望再收到營養衛教資訊，直接回覆本信並註明「退訂」，我們將立即為您移除。
    </div>
  </div>
</body>
</html>`;

  const textLines = [
    `${greetingName}，`,
    "",
    `感謝您使用「${sourceLabel}」並訂閱 Kidson 營養師的實證飲食資源！`,
    goalTag ? `您選擇的重點方向：${goalTag}` : "",
    mealSummary ? `您剛剛的營養試算摘要：${mealSummary}` : "",
    "",
    "【外食 3 步驟不踩雷口訣】",
    "1. 先看蛋白質：優先挑去皮雞腿、清蒸魚、滷雞腿，避開裹粉油炸與絞肉。",
    "2. 蔬菜補到 2 拳頭：留意玉米、冬粉、南瓜、馬鈴薯屬澱粉，可加點燙青菜不淋肉燥。",
    "3. 醬料與湯汁分開：少淋滷汁與勾芡，一餐可少掉 200-300 大卡與 600mg 以上鈉。",
    "",
    `完整《外食族減脂挑菜指南》：${guideUrl}`,
    `台灣餐點營養分析工具：${mealUrl}`,
    `我的餐盤 TDEE 份量計算機：${tdeeUrl}`,
    `追蹤 Facebook 粉專：${fbUrl}`,
    `預約一對一營養諮詢：${contactUrl}`,
    "",
    "若對試算結果有疑問，可直接回覆本信。",
    "若未來不希望再收到營養衛教資訊，直接回覆本信註明「退訂」即可移除。",
  ].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""));

  return {
    from: LEAD_SENDER,
    to: displayName ? { email, name: displayName } : email,
    replyTo: LEAD_SENDER,
    subject: "您的《台灣外食挑菜攻略》與營養試算摘要｜Kidson 營養師",
    html,
    text: textLines.join("\n"),
  };
}

function buildOwnerLeadNotifyEmail({
  email,
  displayName,
  goalTag,
  sourcePage,
  utmSource,
  utmMedium,
  utmCampaign,
  utmContent,
  mealSummary,
}) {
  const sourceLabel = sourcePage === "/tdee" ? "/tdee (TDEE 餐盤)" : sourcePage;
  const cleanGoal = (goalTag || "未指定").replace(/[\r\n]+/g, " ");
  const utmSummary = [utmSource, utmMedium, utmCampaign, utmContent].filter(Boolean).join(" / ") || "自然流量（無 UTM）";

  const html = `<!DOCTYPE html>
<html lang="zh-TW">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:16px;background:#F4F6F3;font-family:-apple-system,BlinkMacSystemFont,'Noto Sans TC','Microsoft JhengHei',sans-serif;color:#1C2B23;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE4DC;border-radius:10px;padding:22px 24px;">
    <h2 style="margin:0 0 12px;font-size:18px;color:#1E4A38;">網站收到新 Email 訂閱名單</h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:6px 8px;color:#5A6B62;width:100px;">電子信箱</td><td style="padding:6px 8px;font-weight:700;">${escapeHtml(email)}</td></tr>
      <tr><td style="padding:6px 8px;color:#5A6B62;">稱呼</td><td style="padding:6px 8px;">${escapeHtml(displayName || "（未填寫）")}</td></tr>
      <tr><td style="padding:6px 8px;color:#5A6B62;">分眾目標</td><td style="padding:6px 8px;">${escapeHtml(cleanGoal)}</td></tr>
      <tr><td style="padding:6px 8px;color:#5A6B62;">來源頁面</td><td style="padding:6px 8px;">${escapeHtml(sourceLabel)}</td></tr>
      <tr><td style="padding:6px 8px;color:#5A6B62;">廣告 UTM</td><td style="padding:6px 8px;">${escapeHtml(utmSummary)}</td></tr>
      <tr><td style="padding:6px 8px;color:#5A6B62;vertical-align:top;">試算摘要</td><td style="padding:6px 8px;">${escapeHtml(mealSummary || "（尚無試算內容）")}</td></tr>
    </table>
    <p style="margin:14px 0 0;font-size:12px;color:#62736A;">已同步寫入 Cloudflare D1 資料表 marketing_leads，並已自動寄出歡迎攻略信給對方。</p>
  </div>
</body>
</html>`;

  const text = [
    "網站收到新 Email 訂閱名單",
    `電子信箱：${email}`,
    `稱呼：${displayName || "（未填寫）"}`,
    `分眾目標：${cleanGoal}`,
    `來源頁面：${sourceLabel}`,
    `廣告 UTM：${utmSummary}`,
    `試算摘要：${mealSummary || "（尚無試算內容）"}`,
  ].join("\n");

  return {
    from: LEAD_SENDER,
    to: OWNER_NOTIFY_EMAIL,
    replyTo: displayName ? { email, name: displayName } : email,
    subject: `[新名單通知] ${sourceLabel}｜${cleanGoal}`,
    html,
    text,
  };
}

async function sendLeadEmails(env, lead, origin) {
  if (!env.EMAIL || typeof env.EMAIL.send !== "function") return;
  const welcomeMsg = buildLeadWelcomeEmail({ ...lead, origin });
  const ownerMsg = buildOwnerLeadNotifyEmail(lead);
  const results = await Promise.allSettled([
    env.EMAIL.send(welcomeMsg),
    env.EMAIL.send(ownerMsg),
  ]);
  for (const r of results) {
    if (r.status === "rejected") {
      console.error("Failed to dispatch lead email via Cloudflare Email Service");
    }
  }
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
}

function sanitizeLeadText(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLen);
}

function isAllowedLeadOrigin(request, url) {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite === "cross-site") {
    return false;
  }
  const origin = request.headers.get("origin");
  if (!origin) return true;
  if (origin === url.origin) return true;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

async function handleLeadSubmission(request, env, url, ctx) {
  if (request.method !== "POST") {
    return jsonResponse(405, { ok: false, error: "Method Not Allowed" });
  }
  if (!isAllowedLeadOrigin(request, url)) {
    return jsonResponse(403, { ok: false, error: "Forbidden origin" });
  }
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse(415, { ok: false, error: "Unsupported Media Type" });
  }
  const declaredLen = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLen) && declaredLen > MAX_LEAD_BODY_BYTES) {
    return jsonResponse(413, { ok: false, error: "請求內容過長" });
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse(400, { ok: false, error: "無法讀取送出資料" });
  }
  if (new TextEncoder().encode(rawBody).length > MAX_LEAD_BODY_BYTES) {
    return jsonResponse(413, { ok: false, error: "請求內容過長" });
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse(400, { ok: false, error: "資料格式錯誤" });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse(400, { ok: false, error: "資料格式錯誤" });
  }

  // 蜜罐欄位：機器人填寫時靜默回應成功，不寫入資料庫
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return jsonResponse(200, { ok: true, message: "已收到您的訂閱申請！" });
  }

  if (body.consent_marketing !== true) {
    return jsonResponse(400, { ok: false, error: "請先勾選同意接收免費攻略與營養衛教資訊。" });
  }

  const email = sanitizeLeadText(body.email, 120).toLowerCase();
  if (!email || !LEAD_EMAIL_REGEX.test(email)) {
    return jsonResponse(400, { ok: false, error: "請輸入有效的電子信箱格式。" });
  }

  const displayName = sanitizeLeadText(body.display_name, 40);
  const rawGoal = sanitizeLeadText(body.goal_tag, 40);
  const goalTag = ALLOWED_LEAD_GOALS.has(rawGoal) ? rawGoal : "";
  const rawSourcePage = sanitizeLeadText(body.source_page, 64);
  const sourcePage = /^\/[a-z0-9/_-]{0,60}$/i.test(rawSourcePage)
    ? rawSourcePage
    : "/meal-analysis";
  const utmSource = sanitizeLeadText(body.utm_source, 80);
  const utmMedium = sanitizeLeadText(body.utm_medium, 80);
  const utmCampaign = sanitizeLeadText(body.utm_campaign, 80);
  const utmContent = sanitizeLeadText(body.utm_content, 80);
  const mealSummary = sanitizeLeadText(body.meal_summary, 350);

  if (!env.ARTICLES_DB) {
    console.error("ARTICLES_DB binding is not configured for lead capture");
    return jsonResponse(500, { ok: false, error: "目前系統忙碌中，請稍後再試。" });
  }

  try {
    const existing = await env.ARTICLES_DB.prepare(
      `SELECT updated_at FROM marketing_leads WHERE email = ?`
    )
      .bind(email)
      .first();

    const lastUpdatedMs = existing ? parseSqliteUtcMs(existing.updated_at) : 0;
    const shouldSendEmail = !existing || (Date.now() - lastUpdatedMs >= LEAD_EMAIL_COOLDOWN_MS);

    await env.ARTICLES_DB.prepare(
      `INSERT INTO marketing_leads (
        email, display_name, goal_tag, source_page,
        utm_source, utm_medium, utm_campaign, utm_content,
        meal_summary, consent_marketing, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))
      ON CONFLICT(email) DO UPDATE SET
        display_name = CASE WHEN excluded.display_name != '' THEN excluded.display_name ELSE marketing_leads.display_name END,
        goal_tag = CASE WHEN excluded.goal_tag != '' THEN excluded.goal_tag ELSE marketing_leads.goal_tag END,
        source_page = excluded.source_page,
        utm_source = CASE WHEN excluded.utm_source != '' THEN excluded.utm_source ELSE marketing_leads.utm_source END,
        utm_medium = CASE WHEN excluded.utm_medium != '' THEN excluded.utm_medium ELSE marketing_leads.utm_medium END,
        utm_campaign = CASE WHEN excluded.utm_campaign != '' THEN excluded.utm_campaign ELSE marketing_leads.utm_campaign END,
        utm_content = CASE WHEN excluded.utm_content != '' THEN excluded.utm_content ELSE marketing_leads.utm_content END,
        meal_summary = CASE WHEN excluded.meal_summary != '' THEN excluded.meal_summary ELSE marketing_leads.meal_summary END,
        consent_marketing = 1,
        updated_at = datetime('now')`
    )
      .bind(
        email,
        displayName,
        goalTag,
        sourcePage,
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent,
        mealSummary
      )
      .run();

    if (shouldSendEmail && env.EMAIL && typeof env.EMAIL.send === "function") {
      const leadData = {
        email,
        displayName,
        goalTag,
        sourcePage,
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent,
        mealSummary,
      };
      const sendTask = sendLeadEmails(env, leadData, url.origin);
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(sendTask);
      } else {
        await sendTask;
      }
    }

    return jsonResponse(201, {
      ok: true,
      message: "訂閱成功！免費《台灣外食挑菜攻略》已寄至您的信箱並立即解鎖。",
    });
  } catch {
    console.error("Failed to persist marketing lead");
    return jsonResponse(500, {
      ok: false,
      error: "目前系統忙碌中，請稍後再試，或直接追蹤 FB／LINE 取得攻略。",
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/api/leads") {
      return handleLeadSubmission(request, env, url, ctx);
    }

    const isIndex = pathname === "/articles.html" || pathname === "/articles/";
    const isSitemap = pathname === "/sitemap.xml";
    const isRobots = pathname === "/robots.txt";
    const legacyArticle = pathname.match(/^\/(article-[a-z0-9-]+)\.html$/i);
    const newArticle = pathname.match(/^\/articles\/([a-z0-9-]+)\/?$/i);
    const slug = legacyArticle?.[1] || newArticle?.[1];

    if (pathname.startsWith("/blog-templates/")) {
      return errorResponse(request, 404, "Not Found");
    }

    if (!isIndex && !isSitemap && !isRobots && !slug) {
      return env.ASSETS.fetch(request);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return errorResponse(request, 405, "Method Not Allowed");
    }
    if (isRobots) {
      return textResponse(
        request,
        `User-agent: *\nAllow: /\nSitemap: ${url.origin}/sitemap.xml\n`,
        "text/plain; charset=utf-8"
      );
    }
    if (!env.ARTICLES_DB) {
      console.error("ARTICLES_DB binding is not configured");
      return errorResponse(request, 500, "Blog database is not configured.");
    }

    if (pathname === "/articles" || pathname === "/articles/") {
      return Response.redirect(`${url.origin}/articles.html`, 301);
    }

    if (isIndex) {
      const [template, articles] = await Promise.all([
        loadTemplate(env, "index.html"),
        getPublishedArticles(env),
      ]);
      if (template === null) {
        return errorResponse(request, 500, "Blog template is unavailable.");
      }
      return htmlResponse(request, renderIndex(template, articles, url.origin));
    }

    if (isSitemap) {
      const articles = await getPublishedArticles(env);
      return textResponse(request, renderSitemap(articles, url.origin), "application/xml; charset=utf-8");
    }

    const [template, article, articles] = await Promise.all([
      loadTemplate(env, "article.html"),
      env.ARTICLES_DB.prepare(
        `SELECT ${ARTICLE_COLUMNS} FROM articles WHERE slug = ? AND is_published = 1`
      ).bind(slug).first(),
      getPublishedArticles(env),
    ]);
    if (!article) {
      return errorResponse(request, 404, "Article not found.");
    }
    if (template === null) {
      return errorResponse(request, 500, "Blog template is unavailable.");
    }
    if (newArticle) {
      return Response.redirect(`${url.origin}/${encodeURIComponent(article.slug)}.html`, 301);
    }
    return htmlResponse(request, renderArticle(template, article, articles, url.origin));
  },
};
