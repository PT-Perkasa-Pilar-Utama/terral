import type { Metadata } from "next";
import { headers } from "next/headers";
import NextTopLoader from "nextjs-toploader";
import { AuthProvider } from "@/hooks/use-auth";
import { ToastProvider } from "@/components/toast";
import "./globals.css";
import { NotificationProvider } from "@/contexts/notification-context";

export const metadata: Metadata = {
  title: "BDS",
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
        <NextTopLoader showSpinner={false} />
        <AuthProvider>
          <NotificationProvider>
            <ToastProvider>{children}</ToastProvider>
          </NotificationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
