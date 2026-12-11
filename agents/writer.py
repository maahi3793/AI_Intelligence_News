"""
Writer Agent V2
Purpose: Transforms structured intelligence into multi-paragraph, audience-specific articles
         with anti-slop validation and Publisher-compatible fallback handling.
"""
import json
import os
import re
import sys
import time

from google import genai
from google.genai import types

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from config import GEMINI_API_KEY, MODEL_NAME

    api_key = GEMINI_API_KEY
    model_name = MODEL_NAME
except ImportError:
    api_key = os.environ.get("GEMINI_API_KEY")
    model_name = os.environ.get("MODEL_NAME", "gemini-2.5-flash")

BANNED_SLOP_PHRASES = [
    "in today's rapidly evolving",
    "in today's world",
    "as we move forward",
    "it's more important than ever",
    "rapidly changing",
    "delve into",
    "delve",
    "leverage",
    "unlock",
    "why it matters:",
    "the bottom line:",
    "key takeaway:",
    "your career",
    "job market",
    "stay ahead",
    "still treating ai as an it decision",
]


def _strip_markdown_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    return cleaned.strip()


def _split_single_block_to_paragraphs(text: str) -> str:
    """If an article arrived without paragraph breaks, split into balanced 2-3 sentence paragraphs."""
    if "\n\n" in text.strip():
        return text.strip()
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\"'])", text.strip())
    if len(sentences) <= 3:
        return text.strip()
    chunks = []
    # 1-2 sentence hook, then 2-3 sentence body/closing chunks
    chunks.append(" ".join(sentences[:2]).strip())
    idx = 2
    while idx < len(sentences):
        chunks.append(" ".join(sentences[idx : idx + 3]).strip())
        idx += 3
    return "\n\n".join(c for c in chunks if c)


def _normalize_writer_output(data: dict, parsed_insights: dict) -> dict:
    """Ensure every article has normalized 'content' with paragraph breaks and exact top_insights."""
    for art in data.get("articles", []):
        paragraphs = art.pop("paragraphs", None)
        if isinstance(paragraphs, list) and paragraphs:
            clean_paras = [str(p).strip() for p in paragraphs if str(p).strip()]
            art["content"] = "\n\n".join(clean_paras)
        else:
            raw_content = str(art.get("content", "")).strip()
            art["content"] = _split_single_block_to_paragraphs(raw_content)

    # Guarantee exact passthrough of Analyst top_insights
    if parsed_insights.get("top_insights"):
        data["top_insights"] = parsed_insights["top_insights"]
    data["date"] = parsed_insights.get("date", data.get("date", "Unknown"))
    data.setdefault("skipped_audiences", [])
    data.setdefault("skip_reasons", {})
    data.setdefault("fallback_used", False)
    return data


def _find_quality_issues(data: dict) -> list[str]:
    issues = []
    articles = data.get("articles", [])
    if not isinstance(articles, list) or len(articles) < 2:
        issues.append("fewer than 2 articles generated")
        return issues

    for art in articles:
        aud = art.get("audience", "unknown")
        content = str(art.get("content", ""))
        low = content.lower()
        hits = [p for p in BANNED_SLOP_PHRASES if re.search(r"\b" + re.escape(p) + r"\b", low) or (p.endswith(":") and p in low)]
        if hits:
            issues.append(f"{aud} contains banned phrases: {', '.join(hits)}")
        if "\n\n" not in content:
            issues.append(f"{aud} lacks multi-paragraph formatting")
    return issues


