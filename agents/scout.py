"""
Scout Agent
Purpose: Fully Deterministic V5 Scraper matching exact rule mappings,
         verified live RSS feeds, API ingestion, and feed health telemetry.
"""
import calendar
import datetime
import html
import json
import math
import os
import re
import sys
from difflib import SequenceMatcher
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from zoneinfo import ZoneInfo

import feedparser
import requests

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    import config as _cfg
except ImportError:
    _cfg = None

# ----------------------------------------------------------------
# CONSTANTS
# ----------------------------------------------------------------
SCORE_THRESHOLD = 3
FALLBACK_THRESHOLD = 1
MAX_OUTPUT = 20
MIN_OUTPUT = 5
MAX_PER_DOMAIN = 3
MAX_ARXIV = 3
MAX_ENTRIES_PER_FEED = 80
REDDIT_MAX_PCT = 0.20
TEXT_WINDOW_CHARS = 300
DATE_WINDOW_HOURS = 24
FALLBACK_WINDOW_HOURS = 48
SEEN_URLS_TTL_DAYS = 5
PACIFIC_TZ = ZoneInfo("America/Los_Angeles")
USER_AGENT = "ai-news-intel-bot/1.0 (+https://github.com/maahi3793/AI_Intelligence_News)"

GNEWS_API_KEY = (
    getattr(_cfg, "GNEWS_API_KEY", None)
    or os.environ.get("GNEWS_API_KEY")
    or "3eb2aa32e0414793285c08e5f5c2cd9c"
)
CURRENTS_API_KEY = (
    getattr(_cfg, "CURRENTS_API_KEY", None)
    or os.environ.get("CURRENTS_API_KEY")
    or "xlejpiA7TtRidCMPy5m6Dsv09WMCbnwS-CbcVWPCJJ6I-gPV"
)
NEWS_API_KEY = (
    getattr(_cfg, "NEWS_API_KEY", None)
    or os.environ.get("NEWS_API_KEY")
    or "9a1818ed317f4f5d95b35e9e40526f6b"
)

RSS_FEEDS = [
    # Official AI Labs & Research
    "https://deepmind.google/blog/rss.xml",
    "https://blog.google/technology/ai/rss/",
    "https://openai.com/news/rss.xml",
    "https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml",
    "https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_engineering.xml",
    "https://bair.berkeley.edu/blog/feed.xml",
    "https://huggingface.co/blog/feed.xml",
    "https://nvidianews.nvidia.com/rss.xml",
    "https://developer.nvidia.com/blog/feed/",
    "https://github.blog/ai-and-ml/feed/",
    "https://rss.arxiv.org/rss/cs.AI",
    "https://rss.arxiv.org/rss/cs.CL",
    "https://rss.arxiv.org/rss/cs.LG",
    # Tech Journalism & Independent Analysis
    "https://techcrunch.com/category/artificial-intelligence/feed/",
    "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    "https://arstechnica.com/ai/feed/",
    "https://www.wired.com/feed/tag/ai/latest/rss",
    "https://www.technologyreview.com/topic/artificial-intelligence/feed",
    "https://www.marktechpost.com/feed/",
    "https://simonwillison.net/atom/everything/",
    "https://www.interconnects.ai/feed",
    "https://magazine.sebastianraschka.com/feed",
    "https://www.oneusefulthing.org/feed",
    "https://news.ycombinator.com/rss",
    # Regional & Aggregated Tech Feeds
    "https://indianexpress.com/section/technology/artificial-intelligence/feed/",
    "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms",
    "https://www.indiatoday.in/rss/1206688",
    "https://aifornewsroom.in/api/rss/all",
]

TIER1_DOMAINS = [
    "arxiv.org", "huggingface.co", "openai.com", "deepmind.google",
    "anthropic.com", "ai.google", "research.google", "blog.google",
    "meta.com", "ai.meta.com", "mistral.ai", "cohere.com", "stability.ai",
    "together.ai", "bair.berkeley.edu", "nvidia.com", "nvidianews.nvidia.com",
    "developer.nvidia.com", "github.blog",
]

