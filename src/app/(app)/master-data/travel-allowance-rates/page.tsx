import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import {
  SAMPLE_LOCATION_ID,
  SAMPLE_TAR_ID,
  SAMPLE_VEHICLE_ID,
} from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/master-data/travel-allowance-rates-create/travel-allowance-rates-create.schema";
import { MOCK_REQUEST as PATCH_MOCK } from "@/modules/master-data/travel-allowance-rates-update/travel-allowance-rates-update.schema";

export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Master Data · Uang Jalan"
      card="FE-S4-06"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/master-data/travel-allowance-rates?page=1&limit=20",
          label: "List rates",
        },
        {
          method: "GET",
          path: `/api/v1/master-data/travel-allowance-rates/lookup?origin_location_id=${SAMPLE_LOCATION_ID}&destination_location_id=${SAMPLE_LOCATION_ID}&vehicle_id=${SAMPLE_VEHICLE_ID}`,
          label: "Lookup by (origin, destination, vehicle)",
          notes: "Auto-fill source for Create SPK (AC-03.01).",
        },
        {
          method: "POST",
          path: "/api/v1/master-data/travel-allowance-rates",
          label: "Create",
          body: CREATE_MOCK,
        },
        {
          method: "PATCH",
          path: `/api/v1/master-data/travel-allowance-rates/${SAMPLE_TAR_ID}`,
          label: "Update",
          body: PATCH_MOCK,
        },
        {
          method: "DELETE",
          path: `/api/v1/master-data/travel-allowance-rates/${SAMPLE_TAR_ID}`,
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
        { href: "/master-data/vehicles", label: "Kendaraan" },
        { href: "/master-data/drivers", label: "Sopir" },
      ]}
    />
  );
}
