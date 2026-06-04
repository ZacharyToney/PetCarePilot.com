import type { Metadata } from "next";
import { Fraunces, Hanken_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Pixels } from "@/components/pixels";
import { FirstTouch } from "@/components/first-touch";
import "./globals.css";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const sans = Hanken_Grotesk({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://petcarepilot.com"),
  title: "PetCarePilot — Your pet's care copilot",
  description:
    "An AI pet-health companion that actually knows your pet. Instant 'is my pet okay?' triage, a memory that grows with every visit, and a fast nudge to the vet when it matters.",
  openGraph: {
    title: "PetCarePilot — an AI that actually knows your pet",
    description:
      "Instant 'is my pet okay?' triage, personalized to your pet's history. First check free.",
    url: "https://petcarepilot.com",
    siteName: "PetCarePilot",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PetCarePilot — an AI that actually knows your pet",
    description:
      "Instant 'is my pet okay?' triage, personalized to your pet's history. First check free.",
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
      className={`${display.variable} ${sans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Analytics />
        <SpeedInsights />
        <Pixels />
        <FirstTouch />
        {process.env.NEXT_PUBLIC_GA_ID && (
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        )}
      </body>
    </html>
  );
}
