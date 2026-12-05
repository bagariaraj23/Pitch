import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { ensureDemo } from "@/lib/ensure-demo";

const sans = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "Pitch — gifts people actually want",
  description:
    "Share one link for a farewell, birthday, or trip fund. They list what they want. You select a gift or chip in, without doubling up.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await ensureDemo();
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} antialiased`}>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
