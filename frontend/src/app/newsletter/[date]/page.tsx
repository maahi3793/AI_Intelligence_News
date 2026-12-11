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
    <main className="min-h-screen flex flex-col bg-gray-50/50">
      <Navbar />

      <div className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 py-14">
        {/* Prev / Next Edition Navigation */}
        <div className="flex items-center justify-between text-xs font-bold text-gray-500 mb-8">
          {prevDate ? (
            <Link
              href={`/newsletter/${prevDate}`}
              className="hover:text-indigo-600 transition-colors"
            >
              ← Older ({prevDate})
            </Link>
          ) : (
            <span />
          )}
          <Link href="/archive" className="hover:text-indigo-600 transition-colors">
            All Editions
          </Link>
          {nextDate ? (
            <Link
              href={`/newsletter/${nextDate}`}
              className="hover:text-indigo-600 transition-colors"
            >
              Newer ({nextDate}) →
            </Link>
          ) : (
            <span />
          )}
        </div>

        <header className="mb-12 border-b border-gray-200 pb-10 flex flex-col items-center text-center">
          <div className="bg-indigo-100 text-indigo-700 px-4 py-1.5 rounded-full font-bold uppercase tracking-widest text-xs mb-5">
            Official Briefing · {formatPublishDate(date)}
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">
            Volume {date}
          </h1>
          <p className="text-gray-500 mt-3 text-base sm:text-lg font-medium">
            {articles.length} audience briefings · {insights.length} strategic insights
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
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider hover:opacity-85 transition-opacity ${style.tagClass}`}
                  >
                    {style.label}
                  </a>
                );
              })}
            </div>
          )}

          {omittedAudiences.length > 0 && (
            <p className="mt-4 text-xs text-gray-400">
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
