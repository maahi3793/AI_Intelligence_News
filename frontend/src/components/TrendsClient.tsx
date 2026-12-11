"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, parseISO } from "date-fns";
import {
  computeEmergingSignals,
  computeHotTopics,
  type HotTopic,
  type TrendRow,
} from "@/lib/queries";

const CHART_COLORS = [
  { stroke: "#6366f1", fill: "rgba(99,102,241,0.12)" },
  { stroke: "#f43f5e", fill: "rgba(244,63,94,0.12)" },
  { stroke: "#10b981", fill: "rgba(16,185,129,0.12)" },
  { stroke: "#f59e0b", fill: "rgba(245,158,11,0.12)" },
  { stroke: "#8b5cf6", fill: "rgba(139,92,246,0.12)" },
];

type TimeframeOption = { label: string; days: number };
const TIMEFRAMES: TimeframeOption[] = [
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "All Time", days: 0 },
];

function useCountUp(target: number, duration = 700) {
  const [value, setValue] = useState(target);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return value;
}

function HotTopicCard({
  topic,
  rank,
  selected,
  onToggle,
  windowLabel,
}: {
  topic: HotTopic;
  rank: number;
  selected: boolean;
  onToggle: (topicName: string) => void;
  windowLabel: string;
}) {
  const count = useCountUp(topic.currentWindowMentions);
  const isFirst = rank === 0;

  const trendConfig = {
    rising: { icon: "↑", color: "text-emerald-700", bg: "bg-emerald-50", label: "Rising" },
    declining: { icon: "↓", color: "text-rose-600", bg: "bg-rose-50", label: "Declining" },
    stable: { icon: "→", color: "text-gray-600", bg: "bg-gray-100", label: "Stable" },
  };
  const t = trendConfig[topic.trend];

  return (
    <button
      type="button"
      onClick={() => onToggle(topic.topic)}
      className={`
        text-left relative bg-white rounded-2xl border transition-all duration-300
        hover:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.12)] hover:-translate-y-1
        ${
          selected
            ? "border-indigo-500 ring-2 ring-indigo-500/20 shadow-md"
            : isFirst
            ? "border-indigo-200 shadow-md"
            : "border-gray-200 shadow-sm"
        }
      `}
    >
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <span
            className={`
              inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-black
              ${
                isFirst
                  ? "bg-gradient-to-br from-indigo-600 to-rose-500 text-white shadow-sm"
                  : "bg-gray-100 text-gray-500"
              }
            `}
          >
            {rank + 1}
          </span>
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${t.bg} ${t.color}`}
          >
            <span className="mr-1">{t.icon}</span>
            {topic.previousWindowMentions > 0 && topic.percentChange !== 0
              ? `${topic.percentChange > 0 ? "+" : ""}${topic.percentChange.toFixed(0)}%`
              : t.label}
          </span>
        </div>

        <h3 className="font-extrabold tracking-tight text-lg text-gray-900 mb-2 truncate">
          {topic.topic}
        </h3>

        <div className="flex items-baseline space-x-2">
          <span className="text-3xl font-black text-gray-900 tabular-nums">{count}</span>
          <span className="text-xs text-gray-400 font-semibold">{windowLabel}</span>
        </div>

        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-semibold text-gray-400">
          <span>{topic.activeDays} active days</span>
          <span className={selected ? "text-indigo-600" : ""}>
            {selected ? "In chart ✓" : "Click to plot"}
          </span>
        </div>
      </div>
    </button>
  );
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ color: string; name: string; value: number }>;
  label?: string;
}) {
  if (!active || !payload || !label) return null;

  let formattedLabel = label;
  try {
    formattedLabel = format(parseISO(label), "MMM d, yyyy");
  } catch {
    // keep raw label
  }

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-xl shadow-xl px-4 py-3 text-sm">
      <p className="font-bold text-gray-900 mb-2">{formattedLabel}</p>
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center space-x-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-gray-600">{entry.name}:</span>
            <span className="font-bold text-gray-900">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L13.09 8.26L18 6L14.74 10.91L21 12L14.74 13.09L18 18L13.09 15.74L12 22L10.91 15.74L6 18L9.26 13.09L3 12L9.26 10.91L6 6L10.91 8.26L12 2Z" />
    </svg>
  );
}

export default function TrendsClient({ rows }: { rows: TrendRow[] }) {
  const [windowDays, setWindowDays] = useState<number>(30);
  const [selectedTopics, setSelectedTopics] = useState<string[] | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const datasetMeta = useMemo(() => {
    if (rows.length === 0) return { firstDate: "", latestDate: "", totalDays: 0 };
    const dates = [...new Set(rows.map((r) => r.date))].sort();
    return {
      firstDate: dates[0],
      latestDate: dates[dates.length - 1],
      totalDays: dates.length,
    };
  }, [rows]);

  const hotTopics = useMemo(() => computeHotTopics(rows, windowDays), [rows, windowDays]);
  const emergingSignals = useMemo(
    () => computeEmergingSignals(rows, hotTopics, 14),
    [rows, hotTopics]
  );

  const defaultTop5 = useMemo(() => hotTopics.slice(0, 5).map((t) => t.topic), [hotTopics]);
  const activeTopics = selectedTopics && selectedTopics.length > 0 ? selectedTopics : defaultTop5;

  const toggleTopic = (topicName: string) => {
    setSelectedTopics((prev) => {
      const base = prev && prev.length > 0 ? prev : defaultTop5;
      if (base.includes(topicName)) {
        const next = base.filter((t) => t !== topicName);
        return next.length > 0 ? next : null;
      }
      if (base.length >= 5) {
        return [...base.slice(1), topicName];
      }
      return [...base, topicName];
    });
  };

  const chartData = useMemo(() => {
    if (rows.length === 0) return [];
    const latestMs = Date.parse(`${datasetMeta.latestDate}T00:00:00Z`);
    const dayMs = 24 * 60 * 60 * 1000;
    const dateMap = new Map<string, Record<string, number>>();

    for (const row of rows) {
      if (!activeTopics.includes(row.topic)) continue;
      if (windowDays > 0) {
        const age = Math.round((latestMs - Date.parse(`${row.date}T00:00:00Z`)) / dayMs);
        if (age < 0 || age >= windowDays) continue;
      }
      const existing = dateMap.get(row.date) ?? {};
      existing[row.topic] = (existing[row.topic] ?? 0) + row.mention_count;
      dateMap.set(row.date, existing);
    }

    return [...dateMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, topicCounts]) => {
        const filled: Record<string, string | number> = { date };
        for (const t of activeTopics) {
          filled[t] = topicCounts[t] ?? 0;
        }
        return filled;
      });
  }, [rows, activeTopics, windowDays, datasetMeta.latestDate]);

  const filteredTableTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hotTopics
      .filter((t) => t.currentWindowMentions > 0 || windowDays === 0)
      .filter((t) => (!q ? true : t.topic.toLowerCase().includes(q)))
      .slice(0, 30);
  }, [hotTopics, searchQuery, windowDays]);

  const windowLabel = windowDays === 0 ? "all-time mentions" : `mentions (${windowDays}d)`;

  if (rows.length === 0) {
    return (
      <div className="flex-grow max-w-5xl mx-auto w-full px-6 py-32 text-center">
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">No trend data yet</h2>
        <p className="text-gray-500">
          Trend analytics will appear once the pipeline collects signal records.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Dark Gradient Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-slate-900 to-gray-900 py-16 sm:py-20 px-6">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl" />

        <div className="relative max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-indigo-300 text-xs font-bold tracking-widest uppercase mb-5">
            <SparkleIcon className="w-3.5 h-3.5 mr-2" />
            {datasetMeta.totalDays} Editions Tracked · {datasetMeta.firstDate} → {datasetMeta.latestDate}
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-4">
            Trend{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-rose-400 bg-clip-text text-transparent">
              Dashboard
            </span>
          </h1>
          <p className="text-base sm:text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed mb-8">
            Canonical entity velocity across every daily briefing. Click any topic to compare
            momentum over time.
          </p>

          {/* Timeframe Selector */}
          <div className="inline-flex items-center p-1 rounded-full bg-white/10 border border-white/10 backdrop-blur-sm">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.label}
                type="button"
                onClick={() => setWindowDays(tf.days)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  windowDays === tf.days
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow max-w-5xl mx-auto w-full px-6 py-14 space-y-16">
        {/* Section 1: Hot Topics */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">
                What&rsquo;s Hot Right Now
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Top topics in the {windowDays === 0 ? "entire archive" : `last ${windowDays} days`} (up to {datasetMeta.latestDate})
              </p>
            </div>
            {selectedTopics && (
              <button
                type="button"
                onClick={() => setSelectedTopics(null)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-full"
              >
                Reset chart to Top 5
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {hotTopics.slice(0, 5).map((topic, i) => (
              <HotTopicCard
                key={topic.topic}
                topic={topic}
                rank={i}
                selected={activeTopics.includes(topic.topic)}
                onToggle={toggleTopic}
                windowLabel={windowLabel}
              />
            ))}
          </div>
        </section>

        {/* Section 2: Trend Timeline */}
        <section>
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">
              Trend Timeline
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Daily mention volume for selected topics — click topics above or below to swap lines (max 5)
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
            <div className="flex flex-wrap gap-3 mb-6">
              {activeTopics.map((topic, i) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleTopic(topic)}
                  className="inline-flex items-center space-x-2 px-3 py-1 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length].stroke }}
                  />
                  <span className="text-xs font-bold text-gray-700">{topic}</span>
                </button>
              ))}
            </div>

            <div className="w-full h-80 sm:h-96">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    {activeTopics.map((topic, i) => (
                      <linearGradient key={topic} id={`gradient-${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={CHART_COLORS[i % CHART_COLORS.length].stroke}
                          stopOpacity={0.18}
                        />
                        <stop
                          offset="95%"
                          stopColor={CHART_COLORS[i % CHART_COLORS.length].stroke}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#9ca3af", fontSize: 12, fontWeight: 500 }}
                    tickLine={false}
                    axisLine={{ stroke: "#e5e7eb" }}
                    tickFormatter={(val) => {
                      try {
                        return format(parseISO(val), "MMM d");
                      } catch {
                        return val;
                      }
                    }}
                  />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 12, fontWeight: 500 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#e5e7eb", strokeWidth: 1 }} />
                  {activeTopics.map((topic, i) => (
                    <Area
                      key={topic}
                      type="monotone"
                      dataKey={topic}
                      stroke={CHART_COLORS[i % CHART_COLORS.length].stroke}
                      strokeWidth={2.5}
                      fill={`url(#gradient-${i})`}
                      dot={false}
                      activeDot={{
                        r: 5,
                        strokeWidth: 2,
                        fill: "#fff",
                        stroke: CHART_COLORS[i % CHART_COLORS.length].stroke,
                      }}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Section 3: Emerging & Breakout Signals */}
        <section>
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">
              Breakout &amp; Emerging Signals
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Newly introduced entities (last 14 days) and topics with sharp upward momentum
            </p>
          </div>

          {emergingSignals.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-10 text-center text-gray-500 text-sm font-medium">
              No newly introduced or spiking signals in the selected window.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {emergingSignals.map((sig) => (
                <button
                  key={sig.topic}
                  type="button"
                  onClick={() => toggleTopic(sig.topic)}
                  className="text-left bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:border-indigo-300 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tracking-wide ${
                        sig.kind === "new"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      <SparkleIcon className="w-3 h-3 mr-1.5" />
                      {sig.kind === "new" ? "NEW" : "SURGING"}
                    </span>
                    <span className="text-xs text-gray-400 font-medium">
                      Latest: {sig.latestDate}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-gray-900 tracking-tight mb-1">
                    {sig.topic}
                  </h3>
                  <p className="text-sm text-gray-500">
                    <span className="font-bold text-gray-800">{sig.mentions}</span> mentions in
                    window
                    {sig.kind === "surging" && sig.percentChange > 0
                      ? ` (+${sig.percentChange.toFixed(0)}%)`
                      : ` · first seen ${sig.firstSeenDate}`}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Section 4: Searchable Topic Directory */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">
                Tracked Topics Directory
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                {hotTopics.length} canonical topics tracked across the archive
              </p>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter topics (e.g. Anthropic, MCP, DeepSeek)..."
              className="w-full sm:w-72 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-400 bg-gray-50/70">
                  <th className="py-3.5 px-5 font-bold">Topic</th>
                  <th className="py-3.5 px-4 font-bold">Window</th>
                  <th className="py-3.5 px-4 font-bold">All-Time</th>
                  <th className="py-3.5 px-4 font-bold">Momentum</th>
                  <th className="py-3.5 px-4 font-bold">Last Seen</th>
                  <th className="py-3.5 px-5 font-bold text-right">Chart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTableTopics.map((t) => {
                  const inChart = activeTopics.includes(t.topic);
                  return (
                    <tr key={t.topic} className="hover:bg-gray-50/60">
                      <td className="py-3 px-5 font-bold text-gray-900">{t.topic}</td>
                      <td className="py-3 px-4 tabular-nums font-semibold text-gray-800">
                        {t.currentWindowMentions}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-gray-500">{t.totalMentions}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                            t.trend === "rising"
                              ? "bg-emerald-50 text-emerald-700"
                              : t.trend === "declining"
                              ? "bg-rose-50 text-rose-600"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {t.trend === "rising"
                            ? "↑ Rising"
                            : t.trend === "declining"
                            ? "↓ Declining"
                            : "→ Stable"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500 tabular-nums">{t.latestDate}</td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleTopic(t.topic)}
                          className={`text-xs font-bold px-3 py-1 rounded-full transition-colors ${
                            inChart
                              ? "bg-indigo-600 text-white"
                              : "bg-gray-100 text-gray-600 hover:bg-indigo-50 hover:text-indigo-600"
                          }`}
                        >
                          {inChart ? "Plotted" : "Compare"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
