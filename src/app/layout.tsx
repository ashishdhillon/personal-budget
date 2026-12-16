import "./globals.css";

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { ROOT_LAYOUT_COPY } from "@/app/layout.copy";
import { Providers } from "@/app/providers";
import { NumberInputScrollGuard } from "@/components/app-shell";
import { Toaster } from "@/components/ui/sonner";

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

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: Readonly<RootLayoutProps>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NumberInputScrollGuard />
        <Providers>{children}</Providers>
        <Toaster
          mobileOffset={{ bottom: "var(--toast-offset-bottom)" }}
          offset={{ bottom: "var(--toast-offset-bottom)" }}
        />
      </body>
    </html>
  );
}