TIER2_DOMAINS = [
    "techcrunch.com", "theverge.com", "venturebeat.com", "wired.com",
    "arstechnica.com", "thenextweb.com", "theregister.com", "zdnet.com",
    "ieee.org", "technologyreview.com", "nature.com", "science.org",
    "cnet.com", "marktechpost.com", "simonwillison.net", "interconnects.ai",
    "sebastianraschka.com", "oneusefulthing.org", "indianexpress.com",
    "economictimes.indiatimes.com", "indiatoday.in",
]

AGGREGATOR_DOMAINS = [
    "buzzfeed.com", "msn.com", "yahoo.com", "flipboard.com",
    "feedly.com", "alltop.com", "techmeme.com",
]

AI_CORE_TERMS = [
    "ai", "artificial intelligence", "machine learning", "llm",
    "large language model", "neural network", "deep learning",
    "transformer", "inference", "training", "fine-tuning",
    "multimodal", "generative", "foundation model", "embedding",
    "reinforcement learning", "diffusion model", "agent", "agentic",
    "reasoning model", "open-weight", "model context protocol",
]

REJECT_TERMS = [
    "windows update", "ios update", "android update", "chromeos",
    "firmware update", "graphics card review", "laptop review",
    "phone review", "gaming news", "esports", "game release",
    "ransomware", "phishing", "malware", "data breach",
    "stock market", "earnings report", "quarterly results",
    "sports", "election", "politics", "celebrity",
    "connections:", "wordle", "crossword", "strands",
]

CREDIBILITY_BLACKLIST = [
    "rt.com", "tass.ru", "xinhua.net", "cgtn.com",
    "sputniknews.com", "sputnik.com", "globaltimes.cn",
    "people.cn", "chinadaily.com.cn",
]

URL_BLACKLIST_PATTERNS = [
    "/academy/", "/learn/", "/docs/", "/help/",
    "/tutorial/", "/course/", "/education/",
    "/support/", "/faq/",
]

_TRACKING_PARAMS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "ref", "fbclid", "gclid",
}

_AI_TERM_PATTERNS = [
    re.compile(r"\b" + re.escape(term) + r"\b", re.IGNORECASE)
    for term in AI_CORE_TERMS
]

SEEN_URLS_PATH = os.path.join("data", "processed", "seen_urls.json")
LEGACY_SEEN_URLS_PATH = os.path.join("data", "seen_urls.json")


def _count_ai_terms(text: str) -> int:
    """Count how many distinct AI_CORE_TERMS appear as whole words in text."""
    return sum(1 for p in _AI_TERM_PATTERNS if p.search(text))


def strip_html(text: str) -> str:
    if not text:
        return ""
    clean = re.sub(r"<[^>]+>", " ", html.unescape(text))
    return re.sub(r"\s+", " ", clean).strip()


def get_domain(url: str) -> str:
    try:
        netloc = urlparse(url).netloc.lower()
        if netloc.startswith("www."):
            netloc = netloc[4:]
        return netloc
    except Exception:
        return ""


def normalize_url(url: str) -> str:
    """Normalize URLs for cross-day deduplication by stripping tracking params & fragments."""
    try:
        parsed = urlparse(url.strip())
        clean_qs = [
            (k, v) for k, v in parse_qsl(parsed.query, keep_blank_values=False)
            if k.lower() not in _TRACKING_PARAMS
        ]
        path = parsed.path.rstrip("/") or "/"
        return urlunparse((parsed.scheme.lower(), parsed.netloc.lower(), path, "", urlencode(clean_qs), ""))
    except Exception:
        return url.strip()


def parse_utc(timestamp_str: str, struct_time=None) -> datetime.datetime | None:
    """Parse feed/API timestamp strictly as UTC; returns None if unparseable."""
    if struct_time:
        try:
            # feedparser normalizes struct_time to UTC; calendar.timegm avoids local TZ shift.
            return datetime.datetime.fromtimestamp(calendar.timegm(struct_time), datetime.timezone.utc)
        except Exception:
            pass

    if timestamp_str:
        for fmt in ("%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d %H:%M:%S%z", "%Y-%m-%d %H:%M:%S"):
            try:
                dt = datetime.datetime.strptime(timestamp_str.strip(), fmt)
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=datetime.timezone.utc)
                return dt.astimezone(datetime.timezone.utc)
            except Exception:
                continue

        if len(timestamp_str) >= 10:
            try:
                dt = datetime.datetime.fromisoformat(timestamp_str.strip().replace("Z", "+00:00"))
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=datetime.timezone.utc)
                return dt.astimezone(datetime.timezone.utc)
            except Exception:
                pass

    return None


