import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import {
  SAMPLE_LOCATION_ID,
  SAMPLE_ADDITIONAL_VOUCHER_ID,
  SAMPLE_VEHICLE_ID,
} from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as ADD_ALLOWANCE_MOCK } from "@/modules/work-orders/additional-travel-allowance/additional-travel-allowance.schema";

// Penambahan Uang Jalan. Super Admin only. Reachable from the Ongoing action
// menu when the primary voucher is `redeemed` (AC-05.01..07). Issues a fresh
// additional voucher with an independent QR (AC-12.04) — printable from the
// related /print/additional-vouchers route.
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <PlaceholderPage
      title={`Penambahan Uang Jalan · ${id}`}
      card="FE-S3-02 / FE-S3-03 / FE-S3-04"
      endpoints={[
        {
          method: "GET",
          path: `/api/v1/work-orders/${id}`,
          label: "Load SPK for read-only form",
          notes: "Pre-fill every field except the new amount (AC-05.02).",
        },
        {
          method: "POST",
          path: `/api/v1/work-orders/${id}/additional-travel-allowance`,
          label: "Kirim (add UJ Tambahan)",
          body: ADD_ALLOWANCE_MOCK,
          notes:
            'Requires the primary voucher to be "redeemed". Returns a new active additional voucher (AC-05.03..05).',
        },
        {
          method: "GET",
          path: `/api/v1/master-data/travel-allowance-rates/lookup?origin_location_id=${SAMPLE_LOCATION_ID}&destination_location_id=${SAMPLE_LOCATION_ID}&vehicle_id=${SAMPLE_VEHICLE_ID}`,
          label: "Uang Jalan reference lookup",
          notes: "Helpful when the Super Admin wants the canonical rate as a starting point.",
        },
      ]}
      links={[
        { href: "/work-orders/ongoing", label: "Kembali (Ongoing)" },
        {
          href: `/print/additional-vouchers/${SAMPLE_ADDITIONAL_VOUCHER_ID}`,
          label: "Print Voucher UJ Tambahan",
          notes: "AC-05.06 / AC-12.02. Appears in row action after success.",
        },
        { href: `/work-orders/${id}/detail`, label: "Detail SPK (verify totals)" },
      ]}
    />
  );
}
