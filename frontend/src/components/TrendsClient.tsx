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
  { stroke: "#8B1E24", fill: "rgba(139,30,36,0.12)" },
  { stroke: "#1E3A5F", fill: "rgba(30,58,95,0.12)" },
  { stroke: "#1F4D3A", fill: "rgba(31,77,58,0.12)" },
  { stroke: "#9A6700", fill: "rgba(154,103,0,0.12)" },
  { stroke: "#4A3B69", fill: "rgba(74,59,105,0.12)" },
];

type TimeframeOption = { label: string; days: number };
const TIMEFRAMES: TimeframeOption[] = [
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "All Time", days: 0 },
];

function useCountUp(target: number, duration = 600) {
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
    rising: { icon: "↑", color: "text-[#1F4D3A]", bg: "bg-[#EDF4F0]", label: "Rising" },
    declining: { icon: "↓", color: "text-[#8B1E24]", bg: "bg-[#F9EFEF]", label: "Declining" },
    stable: { icon: "→", color: "text-[#5C5850]", bg: "bg-[#F1EDE4]", label: "Stable" },
  };
  const t = trendConfig[topic.trend];

  return (
    <button
      type="button"
      onClick={() => onToggle(topic.topic)}
      className={`
        text-left relative bg-white border transition-colors min-w-0
        ${isFirst ? "col-span-2 lg:col-span-1 border-t-[3px] border-t-[#8B1E24]" : ""}
        ${
          selected
            ? "border-[#141413] ring-1 ring-[#141413]"
            : "border-[#DDD7CB] hover:border-[#9E9689]"
        }
      `}
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
          <span
            className={`inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 font-mono text-xs font-bold ${
              isFirst ? "bg-[#8B1E24] text-white" : "bg-[#F1EDE4] text-[#4A4843]"
            }`}
          >
            {String(rank + 1).padStart(2, "0")}
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold ${t.bg} ${t.color}`}
          >
            <span className="mr-1">{t.icon}</span>
            {topic.previousWindowMentions > 0 && topic.percentChange !== 0
              ? `${topic.percentChange > 0 ? "+" : ""}${topic.percentChange.toFixed(0)}%`
              : t.label}
          </span>
        </div>

        <h3 className="font-serif font-bold tracking-tight text-base sm:text-lg text-[#141413] mb-1.5 truncate">
          {topic.topic}
        </h3>

        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl sm:text-3xl font-bold text-[#141413] tabular-nums">
            {count}
          </span>
          <span className="font-mono text-[10px] text-[#76726A] truncate">
            {windowLabel}
          </span>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#EFEAE0] flex items-center justify-between font-mono text-[10px] text-[#76726A]">
          <span>{topic.activeDays}d active</span>
          <span className={selected ? "text-[#8B1E24] font-bold" : ""}>
            {selected ? "Plotted ✓" : "Plot"}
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
    <div className="bg-white border border-[#141413] shadow-sm px-3.5 py-2.5 text-xs">
      <p className="font-mono font-bold text-[#141413] mb-1.5">{formattedLabel}</p>
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center space-x-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-[#5C5850]">{entry.name}:</span>
            <span className="font-bold text-[#141413]">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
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

  const windowLabel = windowDays === 0 ? "all-time" : `${windowDays}d`;

  if (rows.length === 0) {
    return (
      <div className="flex-grow max-w-6xl mx-auto w-full px-4 sm:px-8 py-24 text-center">
        <h2 className="font-serif text-2xl font-bold text-[#141413] mb-2">No trend data yet</h2>
        <p className="text-[#76726A]">
          Trend analytics will appear once the pipeline collects signal records.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Editorial Dark Masthead Banner */}
      <div className="bg-[#141413] text-[#F7F5F0] border-b-2 border-[#8B1E24] py-10 sm:py-16 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#C8BFAF] mb-2.5">
              {datasetMeta.totalDays} Editions Tracked · {datasetMeta.firstDate} → {datasetMeta.latestDate}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mb-2">
              Market &amp; Entity Trends
            </h1>
            <p className="text-sm sm:text-base text-[#B5AFA4] max-w-xl leading-relaxed">
              Canonical entity velocity across daily briefings. Tap any topic to plot and compare
              momentum.
            </p>
          </div>

          <div className="inline-flex self-start md:self-auto items-center p-1 bg-[#22211F] border border-[#383632]">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.label}
                type="button"
                onClick={() => setWindowDays(tf.days)}
                className={`px-3 sm:px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors ${
                  windowDays === tf.days
                    ? "bg-[#F7F5F0] text-[#141413]"
                    : "text-[#B5AFA4] hover:text-white"
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow max-w-6xl mx-auto w-full px-4 sm:px-8 py-8 sm:py-12 space-y-12 sm:space-y-16">
        {/* Section 1: Hot Topics */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#141413] pt-3 mb-5 sm:mb-6">
            <div>
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
                Leading Topics ({windowDays === 0 ? "All Time" : `Last ${windowDays} Days`})
              </h2>
              <p className="text-xs sm:text-sm text-[#6B675F] mt-0.5">
                Through {datasetMeta.latestDate} · tap cards to spotlight in chart
              </p>
            </div>
            {selectedTopics && (
              <button
                type="button"
                onClick={() => setSelectedTopics(null)}
                className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#8B1E24] bg-white border border-[#DDD7CB] px-3 py-1"
              >
                Reset to Top 5
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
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
          <div className="border-t-2 border-[#141413] pt-3 mb-5">
            <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
              Mention Velocity Timeline
            </h2>
            <p className="text-xs sm:text-sm text-[#6B675F] mt-0.5">
              Daily volume for selected entities (max 5 lines)
            </p>
          </div>

          <div className="bg-white border border-[#DDD7CB] p-4 sm:p-7">
            <div className="flex flex-wrap gap-2 mb-5">
              {activeTopics.map((topic, i) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleTopic(topic)}
                  className="inline-flex items-center space-x-2 px-2.5 py-1 border border-[#DDD7CB] bg-[#FBF9F5] hover:border-[#141413] transition-colors"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length].stroke }}
                  />
                  <span className="text-xs font-semibold text-[#141413]">{topic}</span>
                </button>
              ))}
            </div>

            <div className="w-full h-64 sm:h-96">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 5, right: 6, left: -6, bottom: 5 }}>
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    minTickGap={28}
                    tick={{ fill: "#76726A", fontSize: 11, fontWeight: 500 }}
                    tickLine={false}
                    axisLine={{ stroke: "#DDD7CB" }}
                    tickFormatter={(val) => {
                      try {
                        return format(parseISO(val), "MMM d");
                      } catch {
                        return val;
                      }
                    }}
                  />
                  <YAxis
                    width={36}
                    tick={{ fill: "#76726A", fontSize: 11, fontWeight: 500 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#DDD7CB", strokeWidth: 1 }} />
                  {activeTopics.map((topic, i) => (
                    <Area
                      key={topic}
                      type="monotone"
                      dataKey={topic}
                      stroke={CHART_COLORS[i % CHART_COLORS.length].stroke}
                      strokeWidth={2.2}
                      fill={`url(#gradient-${i})`}
                      dot={false}
                      activeDot={{
                        r: 4,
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
          <div className="border-t-2 border-[#141413] pt-3 mb-5">
            <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
              Breakout &amp; Emerging Signals
            </h2>
            <p className="text-xs sm:text-sm text-[#6B675F] mt-0.5">
              Newly appearing entities (14d) or sharp week-over-week acceleration
            </p>
          </div>

          {emergingSignals.length === 0 ? (
            <div className="bg-white border border-[#DDD7CB] p-8 text-center text-[#76726A] text-sm font-medium">
              No newly introduced or spiking signals in the selected window.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {emergingSignals.map((sig) => (
                <button
                  key={sig.topic}
                  type="button"
                  onClick={() => toggleTopic(sig.topic)}
                  className="text-left bg-white border border-[#DDD7CB] p-5 hover:border-[#141413] transition-colors"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span
                      className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] ${
                        sig.kind === "new"
                          ? "bg-[#F7F2EC] text-[#6B4423] border border-[#E4D8CA]"
                          : "bg-[#EDF4F0] text-[#1F4D3A] border border-[#CFE0D6]"
                      }`}
                    >
                      {sig.kind === "new" ? "NEW" : "SURGING"}
                    </span>
                    <span className="font-mono text-[11px] text-[#76726A]">{sig.latestDate}</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#141413] tracking-tight mb-1">
                    {sig.topic}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C5850]">
                    <span className="font-bold text-[#141413]">{sig.mentions}</span> mentions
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
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-t-2 border-[#141413] pt-3 mb-5">
            <div>
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#141413]">
                Tracked Topics Directory ({hotTopics.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#6B675F] mt-0.5">
                Canonical entity mention ledger
              </p>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter topics..."
              className="w-full sm:w-64 border border-[#DDD7CB] bg-white px-3.5 py-2 text-sm text-[#141413] placeholder:text-[#8A857C] focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div className="bg-white border border-[#DDD7CB] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#DDD7CB] font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.08em] text-[#5C5850] bg-[#FBF9F5]">
                  <th className="py-3 px-3.5 sm:px-5 font-bold">Topic</th>
                  <th className="py-3 px-2.5 sm:px-4 font-bold">Window</th>
                  <th className="hidden sm:table-cell py-3 px-4 font-bold">All-Time</th>
                  <th className="py-3 px-2.5 sm:px-4 font-bold">Momentum</th>
                  <th className="hidden md:table-cell py-3 px-4 font-bold">Last Seen</th>
                  <th className="py-3 px-3.5 sm:px-5 font-bold text-right">Chart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {filteredTableTopics.map((t) => {
                  const inChart = activeTopics.includes(t.topic);
                  return (
                    <tr key={t.topic} className="hover:bg-[#FBF9F5]">
                      <td className="py-2.5 sm:py-3 px-3.5 sm:px-5 font-semibold text-[#141413]">
                        {t.topic}
                      </td>
                      <td className="py-2.5 sm:py-3 px-2.5 sm:px-4 tabular-nums font-bold text-[#141413]">
                        {t.currentWindowMentions}
                      </td>
                      <td className="hidden sm:table-cell py-3 px-4 tabular-nums text-[#6B675F]">
                        {t.totalMentions}
                      </td>
                      <td className="py-2.5 sm:py-3 px-2.5 sm:px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold ${
                            t.trend === "rising"
                              ? "bg-[#EDF4F0] text-[#1F4D3A]"
                              : t.trend === "declining"
                              ? "bg-[#F9EFEF] text-[#8B1E24]"
                              : "bg-[#F1EDE4] text-[#5C5850]"
                          }`}
                        >
                          {t.trend === "rising"
                            ? "↑ Rising"
                            : t.trend === "declining"
                            ? "↓ Declining"
                            : "→ Stable"}
                        </span>
                      </td>
                      <td className="hidden md:table-cell py-3 px-4 font-mono text-xs text-[#6B675F] tabular-nums">
                        {t.latestDate}
                      </td>
                      <td className="py-2.5 sm:py-3 px-3.5 sm:px-5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleTopic(t.topic)}
                          className={`font-mono text-[10px] sm:text-[11px] font-bold px-2.5 py-1 transition-colors ${
                            inChart
                              ? "bg-[#141413] text-white"
                              : "bg-[#F1EDE4] text-[#4A4843] hover:bg-[#8B1E24] hover:text-white"
                          }`}
                        >
                          {inChart ? "Plotted" : "Plot"}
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
