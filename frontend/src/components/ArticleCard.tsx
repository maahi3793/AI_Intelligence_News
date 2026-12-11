import Link from "next/link";
import {
  type ArticleRow,
  estimateReadingMinutes,
  formatEditorialParagraphs,
  getAudienceStyle,
} from "@/lib/queries";

export default function ArticleCard({
  article,
  dateStr,
}: {
  article: ArticleRow;
  dateStr: string;
}) {
  const style = getAudienceStyle(article.audience);
  const firstParagraph = formatEditorialParagraphs(article.content)[0] ?? article.content;
  const readMins = estimateReadingMinutes(article.content);
  const primaryTheme = article.themes_used?.[0] ?? null;

  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-gray-200 transition-all duration-300 hover:shadow-[0_20px_35px_-15px_rgba(0,0,0,0.1)] hover:-translate-y-1 group flex flex-col h-full">
      <div className={`h-2 relative bg-gradient-to-r ${style.gradientBanner} w-full`} />

      <div className="p-8 flex flex-col flex-grow">
        <div className="mb-4 flex items-center justify-between gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${style.tagClass}`}
          >
            {style.label}
          </span>
          <span className="text-xs font-semibold text-gray-400">
            {readMins} min read
          </span>
        </div>

        <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 mb-3 group-hover:text-indigo-600 transition-colors">
          {article.title}
        </h2>

        {primaryTheme && (
          <p className="text-xs font-semibold text-indigo-600/80 mb-3 truncate">
            {primaryTheme}
          </p>
        )}

        <p className="text-gray-600 leading-relaxed line-clamp-4 flex-grow mb-6 text-[1.02rem]">
          {firstParagraph}
        </p>

        <Link
          href={`/newsletter/${dateStr}/${article.audience.toLowerCase()}`}
          className="inline-flex items-center text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors mt-auto group/btn"
        >
          Read full briefing
          <span className="ml-1 group-hover/btn:translate-x-1 transition-transform">→</span>
        </Link>
      </div>
    </div>
  );
}