def calculate_priority_tier(domain: str, is_api: bool, url: str):
    if any(domain == d or domain.endswith("." + d) for d in TIER1_DOMAINS):
        return 3, "TIER1"
    if any(domain == d or domain.endswith("." + d) for d in TIER2_DOMAINS):
        return 2, "TIER2"
    if (
        "reddit.com/r/MachineLearning" in url
        or "reddit.com/r/LocalLLaMA" in url
        or "reddit.com/r/artificial" in url
    ):
        return 1, "REDDIT"
    if is_api:
        return 1, "API"
    return 0, "DEFAULT"


def _load_seen_urls(today_date: datetime.date) -> dict[str, str]:
    """Load recent URL history (pruned to SEEN_URLS_TTL_DAYS) for cross-day dedup."""
    merged: dict[str, str] = {}
    cutoff = (today_date - datetime.timedelta(days=SEEN_URLS_TTL_DAYS)).isoformat()

    for path in (LEGACY_SEEN_URLS_PATH, SEEN_URLS_PATH):
        if not os.path.exists(path):
            continue
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                for u, d in data.items():
                    if isinstance(d, str) and d >= cutoff:
                        merged[normalize_url(u)] = d
        except Exception:
            continue
    return merged


def _save_seen_urls(seen_map: dict[str, str]) -> None:
    os.makedirs(os.path.dirname(SEEN_URLS_PATH), exist_ok=True)
    with open(SEEN_URLS_PATH, "w", encoding="utf-8") as f:
        json.dump(seen_map, f, indent=2)


