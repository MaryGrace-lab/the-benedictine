import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Info, HelpCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SCHOOL_INFO } from "@/lib/school-info";

export default function FeesInfo() {
  const feeCards = [
    {
      title: "Tuition Fee",
      description:
        "Termly tuition varies by class level (Nursery, Primary, and Secondary) and covers core academic instruction.",
      amount: "Varies by Class Level",
      icon: Info,
    },
    {
      title: "Uniforms & Co-Curriculars",
      description:
        "School uniforms, textbooks, laboratory practicals, and enrichment activities are itemized per class.",
      amount: "Provided Upon Inquiry",
      icon: HelpCircle,
    },
  ];

  return (
    <section className="bg-background py-16 md:py-20">
      <div className="content-container">
        <div className="mx-auto max-w-2xl text-center">
          <Badge className="mb-4 bg-primary/10 text-primary">
            {SCHOOL_INFO.admissionsCycle} Session
          </Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            School Fees
          </h2>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            Our complete termly fee schedule is shared directly by the
            admissions office to ensure accurate figures for your child&apos;s
            class level.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-2">
          {feeCards.map((item) => (
            <Card
              key={item.title}
              className="h-full border-border shadow-card transition-all hover:border-brand-gold/50 hover:shadow-premium"
            >
              <CardContent className="p-7 text-center">
                <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <item.icon className="size-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-2xl font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <p className="mt-5 text-base font-bold text-primary">
                  {item.amount}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full border-primary/40 px-6 text-primary hover:bg-primary hover:text-primary-foreground"
          >
            <Link href="#contact">
              Request Complete Fee Schedule
              <ArrowRight className="ml-1.5 size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
