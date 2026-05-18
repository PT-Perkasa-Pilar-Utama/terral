import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import {
  SAMPLE_LOCATION_ID,
  SAMPLE_WORK_ORDER_ID,
  SAMPLE_VOUCHER_ID,
} from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/work-orders/create/create.schema";
import { CreateWorkOrderView } from "@/features/work-orders/create-work-order.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

// Buat SPK (+). Fieldman 1 only per AC-01.01. The form drives:
//   - five master-data autocompletes (customers, materials, locations,
//     vehicles, drivers) per AC-02.01–02.10
//   - travel-allowance auto-fill on (origin, destination) change per AC-03.01
//   - "Kirim" → POST /work-orders per AC-01.07
//   - "Cetak" → opens print routes for the SPK + the primary voucher per
//     AC-04.01 / 04.02 / 04.03.
export default function Page(): React.JSX.Element {
  return (
    <>
      <ErrorBoundary>
        <CreateWorkOrderView />
      </ErrorBoundary>
      <PlaceholderPage
        title="Buat SPK (+)"
        card="FE-S1-08 / FE-S1-09 / FE-S1-10 / FE-S1-11 / FE-S1-12"
        endpoints={[
          {
            method: "POST",
            path: "/api/v1/work-orders",
            label: "Kirim (Create SPK)",
            body: CREATE_MOCK,
            notes:
              "Fieldman 1 only. AC-01.07; emits primary voucher per AC-03.01 when has_travel_allowance.",
          },
          {
            method: "GET",
            path: `/api/v1/master-data/travel-allowance-rates/lookup?origin_location_id=${SAMPLE_LOCATION_ID}&destination_location_id=${SAMPLE_LOCATION_ID}`,
            label: "Uang Jalan auto-fill",
            notes: "AC-03.01. Triggered when checkbox is ticked and on lokasi change.",
          },
          {
            method: "GET",
            path: "/api/v1/master-data/customers?q=PB",
            label: 'Autocomplete: "Nama Pelanggan"',
            notes: "AC-02.01 / 02.03.",
          },
          {
            method: "GET",
            path: "/api/v1/master-data/locations?q=Cia&type=origin,bidirectional",
            label: 'Autocomplete: "Lokasi Asal" / "Lokasi Tujuan"',
            notes: "AC-02.04 / 02.05.",
          },
          {
            method: "GET",
            path: "/api/v1/master-data/materials?q=SCR",
            label: 'Autocomplete: "Nama Material"',
            notes: "Mandatory when Jenis Order = Trucking & Material (AC-01.18).",
          },
          {
            method: "GET",
            path: "/api/v1/master-data/vehicles?q=9898",
            label: 'Autocomplete: "Nopol Kendaraan"',
            notes: "Filters out vehicles attached to an ongoing SPK (AC-06.03).",
          },
          {
            method: "GET",
            path: "/api/v1/master-data/drivers?q=Yus",
            label: 'Autocomplete: "Nama Sopir"',
            notes: "Same availability rule as vehicles (AC-06.02 / AC-02.06).",
          },
          {
            method: "GET",
            path: `/api/v1/documents/work-orders/${SAMPLE_WORK_ORDER_ID}`,
            label: "Cetak SPK",
            notes: "AC-04.01 / AC-04.04. Two-copy layout.",
          },
          {
            method: "GET",
            path: `/api/v1/documents/vouchers/${SAMPLE_VOUCHER_ID}`,
            label: "Cetak Voucher UJ",
            notes: "AC-04.02 / AC-04.03. Only when has_travel_allowance.",
          },
        ]}
        links={[
          {
            href: "/work-orders/ongoing",
            label: "Kembali ke Ongoing",
            notes: "After Cetak (AC-01.09 / AC-01.11)",
          },
          { href: "/login", label: "Logout" },
          {
            href: `/print/work-orders/${SAMPLE_WORK_ORDER_ID}`,
            label: "Print preview: SPK",
          },
          {
            href: `/print/vouchers/${SAMPLE_VOUCHER_ID}`,
            label: "Print preview: Voucher UJ",
          },
        ]}
      />
    </>
  );
}
