import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleView from "@/components/ArticleView";
import StrategicOverview from "@/components/StrategicOverview";
import {
  formatPublishDate,
  getAdjacentNewsletterDates,
  getArticles,
  getAudienceStyle,
  getInsights,
  getNewsletterByDate,
  getOmittedAudiences,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function NewsletterDate({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;
  const newsletter = await getNewsletterByDate(date);

  if (!newsletter) {
    return (
      <main className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center text-gray-500 font-medium px-6 text-center">
          <p className="mb-4">Newsletter not found for {date}.</p>
          <Link href="/archive" className="text-sm font-bold text-indigo-600 hover:text-indigo-800">
            ← Return to Archive
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  const [articles, insights, { prevDate, nextDate }] = await Promise.all([
    getArticles(newsletter.id),
    getInsights(newsletter.id),
    getAdjacentNewsletterDates(date),
  ]);

  const omittedAudiences = getOmittedAudiences(articles);

  return (
    <main className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#141413]">
      <Navbar />

      <div className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
        {/* Prev / Next Edition Navigation */}
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em] sm:tracking-[0.1em] text-[#6B675F] mb-6 sm:mb-8 pb-3 border-b border-[#DDD7CB]">
          {prevDate ? (
            <Link
              href={`/newsletter/${prevDate}`}
              className="hover:text-[#8B1E24] transition-colors truncate"
            >
              ← {prevDate}
            </Link>
          ) : (
            <span />
          )}
          <Link href="/archive" className="hover:text-[#141413] transition-colors shrink-0">
            Archive
          </Link>
          {nextDate ? (
            <Link
              href={`/newsletter/${nextDate}`}
              className="hover:text-[#8B1E24] transition-colors truncate"
            >
              {nextDate} →
            </Link>
          ) : (
            <span />
          )}
        </div>

        <header className="mb-8 sm:mb-12 border-b-2 border-[#141413] pb-8 sm:pb-10 flex flex-col items-center text-center">
          <div className="font-mono text-[#8B1E24] uppercase tracking-[0.14em] text-[10px] sm:text-xs font-bold mb-3 sm:mb-4">
            Official Briefing · {formatPublishDate(date)}
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#141413] tracking-tight">
            Volume {date}
          </h1>
          <p className="text-[#6B675F] mt-2.5 sm:mt-3 font-mono text-[11px] sm:text-xs uppercase tracking-[0.1em]">
            {articles.length} Desk Dispatches · {insights.length} Strategic Signals
          </p>

          {/* Audience Quick Jump */}
          {articles.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {articles.map((art) => {
                const style = getAudienceStyle(art.audience);
                return (
                  <a
                    key={art.id}
                    href={`#article-${art.audience.toLowerCase()}`}
                    className={`px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] hover:opacity-85 transition-opacity ${style.tagClass}`}
                  >
                    {style.label}
                  </a>
                );
              })}
            </div>
          )}

          {omittedAudiences.length > 0 && (
            <p className="mt-4 text-xs text-[#76726A]">
              Omitted in this edition (no qualifying signal):{" "}
              {omittedAudiences.map((a) => getAudienceStyle(a).label).join(", ")}
            </p>
          )}
        </header>

        <StrategicOverview insights={insights} />

        <div className="space-y-16">
          {articles.map((article) => (
            <ArticleView key={article.id} article={article} />
          ))}
        </div>
      </div>

      <Footer />
    </main>
  );
}
