// app/(public)/layout.tsx — Server Component
// Keeps Footer and page shell server-rendered; only header menu state
// and the lazy ConciergeDock hydrate on the client.

import { PublicHeaderShell } from "@/components/PublicLayout/PublicHeaderShell";
import Footer from "@/components/PublicLayout/Footer";
import { ConciergeDock } from "@/components/PublicLayout/ConciergeDock";
import StructuredData from "@/components/StructuredData";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/15 selection:text-primary">
      <StructuredData />
      <PublicHeaderShell />
      <main id="main-content" className="flex-1 pt-16 md:pt-20">
        {children}
      </main>
      <Footer />
      <ConciergeDock />
    </div>
  );
}
