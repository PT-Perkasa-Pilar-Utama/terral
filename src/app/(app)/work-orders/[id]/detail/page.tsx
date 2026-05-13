import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_VOUCHER_ID, SAMPLE_ADDITIONAL_VOUCHER_ID } from "@/components/app-shell/sample-ids";

// Detail SPK. AC-11.01..06 — accordion of three sections, voucher status
// pills (AC-11.04 / 11.05), and a "Riwayat Pencairan" link that opens an
// in-page modal (so no separate route in Sprint 0).
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <PlaceholderPage
      title={`Detail SPK · ${id}`}
      card="FE-S3-05 / FE-S3-06 / FE-S3-07"
      endpoints={[
        {
          method: "GET",
          path: `/api/v1/work-orders/${id}`,
          label: "Detail SPK",
          notes: "AC-11.01..03. Embeds voucher + redemption history per BE-S3-05.",
        },
      ]}
      links={[
        { href: "/work-orders/ongoing", label: "Kembali" },
        {
          href: `/work-orders/${id}/edit`,
          label: "Edit SPK",
          notes: "Reachable when row's status + role allows (AC-10.01..05)",
        },
        {
          href: `/print/vouchers/${SAMPLE_VOUCHER_ID}`,
          label: "Voucher UJ",
          notes: 'Status pill "Terbayar" / "Belum Terbayar" (AC-11.04)',
        },
        {
          href: `/print/additional-vouchers/${SAMPLE_ADDITIONAL_VOUCHER_ID}`,
          label: "Voucher UJ Tambahan",
          notes: "Visible when additional voucher exists (AC-11.05)",
        },
      ]}
    />
  );
}
