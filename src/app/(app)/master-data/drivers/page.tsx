import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_DRIVER_ID } from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/master-data/drivers-create/drivers-create.schema";
import { MOCK_REQUEST as PATCH_MOCK } from "@/modules/master-data/drivers-update/drivers-update.schema";

export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Master Data · Sopir"
      card="FE-S4-08"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/master-data/drivers?q=Yus&page=1&limit=20",
          label: "List / autocomplete",
          notes: "Same availability rule as vehicles (AC-06.02).",
        },
        { method: "POST", path: "/api/v1/master-data/drivers", label: "Create", body: CREATE_MOCK },
        {
          method: "PATCH",
          path: `/api/v1/master-data/drivers/${SAMPLE_DRIVER_ID}`,
          label: "Update",
          body: PATCH_MOCK,
        },
        {
          method: "DELETE",
          path: `/api/v1/master-data/drivers/${SAMPLE_DRIVER_ID}`,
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
        { href: "/master-data/vehicles", label: "Kendaraan" },
      ]}
    />
  );
}
