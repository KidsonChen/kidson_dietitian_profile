import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

async function loadGa4Module(sandboxOverrides = {}) {
  const code = await readFile(path.join(ROOT, "js", "ga4-tools.js"), "utf8");
  const storage = new Map();
  const calls = [];
  const dataLayer = [];

  const sandbox = {
    URL,
    URLSearchParams,
    location: {
      pathname: "/supplement-planner.html",
      search: "?utm_source=threads&utm_medium=social&utm_campaign=t01_launch",
    },
    document: {
      title: "保健品防護與規劃員 | Kidson營養師",
      readyState: "complete",
      addEventListener() {},
    },
    sessionStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
    },
    dataLayer,
    gtag: (...args) => calls.push(args),
    ...sandboxOverrides,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);
  return { api: sandbox.KidsonGA4, calls, dataLayer, storage };
}

test("tracks tool_start once per session, resets cleanly, and preserves UTM params", async () => {
  const { api, calls } = await loadGa4Module();
  const tracker = api.createToolTracker({
    toolId: "t01_supplement_planner",
    toolName: "保健品防護與規劃員",
  });

  tracker.trackStart({ trigger_group: "sup" });
  tracker.trackStart({ trigger_group: "med" }); // should be ignored until reset
  assert.equal(calls.filter((c) => c[1] === "tool_start").length, 1);

  const startPayload = calls[0][2];
  assert.equal(startPayload.tool_id, "t01_supplement_planner");
  assert.equal(startPayload.utm_source, "threads");
  assert.equal(startPayload.utm_medium, "social");
  assert.equal(startPayload.utm_campaign, "t01_launch");

  tracker.trackComplete({ sup_count: 3, red_alert_count: 1 });
  tracker.trackShare("copy_text", { sup_count: 3 });
  tracker.trackLineCta("result_banner", "https://lin.ee/VdOuJGgK");

  assert.deepEqual(
    calls.map((c) => c[1]),
    ["tool_start", "tool_complete", "result_share", "cta_line_click"]
  );

  tracker.resetStart();
  tracker.trackStart({ trigger_group: "sup" });
  assert.equal(calls.filter((c) => c[1] === "tool_start").length, 2);
});

test("falls back to GTM dataLayer push when gtag is absent and builds clean UTM URLs", async () => {
  const { api, dataLayer } = await loadGa4Module({ gtag: undefined });
  api.sendEvent("tool_complete", { tool_id: "t03_tdee_myplate", target_kcal: 1650 });
  assert.equal(dataLayer.length, 1);
  assert.equal(dataLayer[0].event, "tool_complete");
  assert.equal(dataLayer[0].tool_id, "t03_tdee_myplate");
  assert.equal(dataLayer[0].utm_source, "threads");

  const utmUrl = api.buildUtmUrl("https://kidsondietitian.com/supplement-planner.html", {
    source: "threads",
    medium: "social",
    campaign: "t01_launch",
  });
  assert.equal(
    utmUrl,
    "https://kidsondietitian.com/supplement-planner.html?utm_source=threads&utm_medium=social&utm_campaign=t01_launch"
  );
});

