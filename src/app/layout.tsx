import type { Metadata } from "next";
import { Instrument_Serif, Inter, Space_Grotesk } from "next/font/google";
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
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getBaseUrl(),
  title: {
    default: "True Grade Level — Find Your Real Level in 3 Minutes",
    template: "%s | True Grade Level",
  },
  description:
    "You are not a flat grade level. Map your True Grade Level across Math, Systems & CS, Verbal, and Science in 3 minutes and challenge friends to overlay their shape.",
  openGraph: {
    title: "True Grade Level — Find Your Real Level in 3 Minutes",
    description:
      "Most people are college-level in one skill and middle-school in another. Take the 3-minute check to find your True Grade Level and challenge friends.",
    type: "website",
    images: [
      {
        url: "/api/og",
        width: 1200,
        height: 630,
        alt: "True Grade Level Skill DNA Radar",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "True Grade Level — Find Your Real Level in 3 Minutes",
    description:
      "Find your True Grade Level across 4 domains in 3 minutes and overlay your shape with friends.",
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
      </body>
    </html>
  );
}
