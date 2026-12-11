import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The AI Journal | Daily Intelligence & Analysis",
  description:
    "Daily reporting and analytical briefings on artificial intelligence infrastructure, frontier models, policy, and enterprise strategy.",
  keywords: [
    "AI News",
    "Artificial Intelligence",
    "Machine Learning",
    "Tech Briefing",
    "LLM",
    "Enterprise AI",
  ],
  authors: [{ name: "The AI Journal" }],
  openGraph: {
    title: "The AI Journal | Daily Intelligence & Analysis",
    description:
      "Authoritative daily intelligence covering AI models, infrastructure, markets, and policy.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F5F0] text-[#141413] font-sans">
        {children}
      </body>
    </html>
  );
}
