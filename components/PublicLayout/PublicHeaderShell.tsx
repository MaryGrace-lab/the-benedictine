"use client";

// Thin client island owning only the mobile navigation sheet state
// so app/(public)/layout.tsx and Footer remain Server Components.

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/PublicLayout/Header";
import MobileMenu from "@/components/PublicLayout/MobileMenu";

export function PublicHeaderShell() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const handleChange = () => {
      if (mql.matches) setIsMobileMenuOpen(false);
    };
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  return (
    <>
      <Header
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
}
