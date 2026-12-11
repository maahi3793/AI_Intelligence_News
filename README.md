# AI News Intelligence System (`The AI Journal`)

An automated, multi-agent AI news intelligence pipeline and Next.js web portal. Every day, five sequential Python agents scrape, filter, analyze, write, publish, and extract entity trends from live AI sources into Supabase PostgreSQL, powering a server-rendered Next.js 16 reading experience.

---

## System Architecture

```mermaid
graph TD;
    A[28 RSS Feeds + 3 News APIs] --> B(Scout Agent V5);
    B -->|Deterministic Filter + Dedup| C[data/raw/today.json];
    C --> D(Analyst Agent - Gemini 2.5 Flash);
    D -->|Temporal Memory + Themes| E[data/processed/insights.json];
    E --> F(Writer Agent - Multi-Paragraph Editorial);
    F -->|5 Audience Editions| G[data/processed/newsletter.json];
    G --> H(Publisher Agent);
    E --> I(Trend Extractor Agent);
    H -->|Idempotent Sync| J[(Supabase PostgreSQL)];
    I -->|Canonical Entity Trends| J;
    J -->|Server-Rendered App Router| K[Next.js 16 Portal];
```

---

## Agents & Pipeline (`main.py`)

1. **Scout (`agents/scout.py`)** — Pure Python deterministic scraper (no LLM cost):
   - Ingests 28 live RSS/Atom feeds via `requests` + `certifi`, plus GNews Search, Currents, and English NewsAPI.
   - Normalizes timestamps strictly in UTC (`calendar.timegm`), uses `America/Los_Angeles` for `run_date`, deduplicates across days via `data/processed/seen_urls.json`, enforces domain diversity (`MAX_PER_DOMAIN = 3`, `MAX_ARXIV = 3`), and logs per-feed health.
2. **Analyst (`agents/analyst.py`)** — Google GenAI (`google-genai`, `gemini-2.5-flash`, temp `0.15`):
   - Compares today's filtered articles against yesterday's `insights.json` to detect themes, contradictions, confidence levels, and 3–5 strategic insights.
3. **Writer (`agents/writer.py`)** — Google GenAI (`gemini-2.5-flash`, temp `0.6`):
   - Generates structured multi-paragraph briefings for up to 5 audiences (`devs`, `business`, `general`, `students`, `artists`) with programmatic anti-slop validation and a 2-article deterministic fallback.
4. **Publisher (`agents/publisher.py`)** — Idempotently upserts `newsletters`, `articles`, and `insights` to Supabase with cascade rollback protection.
5. **Trend Extractor (`agents/trend_extractor.py`)** — Extracts canonicalized entity/concept mention counts and writes daily trend telemetry to Supabase `trends`.

---

## Frontend Portal (`frontend/`)

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Recharts**:
- **`/`** — Latest daily intelligence briefing, Strategic Overview, audience coverage notes, and quick previous-edition navigation.
- **`/trends`** — Interactive trend tracker with paginated full-history loading, `7D / 30D / 90D / All Time` windows, topic comparison chart, breakout signals, and searchable directory.
- **`/archive`** — Full edition archive grouped by month with search, audience filtering, and pagination.
- **`/newsletter/[date]`** — Complete volume reader with Strategic Overview, prev/next edition links, and audience jump anchors.
- **`/newsletter/[date]/[audience]`** — Focused reader view with sibling audience switcher.

---

## Quick Start

### Python Pipeline
```bash
pip install -r requirements.txt
python main.py
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Automation
[`.github/workflows/daily_briefing.yml`](.github/workflows/daily_briefing.yml) executes `python main.py` daily at `10:00 UTC` (`02:00 PST / 03:00 PDT`) and commits `data/processed/` back to `main` to preserve temporal memory across runs.
