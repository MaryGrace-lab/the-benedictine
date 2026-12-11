import Link from "next/link";
import type { Metadata } from "next";
import { Home, BookOpen, GraduationCap, Mail, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page Not Found",
  description:
    "The page you are looking for could not be found on The Benedictine Academy website.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16 text-center">
      <div className="mx-auto max-w-lg space-y-6 rounded-2xl border border-border bg-card p-8 shadow-xs sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="size-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Error 404
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Page Not Found
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            We couldn&apos;t find the page you requested. It may have moved or
            the link might be outdated.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button asChild className="gap-1.5">
            <Link href="/">
              <Home className="size-4" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/admission">
              <GraduationCap className="size-4" aria-hidden="true" />
              Admissions
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/academics">
              <BookOpen className="size-4" aria-hidden="true" />
              Academics
            </Link>
          </Button>
          <Button asChild variant="ghost" className="gap-1.5">
            <Link href="/contact">
              <Mail className="size-4" aria-hidden="true" />
              Contact Us
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
