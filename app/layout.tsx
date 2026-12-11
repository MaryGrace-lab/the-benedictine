// Root Layout — Server Component
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/portals/ThemeProvider";
import { ServiceWorkerCleanup } from "@/components/portals/ServiceWorkerCleanup";
import { SCHOOL_INFO } from "@/lib/school-info";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-jakarta",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  metadataBase: new URL(SCHOOL_INFO.siteUrl),
  title: {
    default: "The Benedictine Academy — Catholic Education Centre",
    template: "%s | The Benedictine Academy",
  },
  description:
    "The Benedictine Academy — Catholic Education Centre in Benin City, Edo State. Pre-Nursery, Nursery, Primary, and Secondary admissions, academics, and online result portal.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  keywords: [
    "The Benedictine Academy",
    "Benedictine Academy",
    "TBA Benin City",
    "Benin City",
    "Edo State",
    "Nigeria",
    "Catholic school",
    "Catholic education centre",
    "school results",
    "result checker",
    "student portal",
    "academic results",
    "report cards",
    "Learning in Wisdom",
  ],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "TBA",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "The Benedictine Academy — Catholic Education Centre",
    description:
      "Excellence in Catholic education, moral leadership, and online academic portal for The Benedictine Academy, Benin City.",
    url: "/",
    siteName: SCHOOL_INFO.name,
    locale: "en_NG",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Benedictine Academy — Catholic Education Centre",
    description:
      "Official website and academic portal for The Benedictine Academy, Benin City.",
    images: ["/twitter-image"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#1A0C04" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider>
          <ServiceWorkerCleanup />
          <SonnerToaster richColors position="top-center" />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