class ScoutEngine:
    def __init__(self, run_date_str: str, prior_seen: dict[str, str] | None = None):
        self.articles = []
        self.run_date_str = run_date_str
        self.prior_seen = prior_seen or {}
        self.ingested_urls: set[str] = set()

        self.session = requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT})

        self.stats = {
            "fetched_total": 0,
            "dropped_invalid_date": 0,
            "dropped_seen_prior_day": 0,
            "dropped_no_ai_context": 0,
            "dropped_zero_ai_context": 0,
            "dropped_credibility_blacklist": 0,
            "dropped_url_pattern": 0,
            "dropped_hard_reject": 0,
            "dropped_below_threshold": 0,
            "dropped_dedup": 0,
            "dropped_domain_cap": 0,
            "dropped_reddit_cap": 0,
            "fallback_threshold_triggered": False,
            "fallback_date_window_triggered": False,
            "fallback_tier1_force_triggered": False,
            "final_count": 0,
            "feed_health": {"ok": 0, "empty": [], "failed": []},
        }
        self.dedup_logs = []

    def fetch_all(self):
        # 1. RSS Feeds (via requests + certifi so SSL & User-Agent behave reliably)
        for url in RSS_FEEDS:
            try:
                resp = self.session.get(url, timeout=12)
                if resp.status_code != 200:
                    self.stats["feed_health"]["failed"].append(f"{url} (HTTP {resp.status_code})")
                    continue
                feed = feedparser.parse(resp.content)
                entries = getattr(feed, "entries", []) or []
                if not entries:
                    self.stats["feed_health"]["empty"].append(url)
                    continue
                self.stats["feed_health"]["ok"] += 1
                sliced = entries[:MAX_ENTRIES_PER_FEED]
                self.stats["fetched_total"] += len(sliced)
                for e in sliced:
                    title = strip_html(getattr(e, "title", ""))
                    link = getattr(e, "link", "")
                    if not title or not link:
                        continue
                    summary = strip_html(getattr(e, "summary", "") or getattr(e, "description", ""))
                    pub_str = getattr(e, "published", "") or getattr(e, "updated", "")
                    pub_struct = getattr(e, "published_parsed", None) or getattr(e, "updated_parsed", None)
                    dt = parse_utc(pub_str, pub_struct)
                    self._ingest(title, summary, link, dt, False)
            except Exception as err:
                self.stats["feed_health"]["failed"].append(f"{url} ({type(err).__name__})")

        # 2. GNEWS API (AI-focused English search)
        try:
            gnews_url = (
                "https://gnews.io/api/v4/search"
                "?q=%22artificial+intelligence%22+OR+%22generative+AI%22+OR+%22LLM%22"
                f"&lang=en&max=10&apikey={GNEWS_API_KEY}"
            )
            resp = self.session.get(gnews_url, timeout=10)
            if resp.status_code == 200:
                payload = resp.json().get("articles", [])
                self.stats["fetched_total"] += len(payload)
                for a in payload:
                    title = strip_html(a.get("title", ""))
                    link = a.get("url", "")
                    if not title or not link:
                        continue
                    summary = strip_html(a.get("description", ""))
                    dt = parse_utc(a.get("publishedAt", ""))
                    self._ingest(title, summary, link, dt, True)
            else:
                self.stats["feed_health"]["failed"].append(f"gnews.io (HTTP {resp.status_code})")
        except Exception as err:
            self.stats["feed_health"]["failed"].append(f"gnews.io ({type(err).__name__})")

        # 3. CURRENTS API
        try:
            currents_url = f"https://api.currentsapi.services/v1/latest-news?language=en&apiKey={CURRENTS_API_KEY}"
            resp = self.session.get(currents_url, timeout=10)
            if resp.status_code == 200:
                payload = resp.json().get("news", [])
                self.stats["fetched_total"] += len(payload)
                for a in payload:
                    title = strip_html(a.get("title", ""))
                    link = a.get("url", "")
                    if not title or not link:
                        continue
                    summary = strip_html(a.get("description", ""))
                    dt = parse_utc(a.get("published", ""))
                    self._ingest(title, summary, link, dt, True)
            else:
                self.stats["feed_health"]["failed"].append(f"currentsapi (HTTP {resp.status_code})")
        except Exception as err:
            self.stats["feed_health"]["failed"].append(f"currentsapi ({type(err).__name__})")

        # 4. NEWS API (English AI coverage across CNET + VentureBeat)
        try:
            newsapi_url = (
                "https://newsapi.org/v2/everything"
                "?q=%22artificial+intelligence%22+OR+OpenAI+OR+Anthropic+OR+LLM"
                "&domains=cnet.com,venturebeat.com"
                "&language=en&sortBy=publishedAt&pageSize=20"
                f"&apiKey={NEWS_API_KEY}"
            )
            resp = self.session.get(newsapi_url, timeout=10)
            if resp.status_code == 200:
                payload = resp.json().get("articles", [])
                self.stats["fetched_total"] += len(payload)
                for a in payload:
                    title = strip_html(a.get("title", ""))
                    link = a.get("url", "")
                    if not title or not link:
                        continue
                    summary = strip_html(a.get("description", "") or a.get("content", ""))
                    dt = parse_utc(a.get("publishedAt", ""))
                    self._ingest(title, summary, link, dt, True)
            else:
                self.stats["feed_health"]["failed"].append(f"newsapi.org (HTTP {resp.status_code})")
        except Exception as err:
            self.stats["feed_health"]["failed"].append(f"newsapi.org ({type(err).__name__})")

    def _ingest(self, title: str, summary: str, url: str, dt: datetime.datetime | None, is_api: bool):
        if dt is None:
            self.stats["dropped_invalid_date"] += 1
            return

        norm_url = normalize_url(url)
        if norm_url in self.ingested_urls:
            return
        self.ingested_urls.add(norm_url)

        seen_date = self.prior_seen.get(norm_url)
        if seen_date and seen_date < self.run_date_str:
            self.stats["dropped_seen_prior_day"] += 1
            return

        domain = get_domain(url)
        score_text = (title + " " + summary[:TEXT_WINDOW_CHARS]).lower()

        if domain in CREDIBILITY_BLACKLIST:
            self.stats["dropped_credibility_blacklist"] += 1
            return

        if any(pattern in url.lower() for pattern in URL_BLACKLIST_PATTERNS):
            self.stats["dropped_url_pattern"] += 1
            return

        ptier, stype = calculate_priority_tier(domain, is_api, url)
        ctx_count = _count_ai_terms(score_text)

        if ctx_count == 0:
            self.stats["dropped_zero_ai_context"] += 1
            return

        reject_override = False
        if any(term in score_text for term in REJECT_TERMS):
            if ctx_count >= 2:
                reject_override = True
            else:
                self.stats["dropped_hard_reject"] += 1
                return

        question_style = False
        high_signal = False
        if stype == "REDDIT":
            title_lower = title.lower()
            if any(
                term in title_lower
                for term in ["?", "[d]", "[q]", "[discussion]", "help", "how do i", "what is", "anyone else", "looking for"]
            ):
                question_style = True
            if any(
                term in title_lower
                for term in ["paper", "github", "benchmark", "release", "dataset", "model", "results", "released", "open source"]
            ):
                high_signal = True

            if not high_signal and question_style:
                self.stats["dropped_no_ai_context"] += 1
                return

        self.articles.append({
            "title": title,
            "summary": summary[:280],
            "url": url,
            "norm_url": norm_url,
            "source_domain": domain,
            "timestamp_utc": dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "dt_obj": dt,
            "source_type": stype,
            "priority_tier": ptier,
            "ai_context_count": ctx_count,
            "reject_override": reject_override,
            "score_text": score_text,
            "question_style": question_style,
            "high_signal": high_signal,
        })

    def run_pipeline(self):
        now_dt = datetime.datetime.now(datetime.timezone.utc)
        primary_window_dt = now_dt - datetime.timedelta(hours=DATE_WINDOW_HOURS)

        pool = [a for a in self.articles if a["dt_obj"] >= primary_window_dt]
        processed, batch_stats = self._process_batch(pool, SCORE_THRESHOLD, now_dt)

        if len(processed) < MIN_OUTPUT:
            self.stats["fallback_date_window_triggered"] = True
            fallback_dt = now_dt - datetime.timedelta(hours=FALLBACK_WINDOW_HOURS)
            pool = [a for a in self.articles if a["dt_obj"] >= fallback_dt]
            processed, batch_stats = self._process_batch(pool, SCORE_THRESHOLD, now_dt)

        if len(processed) < MIN_OUTPUT:
            self.stats["fallback_threshold_triggered"] = True
            processed, batch_stats = self._process_batch(pool, FALLBACK_THRESHOLD, now_dt)

            if len(processed) < MIN_OUTPUT:
                self.stats["fallback_tier1_force_triggered"] = True
                tier1_force_pool = sorted(
                    [a for a in pool if a["priority_tier"] == 3 and a["ai_context_count"] > 0],
                    key=lambda x: x["dt_obj"],
                    reverse=True,
                )
                existing_urls = {p["norm_url"] for p in processed}
                for a in tier1_force_pool:
                    if len(processed) >= MIN_OUTPUT:
                        break
                    if a["norm_url"] not in existing_urls:
                        self._score_item(a, now_dt)
                        processed.append(a)
                        existing_urls.add(a["norm_url"])

        # Commit stats only from the final winning pass to avoid double-counting.
        self.stats["dropped_below_threshold"] = batch_stats["dropped_below_threshold"]
        self.stats["dropped_dedup"] = batch_stats["dropped_dedup"]
        self.stats["dropped_domain_cap"] = batch_stats["dropped_domain_cap"]
        self.stats["dropped_reddit_cap"] = batch_stats["dropped_reddit_cap"]
        self.stats["final_count"] = len(processed)
        return processed

    def _score_item(self, a: dict, now_dt: datetime.datetime):
        score = 0
        raw = a["score_text"]

        if any(
            term in raw
            for term in [
                "new model", "model release", "we are releasing", "introducing",
                "architecture", "transformer", "mixture of experts", "moe",
                "diffusion", "rag", "retrieval augmented", "reasoning model",
            ]
        ):
            score += 4
        if any(term in raw for term in ["arxiv", "paper", "benchmark", "dataset", "state of the art", "sota", "eval", "ablation"]):
            score += 4
        if any(
            term in raw
            for term in ["training run", "pretraining", "fine-tuning", "rlhf", "dpo", "inference speed", "quantization", "tokens per second", "flops", "compute"]
        ):
            score += 3
        if any(term in raw for term in ["api update", "new feature", "plugin", "integration", "now available", "launched", "rolled out"]):
            score += 2
        if any(term in raw for term in ["funding", "raises", "series", "acquisition", "valued at", "investment"]):
            score += 2
        if any(term in raw for term in ["openai", "anthropic", "deepmind", "google ai", "meta ai", "mistral", "nvidia", "hugging face"]):
            score += 2
        if any(term in raw for term in ["according to", "report", "analysis", "suggests", "researchers found", "study"]):
            score += 1

        hours_ago = (now_dt - a["dt_obj"]).total_seconds() / 3600.0
        if 0 <= hours_ago <= 6:
            score += 1

        if any(term in raw for term in ["gaming", "esports", "gpu review", "benchmark for gaming", "phishing", "malware", "ransomware", "firmware"]):
            if a["ai_context_count"] < 2:
                score -= 3

        if _count_ai_terms(a["title"]) == 0:
            score -= 2
        if any(a["source_domain"] == d for d in AGGREGATOR_DOMAINS):
            score -= 2
        if a["source_type"] == "REDDIT" and a["question_style"]:
            score -= 2

        a["relevance_score"] = max(0, min(10, score))
        a["final_score"] = a["relevance_score"] + a["priority_tier"]

    def _process_batch(self, batch_pool: list[dict], threshold: int, now_dt: datetime.datetime):
        bstats = {
            "dropped_below_threshold": 0,
            "dropped_dedup": 0,
            "dropped_domain_cap": 0,
            "dropped_reddit_cap": 0,
        }
        passing = []
        for a in batch_pool:
            self._score_item(a, now_dt)
            if a["relevance_score"] >= threshold:
                passing.append(a)
            else:
                bstats["dropped_below_threshold"] += 1

        def tiebreaker(item):
            stype = {"TIER1": 4, "TIER2": 3, "API": 2, "REDDIT": 1, "DEFAULT": 0}.get(item["source_type"], 0)
            return (item["final_score"], stype, item["dt_obj"])

        passing.sort(key=tiebreaker, reverse=True)

        deduped = []
        for art in passing:
            norm_title = re.sub(r"[^a-z0-9 ]", "", art["title"].lower())
            norm_title = re.sub(r"\s+", " ", norm_title).strip()
            art["_norm"] = norm_title

            is_dup = False
            for existing in deduped:
                art_words = art["_norm"].split()
                consecutive = False
                for i in range(len(art_words) - 5):
                    chunk = " ".join(art_words[i : i + 6])
                    if chunk in existing["_norm"]:
                        consecutive = True
                        break

                sm = SequenceMatcher(None, art["_norm"], existing["_norm"]).ratio()
                if consecutive or sm >= 0.85:
                    is_dup = True
                    bstats["dropped_dedup"] += 1
                    self.dedup_logs.append(f"dedup: [{existing['title']}] over [{art['title']}]")
                    break

            if not is_dup:
                deduped.append(art)

        # Enforce source diversity before MAX_OUTPUT slice so arXiv/single feeds don't monopolize
        diverse = []
        domain_counts: dict[str, int] = {}
        arxiv_count = 0
        for art in deduped:
            dom = art["source_domain"]
            if "arxiv.org" in dom:
                if arxiv_count >= MAX_ARXIV:
                    bstats["dropped_domain_cap"] += 1
                    continue
                arxiv_count += 1
            else:
                if domain_counts.get(dom, 0) >= MAX_PER_DOMAIN:
                    bstats["dropped_domain_cap"] += 1
                    continue
                domain_counts[dom] = domain_counts.get(dom, 0) + 1
            diverse.append(art)

        final = diverse[:MAX_OUTPUT]

        max_reddit = math.floor(len(final) * REDDIT_MAX_PCT)
        rcount = 0
        final_capped = []
        for art in final:
            if art["source_type"] == "REDDIT":
                if rcount >= max_reddit:
                    bstats["dropped_reddit_cap"] += 1
                    continue
                rcount += 1
            final_capped.append(art)

        return final_capped, bstats


