import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_ATTACHMENT_ID } from "@/components/app-shell/sample-ids";
import { MOCK_REQUEST as PROCESS_MOCK } from "@/modules/work-orders/process/process.schema";

// Proses SPK. Fieldman 2 only. Three-section accordion (Detail SPK 1 /
// Detail SPK 2 / Lampiran). Endpoints exercised:
//   - Section I: GET detail + the existing Edit SPK flow (separate page)
//   - Section II: PATCH /work-orders/[id]/process with the volume payload
//   - Section III: upload / list / delete /attachments
// The "Selesai" action that moves Ongoing → Ready To Process lives on the
// previous screen but lands on the same submit endpoint family.
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <PlaceholderPage
      title={`Proses SPK · ${id}`}
      card="FE-S2-04 / FE-S2-06 / FE-S2-07 / FE-S2-08"
      endpoints={[
        {
          method: "GET",
          path: `/api/v1/work-orders/${id}`,
          label: "Section I — Load detail",
          notes: "AC-07.02. Same payload as Detail SPK.",
        },
        {
          method: "POST",
          path: `/api/v1/work-orders/${id}/submit`,
          label: "Selesai (Ongoing → Ready To Process)",
          notes: "AC-06.01. Triggered from the Ongoing list, surfaced here for testing.",
        },
        {
          method: "PATCH",
          path: `/api/v1/work-orders/${id}/process`,
          label: "Final Kirim (Ready → Done)",
          body: PROCESS_MOCK,
          notes: "AC-09.06..09. Validates that every mandatory attachment is present.",
        },
        {
          method: "GET",
          path: `/api/v1/work-orders/${id}/attachments`,
          label: "Section III — List lampiran",
          notes: "Returns presigned download URLs (AC-09.02).",
        },
        {
          method: "POST",
          path: `/api/v1/work-orders/${id}/attachments`,
          label: "Section III — Upload lampiran",
          notes: "Multipart. Categories per AC-09.01.",
        },
        {
          method: "DELETE",
          path: `/api/v1/work-orders/${id}/attachments/${SAMPLE_ATTACHMENT_ID}`,
          label: 'Section III — Delete lampiran ("Others" category only)',
        },
      ]}
      links={[
        { href: "/work-orders/ready-to-process", label: "Kembali (Ready To Process)" },
        {
          href: "/work-orders/done",
          label: "Done (after final Kirim)",
          notes: "AC-09.06 — redirect target on success",
        },
        { href: `/work-orders/${id}/edit`, label: "Edit SPK (from Section I)" },
        { href: `/work-orders/${id}/detail`, label: "Detail SPK (read-only sibling)" },
      ]}
    />
  );
}
