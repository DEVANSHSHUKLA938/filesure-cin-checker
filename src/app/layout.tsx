import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "FileSure MCA21 Batch Auditor",
  title: "CIN & LLPIN Checker | Indian Corporate Identifier Decoder",
  description:
    "Batch-validate Indian 21-character Corporate Identity Numbers (CIN) and LLPINs with instant MCA21 format diagnostics, state lookup, and entity classification.",
  openGraph: {
    title: "CIN & LLPIN Checker | FileSure MCA21 Batch Auditor",
    description:
      "Deterministic batch validation, segment diagnostics, reversible auto-fix, and safe CSV export for CIN and LLPIN identifiers.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B2B36",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[var(--bg-canvas)] font-sans text-[var(--ink-primary)] antialiased selection:bg-[#0F4C5C]/15 selection:text-[#0F4C5C]">
        {children}
      </body>
    </html>
  );
}