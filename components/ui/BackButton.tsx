"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * BackButton - A reusable navigation button component.
 * 
 * Must be a client component because it uses the useRouter hook
 * for client-side navigation without full page reloads.
 * 
 * @param href  - The destination path (e.g., "/admin-portal/dashboard")
 * @param label - The text to display on the button
 */
export default function BackButton({ href, label }: { href: string; label: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.push(href)}
      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 py-3 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}