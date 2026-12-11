import { supabase } from "./supabase";

// ── Types ──────────────────────────────────────────────────────────────────

export type AudienceSlug = "devs" | "business" | "general" | "students" | "artists";

export const ALL_AUDIENCES: AudienceSlug[] = [
  "devs",
  "business",
  "general",
  "students",
  "artists",
];

export interface NewsletterRow {
  id: string;
  publish_date: string;
  model_used: string | null;
  fallback_used: boolean | null;
  created_at?: string;
}

export interface ArticleRow {
  id: string;
  newsletter_id: string;
  audience: string;
  title: string;
  content: string;
  bullets: string[] | null;
  themes_used: string[] | null;
  insight_used: string | null;
}

export interface InsightRow {
  id: string;
  newsletter_id: string;
  insight_text: string;
}

export interface ArchiveArticleSummary {
  audience: string;
  title: string;
  themes_used: string[] | null;
}

export interface ArchiveEdition {
  id: string;
  publish_date: string;
  model_used: string | null;
  fallback_used: boolean | null;
  articles: ArchiveArticleSummary[];
}

export interface TrendRow {
  id: string;
  date: string;
  topic: string;
  mention_count: number;
  confidence: string;
  trend: string;
  theme_name: string;
}

export interface HotTopic {
  topic: string;
  currentWindowMentions: number;
  previousWindowMentions: number;
  totalMentions: number;
  percentChange: number;
  trend: "rising" | "declining" | "stable";
  rawStatus: string;
  latestDate: string;
  firstSeenDate: string;
  activeDays: number;
  themes: string[];
}

export interface EmergingSignal {
  topic: string;
  kind: "new" | "surging";
  mentions: number;
  percentChange: number;
  firstSeenDate: string;
  latestDate: string;
}

// ── Presentation & Editorial Helpers ───────────────────────────────────────

export interface AudienceStyle {
  label: string;
  gradientBanner: string;
  gradientBadge: string;
  tagClass: string;
}

const AUDIENCE_STYLES: Record<string, AudienceStyle> = {
  devs: {
    label: "Engineering",
    gradientBanner: "bg-[#1E3A5F]",
    gradientBadge: "bg-[#1E3A5F] text-white",
    tagClass: "text-[#1E3A5F] bg-[#EEF2F6] border border-[#D4DCE6]",
  },
  business: {
    label: "Business & Markets",
    gradientBanner: "bg-[#1F4D3A]",
    gradientBadge: "bg-[#1F4D3A] text-white",
    tagClass: "text-[#1F4D3A] bg-[#EDF4F0] border border-[#CFE0D6]",
  },
  general: {
    label: "Briefing",
    gradientBanner: "bg-[#8B1E24]",
    gradientBadge: "bg-[#8B1E24] text-white",
    tagClass: "text-[#8B1E24] bg-[#F9EFEF] border border-[#E8D0D1]",
  },
  students: {
    label: "Research & Study",
    gradientBanner: "bg-[#4A3B69]",
    gradientBadge: "bg-[#4A3B69] text-white",
    tagClass: "text-[#4A3B69] bg-[#F3F1F7] border border-[#DCD6E6]",
  },
  artists: {
    label: "Creative & Media",
    gradientBanner: "bg-[#6B4423]",
    gradientBadge: "bg-[#6B4423] text-white",
    tagClass: "text-[#6B4423] bg-[#F7F2EC] border border-[#E4D8CA]",
  },
};

export function getAudienceStyle(audience: string): AudienceStyle {
  return (
    AUDIENCE_STYLES[audience.toLowerCase()] ?? {
      label: audience,
      gradientBanner: "bg-[#2C2A27]",
      gradientBadge: "bg-[#2C2A27] text-white",
      tagClass: "text-[#2C2A27] bg-[#F2EFE9] border border-[#DFD9CE]",
    }
  );
}

/**
 * Split article body into editorial paragraphs. Preserves explicit '\n\n' breaks
 * and gracefully breaks legacy single-block articles at sentence boundaries.
 */
