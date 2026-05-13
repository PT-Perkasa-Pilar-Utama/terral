import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_LOCATION_ID } from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/master-data/locations-create/locations-create.schema";
import { MOCK_REQUEST as PATCH_MOCK } from "@/modules/master-data/locations-update/locations-update.schema";

// Master Data — Lokasi. `type` filter drives "Lokasi Asal" vs "Lokasi
// Tujuan" autocomplete (AC-02.04).
export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Master Data · Lokasi"
      card="FE-S4-05"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/master-data/locations?q=Cia&page=1&limit=20",
          label: "List / autocomplete (all)",
        },
        {
          method: "GET",
          path: "/api/v1/master-data/locations?type=origin,bidirectional",
          label: 'Autocomplete: "Lokasi Asal"',
          notes: "AC-02.04",
        },
        {
          method: "GET",
          path: "/api/v1/master-data/locations?type=destination,bidirectional",
          label: 'Autocomplete: "Lokasi Tujuan"',
          notes: "AC-02.04",
        },
        {
          method: "POST",
          path: "/api/v1/master-data/locations",
          label: "Create",
          body: CREATE_MOCK,
        },
        {
          method: "PATCH",
          path: `/api/v1/master-data/locations/${SAMPLE_LOCATION_ID}`,
          label: "Update",
          body: PATCH_MOCK,
        },
        {
          method: "DELETE",
          path: `/api/v1/master-data/locations/${SAMPLE_LOCATION_ID}`,
          label: "Soft delete",
        },
        { method: "POST", path: "/api/v1/auth/logout", label: "Logout (topbar)" },
      ]}
      links={[
        { href: "/login", label: "Logout" },
        { href: "/work-orders/ongoing", label: "Back to SPK Ongoing" },
        { href: "/master-data/users", label: "User" },
        { href: "/master-data/customers", label: "Pelanggan" },
        { href: "/master-data/materials", label: "Material" },
        { href: "/master-data/travel-allowance-rates", label: "Uang Jalan" },
        { href: "/master-data/vehicles", label: "Kendaraan" },
        { href: "/master-data/drivers", label: "Sopir" },
      ]}
    />
  );
}
