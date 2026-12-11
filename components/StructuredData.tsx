// components/StructuredData.tsx — Server Component
import { SCHOOL_INFO } from "@/lib/school-info";

export default function StructuredData() {
  const siteUrl = SCHOOL_INFO.siteUrl;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "School",
        "@id": `${siteUrl}/#school`,
        name: SCHOOL_INFO.name,
        alternateName: ["Benedictine Academy", SCHOOL_INFO.shortName],
        slogan: SCHOOL_INFO.motto,
        description:
          "The Benedictine Academy is a Catholic education centre in Benin City, Edo State, Nigeria. We offer Pre-Nursery, Nursery, Primary, and Secondary education focused on academic excellence, moral values, and spiritual development.",
        url: siteUrl,
        logo: `${siteUrl}/logo.png`,
        image: `${siteUrl}/1.jpg`,
        foundingDate: "2017",
        telephone: SCHOOL_INFO.phone.display,
        email: SCHOOL_INFO.email.display,
        address: {
          "@type": "PostalAddress",
          streetAddress: SCHOOL_INFO.address.street,
          addressLocality: SCHOOL_INFO.address.city,
          addressRegion: SCHOOL_INFO.address.state,
          addressCountry: SCHOOL_INFO.address.countryCode,
        },
        areaServed: {
          "@type": "AdministrativeArea",
          name: `${SCHOOL_INFO.address.city}, ${SCHOOL_INFO.address.state}`,
        },
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday"],
            opens: "07:30",
            closes: "16:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Friday"],
            opens: "07:30",
            closes: "14:00",
          },
        ],
        parentOrganization: {
          "@type": "Organization",
          name: SCHOOL_INFO.tagline,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: SCHOOL_INFO.name,
        description: `${SCHOOL_INFO.name} — ${SCHOOL_INFO.tagline} in ${SCHOOL_INFO.address.city}, ${SCHOOL_INFO.address.state}.`,
        inLanguage: "en-NG",
        publisher: {
          "@id": `${siteUrl}/#school`,
        },
      },
    ],
  };

  return (
    <script
      id="structured-data"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}

export function FaqStructuredData({
  items,
  id = "faq-structured-data",
}: {
  items: ReadonlyArray<{ question: string; answer: string }>;
  id?: string;
}) {
  const faqData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData) }}
    />
  );
}
