// lib/school-info.ts
// Single source of truth for The Benedictine Academy contact details,
// hours, and institutional metadata shared across Public pages, StructuredData, and Portals.

export const SCHOOL_INFO = {
  name: "The Benedictine Academy",
  shortName: "TBA",
  tagline: "Catholic Education Centre",
  motto: "Learning in Wisdom",
  subMotto: "Excellence & Character",
  siteUrl: "https://thebenedictineacademyportal.com",
  address: {
    street: "37, Old Mechanic Road, Off Siluko Road",
    city: "Benin City",
    state: "Edo State",
    country: "Nigeria",
    countryCode: "NG",
    full: "37, Old Mechanic Road, Off Siluko Road, Benin City, Edo State, Nigeria.",
  },
  phone: {
    display: "+234 705 944 3788",
    href: "tel:+2347059443788",
    whatsappNumber: "2347059443788",
    whatsappUrl:
      "https://wa.me/2347059443788?text=Hello%20The%20Benedictine%20Academy%2C%20I%20would%20like%20to%20make%20an%20enquiry.",
  },
  email: {
    display: "thebenedictineacademy@gmail.com",
    href: "mailto:thebenedictineacademy@gmail.com",
  },
  hours: [
    { days: "Monday — Thursday", time: "7:30 AM – 4:00 PM", shortDays: "Mon — Thu", shortTime: "07:30 – 16:00" },
    { days: "Friday", time: "7:30 AM – 2:00 PM", shortDays: "Friday", shortTime: "07:30 – 14:00" },
    { days: "Saturday & Sunday", time: "Closed", shortDays: "Weekend", shortTime: "Closed", closed: true },
  ] as const,
  admissionsCycle: "2026/2027",
} as const;
