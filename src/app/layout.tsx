import type { Metadata } from "next";
import { Instrument_Serif, Inter, Space_Grotesk } from "next/font/google";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

function getBaseUrl(): URL {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const raw = process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getBaseUrl(),
  referrer: "strict-origin",
  title: {
    default: "True Grade Level | Three-Minute Skill Check",
    template: "%s | True Grade Level",
  },
  description:
    "Get a first estimate of your grade level in each subject. See your strengths and what to practice next with this free skill check by Outclass.",
  openGraph: {
    title: "True Grade Level | Three-Minute Skill Check",
    description:
      "See where you’re strongest and what to practice next. Get a free skill map in about three minutes.",
    type: "website",
    images: [
      {
        url: "/api/og",
        width: 1200,
        height: 630,
        alt: "True Grade Level by Outclass, a free three-minute skill check",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "True Grade Level | Three-Minute Skill Check",
    description:
      "Take the free three-minute skill check by Outclass and see your strengths by subject.",
    images: ["/api/og"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${inter.variable} ${spaceGrotesk.variable} dark`}
    >
      <body className="min-h-screen antialiased selection:bg-blue-500/30 selection:text-white">
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
