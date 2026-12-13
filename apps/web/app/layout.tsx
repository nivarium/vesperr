import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VESPER — Customer communication",
  description: "Live chat, AI and automation in one platform."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
