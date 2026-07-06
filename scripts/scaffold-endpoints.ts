#!/usr/bin/env bun
/**
 * One-shot endpoint scaffold generator (TL-17). Run once at Sprint 0:
 *
 *   bun run scripts/scaffold-endpoints.ts
 *
 * For every endpoint in the manifest below this script generates:
 *   - src/modules/<service>/<endpoint>/<endpoint>.schema.ts  (Zod request/response, MOCK_REQUEST, MOCK_RESPONSE)
 *   - src/modules/<service>/<endpoint>/<endpoint>.service.ts (returns MOCK_RESPONSE)
 *   - src/modules/<service>/<endpoint>/<endpoint>.handler.ts (Next.js route-handler body)
 *   - src/modules/<service>/<endpoint>/<endpoint>.test.ts    (contract test: service returns MOCK_RESPONSE)
 *   - src/app/api/v1/<route>/route.ts                        (withRbac wrapper + next-openapi-gen JSDoc)
 *
 * MOCK values are sourced from docs/api-specs/* and the data-model spec.
 * Health is a special case (real probe service); the generator skips it.
 *
 * Re-running the script is idempotent — it overwrites existing files.
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dirname, "..");

type Role = "fieldman_1" | "fieldman_2" | "super_admin";
type Method = "GET" | "POST" | "PATCH" | "DELETE";

type Endpoint = {
  service: string; // e.g., "work-orders"
  endpoint: string; // folder under module, e.g., "create"
  method: Method;
  routePath: string; // path under /api/v1, e.g., "work-orders" or "work-orders/[id]/submit"
  roles: ReadonlyArray<Role> | "public";
  summary: string;
  hasPathParams?: ReadonlyArray<string>;
  hasQuery?: boolean;
  requestType?: string; // Zod schema name when method has a body
  responseType: string; // Zod schema name
  schemaBody: string; // The full file body (after the import + zod imports)
};

// Renders the full schema file given the inner zod schemas + MOCK constants.
// MOCK_REQUEST and MOCK_RESPONSE are annotated with their respective Zod-
// inferred types so the literal must structurally satisfy the schema — no
// `as` casts are used anywhere in the generated tree.
//
// The request/response type names are extracted from the schema source text
// via the canonical `export type Foo = z.infer<typeof fooSchema>` pattern, so
// the manifest entries don't need to pass them separately.
function extractTypeName(schemaSource: string): string | undefined {
  const match = /export type (\w+) = z\.infer/.exec(schemaSource);
  return match === null ? undefined : (match[1] ?? undefined);
}

function schemaFile(opts: {
  imports?: ReadonlyArray<string>;
  requestSchema?: string;
  responseSchema: string;
  mockRequest?: unknown;
  mockResponse: unknown;
  exports?: ReadonlyArray<string>;
}): string {
  const body = `${opts.requestSchema ?? ""}\n${opts.responseSchema}`;
  // If `z` is only used for `z.infer<...>` (type position), emit a type-only
  // import to satisfy `typescript/consistent-type-imports`. If anything calls
  // `z.something()` at value position, keep the runtime import.
  const zUsedAtRuntime = /\bz\.(?!infer\b)\w+/.test(body);
  const importLines = [
    zUsedAtRuntime ? `import { z } from "@/lib/zod";` : `import type { z } from "@/lib/zod";`,
  ];
  if (body.includes("successEnvelope(")) {
    importLines.push(`import { successEnvelope } from "@/lib/api-envelope";`);
  }
  if (opts.imports !== undefined) {
    importLines.push(...opts.imports);
  }
  const prelude = `${importLines.join("\n")}\n`;
  const parts: string[] = [prelude];
  if (opts.requestSchema !== undefined) parts.push(opts.requestSchema);
  parts.push(opts.responseSchema);

  const requestType =
    opts.requestSchema !== undefined ? extractTypeName(opts.requestSchema) : undefined;
  const responseType = extractTypeName(opts.responseSchema);
  if (responseType === undefined) {
    throw new Error(
      `schemaFile: cannot find 'export type X = z.infer<...>' in responseSchema:\n${opts.responseSchema}`,
    );
  }

  if (opts.mockRequest !== undefined && requestType !== undefined) {
    parts.push(
      `export const MOCK_REQUEST: ${requestType} = ${JSON.stringify(opts.mockRequest, null, 2)};`,
    );
  }
  parts.push(
    `export const MOCK_RESPONSE: ${responseType} = ${JSON.stringify(opts.mockResponse, null, 2)};`,
  );
  return parts.join("\n\n") + "\n";
}

// Renders the per-endpoint service that returns MOCK_RESPONSE. The mock is
// already typed as ResponseType in the schema, so no cast is needed.
function serviceFile(camelName: string, responseType: string): string {
  return `import { MOCK_RESPONSE } from "./${slug}.schema";
import type { ${responseType} } from "./${slug}.schema";

// Sprint-0 scaffold. Real implementation lands per docs/TASK_BREAKDOWN.md.
export function ${camelName}Service(): ${responseType} {
  return MOCK_RESPONSE;
}
`;
}

let slug = "";

// Renders the handler. The service already returns the full
// `{ success, data, [meta] }` envelope (its return type IS the response
// schema), so the handler must NOT re-wrap. We use NextResponse.json
// directly to pass the envelope through unchanged.
function handlerFile(camelName: string): string {
  return `import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ${camelName}Service } from "./${slug}.service";

export function ${camelName}Handler(_req: NextRequest): Response {
  return NextResponse.json(${camelName}Service());
}
`;
}

function testFile(camelName: string): string {
  return `import { describe, it, expect } from "bun:test";
import { ${camelName}Service } from "./${slug}.service";
import { MOCK_RESPONSE } from "./${slug}.schema";

describe("${camelName}Service (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(${camelName}Service()).toEqual(MOCK_RESPONSE);
  });
});
`;
}

function routeFile(opts: {
  method: Method;
  modulePath: string; // e.g., "@/modules/work-orders/create"
  camelName: string;
  responseType: string;
  requestType: string | undefined;
  roles: ReadonlyArray<Role> | "public";
  summary: string;
  tag: string;
}): string {
  const isPublic = opts.roles === "public";
  const rolesArr = isPublic ? "" : JSON.stringify(opts.roles);
  const handlerImport = `import { ${opts.camelName}Handler } from "${opts.modulePath}/${slug}.handler";`;
  // Types are referenced from JSDoc only; next-openapi-gen resolves schemas
  // by name across the codebase, so no `import type` is needed here.

  const jsdoc = ["/**", ` * ${opts.summary}`, ` * @tag ${opts.tag}`];
  if (opts.requestType !== undefined) jsdoc.push(` * @body ${opts.requestType}`);
  jsdoc.push(` * @response ${opts.responseType}`);
  if (!isPublic) jsdoc.push(" * @auth bearer");
  jsdoc.push(" * @openapi");
  jsdoc.push(" */");

  const exportLine = isPublic
    ? `export const ${opts.method} = ${opts.camelName}Handler;`
    : `export const ${opts.method} = withRbac(${rolesArr}, ${opts.camelName}Handler);`;

  const imports = [
    isPublic ? null : `import { withRbac } from "@/middleware/rbac";`,
    handlerImport,
  ].filter((line): line is string => line !== null);

  return `${imports.join("\n")}

${jsdoc.join("\n")}
${exportLine}
`;
}

