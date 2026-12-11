//app/(public)/admission/track/page.tsx
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { TrackApplicationClient } from "./_components/TrackApplicationClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Track Application",
  description:
    "Check the real-time status of your child's admission application at The Benedictine Academy, Benin City using your registration number or email address.",
  path: "/admission/track",
  noIndex: true,
});

export default function TrackApplicationPage() {
  return <TrackApplicationClient />;
}