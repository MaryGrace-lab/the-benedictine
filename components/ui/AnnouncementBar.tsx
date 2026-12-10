// components/ui/AnnouncementBar.tsx — Crisp notice banner with WCAG AA contrast in Light & Dark
import Link from "next/link";
import { Bell, ArrowRight } from "lucide-react";

interface AnnouncementBarProps {
  text: string;
  linkText: string;
  linkHref: string;
}

export default function AnnouncementBar({
  text,
  linkText,
  linkHref,
}: AnnouncementBarProps) {
  return (
    <div className="border-b border-black/10 bg-brand-gold px-4 py-2.5 text-brand-gold-foreground">
      <div className="content-container flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <div className="flex items-center gap-2">
          <Bell className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="rounded bg-hero px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-hero-foreground">
            Notice
          </span>
          <p className="text-xs font-semibold leading-snug sm:text-sm">{text}</p>
        </div>
        <Link
          href={linkHref}
          className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline-offset-4 hover:underline"
        >
          {linkText}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