// --- Endpoint manifest -----------------------------------------------------

const camel = (s: string): string =>
  s.replace(/[-/]([a-z])/g, (_, c: string) => c.toUpperCase()).replace(/[^a-zA-Z0-9]/g, "");

const endpoints: Endpoint[] = [
  // ------------- AUTH -----------------------------------------------------
  {
    service: "auth",
    endpoint: "login",
    method: "POST",
    routePath: "auth/login",
    roles: "public",
    summary: "Login akun (AC-15.01 / AC-15.02 / AC-15.03)",
    requestType: "LoginRequest",
    responseType: "LoginResponse",
    schemaBody: schemaFile({
      requestSchema: `export const loginRequestSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;`,
      responseSchema: `export const loginResponseSchema = successEnvelope(
  z.object({
    access_token: z.string(),
    expires_in: z.number().int(),
    user: z.object({
      id: z.string().uuid(),
      name: z.string(),
      username: z.string(),
      role: z.enum(["fieldman_1", "fieldman_2", "super_admin"]),
    }),
  }),
);
export type LoginResponse = z.infer<typeof loginResponseSchema>;`,
      mockRequest: { username: "Admin1", password: "Admin123!" },
      mockResponse: {
        success: true,
        data: {
          access_token: "v1.mock.access.token",
          expires_in: 3600,
          user: {
            id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
            name: "Super Admin 1",
            username: "Admin1",
            role: "super_admin",
          },
        },
      },
      exports: ["loginRequestSchema", "loginResponseSchema"],
    }),
  },
  {
    service: "auth",
    endpoint: "refresh",
    method: "POST",
    routePath: "auth/refresh",
    roles: "public",
    summary: "Refresh access token using terral_refresh HttpOnly cookie",
    responseType: "RefreshResponse",
    schemaBody: schemaFile({
      responseSchema: `export const refreshResponseSchema = successEnvelope(
  z.object({ access_token: z.string(), expires_in: z.number().int() }),
);
export type RefreshResponse = z.infer<typeof refreshResponseSchema>;`,
      mockResponse: {
        success: true,
        data: { access_token: "v1.mock.access.token.refreshed", expires_in: 3600 },
      },
      exports: ["refreshResponseSchema"],
    }),
  },
  {
    service: "auth",
    endpoint: "logout",
    method: "POST",
    routePath: "auth/logout",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "Logout (AC-16.01). Blacklists refresh-token jti in Redis.",
    responseType: "LogoutResponse",
    schemaBody: schemaFile({
      responseSchema: `export const logoutResponseSchema = successEnvelope(z.object({ logged_out: z.literal(true) }));
export type LogoutResponse = z.infer<typeof logoutResponseSchema>;`,
      mockResponse: { success: true, data: { logged_out: true } },
      exports: ["logoutResponseSchema"],
    }),
  },
];

