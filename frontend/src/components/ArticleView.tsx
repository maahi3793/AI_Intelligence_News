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
      className="mt-12 mb-20 max-w-3xl mx-auto px-4 sm:px-6 scroll-mt-28"
    >
      <div className="mb-10">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <span
            className={`text-xs uppercase tracking-widest bg-gradient-to-r ${style.gradientBadge} px-4 py-1.5 rounded-full font-bold shadow-sm`}
          >
            {style.label}
          </span>
          <span className="text-xs font-semibold text-gray-400">
            {readMins} min read
          </span>
          {themes.map((theme) => (
            <span
              key={theme}
              className="text-xs font-medium text-gray-600 bg-gray-100 border border-gray-200 px-3 py-1 rounded-full"
            >
              {theme}
            </span>
          ))}
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-gray-900 leading-[1.15]">
          {article.title}
        </h1>
      </div>

      <hr className="my-10 border-t-2 border-gray-100" />

      <div className="space-y-6 article-drop-cap">
        {paragraphs.map((para, index) => (
          <p
            key={index}
            className="text-[1.125rem] leading-[1.82] text-gray-800 font-serif"
          >
            {para}
          </p>
        ))}
      </div>

      {article.insight_used && (
        <div className="mt-12 bg-indigo-50/60 border border-indigo-100 rounded-2xl p-6">
          <p className="text-xs font-extrabold text-indigo-600 uppercase tracking-widest mb-2">
            Core Strategic Signal
          </p>
          <p className="text-[1.02rem] leading-relaxed text-gray-800 font-medium">
            {article.insight_used}
          </p>
        </div>
      )}

      {bullets.length > 0 && (
        <div className="mt-10 bg-white border border-gray-200 shadow-sm rounded-2xl p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-indigo-500 to-rose-500" />
          <h3 className="text-sm font-extrabold text-indigo-600 uppercase tracking-widest mb-6 ml-2">
            Executive Takeaways
          </h3>
          <ul className="space-y-4 ml-2">
            {bullets.map((b, i) => (
              <li key={i} className="text-[1.02rem] text-gray-700 flex items-start font-medium">
                <span className="text-rose-500 mr-4 mt-1 text-lg leading-none">✦</span>
                <span className="leading-relaxed">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
