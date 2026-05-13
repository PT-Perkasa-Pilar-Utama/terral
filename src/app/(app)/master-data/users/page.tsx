import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_USER_ID } from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as CREATE_MOCK } from "@/modules/master-data/users-create/users-create.schema";
import { MOCK_REQUEST as PATCH_MOCK } from "@/modules/master-data/users-update/users-update.schema";

// Master Data — User. Super Admin only. CRUD plus a "Force Logout" action
// per technical-specs/09-authentication.md §9.5 — used when a user is
// deactivated or their role changes.
export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Master Data · User"
      card="FE-S4-02"
      endpoints={[
        { method: "GET", path: "/api/v1/master-data/users?page=1&limit=20", label: "List" },
        { method: "POST", path: "/api/v1/master-data/users", label: "Create", body: CREATE_MOCK },
        {
          method: "PATCH",
          path: `/api/v1/master-data/users/${SAMPLE_USER_ID}`,
          label: "Update",
          body: PATCH_MOCK,
        },
        {
          method: "DELETE",
          path: `/api/v1/master-data/users/${SAMPLE_USER_ID}`,
          label: "Soft deactivate + force-logout",
          notes: "Blacklists every refresh token for the target user.",
        },
        {
          method: "POST",
          path: `/api/v1/master-data/users/${SAMPLE_USER_ID}/force-logout`,
          label: "Force Logout (no deactivation)",
          notes: "Used after a role change while leaving the account active.",
        },
        { method: "POST", path: "/api/v1/auth/logout", label: "Logout (topbar — self)" },
      ]}
      links={[
        { href: "/login", label: "Logout" },
        { href: "/work-orders/ongoing", label: "Back to SPK Ongoing" },
        { href: "/master-data/customers", label: "Pelanggan" },
        { href: "/master-data/materials", label: "Material" },
        { href: "/master-data/locations", label: "Lokasi" },
        { href: "/master-data/travel-allowance-rates", label: "Uang Jalan" },
        { href: "/master-data/vehicles", label: "Kendaraan" },
        { href: "/master-data/drivers", label: "Sopir" },
      ]}
    />
  );
}
