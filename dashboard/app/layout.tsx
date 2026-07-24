import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CacheMind — Control Loop",
  description: "Live cost + latency savings from the CacheMind inference gateway",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
