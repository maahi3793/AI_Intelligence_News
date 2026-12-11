"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

  const isToday = pathname === "/" || pathname.startsWith("/newsletter");
  const isTrends = pathname.startsWith("/trends");
  const isArchive = pathname.startsWith("/archive");

  const navItems = [
    { href: "/", label: "Front Page", shortLabel: "Front Page", active: isToday },
    { href: "/trends", label: "Market Trends", shortLabel: "Trends", active: isTrends },
    { href: "/archive", label: "Archive", shortLabel: "Archive", active: isArchive },
  ];

  return (
    <header className="bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#DDD7CB] sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        {/* Top Masthead Row */}
        <div className="h-14 sm:h-16 flex justify-between items-center gap-3">
          <Link href="/" className="flex items-center space-x-2.5 sm:space-x-3 group min-w-0">
            <span className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 bg-[#141413] text-[#F7F5F0] flex items-center justify-center font-serif font-bold text-xs sm:text-sm tracking-tight">
              AJ
            </span>
            <span className="font-serif font-bold text-[1.18rem] sm:text-[1.35rem] tracking-tight text-[#141413] group-hover:text-[#8B1E24] transition-colors truncate">
              The AI Journal
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden sm:flex items-center space-x-8 text-[13px] font-semibold uppercase tracking-[0.1em]">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`py-1 transition-colors border-b-2 whitespace-nowrap ${
                  item.active
                    ? "text-[#141413] border-[#8B1E24]"
                    : "text-[#6B675F] border-transparent hover:text-[#141413]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Mobile Edition Tag */}
          <span className="sm:hidden font-mono text-[10px] uppercase tracking-[0.12em] text-[#76726A] shrink-0">
            Daily Dispatch
          </span>
        </div>

        {/* Mobile Two-Tier Newspaper Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden grid grid-cols-3 border-t border-[#E6E0D5] -mx-4 px-2"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.1em] border-b-2 transition-colors ${
                item.active
                  ? "text-[#141413] border-[#8B1E24] bg-white/60"
                  : "text-[#6B675F] border-transparent hover:text-[#141413]"
              }`}
            >
              {item.shortLabel}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
