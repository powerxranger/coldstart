import type { Metadata } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Manrope,
} from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Coldstart — cold emails, without the cold start",
    template: "%s · Coldstart",
  },
  description:
    "Coldstart reads your CV, ranks Indian startup founders with reasons you can audit, and drafts a grounded cold email. Test-only sending, built in public.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  openGraph: {
    title: "Coldstart — cold emails, without the cold start",
    description:
      "Find the Indian founders worth your next 15 minutes. One grounded connection sentence, a human email, and a hard test-send guard.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Coldstart — cold emails, without the cold start",
    description:
      "A founder-outreach workspace for Indian startups. Built for the Proofr assignment.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${manrope.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-paper text-ink">
        {children}
        <Toaster
          position="bottom-right"
          richColors
          toastOptions={{
            style: {
              fontFamily: "var(--font-manrope)",
              borderRadius: "14px",
            },
          }}
        />
      </body>
    </html>
  );
}
