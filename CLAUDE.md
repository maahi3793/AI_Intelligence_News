# AI News System — Project Context

## What This Is

A fully automated, multi-agent AI news intelligence pipeline and Next.js web portal (`The AI Journal`). Five Python agents run sequentially via GitHub Actions to scout, analyze, write, publish, and track entity trends from live AI sources, serving five audience editions (`devs`, `business`, `general`, `students`, `artists`) backed by Supabase PostgreSQL.

---

## Architecture Overview

```
main.py
  ├── run_scout()           → data/raw/today.json (+ data/processed/seen_urls.json)
  ├── run_analyst()         → data/processed/insights.json
  ├── run_writer()          → data/processed/newsletter.json
  ├── run_publisher()       → Supabase (newsletters, articles, insights)
  └── run_trend_extractor() → Supabase (trends)
```

### Agent 1: Scout (`agents/scout.py`)
Deterministic Python scraper (V5) — zero LLM cost.
- **Sources:** 28 active RSS/Atom feeds (OpenAI, DeepMind, Google AI, Anthropic mirror, BAIR, Hugging Face, NVIDIA, GitHub Blog, arXiv cs.AI/cs.CL/cs.LG, TechCrunch, The Verge, Ars Technica, Wired, MIT Tech Review, MarkTechPost, Simon Willison, Interconnects, Sebastian Raschka, One Useful Thing, Hacker News, Indian Express, Economic Times, India Today, AI For Newsroom) + GNews Search API + Currents API + NewsAPI (English AI query).
- **HTTP & Timestamps:** Fetches RSS via `requests` + `certifi` (`User-Agent` set) and normalizes feed `struct_time` as UTC via `calendar.timegm()`. Tracks `feed_health` (`ok` / `empty` / `failed`) and uses `ZoneInfo("America/Los_Angeles")` for `run_date`.
- **Filtering & Diversity:** Credibility & URL blacklists, whole-word `AI_CORE_TERMS` check, non-AI topic rejection, relevance scoring, 5-day rolling `data/processed/seen_urls.json` cross-day dedup, in-batch title/SequenceMatcher dedup, `MAX_PER_DOMAIN = 3` / `MAX_ARXIV = 3`, Reddit cap (`<= 20%`), and 3-stage fallback (`24h -> 48h -> threshold=1 -> Tier 1 force`).

### Agent 2: Analyst (`agents/analyst.py`)
Uses Google GenAI SDK (`google-genai`, `gemini-2.5-flash`, `temperature=0.15`, JSON mode).
- Prompt: `prompts/analyst_prompt.txt` (Analyst Agent V3).
- Compares current Scout articles against previous `data/processed/insights.json` for temporal trend detection (`emerging`, `growing`, `stable`, `declining`), confidence scoring, contradiction surfacing, and 3–5 strategic insights.
- Enforces deterministic `date`, `total_input_articles = len(articles)`, and preserves `source_articles`. Exits non-zero on failure rather than passing stale data downstream.

### Agent 3: Writer (`agents/writer.py`)
Uses `google-genai` (`gemini-2.5-flash`, `temperature=0.6`, `top_p=0.9`, JSON mode).
- Prompt: `prompts/writer_prompt.txt` (Writer Agent V2).
- Requests `paragraphs` arrays (3–4 paragraphs) and normalizes them into `\n\n`-delimited `content`.
- Programmatic quality check retries on banned AI-slop phrases or single-block prose; `deterministic_fallback()` generates 2 grounded articles (`general`, `devs`) matching Publisher's minimum-2-article gate.

### Agent 4: Publisher (`agents/publisher.py`)
Validates `newsletter.json` and executes idempotent date replacement (delete + insert with cascade rollback) into Supabase `newsletters`, `articles`, and `insights`.

### Agent 5: Trend Extractor (`agents/trend_extractor.py`)
Canonicalizes AI companies, models, and concepts via `ENTITY_CANONICAL_ALIASES` (preventing synonym splits like `AI Agent` vs `AI Agents` vs `Agentic AI`) and upserts daily rows into Supabase `trends`.

---

## Frontend (`frontend/`)

- **Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Recharts 3, `@supabase/supabase-js`.
- **Theme:** Serious newsroom broadsheet aesthetic (`#F7F5F0` archival paper canvas, `#FFFFFF` cards with hairline `#DDD7CB` borders, `#141413` ink, `#8B1E24` crimson accent, `Newsreader` serif + `Inter` + `JetBrains Mono`).
- **Routes:**
  - `/` — Broadsheet front page (`VOL. YYYY-MM-DD`, Lead Dispatch, Desk Dispatches grid, Strategic Signals rail, Today's Entity Wire, Recent Editions strip).
  - `/trends` — Server-rendered data hydration (paginated across all `trends` rows, canonical topic merging), `7D / 30D / 90D / All Time` window selector, interactive multi-topic Recharts `AreaChart`, Breakout & Emerging Signals (`NEW` / `SURGING`), and searchable topic directory.
  - `/archive` — Paginated full-edition index grouped by month with search and audience filters.
  - `/newsletter/[date]` — Full volume with Strategic Overview, prev/next edition links, audience jump pills, and full articles.
  - `/newsletter/[date]/[audience]` — Isolated reader view with sibling audience switcher.
- **Data Layer:** `frontend/src/lib/queries.ts` (typed interfaces, paginated Supabase fetchers, paragraph formatter, topic canonicalization, and window momentum analytics).

---

## Running Locally & CI

- **Backend:**
  ```bash
  pip install -r requirements.txt
  python main.py
  ```
- **CI Schedule:** `.github/workflows/daily_briefing.yml` runs daily at `10:00 UTC` (`02:00 PST / 03:00 PDT`) and commits `data/processed/` back to `main`.
- **Frontend:**
  ```bash
  cd frontend
  npm run lint && npx tsc --noEmit && npm run build
  ```
