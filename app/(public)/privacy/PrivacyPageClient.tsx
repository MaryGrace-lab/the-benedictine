// Server Component — Privacy Policy
import React from "react";
import {
  Shield,
  Lock,
  Eye,
  Database,
  Mail,
  Cookie,
  FileText,
} from "lucide-react";
import { privacySections, privacyMetadata } from "./_data/privacySections";
import { SCHOOL_INFO } from "@/lib/school-info";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  shield: Shield,
  lock: Lock,
  eye: Eye,
  database: Database,
  mail: Mail,
  cookie: Cookie,
};

export default function PrivacyPageClient() {
  return (
    <div className="flex-1 bg-background">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-hero py-16 text-hero-foreground md:py-24">
        <div className="content-container relative z-10">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-brand-gold/30 bg-white/5 text-brand-gold">
              <FileText className="size-7" aria-hidden="true" />
            </div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-brand-gold">
              Governance &amp; Data Protection
            </p>
            <h1 className="font-display mb-4 text-4xl font-bold md:text-6xl">
              Privacy Policy
            </h1>
            <p className="text-base text-hero-foreground/80 md:text-lg">
              Your privacy matters to us. Learn how we collect, use, and protect
              student and family information.
            </p>
            <p className="mt-4 text-xs font-medium uppercase tracking-widest text-hero-foreground/65">
              Last Updated: {privacyMetadata.lastUpdated}
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-14 md:py-20">
        <div className="content-container">
          <div className="mx-auto max-w-4xl space-y-6">
            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-6">
              <p className="leading-relaxed text-foreground/85">
                {SCHOOL_INFO.name} (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or
                &ldquo;us&rdquo;) is committed to protecting your privacy. This
                Privacy Policy explains how we collect, use, disclose, and
                safeguard your information when you visit our website or use our
                academic portals.
              </p>
            </div>

            <div className="space-y-5">
              {privacySections.map((section) => {
                const IconComponent = ICON_MAP[section.iconKey];
                return (
                  <article
                    key={section.title}
                    className="rounded-2xl border border-border bg-card p-6 shadow-card"
                  >
                    <div className="flex items-start gap-4">
                      <div className="shrink-0 rounded-xl bg-primary/10 p-3 text-primary">
                        {IconComponent && (
                          <IconComponent className="size-5" aria-hidden="true" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h2 className="font-display mb-3 text-2xl font-bold text-foreground">
                          {section.title}
                        </h2>
                        <ul className="space-y-2">
                          {section.content.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base"
                            >
                              <span
                                className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-gold"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="rounded-2xl border border-border bg-muted/60 p-6">
              <h2 className="font-display mb-3 text-2xl font-bold text-foreground">
                Children&apos;s Privacy
              </h2>
              <p className="mb-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                We are committed to protecting the privacy of children. Our
                website and academic portals are designed for parents,
                guardians, students, and authorized school personnel. We do not
                knowingly collect personal information from children without
                parental consent.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Parents and guardians have the right to review, update, or
                request deletion of their child&apos;s information by contacting
                the school office below.
              </p>
            </div>

            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-6">
              <h2 className="font-display mb-3 text-2xl font-bold text-foreground">
                Contact Us
              </h2>
              <p className="mb-4 text-sm text-muted-foreground sm:text-base">
                If you have questions about this Privacy Policy or our data
                practices, please reach out:
              </p>
              <div className="space-y-1.5 text-sm text-foreground">
                <p>
                  <strong>Email:</strong>{" "}
                  <a
                    href={SCHOOL_INFO.email.href}
                    className="text-primary hover:underline"
                  >
                    {SCHOOL_INFO.email.display}
                  </a>
                </p>
                <p>
                  <strong>Phone:</strong>{" "}
                  <a
                    href={SCHOOL_INFO.phone.href}
                    className="text-primary hover:underline"
                  >
                    {SCHOOL_INFO.phone.display}
                  </a>
                </p>
                <p>
                  <strong>Address:</strong> {SCHOOL_INFO.address.full}
                </p>
              </div>
            </div>

            <p className="pt-2 text-center text-xs text-muted-foreground">
              We may update this Privacy Policy from time to time. Changes are
              posted on this page with an updated revision date.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
