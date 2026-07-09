import type { JSX } from "react";
import type { Metadata } from "next";
import { ClientPage } from "./client";

export const metadata: Metadata = {
  title: "Cetak Surat Jalan | Terral",
  description: "Halaman cetak surat jalan",
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<JSX.Element> {
  const { id } = await params;
  return <ClientPage id={id} />;
}
