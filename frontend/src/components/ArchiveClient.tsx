"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ALL_AUDIENCES,
  type ArchiveEdition,
  formatPublishDate,
  getAudienceStyle,
} from "@/lib/queries";

const PAGE_SIZE = 24;

function getMonthHeading(isoDate: string): string {
  try {
    const [year, month] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(year, month - 1, 1));
    return dt.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return isoDate.slice(0, 7);
  }
}

export default function ArchiveClient({ editions }: { editions: ArchiveEdition[] }) {
  const [query, setQuery] = useState("");
  const [audienceFilter, setAudienceFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return editions.filter((ed) => {
      if (
        audienceFilter !== "all" &&
        !ed.articles.some((a) => a.audience.toLowerCase() === audienceFilter)
      ) {
        return false;
      }
      if (!q) return true;
      if (ed.publish_date.toLowerCase().includes(q)) return true;
      return ed.articles.some(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.audience.toLowerCase().includes(q) ||
          (a.themes_used ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [editions, query, audienceFilter]);

  const visible = filtered.slice(0, visibleCount);
  const grouped = useMemo(() => {
    const map = new Map<string, ArchiveEdition[]>();
    for (const ed of visible) {
      const month = getMonthHeading(ed.publish_date);
      const list = map.get(month) ?? [];
      list.push(ed);
      map.set(month, list);
    }
    return [...map.entries()];
  }, [visible]);

  const totalArticles = useMemo(
    () => editions.reduce((sum, ed) => sum + ed.articles.length, 0),
    [editions]
  );

  return (
    <div className="flex-grow max-w-4xl mx-auto w-full px-6 py-14">
      <div className="mb-10">
        <div className="flex items-center mb-3">
          <span className="bg-indigo-100 text-indigo-600 rounded-lg p-2 mr-3">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">
            Historical Archives
          </h1>
        </div>
        <p className="text-gray-500 font-medium">
          {editions.length} intelligence editions · {totalArticles} audience briefings indexed
        </p>
      </div>

      {/* Search & Audience Filter */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 mb-10 shadow-sm space-y-4">
        <div className="relative">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search by date (2026-12), headline, or theme..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAudienceFilter("all");
              setVisibleCount(PAGE_SIZE);
            }}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
              audienceFilter === "all"
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All Audiences
          </button>
          {ALL_AUDIENCES.map((aud) => {
            const style = getAudienceStyle(aud);
            const active = audienceFilter === aud;
            return (
              <button
                key={aud}
                type="button"
                onClick={() => {
                  setAudienceFilter(aud);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : `${style.tagClass} hover:opacity-80`
                }`}
              >
                {style.label}
              </button>
            );
          })}
          {(query || audienceFilter !== "all") && (
            <span className="ml-auto text-xs font-semibold text-gray-400">
              {filtered.length} matching editions
            </span>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500 font-medium">
          No historical briefings match your filter.
        </div>
      ) : (
        <div className="space-y-10">
          {grouped.map(([monthLabel, monthEditions]) => (
            <section key={monthLabel}>
              <h2 className="text-xs font-extrabold uppercase tracking-widest text-gray-400 mb-4 px-1">
                {monthLabel} ({monthEditions.length})
              </h2>
              <div className="space-y-3">
                {monthEditions.map((ed) => {
                  const leadHeadline = ed.articles[0]?.title ?? "Intelligence Briefing";
                  return (
                    <div
                      key={ed.id}
                      className="p-5 sm:p-6 rounded-2xl bg-white border border-gray-200 transition-all duration-200 hover:border-indigo-400 hover:shadow-md"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                        <Link
                          href={`/newsletter/${ed.publish_date}`}
                          className="group flex items-start sm:items-center gap-3 min-w-0"
                        >
                          <div className="w-1.5 h-8 bg-gradient-to-b from-indigo-500 to-rose-400 rounded-full shrink-0 mt-1 sm:mt-0" />
                          <div className="min-w-0">
                            <p className="text-gray-900 font-bold text-base sm:text-lg group-hover:text-indigo-600 transition-colors truncate">
                              {leadHeadline}
                            </p>
                            <p className="text-xs font-medium text-gray-400 mt-0.5">
                              {formatPublishDate(ed.publish_date)} · {ed.articles.length}{" "}
                              {ed.articles.length === 1 ? "briefing" : "briefings"}
                            </p>
                          </div>
                        </Link>

                        <Link
                          href={`/newsletter/${ed.publish_date}`}
                          className="shrink-0 self-start sm:self-center text-indigo-600 font-bold bg-indigo-50 px-4 py-1.5 rounded-full text-xs hover:bg-indigo-600 hover:text-white transition-colors"
                        >
                          {ed.publish_date} →
                        </Link>
                      </div>

                      {ed.articles.length > 0 && (
                        <div className="flex flex-wrap gap-2 pl-4">
                          {ed.articles.map((art) => {
                            const style = getAudienceStyle(art.audience);
                            return (
                              <Link
                                key={art.audience}
                                href={`/newsletter/${ed.publish_date}/${art.audience.toLowerCase()}`}
                                title={art.title}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider hover:opacity-80 transition-opacity ${style.tagClass}`}
                              >
                                {style.label}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {visibleCount < filtered.length && (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-full bg-white border border-gray-300 text-sm font-bold text-gray-700 hover:border-indigo-500 hover:text-indigo-600 shadow-sm transition-colors"
              >
                Load more editions ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
