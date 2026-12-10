// components/StructuredData.tsx — Server Component
import { SCHOOL_INFO } from "@/lib/school-info";

export default function StructuredData() {
  const schoolData = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: SCHOOL_INFO.name,
    alternateName: "Benedictine Academy",
    description:
      "The Benedictine Academy is a Catholic education centre in Benin City, Edo State. We offer Nursery, Primary, and Secondary programs with a focus on academic excellence, moral values, and spiritual development.",
    url: SCHOOL_INFO.siteUrl,
    logo: `${SCHOOL_INFO.siteUrl}/logo.png`,
    telephone: SCHOOL_INFO.phone.display,
    email: SCHOOL_INFO.email.display,
    address: {
      "@type": "PostalAddress",
      streetAddress: SCHOOL_INFO.address.street,
      addressLocality: SCHOOL_INFO.address.city,
      addressRegion: SCHOOL_INFO.address.state,
      addressCountry: SCHOOL_INFO.address.countryCode,
    },
    parentOrganization: {
      "@type": "Organization",
      name: SCHOOL_INFO.tagline,
    },
  };

  return (
    <script
      id="structured-data"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schoolData) }}
    />
  );
}
