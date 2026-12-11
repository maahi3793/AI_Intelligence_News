"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

  const isToday = pathname === "/" || pathname.startsWith("/newsletter");
  const isTrends = pathname.startsWith("/trends");
  const isArchive = pathname.startsWith("/archive");

  return (
    <nav className="bg-white/95 backdrop-blur-sm border-b border-gray-200 px-6 py-4 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto flex justify-between items-center">
        <Link href="/" className="flex items-center space-x-3 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-rose-500 flex items-center justify-center text-white shadow-md transform transition-transform group-hover:scale-105">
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
                strokeWidth="2.5"
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>
          <span className="font-extrabold text-xl tracking-tight text-gray-900 group-hover:text-indigo-600 transition-colors">
            The AI Journal
          </span>
        </Link>

        <div className="flex items-center space-x-6 sm:space-x-8 text-sm font-semibold">
          <Link
            href="/"
            className={`transition-colors ${
              isToday ? "text-indigo-600" : "text-gray-600 hover:text-indigo-600"
            }`}
          >
            Today
          </Link>
          <Link
            href="/trends"
            className={`transition-colors inline-flex items-center ${
              isTrends ? "text-indigo-600" : "text-gray-600 hover:text-indigo-600"
            }`}
          >
            Trends
            <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-rose-500 inline-block" />
          </Link>
          <Link
            href="/archive"
            className={`transition-colors ${
              isArchive ? "text-indigo-600" : "text-gray-600 hover:text-indigo-600"
            }`}
          >
            Archive
          </Link>
        </div>
      </div>
    </nav>
  );
}
