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
    <main className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#141413]">
      <Navbar />

      <div className="flex-grow w-full py-6 sm:py-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 mb-4 pb-3.5 border-b border-[#DDD7CB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <Link
            href={`/newsletter/${date}`}
            className="inline-flex items-center font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] text-[#5C5850] hover:text-[#8B1E24] transition-colors group shrink-0"
          >
            <span className="mr-2 group-hover:-translate-x-1 transition-transform">←</span>
            Volume {date}
          </Link>

          {/* Sibling Audience Switcher */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar whitespace-nowrap">
            {allArticles.map((sib) => {
              const style = getAudienceStyle(sib.audience);
              const isCurrent = sib.audience.toLowerCase() === audience.toLowerCase();
              return (
                <Link
                  key={sib.id}
                  href={`/newsletter/${date}/${sib.audience.toLowerCase()}`}
                  className={`px-2.5 sm:px-3 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.08em] transition-all shrink-0 ${
                    isCurrent
                      ? "bg-[#141413] text-[#F7F5F0]"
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
