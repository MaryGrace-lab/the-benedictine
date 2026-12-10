import React from 'react';
import { MapPin, Phone, Mail } from 'lucide-react';
import { contactInfo } from '../_data/contactInfo';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  mapPin: MapPin,
  phone: Phone,
  mail: Mail,
};

export default function ContactInfoCard() {
  return (
    <div>
      <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-6 md:mb-10">
        Get in Touch
      </h2>
      <div className="space-y-6 md:space-y-10">
        {contactInfo.map((item) => {
          const IconComponent = ICON_MAP[item.iconKey];
          return (
            <div key={item.label} className="flex items-start gap-4 md:gap-6 group">
              <div
                className="shrink-0 p-3 md:p-4 rounded-xl md:rounded-2xl bg-card text-primary shadow-sm border border-border group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300"
                aria-hidden="true"
              >
                {IconComponent && <IconComponent className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-foreground mb-1">
                  {item.label}
                </p>
                <p className="text-foreground font-heading font-medium text-base md:text-lg leading-relaxed">
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}