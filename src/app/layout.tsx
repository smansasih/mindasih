import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import QueryProvider from "@/providers/QueryProvider";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

import { ThemeProvider } from "@/providers/ThemeProvider";

export const metadata: Metadata = {
  title: "MINDASIH - Mindset Development SMANSASIH",
  description: "Platform Digital Pemetaan dan Pengembangan Pola Pikir SMAN 1 Sumberasih",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/logo-mindasih.png", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      { url: "/apple-touch-icon.png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased print:h-auto`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col transition-colors duration-300 print:h-auto print:block">
        <ThemeProvider>
          <QueryProvider>
            <ServiceWorkerRegister />
            {children}
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}