import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VESPER — Canlı sohbet, yapay zekâ ve otomasyon",
  description: "Web sitenizin müşteri iletişimini tek platformdan yönetin."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
