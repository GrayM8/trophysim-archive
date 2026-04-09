import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrophySim — Championship standard, delivered.",
  description:
    "TrophySim designs, sources, installs, and calibrates professional sim racing systems for enthusiasts and enterprise clients.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
