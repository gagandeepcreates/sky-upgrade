import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Sky Upgrade — Personal Life Tracker",
    template: "%s | Sky Upgrade",
  },
  description:
    "Unified personal life operating system connecting Finance, weekly Skill Board, Diet & Fitness, Weekly Reviews, and Monthly Recap PDFs.",
  keywords: [
    "personal life tracker",
    "expense tracker",
    "skill board",
    "diet and fitness tracker",
    "protein tracker",
    "monthly recap pdf",
  ],
  authors: [{ name: "Solipuram Gagandeep" }],
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Sky Upgrade",
    title: "Sky Upgrade — Personal Life Tracker",
    description:
      "Track Finance, weekly Skills, Diet & Fitness, and Monthly Recaps in one unified Gothic noir cockpit.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sky Upgrade — Personal Life Tracker",
    description:
      "Track Finance, weekly Skills, Diet & Fitness, and Monthly Recaps in one unified cockpit.",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400..700;1,400..700&family=Poppins:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
