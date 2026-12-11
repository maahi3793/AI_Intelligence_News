import {
  type ArticleRow,
  estimateReadingMinutes,
  formatEditorialParagraphs,
  getAudienceStyle,
} from "@/lib/queries";

export default function ArticleView({ article }: { article: ArticleRow }) {
  const paragraphs = formatEditorialParagraphs(article.content);
  const style = getAudienceStyle(article.audience);
  const readMins = estimateReadingMinutes(article.content);
  const themes = article.themes_used ?? [];
  const bullets = article.bullets ?? [];

  return (
    <article
      id={`article-${article.audience.toLowerCase()}`}
      className="mt-10 mb-16 max-w-3xl mx-auto px-4 sm:px-6 scroll-mt-24"
    >
      <div className="mb-8">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span
            className={`text-[11px] uppercase tracking-[0.14em] ${style.gradientBadge} px-3 py-1 font-bold`}
          >
            {style.label}
          </span>
          <span className="font-mono text-xs text-[#76726A]">
            {readMins} MIN READ
          </span>
          {themes.map((theme) => (
            <span
              key={theme}
              className="text-xs font-medium text-[#4A4843] bg-[#F1EDE4] border border-[#DDD7CB] px-2.5 py-0.5"
            >
              {theme}
            </span>
          ))}
        </div>

        <h1 className="font-serif text-3xl sm:text-[2.75rem] font-bold tracking-[-0.02em] text-[#141413] leading-[1.12]">
          {article.title}
        </h1>
      </div>

      <hr className="my-8 border-t border-[#DDD7CB]" />

      <div className="space-y-6 article-drop-cap">
        {paragraphs.map((para, index) => (
          <p
            key={index}
            className="text-[1.12rem] leading-[1.82] text-[#22211F] font-serif"
          >
            {para}
          </p>
        ))}
      </div>

      {article.insight_used && (
        <div className="mt-10 bg-[#FBF9F5] border border-[#DDD7CB] border-l-4 border-l-[#8B1E24] p-6">
          <p className="font-mono text-[11px] font-bold text-[#8B1E24] uppercase tracking-[0.14em] mb-2">
            Core Strategic Signal
          </p>
          <p className="text-[1rem] leading-relaxed text-[#2C2A27] font-medium">
            {article.insight_used}
          </p>
        </div>
      )}

      {bullets.length > 0 && (
        <div className="mt-8 bg-white border border-[#DDD7CB] border-t-2 border-t-[#141413] p-6 sm:p-8">
          <h3 className="font-mono text-xs font-bold text-[#141413] uppercase tracking-[0.14em] mb-5 pb-3 border-b border-[#EAE4D9]">
            Key Takeaways
          </h3>
          <ul className="space-y-3.5">
            {bullets.map((b, i) => (
              <li key={i} className="text-[0.98rem] text-[#2C2A27] flex items-start gap-3">
                <span className="font-mono text-xs font-bold text-[#8B1E24] pt-1 shrink-0">
                  —
                </span>
                <span className="leading-relaxed">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
