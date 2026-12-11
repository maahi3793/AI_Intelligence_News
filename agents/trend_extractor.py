"""
Trend Extractor Agent V2
Purpose: Extracts canonicalized AI entity/topic trends from Analyst output
         and stores them in the Supabase 'trends' table.
"""
import json
import os
import re
import sys
from collections import defaultdict

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from config import SUPABASE_KEY, SUPABASE_URL
except ImportError:
    SUPABASE_URL = os.environ.get("SUPABASE_URL")
    SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

from supabase import Client, create_client

# Canonical entity -> list of matching aliases (matched with non-word boundaries)
ENTITY_CANONICAL_ALIASES: dict[str, list[str]] = {
    # Major AI Companies & Labs
    "OpenAI": ["OpenAI"],
    "Google": ["Google"],
    "Anthropic": ["Anthropic"],
    "Meta": ["Meta"],
    "Microsoft": ["Microsoft"],
    "NVIDIA": ["NVIDIA", "Nvidia"],
    "Mistral": ["Mistral", "Mistral Large", "Mixtral"],
    "Cohere": ["Cohere"],
    "DeepMind": ["DeepMind", "Google DeepMind"],
    "Apple": ["Apple"],
    "Amazon": ["Amazon", "AWS"],
    "Hugging Face": ["Hugging Face", "HuggingFace"],
    "Stability AI": ["Stability AI", "StabilityAI"],
    "xAI": ["xAI"],
    "DeepSeek": ["DeepSeek"],
    "Qwen": ["Qwen", "Alibaba Qwen"],
    "Databricks": ["Databricks"],
    "Snowflake": ["Snowflake"],
    "Scale AI": ["Scale AI"],
    "Perplexity": ["Perplexity"],
    "Character AI": ["Character AI"],
    "Midjourney": ["Midjourney"],
    "Runway": ["Runway"],
    "Adobe": ["Adobe"],
    "Salesforce": ["Salesforce"],
    "IBM": ["IBM"],
    "Intel": ["Intel"],
    "AMD": ["AMD"],
    "Qualcomm": ["Qualcomm"],
    "Samsung": ["Samsung"],
    "Baidu": ["Baidu"],
    "Alibaba": ["Alibaba"],
    "Tencent": ["Tencent"],
    "ByteDance": ["ByteDance"],
    "Cerebras": ["Cerebras"],
    "SambaNova": ["SambaNova"],
    "Groq": ["Groq"],
    "Together AI": ["Together AI"],
    "Cursor": ["Cursor"],
    "Windsurf": ["Windsurf"],
    "Sakana AI": ["Sakana AI"],
    # Model Families & Tools
    "GPT": ["GPT", "GPT-4", "GPT-4o", "GPT-5", "GPT-6"],
    "ChatGPT": ["ChatGPT"],
    "OpenAI o-series": ["OpenAI o1", "OpenAI o3", "o3-mini", "o4-mini"],
    "Gemini": ["Gemini", "Gemini 2.5", "Gemini 3"],
    "Gemma": ["Gemma"],
    "Claude": ["Claude", "Claude 4", "Claude Sonnet", "Claude Opus"],
    "Llama": ["Llama", "LLaMA", "Llama 3", "Llama 4"],
    "Phi": ["Phi-3", "Phi-4"],
    "Sora": ["Sora"],
    "Veo": ["Veo"],
    "Stable Diffusion": ["Stable Diffusion"],
    "Flux": ["Flux"],
    "Grok": ["Grok"],
    "Copilot": ["Copilot", "GitHub Copilot"],
    "Transformer": ["Transformer", "Transformers"],
    "Diffusion Model": ["Diffusion Model", "Diffusion Models"],
    "PyTorch": ["PyTorch"],
    "vLLM": ["vLLM"],
    # Concepts & Paradigms
    "AI Agents": ["AI Agents", "AI Agent", "Agentic AI", "Autonomous AI"],
    "MCP": ["MCP", "Model Context Protocol"],
    "RAG": ["RAG", "Retrieval Augmented Generation"],
    "Fine-tuning": ["Fine-tuning", "Fine-Tuning"],
    "RLHF": ["RLHF"],
    "Reasoning Models": ["Reasoning Model", "Reasoning Models"],
    "Open-Weight Models": ["Open-Weight", "Open-weight", "Open Weight"],
    "Prompt Engineering": ["Prompt Engineering"],
    "Prompt Injection": ["Prompt Injection"],
    "AI Governance": ["AI Governance"],
    "AI Safety": ["AI Safety"],
    "AI Ethics": ["AI Ethics"],
    "AI Regulation": ["AI Regulation", "EU AI Act"],
    "Multimodal": ["Multimodal", "Multi-modal"],
    "Computer Vision": ["Computer Vision"],
    "NLP": ["NLP", "Natural Language Processing"],
    "Reinforcement Learning": ["Reinforcement Learning"],
    "Deep Learning": ["Deep Learning"],
    "Machine Learning": ["Machine Learning"],
    "LLM": ["LLM", "LLMs", "Large Language Model", "Large Language Models"],
    "Foundation Model": ["Foundation Model", "Foundation Models"],
    "Edge AI": ["Edge AI", "On-device AI"],
    "Generative AI": ["Generative AI", "GenAI"],
    "AI Infrastructure": ["AI Infrastructure"],
    "AI Hardware": ["AI Hardware", "Blackwell", "CUDA"],
    "Quantum AI": ["Quantum Computing", "Quantum AI"],
    "AI Automation": ["AI Automation"],
    "AI Security": ["AI Security"],
    "Deepfake": ["Deepfake", "Deepfakes"],
    "Text-to-Video": ["Text-to-Video", "Text-to-Image"],
    "AI Coding": ["AI Coding", "Code Generation", "Vibe Coding"],
    "Robotics": ["Robotics", "Embodied AI"],
    "Synthetic Data": ["Synthetic Data"],
    "Embeddings": ["Vector Database", "Embeddings", "Embedding"],
    "MLOps": ["AI Ops", "MLOps"],
}

