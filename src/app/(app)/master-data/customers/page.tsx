import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_CUSTOMER_ID } from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/master-data/customers-create/customers-create.schema";
import { MOCK_REQUEST as PATCH_MOCK } from "@/modules/master-data/customers-update/customers-update.schema";

// Master Data — Pelanggan. Super Admin sidebar entry (textual-design-
// superadmin.md). Full CRUD per US-18 (ACs TBD). GETs are open to every
// authenticated role for the autocomplete used in Create SPK.
export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Master Data · Pelanggan"
      card="FE-S4-03"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/master-data/customers?q=PB&page=1&limit=20",
          label: "List / autocomplete",
        },
        {
          method: "POST",
          path: "/api/v1/master-data/customers",
          label: "Create",
          body: CREATE_MOCK,
        },
        {
          method: "PATCH",
          path: `/api/v1/master-data/customers/${SAMPLE_CUSTOMER_ID}`,
          label: "Update",
          body: PATCH_MOCK,
        },
        {
          method: "DELETE",
          path: `/api/v1/master-data/customers/${SAMPLE_CUSTOMER_ID}`,
          label: "Soft delete (is_active = false)",
        },
        {
          method: "POST",
          path: "/api/v1/auth/logout",
          label: "Logout (topbar)",
        },
      ]}
      links={[
        { href: "/login", label: "Logout" },
        { href: "/work-orders/ongoing", label: "Back to SPK Ongoing" },
        { href: "/master-data/users", label: "User" },
        { href: "/master-data/materials", label: "Material" },
        { href: "/master-data/locations", label: "Lokasi" },
        { href: "/master-data/travel-allowance-rates", label: "Uang Jalan" },
        { href: "/master-data/vehicles", label: "Kendaraan" },
        { href: "/master-data/drivers", label: "Sopir" },
      ]}
    />
  );
}
