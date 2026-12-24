import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import worker from "../worker.mjs";

const article = {
  slug: "article-1-control-sugar",
  title: "Test <Article>",
  summary: "A & B",
  category: "減重",
  cover_image: "https://example.com/cover.jpg",
  body_html: "<p>Trusted article body</p>",
  extra_css: "",
  extra_js: "",
  published_at: "2026-12-15",
  updated_at: "2026-12-15",
  reading_minutes: 4,
  keywords: "test",
  is_published: 1,
  sort_order: 1,
};

function createEnvironment(articles = [article]) {
  return {
    ASSETS: {
      async fetch(request) {
        const path = new URL(request.url).pathname;
        if (path.startsWith("/blog-templates/")) {
          const filename = path.slice(1);
          try {
            return new Response(await readFile(filename, "utf8"));
          } catch {
            return new Response("Not Found", { status: 404 });
          }
        }
        return new Response(`static:${path}`);
      },
    },
    ARTICLES_DB: {
      prepare(query) {
        return {
          bind(slug) {
            return {
              async first() {
                return articles.find((item) => item.slug === slug && item.is_published) ?? null;
              },
            };
          },
          async all() {
            return {
              results: [...articles]
                .filter((item) => item.is_published)
                .sort((left, right) => left.sort_order - right.sort_order),
            };
          },
        };
      },
    },
  };
}

test("renders the article index from published D1 records", async () => {
  const second = { ...article, slug: "article-2-eating-out", title: "Second article", sort_order: 2 };
  const response = await worker.fetch(
    new Request("https://blog.example/articles.html"),
    createEnvironment([article, second])
  );
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /共 2 篇文章/);
  assert.match(html, /Test &lt;Article&gt;/);
  assert.match(html, /href="\/article-2-eating-out\.html"/);
  assert.match(html, /營養評估/);
  assert.match(html, /href="\/eat10"/);
  assert.match(html, /navbar-nav ms-auto align-items-lg-center/);
  assert.match(html, /Kidson<span style="font-family:var\(--font-serif-tc\)/);
  assert.match(html, /https:\/\/blog\.example\/articles\.html/);
});

test("renders article HTML, safe metadata, and the canonical legacy URL", async () => {
  const response = await worker.fetch(
    new Request("https://blog.example/article-1-control-sugar.html"),
    createEnvironment()
  );
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /<title>Test &lt;Article&gt;｜Kidson營養師<\/title>/);
  assert.match(html, /<p>Trusted article body<\/p>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/blog\.example\/article-1-control-sugar\.html">/);
  assert.match(html, /營養評估/);
  assert.match(html, /href="\/mna"/);
  assert.match(html, /navbar-nav ms-auto align-items-lg-center/);
  assert.match(html, /Kidson<span style="font-family:var\(--font-serif-tc\)/);
  assert.doesNotMatch(html, /<script>alert/);
});

test("redirects the new article route and returns 404 for unknown legacy slugs", async () => {
  const env = createEnvironment();
  const redirect = await worker.fetch(
    new Request("https://blog.example/articles/article-1-control-sugar"),
    env
  );
  const missing = await worker.fetch(
    new Request("https://blog.example/article-not-real.html"),
    env
  );

  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get("location"), "https://blog.example/article-1-control-sugar.html");
  assert.equal(missing.status, 404);
});

test("keeps templates private and forwards unrelated paths to static assets", async () => {
  const env = createEnvironment();
  const template = await worker.fetch(
    new Request("https://blog.example/blog-templates/article.html"),
    env
  );
  const asset = await worker.fetch(new Request("https://blog.example/css/style.css"), env);

  assert.equal(template.status, 404);
  assert.equal(asset.status, 200);
  assert.equal(await asset.text(), "static:/css/style.css");
});

test("publishes a D1-backed sitemap and matching robots directive", async () => {
  const second = { ...article, slug: "article-2-eating-out", title: "Second article", sort_order: 2 };
  const env = createEnvironment([article, second]);
  const sitemap = await worker.fetch(new Request("https://blog.example/sitemap.xml"), env);
  const robots = await worker.fetch(new Request("https://blog.example/robots.txt"), env);
  const xml = await sitemap.text();

  assert.equal(sitemap.headers.get("content-type"), "application/xml; charset=utf-8");
  assert.equal((xml.match(/<loc>/g) ?? []).length, 21);
  assert.match(xml, /https:\/\/blog\.example\/tdee<\/loc>/);
  assert.match(xml, /https:\/\/blog\.example\/fodmap<\/loc>/);
  assert.match(xml, /https:\/\/blog\.example\/article-1-control-sugar\.html/);
  assert.match(xml, /https:\/\/blog\.example\/article-2-eating-out\.html/);
  assert.match(await robots.text(), /Sitemap: https:\/\/blog\.example\/sitemap\.xml/);
});

test("allows HEAD for blog pages and rejects other write methods", async () => {
  const env = createEnvironment();
  const head = await worker.fetch(
    new Request("https://blog.example/articles.html", { method: "HEAD" }),
    env
  );
  const post = await worker.fetch(
    new Request("https://blog.example/articles.html", { method: "POST" }),
    env
  );

  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.equal(post.status, 405);
});
