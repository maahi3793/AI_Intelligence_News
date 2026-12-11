"""
Publisher Agent
Purpose: Validates Writer JSON output and idempotently syncs newsletters,
         articles, and insights to Supabase PostgreSQL.
"""
import json
import os
import sys

from supabase import Client, create_client

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from config import SUPABASE_KEY, SUPABASE_URL
except ImportError:
    SUPABASE_URL = os.environ.get("SUPABASE_URL")
    SUPABASE_KEY = os.environ.get("SUPABASE_KEY")


def load_json(filepath: str) -> dict:
    if not os.path.exists(filepath):
        print(f"[PUBLISHER] ERROR: File not found at {filepath}")
        sys.exit(1)

    try:
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)
    except json.JSONDecodeError as e:
        print(f"[PUBLISHER] ERROR: Invalid JSON format: {e}")
        sys.exit(1)


def validate_data(data: dict) -> None:
    for key in ("date", "articles"):
        if key not in data:
            print(f"[PUBLISHER] ERROR: Missing required root key '{key}'")
            sys.exit(1)

    if not isinstance(data["articles"], list) or len(data["articles"]) < 2:
        print("[PUBLISHER] ERROR: Must contain at least 2 articles")
        sys.exit(1)

    for i, article in enumerate(data["articles"]):
        for key in ("audience", "title", "content", "insight_used"):
            if key not in article or not str(article[key]).strip():
                print(f"[PUBLISHER] ERROR: Article {i} missing/empty required key '{key}'")
                sys.exit(1)


def insert_newsletter(supabase: Client, data: dict) -> str:
    payload = {
        "publish_date": data["date"],
        "model_used": data.get("model_used", "unknown"),
        "fallback_used": bool(data.get("fallback_used", False)),
    }
    response = supabase.table("newsletters").insert(payload).execute()
    return response.data[0]["id"]


def insert_articles(supabase: Client, newsletter_id: str, articles: list) -> None:
    payload = [
        {
            "newsletter_id": newsletter_id,
            "audience": art["audience"],
            "title": art["title"],
            "content": art["content"],
            "bullets": art.get("bullets", []),
            "themes_used": art.get("themes_used", []),
            "insight_used": art["insight_used"],
        }
        for art in articles
    ]
    supabase.table("articles").insert(payload).execute()


def insert_insights(supabase: Client, newsletter_id: str, top_insights: list) -> None:
    if not top_insights:
        return
    payload = [{"newsletter_id": newsletter_id, "insight_text": insight} for insight in top_insights]
    supabase.table("insights").insert(payload).execute()


def run_publisher():
    """Main execution sequence."""
    print("\n--- Publisher Agent Execution ---")

    if not SUPABASE_URL or not SUPABASE_KEY:
        print("[PUBLISHER] ERROR: Missing Supabase credentials")
        sys.exit(1)

    json_path = os.path.join("data", "processed", "newsletter.json")
    data = load_json(json_path)
    validate_data(data)
    publish_date = data["date"]

    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

    try:
        response = supabase.table("newsletters").select("id").eq("publish_date", publish_date).execute()
        if response.data:
            existing_id = response.data[0]["id"]
            print(f"[PUBLISHER] UPDATING: Date {publish_date} exists (ID: {existing_id}). Purging old records for fresh sync...")
            supabase.table("newsletters").delete().eq("id", existing_id).execute()
    except Exception as e:
        print(f"[PUBLISHER] WARNING: Idempotency check/purge failed: {e}")

    newsletter_id = None
    try:
        newsletter_id = insert_newsletter(supabase, data)
        insert_articles(supabase, newsletter_id, data["articles"])
        insert_insights(supabase, newsletter_id, data.get("top_insights", []))
        print(f"[PUBLISHER] SUCCESS: Published {publish_date} ({len(data['articles'])} articles)")
    except Exception as e:
        if newsletter_id is not None:
            try:
                supabase.table("newsletters").delete().eq("id", newsletter_id).execute()
            except Exception as rollback_err:
                print(f"[PUBLISHER] FATAL ERROR: Rollback failed: {rollback_err}")
        print(f"[PUBLISHER] ERROR: Failed: {e}")
        sys.exit(1)


if __name__ == "__main__":
    run_publisher()
