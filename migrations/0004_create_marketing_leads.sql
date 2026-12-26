-- 名單收集資料表（供免費外食攻略訂閱與後續分眾衛教行銷使用）
-- 嚴格僅透過 Worker POST /api/leads 參數化寫入，不對外提供公開讀取 API。
CREATE TABLE IF NOT EXISTS marketing_leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  goal_tag TEXT NOT NULL DEFAULT '',
  source_page TEXT NOT NULL DEFAULT '/meal-analysis',
  utm_source TEXT NOT NULL DEFAULT '',
  utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '',
  utm_content TEXT NOT NULL DEFAULT '',
  meal_summary TEXT NOT NULL DEFAULT '',
  consent_marketing INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_marketing_leads_created_at
  ON marketing_leads (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_marketing_leads_goal_tag
  ON marketing_leads (goal_tag);
