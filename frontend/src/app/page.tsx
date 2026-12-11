import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";
import StrategicOverview from "@/components/StrategicOverview";
import {
  formatPublishDate,
  getAdjacentNewsletterDates,
  getArticles,
  getAudienceStyle,
  getInsights,
  getLatestNewsletter,
  getOmittedAudiences,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const newsletter = await getLatestNewsletter();

  if (!newsletter) {
    return (
      <main className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-grow flex items-center justify-center text-gray-400">
          No intelligence published yet.
        </div>
        <Footer />
      </main>
    );
  }

  const [articles, insights, { prevDate }] = await Promise.all([
    getArticles(newsletter.id),
    getInsights(newsletter.id),
    getAdjacentNewsletterDates(newsletter.publish_date),
  ]);

  const omittedAudiences = getOmittedAudiences(articles);

  return (
    <main className="min-h-screen flex flex-col bg-gray-50/50">
      <Navbar />

      <div className="flex-grow max-w-5xl mx-auto w-full px-6 py-14">
        <header className="mb-12 text-center">
          <p className="text-indigo-600 font-extrabold tracking-widest text-xs uppercase mb-3">
            Daily Intelligence Briefing · {formatPublishDate(newsletter.publish_date)}
          </p>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-gray-900 mb-5">
            Vol. {newsletter.publish_date}
          </h1>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
            <span className="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-gray-700 shadow-xs">
              {articles.length} {articles.length === 1 ? "Audience Edition" : "Audience Editions"}
            </span>
            <Link
              href={`/newsletter/${newsletter.publish_date}`}
              className="px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white transition-colors"
            >
              Read Full Volume →
            </Link>
            {prevDate && (
              <Link
                href={`/newsletter/${prevDate}`}
                className="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-gray-600 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
              >
                ← Prev: {prevDate}
              </Link>
            )}
          </div>
        </header>

        <StrategicOverview insights={insights} />

        {omittedAudiences.length > 0 && (
          <div className="mb-8 px-5 py-3.5 rounded-2xl bg-white border border-gray-200/80 text-xs sm:text-sm text-gray-500 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-gray-700">Signal filter:</strong> No qualifying developments
              for{" "}
              {omittedAudiences.map((aud, i) => (
                <span key={aud}>
                  {i > 0 ? ", " : ""}
                  <span className="font-semibold text-gray-700">
                    {getAudienceStyle(aud).label}
                  </span>
                </span>
              ))}{" "}
              in this edition.
            </span>
            <Link href="/archive" className="font-bold text-indigo-600 hover:text-indigo-800">
              Browse 220+ editions →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {articles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              dateStr={newsletter.publish_date}
            />
          ))}
        </div>
      </div>

      <Footer />
    </main>
  );
}
