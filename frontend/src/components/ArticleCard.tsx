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
    <article className="bg-white border border-[#DDD7CB] flex flex-col h-full group transition-colors hover:border-[#ABA395]">
      <div className={`h-[3px] w-full ${style.gradientBanner}`} />

      <div className="p-6 sm:p-7 flex flex-col flex-grow">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] ${style.tagClass}`}
          >
            {style.label}
          </span>
          <span className="font-mono text-[11px] text-[#76726A]">
            {readMins} MIN READ
          </span>
        </div>

        <h3 className="font-serif text-[1.45rem] font-bold tracking-[-0.015em] leading-[1.2] text-[#141413] mb-2.5 group-hover:text-[#8B1E24] transition-colors">
          <Link href={`/newsletter/${dateStr}/${article.audience.toLowerCase()}`}>
            {article.title}
          </Link>
        </h3>

        {primaryTheme && (
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#76726A] mb-3 truncate">
            {primaryTheme}
          </p>
        )}

        <p className="text-[#4A4843] leading-relaxed line-clamp-4 flex-grow mb-5 text-[0.96rem]">
          {firstParagraph}
        </p>

        <div className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between">
          <Link
            href={`/newsletter/${dateStr}/${article.audience.toLowerCase()}`}
            className="inline-flex items-center text-xs font-bold uppercase tracking-[0.1em] text-[#141413] hover:text-[#8B1E24] transition-colors"
          >
            Read Dispatch
            <span className="ml-1.5">→</span>
          </Link>
          {article.bullets && article.bullets.length > 0 && (
            <span className="font-mono text-[11px] text-[#8A857C]">
              {article.bullets.length} takeaways
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
