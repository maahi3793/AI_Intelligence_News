"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

  const isToday = pathname === "/" || pathname.startsWith("/newsletter");
  const isTrends = pathname.startsWith("/trends");
  const isArchive = pathname.startsWith("/archive");

  return (
    <header className="bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#DDD7CB] sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex justify-between items-center">
        <Link href="/" className="flex items-center space-x-3 group">
          <span className="w-8 h-8 bg-[#141413] text-[#F7F5F0] flex items-center justify-center font-serif font-bold text-sm tracking-tight">
            AJ
          </span>
          <span className="font-serif font-bold text-[1.35rem] tracking-tight text-[#141413] group-hover:text-[#8B1E24] transition-colors">
            The AI Journal
          </span>
        </Link>

        <nav className="flex items-center space-x-6 sm:space-x-8 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.1em]">
          <Link
            href="/"
            className={`py-1 transition-colors border-b-2 ${
              isToday
                ? "text-[#141413] border-[#8B1E24]"
                : "text-[#6B675F] border-transparent hover:text-[#141413]"
            }`}
          >
            Front Page
          </Link>
          <Link
            href="/trends"
            className={`py-1 transition-colors border-b-2 ${
              isTrends
                ? "text-[#141413] border-[#8B1E24]"
                : "text-[#6B675F] border-transparent hover:text-[#141413]"
            }`}
          >
            Market Trends
          </Link>
          <Link
            href="/archive"
            className={`py-1 transition-colors border-b-2 ${
              isArchive
                ? "text-[#141413] border-[#8B1E24]"
                : "text-[#6B675F] border-transparent hover:text-[#141413]"
            }`}
          >
            Archive
          </Link>
        </nav>
      </div>
    </header>
  );
}
