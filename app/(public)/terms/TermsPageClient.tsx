// Server Component — Terms of Service
import React from "react";
import {
  FileCheck,
  AlertCircle,
  Users,
  CreditCard,
  ShieldCheck,
  BookOpen,
  MessageSquare,
  Scale,
  Globe,
} from "lucide-react";
import { termsSections, privacyMetadata } from "./_data/termsSections";
import { SCHOOL_INFO } from "@/lib/school-info";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  bookOpen: BookOpen,
  users: Users,
  creditCard: CreditCard,
  shieldCheck: ShieldCheck,
  scale: Scale,
  alertCircle: AlertCircle,
  messageSquare: MessageSquare,
  globe: Globe,
};

export default function TermsPageClient() {
  return (
    <div className="flex-1 bg-background">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-hero py-16 text-hero-foreground md:py-24">
        <div className="content-container relative z-10">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-brand-gold/30 bg-white/5 text-brand-gold">
              <FileCheck className="size-7" aria-hidden="true" />
            </div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-brand-gold">
              Institutional Policies
            </p>
            <h1 className="font-display mb-4 text-4xl font-bold md:text-6xl">
              Terms of Service
            </h1>
            <p className="text-base text-hero-foreground/80 md:text-lg">
              Please read these terms carefully before using our website and
              academic portal services.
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
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6">
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 size-5 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="mb-1.5 text-base font-bold text-destructive">
                    Important Notice
                  </h2>
                  <p className="text-sm leading-relaxed text-foreground/85 sm:text-base">
                    These Terms of Service govern your access to{" "}
                    {SCHOOL_INFO.name}&apos;s website, online admissions, and
                    academic portals. By using our services, you agree to be
                    bound by these terms.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              {termsSections.map((section) => {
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
                Termination of Service
              </h2>
              <p className="mb-3 text-sm text-muted-foreground sm:text-base">
                We reserve the right to suspend or terminate access to our
                website and portals for reasons including:
              </p>
              <ul className="ml-5 list-disc space-y-1.5 text-sm text-muted-foreground sm:text-base">
                <li>Breach of these Terms of Service</li>
                <li>Non-payment of school fees (for enrolled students)</li>
                <li>Conduct that violates school policies or Nigerian law</li>
                <li>Any activity that disrupts or harms our school community</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-6">
              <h2 className="font-display mb-3 text-2xl font-bold text-foreground">
                Contact Information
              </h2>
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
          </div>
        </div>
      </section>
    </div>
  );
}
