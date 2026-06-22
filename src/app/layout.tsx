import type { ReactNode } from "react";
import type { Metadata } from "next";
import { APP_CONFIG } from "@/config/app-config";
import { fontVars } from "@/lib/fonts/registry";
import "./globals.css";
import NextTopLoader from "nextjs-toploader";

export const metadata: Metadata = {
  title: APP_CONFIG.meta.title,
  description: APP_CONFIG.meta.description,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={fontVars}>
      <body className="min-h-screen antialiased bg-white text-gray-900">
        <NextTopLoader showSpinner={false} color="#000000" height={3} />
        {children}
      </body>
    </html>
  );
}
