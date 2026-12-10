// Root Layout — Server Component
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import StructuredData from "@/components/StructuredData";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/portals/ThemeProvider";
import { ServiceWorkerCleanup } from "@/components/portals/ServiceWorkerCleanup";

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
  title: {
    default: "The Benedictine Academy — Catholic Education Centre",
    template: "%s | The Benedictine Academy",
  },
  description:
    "The Benedictine Academy — Catholic Education Centre in Benin City, Edo State. Check exam results online, report cards, and portal management.",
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
    icon: "/favicon.ico",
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
    url: "https://thebenedictineacademyportal.com",
    siteName: "The Benedictine Academy",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Benedictine Academy — Catholic Education Centre",
    description:
      "Official website and academic portal for The Benedictine Academy, Benin City.",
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
          <StructuredData />
          <ServiceWorkerCleanup />
          <SonnerToaster richColors position="top-center" />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
