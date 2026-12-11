"""
Analyst Agent V2
Purpose: Transforms structured AI news input into high-signal intelligence formats via Gemini.
"""
import json
import os
import sys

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


def _strip_markdown_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    return cleaned.strip()


def run_analyst():
    print("\n--- Analyst Agent Execution (V2) ---")

    if not api_key:
        print("[!] ERROR: GEMINI_API_KEY not found.")
        sys.exit(1)

    raw_path = os.path.join("data", "raw", "today.json")
    prev_path = os.path.join("data", "processed", "insights.json")
    prompt_path = os.path.join("prompts", "analyst_prompt.txt")

    if not os.path.exists(raw_path):
        print(f"[!] ERROR: Missing raw Scout payload at {raw_path}")
        sys.exit(1)

    try:
        with open(raw_path, "r", encoding="utf-8") as f:
            raw_obj = json.load(f)

        articles = raw_obj.get("articles", [])
        run_date = raw_obj.get("run_date", "unknown")

        # Pass only date, exact article count, and articles so raw scrape totals never confuse total_input_articles
        current_payload = json.dumps(
            {
                "run_date": run_date,
                "article_count": len(articles),
                "articles": articles,
            },
            indent=2,
        )

        previous_data = "{}"
        if os.path.exists(prev_path):
            with open(prev_path, "r", encoding="utf-8") as f:
                previous_data = f.read()

        with open(prompt_path, "r", encoding="utf-8") as f:
            system_prompt = f.read()

        full_payload = (
            f"{system_prompt}\n\n"
            f"### CURRENT RUN (today's articles):\n{current_payload}\n\n"
            f"### PREVIOUS RUN (yesterday's analysis):\n{previous_data}"
        )

        print(f"Transmitting {len(articles)} filtered articles ({run_date}) to Gemini ({model_name})...")
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=model_name,
            contents=full_payload,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.15,
            ),
        )

        parsed_json = json.loads(_strip_markdown_fences(response.text))

        # Enforce deterministic metadata and preserve curated source attribution for downstream use
        parsed_json["date"] = run_date
        parsed_json["total_input_articles"] = len(articles)
        parsed_json["source_articles"] = [
            {
                "title": a.get("title", ""),
                "url": a.get("url", ""),
                "source_domain": a.get("source_domain", ""),
            }
            for a in articles
        ]

        out_target = os.path.join("data", "processed", "insights.json")
        os.makedirs(os.path.dirname(out_target), exist_ok=True)
        with open(out_target, "w", encoding="utf-8") as f:
            json.dump(parsed_json, f, indent=2)

        total_remaining = parsed_json.get("total_after_filter", 0)
        themes_count = len(parsed_json.get("themes", []))
        insights_count = len(parsed_json.get("top_insights", []))

        print("\n=== ANALYST V2 OUTPUT STATS ===")
        print(f"Run Date:                         {run_date}")
        print(f"Input Articles Passed to Analyst: {len(articles)}")
        print(f"Items Substantially Filtered In:  {total_remaining}")
        print(f"Major Dominant Themes Built:      {themes_count}")
        print(f"Forward-Looking Insights Found:   {insights_count}")
        print("===============================\n")

    except Exception as e:
        print(f"\n[!] FATAL: Analyst Agent failed during execution:\n    {e}")
        sys.exit(1)


if __name__ == "__main__":
    run_analyst()
