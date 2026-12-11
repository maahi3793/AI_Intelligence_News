import { type InsightRow } from "@/lib/queries";

export default function StrategicOverview({ insights }: { insights: InsightRow[] }) {
  if (!insights || insights.length === 0) return null;

  return (
    <section className="mb-12 bg-white border border-[#DDD7CB] border-t-2 border-t-[#141413] p-6 sm:p-8">
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#EAE4D9]">
        <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
          Executive Strategic Signals
        </h2>
        <span className="font-mono text-[11px] text-[#76726A]">
          {insights.length} KEY TAKEAWAYS
        </span>
      </div>

      <ol className="divide-y divide-[#EAE4D9]">
        {insights.map((ins, idx) => (
          <li
            key={ins.id}
            className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-4 text-[#2C2A27]"
          >
            <span className="font-mono text-xs font-bold text-[#8B1E24] pt-1 shrink-0">
              {String(idx + 1).padStart(2, "0")}
            </span>
            <span className="text-[0.98rem] leading-relaxed font-medium">
              {ins.insight_text}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
