import type { MetadataRoute } from "next";
import { SCHOOL_INFO } from "@/lib/school-info";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin-portal/",
          "/teacher-portal/",
          "/student-portal/",
          "/api/",
        ],
      },
    ],
    sitemap: `${SCHOOL_INFO.siteUrl}/sitemap.xml`,
  };
}
