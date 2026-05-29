import type { Metadata } from "next";
import { Exo_2 } from "next/font/google";
import { headers } from "next/headers";
import { AuthProvider } from "@/hooks/use-auth";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Terral",
  description: "Logistic Mine Application for PT Bangun Djaya Sentosa",
};

const exo2 = Exo_2({
  subsets: ["latin"],
  display: "swap",
});

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  await headers();

  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${exo2.className}`}>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
