//app/(public)/admission/page.tsx
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { FaqStructuredData } from "@/components/StructuredData";
import { faqs } from "./_data/faq";
import {
  AdmissionHero,
  AdmissionProcess,
  AdmissionRequirements,
  FeesInfo,
  FAQ,
  ContactAdmission,
} from "./_components";

export const metadata: Metadata = buildPageMetadata({
  title: "Admissions",
  description:
    "Apply for admission to The Benedictine Academy, Benin City. Pre-Nursery, Nursery, Primary, and Secondary school admissions for the 2026/2027 academic session.",
  path: "/admission",
});

export default function AdmissionPage() {
  return (
    <div>
      <FaqStructuredData items={faqs} id="admission-faq-structured-data" />
      <AdmissionHero />
      <AdmissionProcess />
      <AdmissionRequirements />
      <FeesInfo />
      <FAQ />
      <ContactAdmission />
    </div>
  );
}