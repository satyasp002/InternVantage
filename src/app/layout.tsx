import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { MotionProviders } from "@/components/MotionProviders";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "InternVantage — AI-Native PPO Conversion Intelligence",
  description:
    "Campus-verified MBA summer internship conversion intelligence: Role benchmarks, grounded RAG senior copilot, Pre-Day-1 skill diagnostics, and Week-1 alignment charters.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-canvas text-ink font-sans antialiased flex flex-col">
        <MotionProviders>{children}</MotionProviders>
      </body>
    </html>
  );
}
