import "./globals.css";

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { NumberInputScrollGuard } from "@/components/app-shell";

import { ROOT_LAYOUT_COPY } from "./layout.copy";
import { Providers } from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: ROOT_LAYOUT_COPY.title,
  description: ROOT_LAYOUT_COPY.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NumberInputScrollGuard />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
