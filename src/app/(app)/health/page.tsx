import { HealthView } from "@/features/health/health.view";

// Super Admin health monitor. Real interactive page (not a placeholder):
// polls `/api/v1/health` and renders db / redis / s3 / services status.
//
// RBAC gating happens server-side via withRbac in the API endpoints. Frontend
// route-level gating arrives with FE-S1-02 (login + access-token plumbing);
// until then any authenticated user with the URL can land here.
export default function HealthPage(): React.JSX.Element {
  return <HealthView />;
}