// ------------- WORK ORDERS ------------------------------------------------
const workOrderListMock = {
  id: "11112222-3333-4444-5555-666677770017",
  work_order_number: "260110-0017",
  display_number: null,
  status: "ongoing",
  order_date: "2026-01-10",
  order_type: "trucking_material",
  customer: {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    code: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
  },
  delivery_note_number: "2600018",
  delivery_order_number: "260006",
  vehicle: { id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001", plate_number: "B 9898 AKK" },
  driver: { id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001", name: "Yusuf" },
  created_at: "2026-01-10T09:15:00+07:00",
  updated_at: null,
};

const workOrderDetailMock = {
  id: "11112222-3333-4444-5555-666677770017",
  work_order_number: "260110-0017",
  display_number: null,
  status: "ongoing",
  order_date: "2026-01-10",
  order_type: "trucking_material",
  customer_id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
  material_id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
  origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
  destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
  vehicle_type: "internal",
  vehicle_id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
  driver_id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
  delivery_note_number: "2600018",
  delivery_order_number: "260006",
  has_travel_allowance: true,
  travel_allowance_amount: "500000.00",
  created_at: "2026-01-10T09:15:00+07:00",
  updated_at: null,
  submitted_at: null,
  completed_at: null,
  voucher: {
    id: "44445555-6666-7777-8888-999900000001",
    type: "primary",
    status: "active",
    amount: "500000.00",
  },
};

endpoints.push(
  {
    service: "work-orders",
    endpoint: "list",
    method: "GET",
    routePath: "work-orders",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "List SPK with status + filters + pagination",
    hasQuery: true,
    responseType: "WorkOrderListResponse",
    schemaBody: schemaFile({
      imports: [`import { workOrderListItemSchema } from "../work-orders.schema";`],
      responseSchema: `export const workOrderListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(workOrderListItemSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type WorkOrderListResponse = z.infer<typeof workOrderListResponseSchema>;`,
      mockResponse: {
        success: true,
        data: [workOrderListMock],
        meta: { page: 1, limit: 20, total: 1 },
      },
      exports: ["workOrderListResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "create",
    method: "POST",
    routePath: "work-orders",
    roles: ["fieldman_1"],
    summary: 'Kirim of "Create SPK" (Fieldman 1 only)',
    requestType: "CreateWorkOrderRequest",
    responseType: "CreateWorkOrderResponse",
    schemaBody: schemaFile({
      requestSchema: `export const createWorkOrderRequestSchema = z.object({
  order_date: z.string(),
  order_type: z.enum(["trucking_material", "trucking_only"]),
  customer_id: z.string().uuid(),
  material_id: z.string().uuid().optional(),
  origin_location_id: z.string().uuid(),
  destination_location_id: z.string().uuid(),
  vehicle_type: z.enum(["internal", "external"]),
  vehicle_id: z.string().uuid(),
  driver_id: z.string().uuid(),
  delivery_note_number: z.string(),
  delivery_order_number: z.string().optional(),
  has_travel_allowance: z.boolean(),
});
export type CreateWorkOrderRequest = z.infer<typeof createWorkOrderRequestSchema>;`,
      responseSchema: `export const createWorkOrderResponseSchema = successEnvelope(
  z.object({ id: z.string().uuid(), work_order_number: z.string() }),
);
export type CreateWorkOrderResponse = z.infer<typeof createWorkOrderResponseSchema>;`,
      mockRequest: {
        order_date: "2026-01-10",
        order_type: "trucking_material",
        customer_id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
        material_id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
        origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
        destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
        vehicle_type: "internal",
        vehicle_id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
        driver_id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
        delivery_note_number: "2600018",
        delivery_order_number: "260006",
        has_travel_allowance: true,
      },
      mockResponse: {
        success: true,
        data: { id: "11112222-3333-4444-5555-666677770017", work_order_number: "260110-0017" },
      },
      exports: ["createWorkOrderRequestSchema", "createWorkOrderResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "detail",
    method: "GET",
    routePath: "work-orders/[id]",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "Get SPK detail (Section I + voucher + redemption history)",
    hasPathParams: ["id"],
    responseType: "WorkOrderDetailResponse",
    schemaBody: schemaFile({
      imports: [`import { workOrderDetailSchema } from "../work-orders.schema";`],
      responseSchema: `export const workOrderDetailResponseSchema = z.object({ success: z.literal(true), data: workOrderDetailSchema });
export type WorkOrderDetailResponse = z.infer<typeof workOrderDetailResponseSchema>;`,
      mockResponse: { success: true, data: workOrderDetailMock },
      exports: ["workOrderDetailResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "update",
    method: "PATCH",
    routePath: "work-orders/[id]",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: 'Kirim of "Edit SPK" — partial patch; role+status scoped',
    hasPathParams: ["id"],
    requestType: "UpdateWorkOrderRequest",
    responseType: "UpdateWorkOrderResponse",
    schemaBody: schemaFile({
      imports: [`import { workOrderPatchSchema } from "../work-orders.schema";`],
      requestSchema: `export const updateWorkOrderRequestSchema = workOrderPatchSchema;
export type UpdateWorkOrderRequest = z.infer<typeof updateWorkOrderRequestSchema>;`,
      responseSchema: `export const updateWorkOrderResponseSchema = successEnvelope(z.object({ id: z.string().uuid(), updated_at: z.string() }));
export type UpdateWorkOrderResponse = z.infer<typeof updateWorkOrderResponseSchema>;`,
      mockRequest: { destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002099" },
      mockResponse: {
        success: true,
        data: {
          id: "11112222-3333-4444-5555-666677770017",
          updated_at: "2026-01-10T09:30:00+07:00",
        },
      },
      exports: ["updateWorkOrderRequestSchema", "updateWorkOrderResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "submit",
    method: "POST",
    routePath: "work-orders/[id]/submit",
    roles: ["fieldman_2"],
    summary: '"Selesai" — ongoing → ready_to_process (AC-06.01)',
    hasPathParams: ["id"],
    responseType: "SubmitWorkOrderResponse",
    schemaBody: schemaFile({
      responseSchema: `export const submitWorkOrderResponseSchema = successEnvelope(z.object({ id: z.string().uuid(), status: z.literal("ready_to_process"), submitted_at: z.string() }));
export type SubmitWorkOrderResponse = z.infer<typeof submitWorkOrderResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          id: "11112222-3333-4444-5555-666677770017",
          status: "ready_to_process",
          submitted_at: "2026-01-11T08:00:00+07:00",
        },
      },
      exports: ["submitWorkOrderResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "process",
    method: "PATCH",
    routePath: "work-orders/[id]/process",
    roles: ["fieldman_2"],
    summary: 'Final "Kirim" — ready_to_process → done; assigns display_number (AC-09.06, AC-09.09)',
    hasPathParams: ["id"],
    requestType: "ProcessWorkOrderRequest",
    responseType: "ProcessWorkOrderResponse",
    schemaBody: schemaFile({
      requestSchema: `export const processWorkOrderRequestSchema = z.object({
  volume: z.object({
    completion_date: z.string(),
    volume_unit: z.enum(["ton", "m3"]),
    density_tons: z.number(),
    density_m3: z.number(),
    loading_volume_tons: z.number(),
    unloading_volume_tons: z.number(),
  }),
});
export type ProcessWorkOrderRequest = z.infer<typeof processWorkOrderRequestSchema>;`,
      responseSchema: `export const processWorkOrderResponseSchema = successEnvelope(
  z.object({ id: z.string().uuid(), status: z.literal("done"), display_number: z.string(), completed_at: z.string() }),
);
export type ProcessWorkOrderResponse = z.infer<typeof processWorkOrderResponseSchema>;`,
      mockRequest: {
        volume: {
          completion_date: "2026-01-11",
          volume_unit: "ton",
          density_tons: 1.4,
          density_m3: 1,
          loading_volume_tons: 35,
          unloading_volume_tons: 34,
        },
      },
      mockResponse: {
        success: true,
        data: {
          id: "11112222-3333-4444-5555-666677770017",
          status: "done",
          display_number: "TM.INT.260110-0017",
          completed_at: "2026-01-11T16:20:00+07:00",
        },
      },
      exports: ["processWorkOrderRequestSchema", "processWorkOrderResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "additional-travel-allowance",
    method: "POST",
    routePath: "work-orders/[id]/additional-travel-allowance",
    roles: ["super_admin"],
    summary: '"Uang Jalan Tambahan" — Super Admin only (AC-05.01)',
    hasPathParams: ["id"],
    requestType: "AdditionalAllowanceRequest",
    responseType: "AdditionalAllowanceResponse",
    schemaBody: schemaFile({
      requestSchema: `export const additionalAllowanceRequestSchema = z.object({ amount: z.number().int().nonnegative() });
export type AdditionalAllowanceRequest = z.infer<typeof additionalAllowanceRequestSchema>;`,
      responseSchema: `export const additionalAllowanceResponseSchema = successEnvelope(
  z.object({
    voucher: z.object({ id: z.string().uuid(), type: z.literal("additional"), status: z.literal("active"), amount: z.string() }),
    total_travel_allowance: z.string(),
  }),
);
export type AdditionalAllowanceResponse = z.infer<typeof additionalAllowanceResponseSchema>;`,
      mockRequest: { amount: 100000 },
      mockResponse: {
        success: true,
        data: {
          voucher: {
            id: "44445555-6666-7777-8888-999900000002",
            type: "additional",
            status: "active",
            amount: "100000.00",
          },
          total_travel_allowance: "600000.00",
        },
      },
      exports: ["additionalAllowanceRequestSchema", "additionalAllowanceResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "attachments-upload",
    method: "POST",
    routePath: "work-orders/[id]/attachments",
    roles: ["fieldman_2", "super_admin"],
    summary: "Upload lampiran (Section III). Multipart.",
    hasPathParams: ["id"],
    responseType: "AttachmentsUploadResponse",
    schemaBody: schemaFile({
      imports: [`import { workOrderAttachmentUploadedSchema } from "../work-orders.schema";`],
      responseSchema: `export const attachmentsUploadResponseSchema = successEnvelope(workOrderAttachmentUploadedSchema);
export type AttachmentsUploadResponse = z.infer<typeof attachmentsUploadResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          id: "33334444-5555-6666-7777-888899990001",
          category: "surat_jalan_perusahaan",
          original_name: "surat_jalan.pdf",
          stored_key: "dev/work-orders/260110-0017/surat_jalan_perusahaan_v1.pdf",
          is_current: true,
          version: 1,
        },
      },
      exports: ["attachmentsUploadResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "attachments-list",
    method: "GET",
    routePath: "work-orders/[id]/attachments",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "List lampiran with presigned download URLs",
    hasPathParams: ["id"],
    responseType: "AttachmentsListResponse",
    schemaBody: schemaFile({
      imports: [`import { workOrderAttachmentSchema } from "../work-orders.schema";`],
      responseSchema: `export const attachmentsListResponseSchema = successEnvelope(z.array(workOrderAttachmentSchema));
export type AttachmentsListResponse = z.infer<typeof attachmentsListResponseSchema>;`,
      mockResponse: {
        success: true,
        data: [
          {
            id: "33334444-5555-6666-7777-888899990001",
            category: "surat_jalan_perusahaan",
            original_name: "surat_jalan.pdf",
            mime_type: "application/pdf",
            size_bytes: 2048576,
            presigned_url:
              "https://s3.example.test/dev/work-orders/260110-0017/surat_jalan_perusahaan_v1.pdf?sig=...",
            uploaded_at: "2026-01-11T16:15:00+07:00",
          },
        ],
      },
      exports: ["attachmentsListResponseSchema"],
    }),
  },
  {
    service: "work-orders",
    endpoint: "attachments-delete",
    method: "DELETE",
    routePath: "work-orders/[id]/attachments/[attachmentId]",
    roles: ["fieldman_2", "super_admin"],
    summary: "Soft-delete lampiran (Others category only)",
    hasPathParams: ["id", "attachmentId"],
    responseType: "AttachmentsDeleteResponse",
    schemaBody: schemaFile({
      responseSchema: `export const attachmentsDeleteResponseSchema = successEnvelope(z.object({ id: z.string().uuid(), deleted: z.literal(true) }));
export type AttachmentsDeleteResponse = z.infer<typeof attachmentsDeleteResponseSchema>;`,
      mockResponse: {
        success: true,
        data: { id: "33334444-5555-6666-7777-888899990099", deleted: true },
      },
      exports: ["attachmentsDeleteResponseSchema"],
    }),
  },
);

// ------------- DOCUMENTS --------------------------------------------------
endpoints.push(
  {
    service: "documents",
    endpoint: "work-order-print",
    method: "GET",
    routePath: "documents/work-orders/[id]",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "SPK two-copy print HTML (AC-04.01, AC-04.04)",
    hasPathParams: ["id"],
    responseType: "WorkOrderPrintResponse",
    schemaBody: schemaFile({
      responseSchema: `export const workOrderPrintResponseSchema = z.object({ success: z.literal(true), data: z.object({ html: z.string() }) });
export type WorkOrderPrintResponse = z.infer<typeof workOrderPrintResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          html: "<html><body><h1>SPK 260110-0017</h1><p>Two-copy layout (mock)</p></body></html>",
        },
      },
      exports: ["workOrderPrintResponseSchema"],
    }),
  },
  {
    service: "documents",
    endpoint: "voucher-print",
    method: "GET",
    routePath: "documents/vouchers/[id]",
    roles: ["fieldman_1", "super_admin"],
    summary: "Primary voucher print HTML (AC-04.03)",
    hasPathParams: ["id"],
    responseType: "VoucherPrintResponse",
    schemaBody: schemaFile({
      responseSchema: `export const voucherPrintResponseSchema = z.object({ success: z.literal(true), data: z.object({ html: z.string() }) });
export type VoucherPrintResponse = z.infer<typeof voucherPrintResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          html: "<html><body><h1>VOUCHER UANG JALAN</h1><p>Mock QR inline.</p></body></html>",
        },
      },
      exports: ["voucherPrintResponseSchema"],
    }),
  },
  {
    service: "documents",
    endpoint: "voucher-reprint",
    method: "POST",
    routePath: "documents/vouchers/[id]/reprint",
    roles: ["fieldman_1", "super_admin"],
    summary: "Reissue QR — invalidates the prior token (AC-13.05)",
    hasPathParams: ["id"],
    responseType: "VoucherReprintResponse",
    schemaBody: schemaFile({
      responseSchema: `export const voucherReprintResponseSchema = successEnvelope(
  z.object({ voucher_id: z.string().uuid(), status: z.literal("active"), reprint_count: z.number().int(), print_url: z.string() }),
);
export type VoucherReprintResponse = z.infer<typeof voucherReprintResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          voucher_id: "44445555-6666-7777-8888-999900000099",
          status: "active",
          reprint_count: 1,
          print_url: "/print/vouchers/44445555-6666-7777-8888-999900000099",
        },
      },
      exports: ["voucherReprintResponseSchema"],
    }),
  },
  {
    service: "documents",
    endpoint: "voucher-redeem",
    method: "POST",
    routePath: "documents/vouchers/[id]/redeem",
    roles: "public",
    summary: "Public QR redeem callback (?t=qr_token). Returns HTML confirmation.",
    hasPathParams: ["id"],
    responseType: "VoucherRedeemResponse",
    schemaBody: schemaFile({
      responseSchema: `export const voucherRedeemResponseSchema = z.object({ success: z.literal(true), data: z.object({ html: z.string() }) });
export type VoucherRedeemResponse = z.infer<typeof voucherRedeemResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          html: "<html><body>Voucher berhasil dicairkan. Mohon periksa bukti di aplikasi.</body></html>",
        },
      },
      exports: ["voucherRedeemResponseSchema"],
    }),
  },
  {
    service: "documents",
    endpoint: "additional-voucher-print",
    method: "GET",
    routePath: "documents/additional-vouchers/[id]",
    roles: ["fieldman_1", "super_admin"],
    summary: "Additional voucher print HTML (AC-12.02)",
    hasPathParams: ["id"],
    responseType: "AdditionalVoucherPrintResponse",
    schemaBody: schemaFile({
      responseSchema: `export const additionalVoucherPrintResponseSchema = z.object({ success: z.literal(true), data: z.object({ html: z.string() }) });
export type AdditionalVoucherPrintResponse = z.infer<typeof additionalVoucherPrintResponseSchema>;`,
      mockResponse: {
        success: true,
        data: { html: "<html><body><h1>VOUCHER UJ TAMBAHAN</h1></body></html>" },
      },
      exports: ["additionalVoucherPrintResponseSchema"],
    }),
  },
  {
    service: "documents",
    endpoint: "additional-voucher-reprint",
    method: "POST",
    routePath: "documents/additional-vouchers/[id]/reprint",
    roles: ["fieldman_1", "super_admin"],
    summary: "Reissue QR for additional voucher",
    hasPathParams: ["id"],
    responseType: "AdditionalVoucherReprintResponse",
    schemaBody: schemaFile({
      responseSchema: `export const additionalVoucherReprintResponseSchema = successEnvelope(
  z.object({ voucher_id: z.string().uuid(), status: z.literal("active"), reprint_count: z.number().int(), print_url: z.string() }),
);
export type AdditionalVoucherReprintResponse = z.infer<typeof additionalVoucherReprintResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          voucher_id: "44445555-6666-7777-8888-999900000088",
          status: "active",
          reprint_count: 1,
          print_url: "/print/additional-vouchers/44445555-6666-7777-8888-999900000088",
        },
      },
      exports: ["additionalVoucherReprintResponseSchema"],
    }),
  },
);

// ------------- AUDIT ------------------------------------------------------
endpoints.push(
  {
    service: "audit",
    endpoint: "list",
    method: "GET",
    routePath: "audit",
    roles: ["super_admin"],
    summary: "Edit History list with filters (AC-14.01–AC-14.03)",
    hasQuery: true,
    responseType: "AuditListResponse",
    schemaBody: schemaFile({
      imports: [`import { auditEntrySchema } from "../audit.schema";`],
      responseSchema: `export const auditListResponseSchema = z.object({ success: z.literal(true), data: z.array(auditEntrySchema), meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }) });
export type AuditListResponse = z.infer<typeof auditListResponseSchema>;`,
      mockResponse: {
        success: true,
        data: [
          {
            id: "66667777-8888-9999-aaaa-bbbbccccdddd",
            user: { id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001", username: "Admin1" },
            module: "work_orders",
            entity_type: "work_order",
            entity_id: "11112222-3333-4444-5555-666677770017",
            action: "update",
            before_state: { destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001" },
            after_state: { destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002099" },
            ip_address: "10.10.2.42",
            created_at: "2026-01-10T09:30:00+07:00",
          },
        ],
        meta: { page: 1, limit: 20, total: 1 },
      },
      exports: ["auditListResponseSchema"],
    }),
  },
  {
    service: "audit",
    endpoint: "export",
    method: "POST",
    routePath: "audit/export",
    roles: ["super_admin"],
    summary: "XLSX export to S3 + presigned URL (AC-14.04)",
    requestType: "AuditExportRequest",
    responseType: "AuditExportResponse",
    schemaBody: schemaFile({
      requestSchema: `export const auditExportRequestSchema = z.object({
  record_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
});
export type AuditExportRequest = z.infer<typeof auditExportRequestSchema>;`,
      responseSchema: `export const auditExportResponseSchema = successEnvelope(z.object({ presigned_url: z.string(), expires_in_seconds: z.number().int() }));
export type AuditExportResponse = z.infer<typeof auditExportResponseSchema>;`,
      mockRequest: { date_from: "2026-01-01", date_to: "2026-03-30" },
      mockResponse: {
        success: true,
        data: {
          presigned_url: "https://s3.example.test/dev/audit-exports/2026-01-10.xlsx?sig=...",
          expires_in_seconds: 300,
        },
      },
      exports: ["auditExportRequestSchema", "auditExportResponseSchema"],
    }),
  },
);

// ------------- STORAGE ----------------------------------------------------
endpoints.push(
  {
    service: "storage",
    endpoint: "upload",
    method: "POST",
    routePath: "storage/upload",
    roles: ["fieldman_2", "super_admin"],
    summary: "Backend-proxied multipart upload",
    responseType: "StorageUploadResponse",
    schemaBody: schemaFile({
      responseSchema: `export const storageUploadResponseSchema = successEnvelope(z.object({ key: z.string(), size_bytes: z.number().int() }));
export type StorageUploadResponse = z.infer<typeof storageUploadResponseSchema>;`,
      mockResponse: {
        success: true,
        data: { key: "dev/work-orders/260110-0017/lampiran_v1.pdf", size_bytes: 2048576 },
      },
      exports: ["storageUploadResponseSchema"],
    }),
  },
  {
    service: "storage",
    endpoint: "presigned",
    method: "GET",
    routePath: "storage/[key]/presigned",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "Refresh a presigned download URL",
    hasPathParams: ["key"],
    responseType: "StoragePresignedResponse",
    schemaBody: schemaFile({
      responseSchema: `export const storagePresignedResponseSchema = successEnvelope(z.object({ presigned_url: z.string(), expires_in_seconds: z.number().int() }));
export type StoragePresignedResponse = z.infer<typeof storagePresignedResponseSchema>;`,
      mockResponse: {
        success: true,
        data: {
          presigned_url:
            "https://s3.example.test/dev/work-orders/260110-0017/lampiran_v1.pdf?sig=...",
          expires_in_seconds: 300,
        },
      },
      exports: ["storagePresignedResponseSchema"],
    }),
  },
);

// ------------- MASTER DATA ------------------------------------------------
type MasterDataEntity = {
  service: string; // master-data
  entity: string; // customers
  routeBase: string; // master-data/customers
  uiLabel: string;
  // Names of the entity Zod schemas declared in
  // src/modules/master-data/master-data.schema.ts.
  entitySchema: string; // e.g. "customerSchema"
  entityCreateSchema: string; // e.g. "customerCreateSchema"
  entityPatchSchema: string; // e.g. "customerPatchSchema"
  sampleRow: Record<string, unknown>;
  sampleCreate: Record<string, unknown>;
  samplePatch: Record<string, unknown>;
  samplePatchedRow: Record<string, unknown>; // sampleRow with samplePatch applied
};

const masterEntities: MasterDataEntity[] = [
  {
    service: "master-data",
    entity: "customers",
    routeBase: "master-data/customers",
    uiLabel: "Pelanggan",
    entitySchema: "customerSchema",
    entityCreateSchema: "customerCreateSchema",
    entityPatchSchema: "customerPatchSchema",
    sampleRow: {
      id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
      code: "PBI",
      name: "PT Pembangunan Berkah Indonesia",
      address: "Jl. Sudirman No. 1, Jakarta",
      contact: "Bapak Budi 0812-9000-0001",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:00:00+07:00",
    },
    sampleCreate: {
      code: "PBI",
      name: "PT Pembangunan Berkah Indonesia",
      address: "Jl. Sudirman No. 1, Jakarta",
      contact: "Bapak Budi 0812-9000-0001",
    },
    samplePatch: { contact: "Ibu Sinta 0812-9000-0002" },
    samplePatchedRow: {
      id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
      code: "PBI",
      name: "PT Pembangunan Berkah Indonesia",
      address: "Jl. Sudirman No. 1, Jakarta",
      contact: "Ibu Sinta 0812-9000-0002",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:30:00+07:00",
    },
  },
  {
    service: "master-data",
    entity: "materials",
    routeBase: "master-data/materials",
    uiLabel: "Material",
    entitySchema: "materialSchema",
    entityCreateSchema: "materialCreateSchema",
    entityPatchSchema: "materialPatchSchema",
    sampleRow: {
      id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
      code: "SCR-B",
      name: "Screening Item B",
      default_unit: "ton",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:00:00+07:00",
    },
    sampleCreate: { code: "SCR-B", name: "Screening Item B", default_unit: "ton" },
    samplePatch: { name: "Screening Item B (revised)" },
    samplePatchedRow: {
      id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
      code: "SCR-B",
      name: "Screening Item B (revised)",
      default_unit: "ton",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:30:00+07:00",
    },
  },
  {
    service: "master-data",
    entity: "locations",
    routeBase: "master-data/locations",
    uiLabel: "Lokasi",
    entitySchema: "locationSchema",
    entityCreateSchema: "locationCreateSchema",
    entityPatchSchema: "locationPatchSchema",
    sampleRow: {
      id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
      code: "CIAN",
      name: "Cianjur",
      type: "bidirectional",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:00:00+07:00",
    },
    sampleCreate: { code: "CIAN", name: "Cianjur", type: "bidirectional" },
    samplePatch: { type: "destination" },
    samplePatchedRow: {
      id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
      code: "CIAN",
      name: "Cianjur",
      type: "destination",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:30:00+07:00",
    },
  },
  {
    service: "master-data",
    entity: "vehicles",
    routeBase: "master-data/vehicles",
    uiLabel: "Kendaraan",
    entitySchema: "vehicleSchema",
    entityCreateSchema: "vehicleCreateSchema",
    entityPatchSchema: "vehiclePatchSchema",
    sampleRow: {
      id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
      plate_number: "B 9898 AKK",
      vehicle_type: "internal",
      capacity: "12 ton",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:00:00+07:00",
    },
    sampleCreate: { plate_number: "B 9898 AKK", vehicle_type: "internal", capacity: "12 ton" },
    samplePatch: { capacity: "14 ton" },
    samplePatchedRow: {
      id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
      plate_number: "B 9898 AKK",
      vehicle_type: "internal",
      capacity: "14 ton",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:30:00+07:00",
    },
  },
  {
    service: "master-data",
    entity: "drivers",
    routeBase: "master-data/drivers",
    uiLabel: "Sopir",
    entitySchema: "driverSchema",
    entityCreateSchema: "driverCreateSchema",
    entityPatchSchema: "driverPatchSchema",
    sampleRow: {
      id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
      name: "Yusuf",
      id_card_number: "3201011234567890",
      driver_license_number: "B-0011223344",
      phone: "0812-0000-0000",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:00:00+07:00",
    },
    sampleCreate: {
      name: "Yusuf",
      id_card_number: "3201011234567890",
      driver_license_number: "B-0011223344",
      phone: "0812-0000-0000",
    },
    samplePatch: { phone: "0812-1111-2222" },
    samplePatchedRow: {
      id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
      name: "Yusuf",
      id_card_number: "3201011234567890",
      driver_license_number: "B-0011223344",
      phone: "0812-1111-2222",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:30:00+07:00",
    },
  },
];

for (const e of masterEntities) {
  const entityCamel = camel(e.entity);
  const entityFlat = e.entity.replace(/-/g, "");
  const listImport = `import { ${e.entitySchema} } from "../master-data.schema";`;
  const createImport = `import { ${e.entitySchema}, ${e.entityCreateSchema} } from "../master-data.schema";`;
  const patchImport = `import { ${e.entitySchema}, ${e.entityPatchSchema} } from "../master-data.schema";`;
  endpoints.push(
    {
      service: e.service,
      endpoint: `${e.entity}-list`,
      method: "GET",
      routePath: e.routeBase,
      roles: ["fieldman_1", "fieldman_2", "super_admin"],
      summary: `${e.uiLabel} — autocomplete + list`,
      hasQuery: true,
      responseType: `${entityCamel}ListResponse`,
      schemaBody: schemaFile({
        imports: [listImport],
        responseSchema: `export const ${entityFlat}ListResponseSchema = z.object({ success: z.literal(true), data: z.array(${e.entitySchema}), meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }) });
export type ${entityCamel}ListResponse = z.infer<typeof ${entityFlat}ListResponseSchema>;`,
        mockResponse: {
          success: true,
          data: [e.sampleRow],
          meta: { page: 1, limit: 20, total: 1 },
        },
        exports: [],
      }),
    },
    {
      service: e.service,
      endpoint: `${e.entity}-create`,
      method: "POST",
      routePath: e.routeBase,
      roles: ["super_admin"],
      summary: `${e.uiLabel} — create (Super Admin only)`,
      requestType: `${entityCamel}CreateRequest`,
      responseType: `${entityCamel}CreateResponse`,
      schemaBody: schemaFile({
        imports: [createImport],
        requestSchema: `export const ${entityFlat}CreateRequestSchema = ${e.entityCreateSchema};
export type ${entityCamel}CreateRequest = z.infer<typeof ${entityFlat}CreateRequestSchema>;`,
        responseSchema: `export const ${entityFlat}CreateResponseSchema = z.object({ success: z.literal(true), data: ${e.entitySchema} });
export type ${entityCamel}CreateResponse = z.infer<typeof ${entityFlat}CreateResponseSchema>;`,
        mockRequest: e.sampleCreate,
        mockResponse: { success: true, data: e.sampleRow },
        exports: [],
      }),
    },
    {
      service: e.service,
      endpoint: `${e.entity}-update`,
      method: "PATCH",
      routePath: `${e.routeBase}/[id]`,
      roles: ["super_admin"],
      summary: `${e.uiLabel} — update (Super Admin only)`,
      hasPathParams: ["id"],
      requestType: `${entityCamel}UpdateRequest`,
      responseType: `${entityCamel}UpdateResponse`,
      schemaBody: schemaFile({
        imports: [patchImport],
        requestSchema: `export const ${entityFlat}UpdateRequestSchema = ${e.entityPatchSchema};
export type ${entityCamel}UpdateRequest = z.infer<typeof ${entityFlat}UpdateRequestSchema>;`,
        responseSchema: `export const ${entityFlat}UpdateResponseSchema = z.object({ success: z.literal(true), data: ${e.entitySchema} });
export type ${entityCamel}UpdateResponse = z.infer<typeof ${entityFlat}UpdateResponseSchema>;`,
        mockRequest: e.samplePatch,
        mockResponse: { success: true, data: e.samplePatchedRow },
        exports: [],
      }),
    },
    {
      service: e.service,
      endpoint: `${e.entity}-delete`,
      method: "DELETE",
      routePath: `${e.routeBase}/[id]`,
      roles: ["super_admin"],
      summary: `${e.uiLabel} — soft delete (is_active = false)`,
      hasPathParams: ["id"],
      responseType: `${entityCamel}DeleteResponse`,
      schemaBody: schemaFile({
        responseSchema: `export const ${entityFlat}DeleteResponseSchema = z.object({ success: z.literal(true), data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }) });
export type ${entityCamel}DeleteResponse = z.infer<typeof ${entityFlat}DeleteResponseSchema>;`,
        mockResponse: { success: true, data: { id: e.sampleRow["id"], is_active: false } },
        exports: [],
      }),
    },
  );
}

// Travel allowance rates — same CRUD pattern + a lookup.
endpoints.push(
  {
    service: "master-data",
    endpoint: "travel-allowance-rates-list",
    method: "GET",
    routePath: "master-data/travel-allowance-rates",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "Uang Jalan — list",
    hasQuery: true,
    responseType: "TravelAllowanceRatesListResponse",
    schemaBody: schemaFile({
      imports: [`import { travelAllowanceRateSchema } from "../master-data.schema";`],
      responseSchema: `export const travelAllowanceRatesListResponseSchema = z.object({ success: z.literal(true), data: z.array(travelAllowanceRateSchema), meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }) });
export type TravelAllowanceRatesListResponse = z.infer<typeof travelAllowanceRatesListResponseSchema>;`,
      mockResponse: {
        success: true,
        data: [
          {
            id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005001",
            origin_location: {
              id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
              code: "CIAN",
              name: "Cianjur",
            },
            destination_location: {
              id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
              code: "CIAW",
              name: "Ciawi",
            },
            amount: "500000.00",
            currency: "IDR",
            is_active: true,
          },
        ],
        meta: { page: 1, limit: 20, total: 1 },
      },
      exports: ["travelAllowanceRatesListResponseSchema"],
    }),
  },
  {
    service: "master-data",
    endpoint: "travel-allowance-rates-create",
    method: "POST",
    routePath: "master-data/travel-allowance-rates",
    roles: ["super_admin"],
    summary: "Uang Jalan — create",
    requestType: "TravelAllowanceRatesCreateRequest",
    responseType: "TravelAllowanceRatesCreateResponse",
    schemaBody: schemaFile({
      imports: [
        `import { travelAllowanceRateSchema, travelAllowanceRateCreateSchema } from "../master-data.schema";`,
      ],
      requestSchema: `export const travelAllowanceRatesCreateRequestSchema = travelAllowanceRateCreateSchema;
export type TravelAllowanceRatesCreateRequest = z.infer<typeof travelAllowanceRatesCreateRequestSchema>;`,
      responseSchema: `export const travelAllowanceRatesCreateResponseSchema = z.object({ success: z.literal(true), data: travelAllowanceRateSchema });
export type TravelAllowanceRatesCreateResponse = z.infer<typeof travelAllowanceRatesCreateResponseSchema>;`,
      mockRequest: {
        origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
        destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
        amount: 500000,
        currency: "IDR",
      },
      mockResponse: {
        success: true,
        data: {
          id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005099",
          origin_location: {
            id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
            code: "CIAN",
            name: "Cianjur",
          },
          destination_location: {
            id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
            code: "CIAW",
            name: "Ciawi",
          },
          amount: "500000.00",
          currency: "IDR",
          is_active: true,
        },
      },
      exports: [],
    }),
  },
  {
    service: "master-data",
    endpoint: "travel-allowance-rates-update",
    method: "PATCH",
    routePath: "master-data/travel-allowance-rates/[id]",
    roles: ["super_admin"],
    summary: "Uang Jalan — update",
    hasPathParams: ["id"],
    requestType: "TravelAllowanceRatesUpdateRequest",
    responseType: "TravelAllowanceRatesUpdateResponse",
    schemaBody: schemaFile({
      imports: [
        `import { travelAllowanceRateSchema, travelAllowanceRatePatchSchema } from "../master-data.schema";`,
      ],
      requestSchema: `export const travelAllowanceRatesUpdateRequestSchema = travelAllowanceRatePatchSchema;
export type TravelAllowanceRatesUpdateRequest = z.infer<typeof travelAllowanceRatesUpdateRequestSchema>;`,
      responseSchema: `export const travelAllowanceRatesUpdateResponseSchema = z.object({ success: z.literal(true), data: travelAllowanceRateSchema });
export type TravelAllowanceRatesUpdateResponse = z.infer<typeof travelAllowanceRatesUpdateResponseSchema>;`,
      mockRequest: { amount: 525000 },
      mockResponse: {
        success: true,
        data: {
          id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005001",
          origin_location: {
            id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
            code: "CIAN",
            name: "Cianjur",
          },
          destination_location: {
            id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
            code: "CIAW",
            name: "Ciawi",
          },
          amount: "525000.00",
          currency: "IDR",
          is_active: true,
        },
      },
      exports: [],
    }),
  },
  {
    service: "master-data",
    endpoint: "travel-allowance-rates-delete",
    method: "DELETE",
    routePath: "master-data/travel-allowance-rates/[id]",
    roles: ["super_admin"],
    summary: "Uang Jalan — soft delete",
    hasPathParams: ["id"],
    responseType: "TravelAllowanceRatesDeleteResponse",
    schemaBody: schemaFile({
      responseSchema: `export const travelAllowanceRatesDeleteResponseSchema = z.object({ success: z.literal(true), data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }) });
export type TravelAllowanceRatesDeleteResponse = z.infer<typeof travelAllowanceRatesDeleteResponseSchema>;`,
      mockResponse: {
        success: true,
        data: { id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005001", is_active: false },
      },
      exports: [],
    }),
  },
  {
    service: "master-data",
    endpoint: "travel-allowance-rates-lookup",
    method: "GET",
    routePath: "master-data/travel-allowance-rates/lookup",
    roles: ["fieldman_1", "fieldman_2", "super_admin"],
    summary: "Lookup amount by (origin_location_id, destination_location_id)",
    hasQuery: true,
    responseType: "TravelAllowanceRatesLookupResponse",
    schemaBody: schemaFile({
      responseSchema: `export const travelAllowanceRatesLookupResponseSchema = z.object({ success: z.literal(true), data: z.object({ amount: z.number().int(), currency: z.string() }) });
export type TravelAllowanceRatesLookupResponse = z.infer<typeof travelAllowanceRatesLookupResponseSchema>;`,
      mockResponse: { success: true, data: { amount: 500000, currency: "IDR" } },
      exports: [],
    }),
  },
);

// Users — same CRUD plus force-logout.
endpoints.push(
  {
    service: "master-data",
    endpoint: "users-list",
    method: "GET",
    routePath: "master-data/users",
    roles: ["super_admin"],
    summary: "User — list",
    hasQuery: true,
    responseType: "UsersListResponse",
    schemaBody: schemaFile({
      imports: [`import { userSchema } from "../master-data.schema";`],
      responseSchema: `export const usersListResponseSchema = z.object({ success: z.literal(true), data: z.array(userSchema), meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }) });
export type UsersListResponse = z.infer<typeof usersListResponseSchema>;`,
      mockResponse: {
        success: true,
        data: [
          {
            id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
            name: "Super Admin 1",
            username: "Admin1",
            role: "super_admin",
            is_active: true,
          },
        ],
        meta: { page: 1, limit: 20, total: 1 },
      },
      exports: [],
    }),
  },
  {
    service: "master-data",
    endpoint: "users-create",
    method: "POST",
    routePath: "master-data/users",
    roles: ["super_admin"],
    summary: "User — create",
    requestType: "UsersCreateRequest",
    responseType: "UsersCreateResponse",
    schemaBody: schemaFile({
      imports: [`import { userSchema, userCreateSchema } from "../master-data.schema";`],
      requestSchema: `export const usersCreateRequestSchema = userCreateSchema;
export type UsersCreateRequest = z.infer<typeof usersCreateRequestSchema>;`,
      responseSchema: `export const usersCreateResponseSchema = z.object({ success: z.literal(true), data: userSchema });
export type UsersCreateResponse = z.infer<typeof usersCreateResponseSchema>;`,
      mockRequest: {
        name: "Super Admin 2",
        username: "Admin2",
        password: "Admin123!",
        role: "super_admin",
      },
      mockResponse: {
        success: true,
        data: {
          id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002",
          name: "Super Admin 2",
          username: "Admin2",
          role: "super_admin",
          is_active: true,
        },
      },
      exports: [],
    }),
  },
  {
    service: "master-data",
    endpoint: "users-update",
    method: "PATCH",
    routePath: "master-data/users/[id]",
    roles: ["super_admin"],
    summary: "User — update",
    hasPathParams: ["id"],
    requestType: "UsersUpdateRequest",
    responseType: "UsersUpdateResponse",
    schemaBody: schemaFile({
      imports: [`import { userSchema, userPatchSchema } from "../master-data.schema";`],
      requestSchema: `export const usersUpdateRequestSchema = userPatchSchema;
export type UsersUpdateRequest = z.infer<typeof usersUpdateRequestSchema>;`,
      responseSchema: `export const usersUpdateResponseSchema = z.object({ success: z.literal(true), data: userSchema });
export type UsersUpdateResponse = z.infer<typeof usersUpdateResponseSchema>;`,
      mockRequest: { role: "fieldman_2" },
      mockResponse: {
        success: true,
        data: {
          id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002",
          name: "Super Admin 2",
          username: "Admin2",
          role: "fieldman_2",
          is_active: true,
        },
      },
      exports: [],
    }),
  },
  {
    service: "master-data",
    endpoint: "users-delete",
    method: "DELETE",
    routePath: "master-data/users/[id]",
    roles: ["super_admin"],
    summary: "User — soft delete + force-logout every refresh token",
    hasPathParams: ["id"],
    responseType: "UsersDeleteResponse",
    schemaBody: schemaFile({
      responseSchema: `export const usersDeleteResponseSchema = z.object({ success: z.literal(true), data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }) });
export type UsersDeleteResponse = z.infer<typeof usersDeleteResponseSchema>;`,
      mockResponse: {
        success: true,
        data: { id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002", is_active: false },
      },
      exports: [],
    }),
  },
  {
    service: "master-data",
    endpoint: "users-force-logout",
    method: "POST",
    routePath: "master-data/users/[id]/force-logout",
    roles: ["super_admin"],
    summary: "Invalidate every outstanding session for a user",
    hasPathParams: ["id"],
    responseType: "UsersForceLogoutResponse",
    schemaBody: schemaFile({
      responseSchema: `export const usersForceLogoutResponseSchema = z.object({ success: z.literal(true), data: z.object({ user_id: z.string().uuid(), invalidated_tokens: z.number().int() }) });
export type UsersForceLogoutResponse = z.infer<typeof usersForceLogoutResponseSchema>;`,
      mockResponse: {
        success: true,
        data: { user_id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002", invalidated_tokens: 1 },
      },
      exports: [],
    }),
  },
);

// --- Write files ----------------------------------------------------------

function write(rel: string, contents: string): void {
  const abs = join(ROOT, rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, contents);
}

// Group route exports by URL path (multiple verbs may share a single route.ts).
const routeByPath = new Map<string, string[]>();

for (const ep of endpoints) {
  slug = ep.endpoint;
  const moduleDir = `src/modules/${ep.service}/${ep.endpoint}`;
  const camelName = camel(ep.endpoint);

  write(`${moduleDir}/${slug}.schema.ts`, ep.schemaBody);
  write(`${moduleDir}/${slug}.service.ts`, serviceFile(camelName, ep.responseType));
  write(`${moduleDir}/${slug}.handler.ts`, handlerFile(camelName));
  write(`${moduleDir}/${slug}.test.ts`, testFile(camelName));

  const block = routeFile({
    method: ep.method,
    modulePath: `@/modules/${ep.service}/${ep.endpoint}`,
    camelName,
    responseType: ep.responseType,
    requestType: ep.requestType,
    roles: ep.roles,
    summary: ep.summary,
    tag: ep.service,
  });

  const existing = routeByPath.get(ep.routePath) ?? [];
  existing.push(block);
  routeByPath.set(ep.routePath, existing);
}

for (const [path, blocks] of routeByPath) {
  // Each block has its own `import { withRbac }` line. When a route file
  // hosts multiple verbs (e.g. GET + POST /work-orders), strip duplicates so
  // we emit the import exactly once at the top of the file.
  const seenImports = new Set<string>();
  const dedupedBlocks: string[] = [];
  for (const block of blocks) {
    const filtered = block
      .split("\n")
      .filter((line) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith("import ")) return true;
        if (seenImports.has(trimmed)) return false;
        seenImports.add(trimmed);
        return true;
      })
      .join("\n");
    dedupedBlocks.push(filtered);
  }
  write(`src/app/api/v1/${path}/route.ts`, dedupedBlocks.join("\n"));
}

console.log(`Generated ${endpoints.length} endpoints across ${routeByPath.size} route files.`);

// Sanity check: ensure nothing was skipped.
if (!existsSync(join(ROOT, "src/lib/api-envelope.ts"))) {
  console.error("\nMissing dependency: src/lib/api-envelope.ts");
  console.error("Create it before re-running this generator. Suggested content:");
  console.error(`
import type { z } from "@/lib/zod";
export function successEnvelope<T extends z.ZodTypeAny>(data: T) {
  return z.object({ success: z.literal(true), data });
}
`);
}
