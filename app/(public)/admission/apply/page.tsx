//app/(public)/admission/apply/page.tsx
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { ApplicationWizard } from "./_components";

export const metadata: Metadata = buildPageMetadata({
  title: "Apply for Admission",
  description:
    "Complete your online admission application to The Benedictine Academy, Benin City for the 2026/2027 academic session. No application fee required.",
  path: "/admission/apply",
});

export default function ApplyPage() {
  return <ApplicationWizard />;
}