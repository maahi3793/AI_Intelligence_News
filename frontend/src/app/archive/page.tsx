import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArchiveClient from "@/components/ArchiveClient";
import { getArchiveEditions } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Archive() {
  const editions = await getArchiveEditions();

  return (
    <main className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#141413]">
      <Navbar />
      <ArchiveClient editions={editions} />
      <Footer />
    </main>
  );
}
