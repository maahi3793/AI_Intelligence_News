import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";
import {
  type ArticleRow,
  estimateReadingMinutes,
  formatEditorialParagraphs,
  formatPublishDate,
  getAdjacentNewsletterDates,
  getArticles,
  getAudienceStyle,
  getInsights,
  getLatestEditionTopics,
  getLatestNewsletter,
  getOmittedAudiences,
  getRecentEditionsSummary,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

function selectLeadArticle(articles: ArticleRow[]): {
  lead: ArticleRow;
  secondary: ArticleRow[];
} {
  const priority = ["business", "general", "devs", "students", "artists"];
  let leadIdx = 0;
  for (const aud of priority) {
    const idx = articles.findIndex((a) => a.audience.toLowerCase() === aud);
    if (idx !== -1) {
      leadIdx = idx;
      break;
    }
  }
  const lead = articles[leadIdx];
  const secondary = articles.filter((_, i) => i !== leadIdx);
  return { lead, secondary };
}

export default async function Home() {
  const newsletter = await getLatestNewsletter();

  if (!newsletter) {
    return (
      <main className="min-h-screen flex flex-col bg-[#F7F5F0]">
        <Navbar />
        <div className="flex-grow flex items-center justify-center text-[#76726A] font-serif text-lg">
          No edition published yet.
        </div>
        <Footer />
      </main>
    );
  }

  const [articles, insights, { prevDate }, latestTopics, recentEditions] =
    await Promise.all([
      getArticles(newsletter.id),
      getInsights(newsletter.id),
      getAdjacentNewsletterDates(newsletter.publish_date),
      getLatestEditionTopics(newsletter.publish_date),
      getRecentEditionsSummary(6),
    ]);

  const omittedAudiences = getOmittedAudiences(articles);
  const { lead, secondary } =
    articles.length > 0
      ? selectLeadArticle(articles)
      : { lead: null, secondary: [] };

  const leadStyle = lead ? getAudienceStyle(lead.audience) : null;
  const leadParagraphs = lead ? formatEditorialParagraphs(lead.content) : [];
  const leadReadMins = lead ? estimateReadingMinutes(lead.content) : 1;
  const priorEditions = recentEditions.filter(
    (e) => e.publish_date !== newsletter.publish_date
  );

  return (
    <main className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#141413]">
      <Navbar />

      <div className="flex-grow max-w-6xl mx-auto w-full px-5 sm:px-8 pt-8 pb-12">
        {/* ── Broadsheet Masthead & Dateline Bar ───────────────────────────── */}
        <header className="mb-10">
          <div className="border-t-2 border-[#141413] border-b border-[#DDD7CB] py-3 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5850]">
            <div className="flex items-center gap-3">
              <span className="font-bold text-[#141413]">
                VOL. {newsletter.publish_date}
              </span>
              <span className="text-[#C5BEB0]">|</span>
              <span>{formatPublishDate(newsletter.publish_date)}</span>
            </div>

            <div className="flex items-center gap-4">
              <span>
                {articles.length} {articles.length === 1 ? "Dispatch" : "Dispatches"} ·{" "}
                {insights.length} Signals
              </span>
              {prevDate && (
                <>
                  <span className="text-[#C5BEB0]">|</span>
                  <Link
                    href={`/newsletter/${prevDate}`}
                    className="font-bold text-[#141413] hover:text-[#8B1E24] transition-colors"
                  >
                    ← Prev ({prevDate})
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Desk Quick-Jump Strip */}
          {articles.length > 0 && (
            <div className="border-b border-[#DDD7CB] py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#76726A] mr-1">
                  Today&rsquo;s Desks:
                </span>
                {articles.map((art) => {
                  const style = getAudienceStyle(art.audience);
                  return (
                    <Link
                      key={art.id}
                      href={`/newsletter/${newsletter.publish_date}/${art.audience.toLowerCase()}`}
                      className="px-2.5 py-0.5 border border-[#DDD7CB] bg-white text-[#2C2A27] font-semibold hover:border-[#141413] hover:text-[#8B1E24] transition-colors"
                    >
                      {style.label}
                    </Link>
                  );
                })}
              </div>

              <Link
                href={`/newsletter/${newsletter.publish_date}`}
                className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B1E24] hover:underline"
              >
                Full Volume Edition →
              </Link>
            </div>
          )}
        </header>

        {/* ── Main Broadsheet Front Page Grid ──────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left / Main Editorial Column (8 cols) */}
          <div className="lg:col-span-8 space-y-10">
            {lead && leadStyle && (
              <article className="bg-white border border-[#DDD7CB] border-t-[3px] border-t-[#141413] p-7 sm:p-10">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B1E24]">
                      Lead Dispatch · {leadStyle.label}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#76726A]">
                    {leadReadMins} MIN READ
                  </span>
                </div>

                <h1 className="font-serif text-3xl sm:text-[2.65rem] font-bold tracking-[-0.02em] leading-[1.1] text-[#141413] mb-4">
                  <Link
                    href={`/newsletter/${newsletter.publish_date}/${lead.audience.toLowerCase()}`}
                    className="hover:text-[#8B1E24] transition-colors"
                  >
                    {lead.title}
                  </Link>
                </h1>

                {lead.themes_used && lead.themes_used.length > 0 && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6B675F] mb-6 pb-5 border-b border-[#EAE4D9]">
                    Coverage: {lead.themes_used.join(" · ")}
                  </p>
                )}

                <div className="space-y-4 font-serif text-[1.09rem] leading-[1.75] text-[#242320] mb-7">
                  {leadParagraphs.slice(0, 2).map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>

                {lead.bullets && lead.bullets.length > 0 && (
                  <div className="bg-[#FBF9F5] border border-[#E5DFD3] p-5 mb-7">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C5850] mb-3">
                      Key Points
                    </p>
                    <ul className="space-y-2 text-[0.93rem] text-[#2C2A27]">
                      {lead.bullets.slice(0, 3).map((b, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-[#8B1E24] pt-0.5">
                            —
                          </span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#EAE4D9]">
                  <Link
                    href={`/newsletter/${newsletter.publish_date}/${lead.audience.toLowerCase()}`}
                    className="inline-flex items-center px-5 py-2.5 bg-[#141413] text-[#F7F5F0] text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#8B1E24] transition-colors"
                  >
                    Read Full Briefing →
                  </Link>
                  <Link
                    href={`/newsletter/${newsletter.publish_date}`}
                    className="text-xs font-semibold text-[#5C5850] hover:text-[#141413] transition-colors"
                  >
                    View all {articles.length} desks in this volume
                  </Link>
                </div>
              </article>
            )}

            {/* Secondary Dispatches */}
            {secondary.length > 0 && (
              <section>
                <div className="flex items-center justify-between border-t-2 border-[#141413] pt-3 mb-6">
                  <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
                    Desk Dispatches
                  </h2>
                  <span className="font-mono text-[11px] text-[#76726A]">
                    {secondary.length} ADDITIONAL{" "}
                    {secondary.length === 1 ? "BRIEFING" : "BRIEFINGS"}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {secondary.map((article) => (
                    <ArticleCard
                      key={article.id}
                      article={article}
                      dateStr={newsletter.publish_date}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Intelligence Rail (4 cols) */}
          <aside className="lg:col-span-4 lg:border-l lg:border-[#DDD7CB] lg:pl-8 space-y-8">
            {/* Strategic Signals */}
            {insights.length > 0 && (
              <section className="bg-white border border-[#DDD7CB] border-t-2 border-t-[#8B1E24] p-6">
                <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-[#EAE4D9]">
                  <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
                    Strategic Signals
                  </h2>
                  <span className="font-mono text-[11px] text-[#8B1E24] font-bold">
                    BRIEF
                  </span>
                </div>

                <ol className="divide-y divide-[#EAE4D9]">
                  {insights.map((ins, i) => (
                    <li
                      key={ins.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3"
                    >
                      <span className="font-mono text-[11px] font-bold text-[#8B1E24] pt-0.5 shrink-0">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <p className="text-[0.92rem] leading-relaxed text-[#2C2A27]">
                        {ins.insight_text}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Today's Tracked Entities */}
            {latestTopics.length > 0 && (
              <section className="bg-[#FBF9F5] border border-[#DDD7CB] p-6">
                <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-[#E4DFD4]">
                  <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
                    In Today&rsquo;s Wire
                  </h2>
                  <Link
                    href="/trends"
                    className="font-mono text-[11px] font-bold text-[#8B1E24] hover:underline"
                  >
                    Index →
                  </Link>
                </div>

                <ul className="divide-y divide-[#E8E2D6] text-sm">
                  {latestTopics.map((item) => (
                    <li
                      key={item.topic}
                      className="py-2 flex items-center justify-between"
                    >
                      <span className="font-medium text-[#141413]">
                        {item.topic}
                      </span>
                      <span className="font-mono text-xs text-[#76726A] tabular-nums">
                        {item.mentions}×
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Editorial Desk Note */}
            <section className="border border-[#DDD7CB] bg-white p-6 text-xs leading-relaxed text-[#5C5850]">
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#141413] mb-2">
                Editorial Gate
              </h2>
              {omittedAudiences.length > 0 ? (
                <p>
                  No qualifying primary developments met our publication threshold
                  today for{" "}
                  <span className="font-semibold text-[#141413]">
                    {omittedAudiences
                      .map((aud) => getAudienceStyle(aud).label)
                      .join(" or ")}
                  </span>
                  . Desks are omitted rather than padded with low-signal commentary.
                </p>
              ) : (
                <p>
                  All five audience desks met signal thresholds for this edition.
                </p>
              )}
            </section>
          </aside>
        </div>

        {/* ── Bottom Recent Editions Ledger ─────────────────────────────────── */}
        {priorEditions.length > 0 && (
          <section className="mt-14 border-t-2 border-[#141413] pt-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
                Recent Editions
              </h2>
              <Link
                href="/archive"
                className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#8B1E24] hover:underline"
              >
                Full Archive →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {priorEditions.slice(0, 3).map((ed) => {
                const topTitle = ed.articles[0]?.title ?? "Daily Briefing";
                return (
                  <Link
                    key={ed.id}
                    href={`/newsletter/${ed.publish_date}`}
                    className="bg-white border border-[#DDD7CB] p-5 hover:border-[#141413] transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#76726A] mb-2">
                        {ed.publish_date} · {ed.articles.length} desks
                      </p>
                      <h3 className="font-serif text-lg font-bold leading-snug text-[#141413] hover:text-[#8B1E24] line-clamp-2">
                        {topTitle}
                      </h3>
                    </div>
                    <span className="mt-4 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B1E24]">
                      Open Edition →
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <Footer />
    </main>
  );
}
