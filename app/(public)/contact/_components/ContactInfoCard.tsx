import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { SCHOOL_INFO } from "@/lib/school-info";

export default function ContactInfoCard() {
  const items = [
    {
      label: "Campus Address",
      value: SCHOOL_INFO.address.full,
      href: undefined,
      icon: MapPin,
    },
    {
      label: "Admissions & Office Phone",
      value: SCHOOL_INFO.phone.display,
      href: SCHOOL_INFO.phone.href,
      icon: Phone,
    },
    {
      label: "Official Email",
      value: SCHOOL_INFO.email.display,
      href: SCHOOL_INFO.email.href,
      icon: Mail,
    },
    {
      label: "School Hours",
      value: `${SCHOOL_INFO.hours[0].days}: ${SCHOOL_INFO.hours[0].time} · ${SCHOOL_INFO.hours[1].days}: ${SCHOOL_INFO.hours[1].time}`,
      href: undefined,
      icon: Clock,
    },
  ];

  return (
    <div>
      <h2 className="font-display mb-6 text-3xl font-bold text-foreground md:mb-8">
        Get in Touch
      </h2>
      <div className="space-y-5">
        {items.map((item) => {
          const IconComponent = item.icon;
          return (
            <div
              key={item.label}
              className="group flex items-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/40"
            >
              <div
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                aria-hidden="true"
              >
                <IconComponent className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  {item.label}
                </p>
                {item.href ? (
                  <a
                    href={item.href}
                    className="break-all text-base font-semibold text-foreground transition-colors hover:text-primary"
                  >
                    {item.value}
                  </a>
                ) : (
                  <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
                    {item.value}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
