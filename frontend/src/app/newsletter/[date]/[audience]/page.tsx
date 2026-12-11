import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleView from "@/components/ArticleView";
import {
  getArticles,
  getAudienceStyle,
  getNewsletterByDate,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function IsolatedArticle({
  params,
}: {
  params: Promise<{ date: string; audience: string }>;
}) {
  const { date, audience } = await params;
  const newsletter = await getNewsletterByDate(date);

  if (!newsletter) {
    return (
      <main className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center text-gray-500 font-medium px-6">
          <p className="mb-4">Newsletter not found for {date}.</p>
          <Link href="/archive" className="text-sm font-bold text-indigo-600 hover:text-indigo-800">
            ← Return to Archive
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  const allArticles = await getArticles(newsletter.id);
  const article = allArticles.find(
    (a) => a.audience.toLowerCase() === audience.toLowerCase()
  );

  if (!article) {
    return (
      <main className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center text-gray-500 font-medium px-6">
          <p className="mb-4">
            No {audience} briefing published for {date}.
          </p>
          <Link
            href={`/newsletter/${date}`}
            className="text-sm font-bold text-indigo-600 hover:text-indigo-800"
          >
            ← View Full Volume {date}
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-gray-50/50">
      <Navbar />

      <div className="flex-grow w-full py-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 mb-4 flex flex-wrap items-center justify-between gap-4">
          <Link
            href={`/newsletter/${date}`}
            className="inline-flex items-center text-sm font-bold text-gray-500 hover:text-indigo-600 transition-colors group"
          >
            <span className="mr-2 group-hover:-translate-x-1 transition-transform">←</span>
            Full Volume {date}
          </Link>

          {/* Sibling Audience Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {allArticles.map((sib) => {
              const style = getAudienceStyle(sib.audience);
              const isCurrent = sib.audience.toLowerCase() === audience.toLowerCase();
              return (
                <Link
                  key={sib.id}
                  href={`/newsletter/${date}/${sib.audience.toLowerCase()}`}
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                    isCurrent
                      ? "bg-gray-900 text-white shadow-sm"
                      : `${style.tagClass} hover:opacity-80`
                  }`}
                >
                  {style.label}
                </Link>
              );
            })}
          </div>
        </div>

        <ArticleView article={article} />
      </div>

      <Footer />
    </main>
  );
}
