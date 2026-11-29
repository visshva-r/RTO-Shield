import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RTO Shield | Think Loop",
  description:
    "Pre-ship COD RTO risk scoring and WhatsApp recovery for Indian D2C sellers.",
  openGraph: {
    title: "RTO Shield — pre-ship COD recovery for WhatsApp D2C",
    description:
      "Hybrid AI risk score, ₹ at risk, WhatsApp interventions, and reply classification before dispatch.",
    url: "https://rto-shield-visshva.vercel.app",
    siteName: "RTO Shield",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