def deterministic_fallback(parsed_insights: dict, error_msg: str) -> dict:
    """Produce >= 2 grounded fallback articles so Publisher's minimum-2-article gate succeeds."""
    print(f"\n[!] WRITER_FALLBACK_USED | {time.time()} | API failure: {error_msg}")

    insights = parsed_insights.get("top_insights") or [
        "AI infrastructure, tooling, and evaluation benchmarks continue to shift across active deployments."
    ]
    themes = parsed_insights.get("themes") or []
    lead_theme = themes[0] if themes else {}
    lead_name = lead_theme.get("name", "Core AI Ecosystem")
    lead_desc = lead_theme.get("description", insights[0])
    lead_why = lead_theme.get("why_it_matters", "Teams tracking model capabilities and deployment constraints need close visibility into these shifts.")
    devs_devs = lead_theme.get("developments", [])[:3]

    second_theme = themes[1] if len(themes) > 1 else lead_theme
    second_name = second_theme.get("name", lead_name)
    second_desc = second_theme.get("description", insights[-1])
    second_insight = insights[1] if len(insights) > 1 else insights[0]

    template = {
        "date": parsed_insights.get("date", "Unknown"),
        "model_used": "NONE-FALLBACK",
        "articles": [
            {
                "audience": "general",
                "title": f"Daily Briefing: {lead_name}",
                "content": f"{lead_desc}\n\nToday's signal tracked {parsed_insights.get('total_after_filter', 0)} verified developments across {len(themes)} themes. {lead_why}",
                "bullets": [str(ins) for ins in insights[:3]],
                "themes_used": [lead_name],
                "insight_used": insights[0],
            },
            {
                "audience": "devs",
                "title": f"Technical Signal: {second_name}",
                "content": f"{second_desc}\n\n{second_insight}",
                "bullets": [str(d) for d in devs_devs] if devs_devs else [str(insights[0])],
                "themes_used": [second_name],
                "insight_used": second_insight,
            },
        ],
        "skipped_audiences": ["students", "business", "artists"],
        "skip_reasons": {
            "students": "API Fail - fallback executed",
            "business": "API Fail - fallback executed",
            "artists": "API Fail - fallback executed",
        },
        "top_insights": insights,
        "fallback_used": True,
    }
    return template


def run_writer():
    print("\n--- Writer Agent Execution (V2) ---")

    if not api_key:
        print("[!] ERROR: GEMINI_API_KEY not found.")
        sys.exit(1)

    insights_path = os.path.join("data", "processed", "insights.json")
    if not os.path.exists(insights_path):
        print(f"[!] ERROR: No insights found at {insights_path}. Scout/Analyst must run first.")
        sys.exit(1)

    with open(insights_path, "r", encoding="utf-8") as f:
        insights_data = f.read()
        parsed_insights = json.loads(insights_data)

    with open(os.path.join("prompts", "writer_prompt.txt"), "r", encoding="utf-8") as f:
        system_prompt = f.read()

    base_payload = f"{system_prompt}\n\n### RAW JSON INPUT:\n{insights_data}"
    client = genai.Client(api_key=api_key)
    gen_config = types.GenerateContentConfig(
        temperature=0.6,
        top_p=0.9,
        response_mime_type="application/json",
    )

    final_output = None
    retry_note = ""

    for attempt in range(3):
        try:
            print(f"Executing LLM generation via {model_name} (Attempt {attempt+1}/3)...")
            payload = base_payload if not retry_note else f"{base_payload}\n\n### CORRECTION REQUIRED:\n{retry_note}"
            response = client.models.generate_content(
                model=model_name,
                contents=payload,
                config=gen_config,
            )
            candidate = json.loads(_strip_markdown_fences(response.text))
            candidate = _normalize_writer_output(candidate, parsed_insights)
            issues = _find_quality_issues(candidate)
            if issues and attempt < 2:
                print(f"[!] Quality check flagged issues: {'; '.join(issues)}. Retrying with feedback...")
                retry_note = "Fix these specific issues in your output: " + "; ".join(issues)
                time.sleep(2)
                continue

            final_output = candidate
            print("Generation successful and JSON validated.")
            break
        except Exception as e:
            print(f"[!] API/Parsing Error on Attempt {attempt+1}: {e}")
            if attempt < 2:
                print("Waiting 2 seconds before retry...")
                time.sleep(2)
            else:
                final_output = deterministic_fallback(parsed_insights, str(e))

    out_target = os.path.join("data", "processed", "newsletter.json")
    os.makedirs(os.path.dirname(out_target), exist_ok=True)
    with open(out_target, "w", encoding="utf-8") as f:
        json.dump(final_output, f, indent=2)

    print("\n=== WRITER V2 OUTPUT STATS ===")
    print(f"Fallback Used     : {final_output.get('fallback_used', False)}")
    print(f"Articles Written  : {len(final_output.get('articles', []))}")
    print(f"Audiences Skipped : {len(final_output.get('skipped_audiences', []))}")
    print("===============================\n")


if __name__ == "__main__":
    run_writer()
