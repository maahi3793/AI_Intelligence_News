import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t-2 border-[#141413] mt-14 sm:mt-20 px-4 sm:px-8 py-8 sm:py-10 bg-[#FBF9F5]">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5 text-xs text-[#6B675F]">
        <div className="space-y-1">
          <div className="font-serif font-bold text-base text-[#141413]">
            The AI Journal
          </div>
          <p className="font-mono uppercase tracking-[0.1em] text-[11px]">
            Daily Artificial Intelligence Dispatch &amp; Sector Analysis
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold uppercase tracking-[0.08em]">
          <Link href="/" className="hover:text-[#141413] transition-colors">
            Front Page
          </Link>
          <Link href="/trends" className="hover:text-[#141413] transition-colors">
            Market Trends
          </Link>
          <Link href="/archive" className="hover:text-[#141413] transition-colors">
            Archive
          </Link>
          <span className="font-mono text-[#8A857C]">
            &copy; {new Date().getFullYear()}
          </span>
        </div>
      </div>
    </footer>
  );
}
