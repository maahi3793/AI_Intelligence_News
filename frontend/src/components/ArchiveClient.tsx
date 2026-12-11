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
    <div className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-14">
      <div className="mb-7 sm:mb-10 border-b-2 border-[#141413] pb-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8B1E24] font-bold mb-2">
          Publication Ledger
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#141413]">
          Historical Archives
        </h1>
        <p className="text-[#5C5850] font-mono text-xs uppercase tracking-[0.08em] mt-2">
          {editions.length} intelligence editions · {totalArticles} audience briefings indexed
        </p>
      </div>

      {/* Search & Audience Filter */}
      <div className="bg-white border border-[#DDD7CB] p-4 sm:p-5 mb-8 sm:mb-10 space-y-3.5">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          placeholder="Search by date (2026-12), headline, or theme..."
          className="w-full border border-[#DDD7CB] bg-[#FBF9F5] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#8A857C] focus:border-[#141413] focus:bg-white focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setAudienceFilter("all");
              setVisibleCount(PAGE_SIZE);
            }}
            className={`px-2.5 sm:px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors ${
              audienceFilter === "all"
                ? "bg-[#141413] text-[#F7F5F0]"
                : "bg-[#F1EDE4] text-[#4A4843] hover:bg-[#E6E0D5]"
            }`}
          >
            All Desks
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
                className={`px-2.5 sm:px-3 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.08em] transition-all ${
                  active ? "bg-[#8B1E24] text-white" : `${style.tagClass} hover:opacity-80`
                }`}
              >
                {style.label}
              </button>
            );
          })}
          {(query || audienceFilter !== "all") && (
            <span className="ml-auto font-mono text-[11px] text-[#76726A]">
              {filtered.length} matching
            </span>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DDD7CB] p-10 text-center text-[#76726A] font-medium">
          No historical briefings match your filter.
        </div>
      ) : (
        <div className="space-y-8 sm:space-y-10">
          {grouped.map(([monthLabel, monthEditions]) => (
            <section key={monthLabel}>
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C5850] mb-3 pb-2 border-b border-[#DDD7CB]">
                {monthLabel} ({monthEditions.length})
              </h2>
              <div className="space-y-3">
                {monthEditions.map((ed) => {
                  const leadHeadline = ed.articles[0]?.title ?? "Intelligence Briefing";
                  return (
                    <div
                      key={ed.id}
                      className="p-4 sm:p-5 bg-white border border-[#DDD7CB] transition-colors hover:border-[#141413]"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3">
                        <Link
                          href={`/newsletter/${ed.publish_date}`}
                          className="group flex items-start gap-3 min-w-0"
                        >
                          <div className="w-1 h-6 bg-[#8B1E24] shrink-0 mt-1" />
                          <div className="min-w-0">
                            <p className="font-serif text-[#141413] font-bold text-base sm:text-lg leading-snug group-hover:text-[#8B1E24] transition-colors line-clamp-2">
                              {leadHeadline}
                            </p>
                            <p className="font-mono text-[11px] text-[#76726A] mt-1">
                              {formatPublishDate(ed.publish_date)} · {ed.articles.length}{" "}
                              {ed.articles.length === 1 ? "briefing" : "briefings"}
                            </p>
                          </div>
                        </Link>

                        <Link
                          href={`/newsletter/${ed.publish_date}`}
                          className="shrink-0 self-start sm:self-center font-mono text-[#8B1E24] font-bold bg-[#FBF9F5] border border-[#DDD7CB] px-3 py-1 text-[11px] hover:bg-[#141413] hover:text-white hover:border-[#141413] transition-colors"
                        >
                          {ed.publish_date} →
                        </Link>
                      </div>

                      {ed.articles.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pl-4">
                          {ed.articles.map((art) => {
                            const style = getAudienceStyle(art.audience);
                            return (
                              <Link
                                key={art.audience}
                                href={`/newsletter/${ed.publish_date}/${art.audience.toLowerCase()}`}
                                title={art.title}
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] hover:opacity-80 transition-opacity ${style.tagClass}`}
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
                className="w-full sm:w-auto px-6 py-2.5 bg-white border border-[#141413] font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#141413] hover:bg-[#141413] hover:text-white transition-colors"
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