_ENTITY_PATTERNS: list[tuple[str, re.Pattern]] = []


def _build_patterns():
    """Compile one alternation pattern per canonical topic (longest alias first)."""
    if _ENTITY_PATTERNS:
        return
    for canonical, aliases in ENTITY_CANONICAL_ALIASES.items():
        sorted_aliases = sorted({a.strip() for a in aliases if a.strip()}, key=len, reverse=True)
        alternation = "|".join(re.escape(a) for a in sorted_aliases)
        pattern = re.compile(r"(?<!\w)(?:" + alternation + r")(?!\w)", re.IGNORECASE)
        _ENTITY_PATTERNS.append((canonical, pattern))


_build_patterns()


def extract_entities(text: str) -> dict[str, int]:
    """Scan a block of text for canonical AI entities. Returns {canonical_name: mention_count}."""
    counts: dict[str, int] = defaultdict(int)
    for canonical, pattern in _ENTITY_PATTERNS:
        matches = pattern.findall(text)
        if matches:
            counts[canonical] += len(matches)
    return dict(counts)


def extract_trends_from_insights(insights_data: dict) -> list[dict]:
    """Walk Analyst output and produce canonicalized trend rows."""
    date = insights_data.get("date", "unknown")
    themes = insights_data.get("themes", [])
    trend_map: dict[tuple[str, str], dict] = {}

    for theme in themes:
        theme_name = theme.get("name", "Unknown Theme")
        confidence = theme.get("confidence", "unknown")
        trend_dir = theme.get("trend", "unknown")

        parts = [
            theme_name,
            theme.get("description", ""),
            theme.get("why_it_matters", ""),
        ]
        parts.extend(theme.get("developments", []))
        entities = extract_entities(" ".join(parts))

        for entity, count in entities.items():
            key = (entity, theme_name)
            if key in trend_map:
                trend_map[key]["mention_count"] += count
            else:
                trend_map[key] = {
                    "mention_count": count,
                    "confidence": confidence,
                    "trend": trend_dir,
                }

    top_insights = insights_data.get("top_insights", [])
    if top_insights:
        for entity, count in extract_entities(" ".join(top_insights)).items():
            key = (entity, "Cross-Theme Insights")
            if key in trend_map:
                trend_map[key]["mention_count"] += count
            else:
                trend_map[key] = {
                    "mention_count": count,
                    "confidence": "medium",
                    "trend": "stable",
                }

    svn = insights_data.get("signal_vs_noise", {})
    headline_texts = " ".join(svn.get("strong_signal", []) + svn.get("weak_signal", []))
    if headline_texts:
        for entity, count in extract_entities(headline_texts).items():
            key = (entity, "Signal Headlines")
            if key in trend_map:
                trend_map[key]["mention_count"] += count
            else:
                trend_map[key] = {
                    "mention_count": count,
                    "confidence": "low",
                    "trend": "stable",
                }

    return [
        {
            "date": date,
            "topic": topic,
            "mention_count": meta["mention_count"],
            "confidence": meta["confidence"],
            "trend": meta["trend"],
            "theme_name": theme_name,
        }
        for (topic, theme_name), meta in trend_map.items()
    ]


def run_trend_extractor():
    """Main entry point – reads insights.json, extracts trends, and upserts into Supabase."""
    print("\n--- Trend Extractor Agent Execution (V2) ---")

    if not SUPABASE_URL or not SUPABASE_KEY:
        print("[TREND] ERROR: Missing Supabase credentials. Skipping.")
        return

    insights_path = os.path.join("data", "processed", "insights.json")
    if not os.path.exists(insights_path):
        print(f"[TREND] WARNING: {insights_path} not found. Nothing to extract.")
        return

    with open(insights_path, "r", encoding="utf-8") as f:
        insights_data = json.load(f)

    trend_rows = extract_trends_from_insights(insights_data)
    if not trend_rows:
        print("[TREND] No entities detected in today's insights. Skipping insert.")
        return

    print(f"[TREND] Extracted {len(trend_rows)} trend records from insights.")
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
    publish_date = insights_data.get("date", "unknown")

    try:
        supabase.table("trends").delete().eq("date", publish_date).execute()
        supabase.table("trends").insert(trend_rows).execute()
        print(f"[TREND] SUCCESS: Inserted {len(trend_rows)} trends for {publish_date}")
    except Exception as e:
        error_msg = str(e)
        if "404" in error_msg or "relation" in error_msg.lower() or "does not exist" in error_msg.lower():
            print("[TREND] WARNING: 'trends' table does not exist in Supabase. Skipping insert.")
        else:
            print(f"[TREND] ERROR: Failed to insert trends: {e}")

    print("\n=== TREND EXTRACTOR OUTPUT ===")
    unique_topics = sorted({r["topic"] for r in trend_rows})
    print(f"  Unique Topics Detected: {len(unique_topics)}")
    for topic in unique_topics:
        total = sum(r["mention_count"] for r in trend_rows if r["topic"] == topic)
        print(f"    • {topic} ({total} mentions)")
    print("==============================\n")


if __name__ == "__main__":
    run_trend_extractor()
