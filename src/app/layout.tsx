import type { Metadata } from "next";
import { headers } from "next/headers";
import { AuthProvider } from "@/hooks/use-auth";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Terral",
  description: "Logistic Mine Application for PT Bangun Djaya Sentosa",
  icons: {
    icon: "/favicon-192x192.png",
    apple: "/favicon-192x192.png",
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  await headers();

  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
