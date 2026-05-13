import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_VEHICLE_ID } from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/master-data/vehicles-create/vehicles-create.schema";
import { MOCK_REQUEST as PATCH_MOCK } from "@/modules/master-data/vehicles-update/vehicles-update.schema";

export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Master Data · Kendaraan"
      card="FE-S4-07"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/master-data/vehicles?q=9898&page=1&limit=20",
          label: "List / autocomplete",
          notes: "Filters out vehicles attached to an Ongoing SPK (AC-06.03).",
        },
        {
          method: "POST",
          path: "/api/v1/master-data/vehicles",
          label: "Create",
          body: CREATE_MOCK,
        },
        {
          method: "PATCH",
          path: `/api/v1/master-data/vehicles/${SAMPLE_VEHICLE_ID}`,
          label: "Update",
          body: PATCH_MOCK,
        },
        {
          method: "DELETE",
          path: `/api/v1/master-data/vehicles/${SAMPLE_VEHICLE_ID}`,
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
        { href: "/master-data/locations", label: "Lokasi" },
        { href: "/master-data/travel-allowance-rates", label: "Uang Jalan" },
        { href: "/master-data/drivers", label: "Sopir" },
      ]}
    />
  );
}
