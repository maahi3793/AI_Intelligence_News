import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TrendsClient from "@/components/TrendsClient";
import { getTrendData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TrendsPage() {
  const rows = await getTrendData();

  return (
    <main className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#141413]">
      <Navbar />
      <TrendsClient rows={rows} />
      <Footer />
    </main>
  );
}
