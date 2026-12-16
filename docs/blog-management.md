# 衛教文章管理

文章列表與文章頁由 Cloudflare Worker 以共用模板產生，文章資料儲存在 Cloudflare D1 的 `articles` 表中。既有 `/article-*.html` 網址保留；新文章可使用 `/articles/{slug}`，並會轉到既有網址格式。

## 文章欄位

- `slug`：唯一識別碼；目前沿用舊文章檔名，不含 `.html`
- `title`、`summary`、`category`、`cover_image`：列表、頁面標題與社群預覽資料
- `body_html`：文章內文 HTML
- `extra_css`、`extra_js`：文章專屬互動元件（僅可信任內容）
- `published_at`、`updated_at`、`reading_minutes`、`keywords`：日期與搜尋中繼資料
- `is_published`：設為 `0` 可下架，`1` 為公開
- `sort_order`：文章列表順序，數字越小越前面

## 編輯與部署

文章資料只能透過 D1 管理，不提供公開寫入 API。已套用的 migration 不要修改；請新增 migration 檔案（例如 `migrations/0003_update_article.sql`），再依序在本機和遠端執行：

```powershell
wrangler d1 migrations apply kidsondietitian-article --local
wrangler d1 migrations apply kidsondietitian-article --remote
wrangler deploy
```

發布前可先執行 `node --test tests/worker.test.mjs` 及 `wrangler deploy --dry-run`。調整 HTML 內文或互動腳本時，只能寫入自行維護、可信任的內容；Worker 會將 `body_html`、`extra_css` 和 `extra_js` 直接輸出至文章頁。

## 入口與 SEO

- `/articles.html`：D1 文章列表
- `/article-{slug}.html`：文章詳情及 canonical 網址
- `/sitemap.xml`、`/robots.txt`：由 Worker 依目前已發布文章產生
- `articles.html` 與舊文章 HTML 檔案：保留為 Google Cloud Storage 靜態站的轉址頁，導向 Worker 文章頁
