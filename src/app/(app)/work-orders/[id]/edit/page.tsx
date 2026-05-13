import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { MOCK_REQUEST as UPDATE_MOCK } from "@/modules/work-orders/update/update.schema";

// Edit SPK. Reachable from Ongoing (F1/SA, AC-10.01..03) and Done (F2/SA,
// AC-10.04 / 10.05 / 10.07). Field-level edit scope per role+status lives
// in technical-specs/06-data-model.md §6.5.
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <PlaceholderPage
      title={`Edit SPK · ${id}`}
      card="FE-S2-05 / FE-S3-08 / FE-S3-09 / FE-S3-10"
      endpoints={[
        {
          method: "GET",
          path: `/api/v1/work-orders/${id}`,
          label: "Load current SPK",
          notes: "Pre-fill the form. AC-10.01.",
        },
        {
          method: "PATCH",
          path: `/api/v1/work-orders/${id}`,
          label: "Kirim (partial patch)",
          body: UPDATE_MOCK,
          notes:
            "Server rejects fields outside the caller's role+status edit scope with 403 FORBIDDEN. AC-10.06..15.",
        },
        {
          method: "GET",
          path: "/api/v1/master-data/locations?q=Cia&type=origin,bidirectional",
          label: 'Autocomplete: "Lokasi"',
          notes: "Triggers travel-allowance re-lookup (AC-03.03).",
        },
        {
          method: "GET",
          path: "/api/v1/master-data/customers?q=PB",
          label: 'Autocomplete: "Nama Pelanggan"',
        },
        {
          method: "GET",
          path: "/api/v1/master-data/vehicles?q=9898",
          label: 'Autocomplete: "Nopol Kendaraan"',
        },
      ]}
      links={[
        { href: "/work-orders/ongoing", label: "Kembali (Ongoing)" },
        { href: "/work-orders/done", label: "Kembali (Done)" },
        { href: `/work-orders/${id}/detail`, label: "Detail SPK" },
      ]}
    />
  );
}
