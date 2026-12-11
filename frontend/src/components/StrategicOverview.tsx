import { type InsightRow } from "@/lib/queries";

export default function StrategicOverview({ insights }: { insights: InsightRow[] }) {
  if (!insights || insights.length === 0) return null;

  return (
    <section className="mb-14 bg-white border border-gray-200 rounded-3xl p-8 shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-3xl -mr-10 -mt-10 opacity-70 border border-indigo-100" />
      <h2 className="text-xl font-extrabold text-gray-900 tracking-tight mb-6 flex items-center relative">
        <span className="bg-indigo-100 text-indigo-600 rounded-lg p-1.5 mr-3">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        </span>
        Strategic Overview
      </h2>
      <ul className="space-y-4 relative">
        {insights.map((ins) => (
          <li
            key={ins.id}
            className="leading-relaxed flex items-start text-gray-700 font-medium"
          >
            <span className="text-indigo-400 mr-4 mt-0.5 font-bold text-lg">›</span>
            <span className="text-[1.03rem]">{ins.insight_text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
