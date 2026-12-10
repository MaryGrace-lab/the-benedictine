// Root Layout — Server Component
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import PageTransition from "@/components/PageTransition";
import StructuredData from "@/components/StructuredData";
import { Toaster as HotToaster } from "react-hot-toast";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/portals/ThemeProvider";
import { ServiceWorkerCleanup } from "@/components/portals/ServiceWorkerCleanup";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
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
    title: "Benedictine",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "The Benedictine Academy — Student Result Portal",
    description:
      "Check your academic results online. The Benedictine Academy, Catholic Education Centre, Benin City.",
    url: "https://thebenedictineacademyportal.com",
    siteName: "The Benedictine Academy",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Benedictine Academy — Catholic Education Centre",
    description:
      "Official student result management portal for The Benedictine Academy, Benin City.",
  },
};

export const viewport: Viewport = {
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
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider>
          <StructuredData />
          <ServiceWorkerCleanup />
          <SonnerToaster richColors position="top-center" />
          <HotToaster position="top-center" />
          <PageTransition>{children}</PageTransition>
        </ThemeProvider>
      </body>
    </html>
  );
}
