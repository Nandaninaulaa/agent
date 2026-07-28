import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agent Pipeline — Educational Content Generator",
  description: "Generator Agent + Reviewer Agent pipeline for K-12 educational content.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-surface text-ink">{children}</body>
    </html>
  );
}