export function formatEditorialParagraphs(content: string): string[] {
  const trimmed = (content ?? "").trim();
  if (!trimmed) return [];

  if (trimmed.includes("\n\n")) {
    return trimmed
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }

  const sentences = trimmed.split(/(?<=[.!?])\s+(?=[A-Z0-9"'\u201C])/);
  if (sentences.length <= 3) return [trimmed];

  const paragraphs: string[] = [sentences.slice(0, 2).join(" ")];
  for (let i = 2; i < sentences.length; i += 3) {
    paragraphs.push(sentences.slice(i, i + 3).join(" "));
  }
  return paragraphs.filter(Boolean);
}

export function estimateReadingMinutes(content: string): number {
  const words = (content ?? "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatPublishDate(isoDate: string): string {
  try {
    const [year, month, day] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(year, month - 1, day));
    return dt.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return isoDate;
  }
}

export function getOmittedAudiences(articles: Pick<ArticleRow, "audience">[]): AudienceSlug[] {
  const present = new Set(articles.map((a) => a.audience.toLowerCase()));
  return ALL_AUDIENCES.filter((aud) => !present.has(aud));
}

// ── Newsletter / Article / Insight Queries ─────────────────────────────────

export async function getLatestNewsletter(): Promise<NewsletterRow | null> {
  const { data } = await supabase
    .from("newsletters")
    .select("id, publish_date, model_used, fallback_used, created_at")
    .order("publish_date", { ascending: false })
    .limit(1)
    .single();

  return (data as NewsletterRow | null) ?? null;
}

export async function getNewsletterByDate(date: string): Promise<NewsletterRow | null> {
  const { data } = await supabase
    .from("newsletters")
    .select("id, publish_date, model_used, fallback_used, created_at")
    .eq("publish_date", date)
    .single();

  return (data as NewsletterRow | null) ?? null;
}

export async function getAdjacentNewsletterDates(
  publishDate: string
): Promise<{ prevDate: string | null; nextDate: string | null }> {
  const [prevRes, nextRes] = await Promise.all([
    supabase
      .from("newsletters")
      .select("publish_date")
      .lt("publish_date", publishDate)
      .order("publish_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("newsletters")
      .select("publish_date")
      .gt("publish_date", publishDate)
      .order("publish_date", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    prevDate: prevRes.data?.publish_date ?? null,
    nextDate: nextRes.data?.publish_date ?? null,
  };
}

export async function getArticles(newsletterId: string): Promise<ArticleRow[]> {
  const { data } = await supabase
    .from("articles")
    .select("id, newsletter_id, audience, title, content, bullets, themes_used, insight_used")
    .eq("newsletter_id", newsletterId)
    .order("id", { ascending: true });

  const orderMap = new Map(ALL_AUDIENCES.map((a, idx) => [a, idx]));
  return ((data ?? []) as ArticleRow[]).sort((a, b) => {
    const ai = orderMap.get(a.audience.toLowerCase() as AudienceSlug) ?? 99;
    const bi = orderMap.get(b.audience.toLowerCase() as AudienceSlug) ?? 99;
    return ai - bi;
  });
}

export async function getInsights(newsletterId: string): Promise<InsightRow[]> {
  const { data } = await supabase
    .from("insights")
    .select("id, newsletter_id, insight_text")
    .eq("newsletter_id", newsletterId);

  return (data ?? []) as InsightRow[];
}

export async function getLatestEditionTopics(
  publishDate: string
): Promise<Array<{ topic: string; mentions: number }>> {
  const { data, error } = await supabase
    .from("trends")
    .select("topic, mention_count")
    .eq("date", publishDate);

  if (error || !data) return [];

  const totals = new Map<string, number>();
  for (const row of data as Array<{ topic: string; mention_count: number }>) {
    const canonical = canonicalizeTopic(row.topic);
    totals.set(canonical, (totals.get(canonical) ?? 0) + (row.mention_count ?? 0));
  }

  return [...totals.entries()]
    .map(([topic, mentions]) => ({ topic, mentions }))
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 8);
}

export async function getRecentEditionsSummary(
  limit = 6
): Promise<ArchiveEdition[]> {
  const { data: newsletters } = await supabase
    .from("newsletters")
    .select("id, publish_date, model_used, fallback_used")
    .order("publish_date", { ascending: false })
    .limit(limit);

  if (!newsletters || newsletters.length === 0) return [];
  const nlRows = newsletters as NewsletterRow[];
  const ids = nlRows.map((n) => n.id);

  const { data: articles } = await supabase
    .from("articles")
    .select("newsletter_id, audience, title, themes_used")
    .in("newsletter_id", ids);

  const byNl = new Map<string, ArchiveArticleSummary[]>();
  for (const row of (articles ?? []) as Array<ArchiveArticleSummary & { newsletter_id: string }>) {
    const list = byNl.get(row.newsletter_id) ?? [];
    list.push({
      audience: row.audience,
      title: row.title,
      themes_used: row.themes_used,
    });
    byNl.set(row.newsletter_id, list);
  }

  const orderMap = new Map(ALL_AUDIENCES.map((a, idx) => [a, idx]));
  return nlRows.map((nl) => ({
    id: nl.id,
    publish_date: nl.publish_date,
    model_used: nl.model_used,
    fallback_used: nl.fallback_used,
    articles: (byNl.get(nl.id) ?? []).sort((a, b) => {
      const ai = orderMap.get(a.audience.toLowerCase() as AudienceSlug) ?? 99;
      const bi = orderMap.get(b.audience.toLowerCase() as AudienceSlug) ?? 99;
      return ai - bi;
    }),
  }));
}

export async function getArchiveEditions(): Promise<ArchiveEdition[]> {
  // Paginate newsletters and article summaries so the archive scales past PostgREST's 1,000-row cap.
  const newsletters: NewsletterRow[] = [];
  let offset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("newsletters")
      .select("id, publish_date, model_used, fallback_used")
      .order("publish_date", { ascending: false })
      .range(offset, offset + 999);

    if (error || !data || data.length === 0) break;
    newsletters.push(...(data as NewsletterRow[]));
    if (data.length < 1000) break;
    offset += 1000;
  }

  const articlesByNl = new Map<string, ArchiveArticleSummary[]>();
  offset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("articles")
      .select("newsletter_id, audience, title, themes_used")
      .range(offset, offset + 999);

    if (error || !data || data.length === 0) break;
    for (const row of data as Array<ArchiveArticleSummary & { newsletter_id: string }>) {
      const list = articlesByNl.get(row.newsletter_id) ?? [];
      list.push({
        audience: row.audience,
        title: row.title,
        themes_used: row.themes_used,
      });
      articlesByNl.set(row.newsletter_id, list);
    }
    if (data.length < 1000) break;
    offset += 1000;
  }

  const orderMap = new Map(ALL_AUDIENCES.map((a, idx) => [a, idx]));
  return newsletters.map((nl) => {
    const arts = (articlesByNl.get(nl.id) ?? []).sort((a, b) => {
      const ai = orderMap.get(a.audience.toLowerCase() as AudienceSlug) ?? 99;
      const bi = orderMap.get(b.audience.toLowerCase() as AudienceSlug) ?? 99;
      return ai - bi;
    });
    return {
      id: nl.id,
      publish_date: nl.publish_date,
      model_used: nl.model_used,
      fallback_used: nl.fallback_used,
      articles: arts,
    };
  });
}

// ── Trend Queries & Canonicalization ───────────────────────────────────────

const TOPIC_ALIAS_MAP: Record<string, string> = {
  "AI Agent": "AI Agents",
  "Agentic AI": "AI Agents",
  "Autonomous AI": "AI Agents",
  HuggingFace: "Hugging Face",
  "Fine-Tuning": "Fine-tuning",
  "Multi-modal": "Multimodal",
  GenAI: "Generative AI",
  "Large Language Model": "LLM",
  "Large Language Models": "LLM",
  "Foundation Models": "Foundation Model",
  Deepfakes: "Deepfake",
  LLaMA: "Llama",
  "Llama 3": "Llama",
  "Llama 4": "Llama",
  StabilityAI: "Stability AI",
  "Text-to-Image": "Text-to-Video",
  "Vector Database": "Embeddings",
  "AI Ops": "MLOps",
};

export function canonicalizeTopic(topic: string): string {
  return TOPIC_ALIAS_MAP[topic] ?? topic;
}

/**
 * Fetch ALL trend rows across Supabase using 1,000-row pagination
 * (fixes the silent 1,000-row PostgREST truncation that froze /trends on 2026-07-01).
 */
export async function getTrendData(): Promise<TrendRow[]> {
  const allRows: TrendRow[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("trends")
      .select("id, date, topic, mention_count, confidence, trend, theme_name")
      .order("date", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + 999);

    if (error) {
      console.error("Error fetching trend data:", error);
      break;
    }
    if (!data || data.length === 0) break;

    for (const row of data as TrendRow[]) {
      allRows.push({
        ...row,
        topic: canonicalizeTopic(row.topic),
      });
    }

    if (data.length < 1000) break;
    offset += 1000;
  }

  return allRows;
}

const TREND_PRIORITY: Record<string, number> = {
  emerging: 4,
  growing: 3,
  rising: 3,
  declining: 2,
  stable: 1,
  historical: 0,
};

export function computeHotTopics(rows: TrendRow[], windowDays = 7): HotTopic[] {
  if (rows.length === 0) return [];

  const allDates = [...new Set(rows.map((r) => r.date))].sort();
  const latestDate = allDates[allDates.length - 1];
  const latestMs = Date.parse(`${latestDate}T00:00:00Z`);
  const dayMs = 24 * 60 * 60 * 1000;
  const effectiveWindow = windowDays <= 0 ? 36500 : windowDays;

  const topicMap = new Map<string, TrendRow[]>();
  for (const row of rows) {
    const existing = topicMap.get(row.topic) ?? [];
    existing.push(row);
    topicMap.set(row.topic, existing);
  }

  const results: HotTopic[] = [];

  for (const [topic, topicRows] of topicMap) {
    // Merge rows per date so multi-theme rows on the same day aggregate cleanly
    const byDate = new Map<
      string,
      { mentions: number; bestTrend: string; themes: Set<string> }
    >();
    const allThemes = new Set<string>();

    for (const r of topicRows) {
      if (r.theme_name) allThemes.add(r.theme_name);
      const entry = byDate.get(r.date) ?? {
        mentions: 0,
        bestTrend: r.trend,
        themes: new Set<string>(),
      };
      entry.mentions += r.mention_count;
      if (r.theme_name) entry.themes.add(r.theme_name);
      if ((TREND_PRIORITY[r.trend] ?? 0) > (TREND_PRIORITY[entry.bestTrend] ?? 0)) {
        entry.bestTrend = r.trend;
      }
      byDate.set(r.date, entry);
    }

    const sortedDates = [...byDate.keys()].sort();
    let currentWindowMentions = 0;
    let previousWindowMentions = 0;
    let totalMentions = 0;

    for (const d of sortedDates) {
      const m = byDate.get(d)!.mentions;
      totalMentions += m;
      const ageDays = Math.round((latestMs - Date.parse(`${d}T00:00:00Z`)) / dayMs);
      if (ageDays >= 0 && ageDays < effectiveWindow) {
        currentWindowMentions += m;
      } else if (ageDays >= effectiveWindow && ageDays < effectiveWindow * 2) {
        previousWindowMentions += m;
      }
    }

    const percentChange =
      previousWindowMentions > 0
        ? ((currentWindowMentions - previousWindowMentions) / previousWindowMentions) * 100
        : currentWindowMentions > 0
        ? 100
        : 0;

    const latestTopicDate = sortedDates[sortedDates.length - 1];
    const latestStatus = byDate.get(latestTopicDate)!.bestTrend;

    let trend: "rising" | "declining" | "stable" = "stable";
    if (latestStatus === "emerging" || latestStatus === "growing" || latestStatus === "rising") {
      trend = "rising";
    } else if (latestStatus === "declining") {
      trend = "declining";
    } else if (windowDays > 0) {
      // Derive directional momentum from period-over-period delta when Analyst logged stable/historical
      if (percentChange >= 25 && currentWindowMentions >= 2) trend = "rising";
      else if (percentChange <= -25 && previousWindowMentions >= 2) trend = "declining";
    }

    results.push({
      topic,
      currentWindowMentions,
      previousWindowMentions,
      totalMentions,
      percentChange,
      trend,
      rawStatus: latestStatus,
      latestDate: latestTopicDate,
      firstSeenDate: sortedDates[0],
      activeDays: sortedDates.length,
      themes: [...allThemes],
    });
  }

  results.sort((a, b) =>
    b.currentWindowMentions !== a.currentWindowMentions
      ? b.currentWindowMentions - a.currentWindowMentions
      : b.totalMentions - a.totalMentions
  );

  return results;
}

export function computeEmergingSignals(
  rows: TrendRow[],
  hotTopics: HotTopic[],
  recentDays = 14
): EmergingSignal[] {
  if (rows.length === 0 || hotTopics.length === 0) return [];

  const allDates = [...new Set(rows.map((r) => r.date))].sort();
  const latestDate = allDates[allDates.length - 1];
  const latestMs = Date.parse(`${latestDate}T00:00:00Z`);
  const dayMs = 24 * 60 * 60 * 1000;

  const signals: EmergingSignal[] = [];
  for (const t of hotTopics) {
    if (t.currentWindowMentions === 0) continue;
    const firstAge = Math.round((latestMs - Date.parse(`${t.firstSeenDate}T00:00:00Z`)) / dayMs);
    const latestAge = Math.round((latestMs - Date.parse(`${t.latestDate}T00:00:00Z`)) / dayMs);

    if (firstAge < recentDays) {
      signals.push({
        topic: t.topic,
        kind: "new",
        mentions: t.currentWindowMentions,
        percentChange: t.percentChange,
        firstSeenDate: t.firstSeenDate,
        latestDate: t.latestDate,
      });
    } else if (
      latestAge <= 7 &&
      (t.rawStatus === "emerging" || (t.percentChange >= 75 && t.currentWindowMentions >= 3))
    ) {
      signals.push({
        topic: t.topic,
        kind: "surging",
        mentions: t.currentWindowMentions,
        percentChange: t.percentChange,
        firstSeenDate: t.firstSeenDate,
        latestDate: t.latestDate,
      });
    }
  }

  return signals
    .sort((a, b) => (a.kind === b.kind ? b.mentions - a.mentions : a.kind === "new" ? -1 : 1))
    .slice(0, 9);
}
