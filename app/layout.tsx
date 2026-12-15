import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wellcare Physiotherapy Center — Certificates",
  description: "Certificate management and verification for Wellcare Physiotherapy Center",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