test("verifies all active site pages and tool pages include GA4 G-0JX194EGE5 and ga4-tools.js", async () => {
  const pages = [
    "index.html",
    "about.html",
    "contact.html",
    "services_info.html",
    "service_1.html",
    "service_2.html",
    "service_3.html",
    "service_4.html",
    "supplement-planner.html",
    "tdee.html",
    "maternal.html",
    "fodmap.html",
    "nahsit-taiwan.html",
    "nahsit-nutrients.html",
    "nahsit-story.html",
    "nahsit-faq.html",
    "meal-analysis.html",
    "growth.html",
    "quiz.html",
    "eat10.html",
    "mna.html",
    "sarcf.html",
    "blog-templates/index.html",
    "blog-templates/article.html",
  ];

  for (const rel of pages) {
    const html = await readFile(path.join(ROOT, rel), "utf8");
    assert.match(html, /G-0JX194EGE5/, `${rel} missing GA4 measurement ID`);
    assert.equal((html.match(/gtag\('config', 'G-PT5XRLG9SY'\)/g) ?? []).length, 1, `${rel} must config G-PT5XRLG9SY exactly once`);
    assert.equal((html.match(/googletagmanager\.com\/gtag\/js/g) ?? []).length, 1, `${rel} must load gtag.js exactly once`);
    const headEnd = html.indexOf("</head>");
    assert.ok(html.indexOf("G-PT5XRLG9SY") > -1 && html.indexOf("G-PT5XRLG9SY") < headEnd, `${rel} G-PT5XRLG9SY must be inside <head>`);
    assert.match(html, /ga4-tools\.js/, `${rel} missing ga4-tools.js`);
    assert.doesNotMatch(html, /kidson7911@gmail\.com/i, `${rel} still exposes personal gmail address`);
    assert.match(html, /contact@kidsondietitian\.com/i, `${rel} missing contact@kidsondietitian.com`);
  }

  const spHtml = await readFile(path.join(ROOT, "supplement-planner.html"), "utf8");
  assert.match(spHtml, /trackStart/);
  assert.match(spHtml, /trackComplete/);
  assert.match(spHtml, /trackShare\('copy_text'/);
  assert.match(spHtml, /data-ga-cta="line"/);

  const tdeeHtml = await readFile(path.join(ROOT, "tdee.html"), "utf8");
  assert.match(tdeeHtml, /property="og:url"\s+content="https:\/\/profile\.kidsondietitian\.com\/tdee"/);
  assert.match(tdeeHtml, /trackStart/);
  assert.match(tdeeHtml, /trackComplete/);
  assert.match(tdeeHtml, /trackShare\('copy_text'/);
  assert.match(tdeeHtml, /id="tdee-lead-form"/);
  assert.match(tdeeHtml, /data-ga-cta="facebook"/);
  assert.match(tdeeHtml, /data-ga-cta="line"/);
  assert.match(tdeeHtml, /lead-capture\.js/);

  const mealHtml = await readFile(path.join(ROOT, "meal-analysis.html"), "utf8");
  assert.match(mealHtml, /property="og:url"\s+content="https:\/\/profile\.kidsondietitian\.com\/meal-analysis"/);
  assert.equal((mealHtml.match(/class="preset-meal-btn"/g) ?? []).length, 3);
  assert.match(mealHtml, /id="btn-copy-summary"/);
  assert.match(mealHtml, /id="meal-lead-form"/);
  assert.match(mealHtml, /data-ga-cta="facebook"/);
  assert.match(mealHtml, /data-ga-cta="line"/);

  const nahsitMapHtml = await readFile(path.join(ROOT, "nahsit-taiwan.html"), "utf8");
  assert.match(nahsitMapHtml, /property="og:url"\s+content="https:\/\/profile\.kidsondietitian\.com\/nahsit-taiwan"/);
  assert.match(nahsitMapHtml, /id="na-leaflet-map"/);
  assert.match(nahsitMapHtml, /id="na-btn-play"/);
  assert.match(nahsitMapHtml, /id="nahsitDropdown"/);
  assert.match(nahsitMapHtml, /tw-counties-geo\.js/);
  assert.match(nahsitMapHtml, /nahsit-data\.js/);
  assert.match(nahsitMapHtml, /nahsit-atlas\.js/);

  const nahsitNutrientsHtml = await readFile(path.join(ROOT, "nahsit-nutrients.html"), "utf8");
  assert.match(nahsitNutrientsHtml, /property="og:url"\s+content="https:\/\/profile\.kidsondietitian\.com\/nahsit-nutrients"/);
  assert.match(nahsitNutrientsHtml, /id="na-trend-svg"/);

  const nahsitStoryHtml = await readFile(path.join(ROOT, "nahsit-story.html"), "utf8");
  assert.match(nahsitStoryHtml, /property="og:url"\s+content="https:\/\/profile\.kidsondietitian\.com\/nahsit-story"/);
  assert.match(nahsitStoryHtml, /id="na-story-grid"/);

  const nahsitFaqHtml = await readFile(path.join(ROOT, "nahsit-faq.html"), "utf8");
  assert.match(nahsitFaqHtml, /property="og:url"\s+content="https:\/\/profile\.kidsondietitian\.com\/nahsit-faq"/);
  assert.match(nahsitFaqHtml, /id="nahsit-lead-form"/);
  assert.match(nahsitFaqHtml, /data-ga-cta="facebook"/);
  assert.match(nahsitFaqHtml, /data-ga-cta="line"/);
  assert.match(nahsitFaqHtml, /lead-capture\.js/);
});
