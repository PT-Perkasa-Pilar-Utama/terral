import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_MATERIAL_ID } from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/master-data/materials-create/materials-create.schema";
import { MOCK_REQUEST as PATCH_MOCK } from "@/modules/master-data/materials-update/materials-update.schema";

export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Master Data · Material"
      card="FE-S4-04"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/master-data/materials?q=SCR&page=1&limit=20",
          label: "List / autocomplete",
        },
        {
          method: "POST",
          path: "/api/v1/master-data/materials",
          label: "Create",
          body: CREATE_MOCK,
        },
        {
          method: "PATCH",
          path: `/api/v1/master-data/materials/${SAMPLE_MATERIAL_ID}`,
          label: "Update",
          body: PATCH_MOCK,
        },
        {
          method: "DELETE",
          path: `/api/v1/master-data/materials/${SAMPLE_MATERIAL_ID}`,
          label: "Soft delete",
        },
        { method: "POST", path: "/api/v1/auth/logout", label: "Logout (topbar)" },
      ]}
      links={[
        { href: "/login", label: "Logout" },
        { href: "/work-orders/ongoing", label: "Back to SPK Ongoing" },
        { href: "/master-data/users", label: "User" },
        { href: "/master-data/customers", label: "Pelanggan" },
        { href: "/master-data/locations", label: "Lokasi" },
        { href: "/master-data/travel-allowance-rates", label: "Uang Jalan" },
        { href: "/master-data/vehicles", label: "Kendaraan" },
        { href: "/master-data/drivers", label: "Sopir" },
      ]}
    />
  );
}
