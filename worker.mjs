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
const LEAD_EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;
const ALLOWED_LEAD_GOALS = new Set([
  "外食減脂控糖",
  "增肌算蛋白質",
  "三高／腎臟控鈉",
  "日常營養紀錄",
  "其他",
]);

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

async function handleLeadSubmission(request, env, url) {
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

    return jsonResponse(201, {
      ok: true,
      message: "訂閱成功！免費《台灣外食挑菜攻略》已為您解鎖。",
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
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/api/leads") {
      return handleLeadSubmission(request, env, url);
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