def run_scout():
    utc_now = datetime.datetime.now(datetime.timezone.utc)
    pacific_now = utc_now.astimezone(PACIFIC_TZ)
    run_date_str = pacific_now.date().isoformat()

    prior_seen = _load_seen_urls(pacific_now.date())
    eng = ScoutEngine(run_date_str=run_date_str, prior_seen=prior_seen)
    eng.fetch_all()
    final_output = eng.run_pipeline()

    # Record newly chosen articles for future cross-day dedup
    for a in final_output:
        prior_seen[a["norm_url"]] = run_date_str
    _save_seen_urls(prior_seen)

    print(
        f"[SYSTEM] CLOCK SYNC: UTC({utc_now.strftime('%H:%M')}) -> "
        f"Pacific({pacific_now.strftime('%H:%M %Z')}) | TARGET_DATE: {run_date_str}"
    )
    out_obj = {
        "run_date": run_date_str,
        "run_timestamp_utc": utc_now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "metadata": eng.stats,
        "articles": [],
    }

    for a in final_output:
        out_obj["articles"].append({
            "title": a["title"],
            "summary": a["summary"],
            "source_domain": a["source_domain"],
            "url": a["url"],
            "timestamp_utc": a["timestamp_utc"],
            "source_type": a["source_type"],
            "relevance_score": a["relevance_score"],
            "priority_tier": a["priority_tier"],
            "final_score": a["final_score"],
            "ai_context_count": a["ai_context_count"],
            "reject_override": a["reject_override"],
        })

    os.makedirs(os.path.join("data", "raw"), exist_ok=True)
    with open(os.path.join("data", "raw", "today.json"), "w", encoding="utf-8") as f:
        json.dump(out_obj, f, indent=2)

    print(f"\n=== SCOUT AGENT RUN: {run_date_str} ===")
    print(f"Sources fetched       : {eng.stats['fetched_total']} total")
    print(f"Feed health           : {eng.stats['feed_health']['ok']} ok, {len(eng.stats['feed_health']['empty'])} empty, {len(eng.stats['feed_health']['failed'])} failed")
    if eng.stats["feed_health"]["empty"]:
        print(f"  Empty feeds         : {', '.join(eng.stats['feed_health']['empty'])}")
    if eng.stats["feed_health"]["failed"]:
        print(f"  Failed feeds        : {', '.join(eng.stats['feed_health']['failed'])}")
    print("----------------------------------")
    print(f"Dropped (invalid date): {eng.stats['dropped_invalid_date']}")
    print(f"Dropped (prior seen)  : {eng.stats['dropped_seen_prior_day']}")
    print(f"Dropped (zero AI ctx) : {eng.stats['dropped_zero_ai_context']}")
    print(f"Dropped (credibility) : {eng.stats['dropped_credibility_blacklist']}")
    print(f"Dropped (URL pattern) : {eng.stats['dropped_url_pattern']}")
    print(f"Dropped (hard reject) : {eng.stats['dropped_hard_reject']}")
    print(f"Dropped (low score)   : {eng.stats['dropped_below_threshold']}")
    print(f"Dropped (dedup)       : {eng.stats['dropped_dedup']}")
    print(f"Dropped (domain cap)  : {eng.stats['dropped_domain_cap']}")
    print(f"Dropped (reddit cap)  : {eng.stats['dropped_reddit_cap']}")
    print("----------------------------------")

    fallbacks = []
    if eng.stats["fallback_date_window_triggered"]:
        fallbacks.append("DATE_WINDOW")
    if eng.stats["fallback_threshold_triggered"]:
        fallbacks.append("THRESHOLD")
    if eng.stats["fallback_tier1_force_triggered"]:
        fallbacks.append("TIER1_FORCE")

    print(f"Fallbacks triggered   : {', '.join(fallbacks) if fallbacks else 'none'}")
    print("----------------------------------")
    print(f"Final output          : {eng.stats['final_count']} articles")
    print("----------------------------------")
    print("TOP 5 BY SCORE:")
    for i, a in enumerate(final_output[:5]):
        try:
            print(f"  {i+1}. [{a['final_score']}] [{a['source_type']}] ({a['source_domain']}) {a['title']}")
        except UnicodeEncodeError:
            safe_title = a["title"].encode("ascii", "ignore").decode("ascii")
            print(f"  {i+1}. [{a['final_score']}] [{a['source_type']}] ({a['source_domain']}) {safe_title}")
    print("===================================")


if __name__ == "__main__":
    run_scout()
