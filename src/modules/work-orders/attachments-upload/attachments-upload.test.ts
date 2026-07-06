import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NotFoundError } from "@/lib/errors";

let mockAttachments: { id: string; version: number; originalName?: string }[] = [];
let mockInserted: {
  category: string;
  originalName: string;
  storedKey: string;
  version: number;
} | null = null;
let mockUpdatedCount = 0;
let mockWorkOrderExists = true;

mock.module("@/lib/s3", () => ({
  putObject: mock(async () => {}),
  presignedGetUrl: mock((key: string) => `https://s3.example.test/${key}`),
  s3Key: (key: string) => `dev/${key}`,
  deleteObject: mock(async () => {}),
  __setS3ClientForTests: () => {},
}));

function getTableName(table: unknown): string {
  if (table && (typeof table === "object" || typeof table === "function")) {
    const symbols = Object.getOwnPropertySymbols(table);
    const nameSymbol = symbols.find((s) => s.toString() === "Symbol(drizzle:Name)");
    if (nameSymbol && nameSymbol in table) {
      const val = Reflect.get(table, nameSymbol);
      if (typeof val === "string") return val;
    }
  }
  return "";
}

mock.module("@/db/client", () => {
  let lastQueryConditions: unknown = null;
  const selectMock = (_fields: unknown) => {
    return {
      from: (table: unknown) => {
        const tableName = getTableName(table);
        const chainMock: Record<string, unknown> = {
          innerJoin: () => chainMock,
          leftJoin: () => chainMock,
          where: (cond: unknown) => {
            lastQueryConditions = cond;
            return chainMock;
          },
          limit: () => chainMock,
          // eslint-disable-next-line unicorn/no-thenable
          then: (resolve: (val: unknown) => void) => {
            if (tableName === "work_orders") {
              return resolve(
                mockWorkOrderExists
                  ? [
                      {
                        id: "wo-uuid",
                        workOrderNumber: "260110-0017",
                        customer: { id: "cust-id", code: "C001", name: "Cust 1" },
                        originLocation: { id: "loc-1", name: "Origin" },
                        destinationLocation: { id: "loc-2", name: "Dest" },
                        vehicle: { id: "veh-1", plateNumber: "B 1234 ABC" },
                        driver: { id: "drv-1", name: "Driver" },
                        primaryVoucher: null,
                        additionalVoucher: null,
                        volume: null,
                      },
                    ]
                  : [],
              );
            }
            if (tableName === "work_order_attachments") {
              const values: unknown[] = [];
              const traverse = (item: unknown) => {
                if (!item || typeof item !== "object") return;
                const obj = item as Record<string, unknown>;
                if (Array.isArray(obj.queryChunks)) {
                  for (const child of obj.queryChunks) {
                    traverse(child);
                  }
                } else if (obj.value !== undefined && !Array.isArray(obj.value)) {
                  values.push(obj.value);
                } else if (obj.left || obj.right) {
                  traverse(obj.left);
                  traverse(obj.right);
                }
              };
              traverse(lastQueryConditions);

              const originalNameParam = values[3];
              let filtered = mockAttachments;
              if (originalNameParam !== undefined) {
                filtered = mockAttachments.filter(
                  (att) => !originalNameParam || att.originalName === originalNameParam,
                );
              }
              return resolve(filtered);
            }
            return resolve([]);
          },
        };
        return chainMock;
      },
    };
  };

  const insertMock = (_table: unknown) => {
    return {
      values: (val: {
        category: string;
        originalName: string;
        storedKey: string;
        version: number;
      }) => {
        mockInserted = val;
        return {
          returning: () => [
            {
              id: "attachment-uuid-123",
              category: mockInserted?.category ?? "",
              originalName: mockInserted?.originalName ?? "",
              storedKey: mockInserted?.storedKey ?? "",
              version: mockInserted?.version ?? 1,
              uploadedAt: new Date(),
            },
          ],
        };
      },
    };
  };

  const updateMock = (_table: unknown) => {
    return {
      set: () => {
        mockUpdatedCount++;
        return {
          where: () => {
            return Promise.resolve();
          },
        };
      },
    };
  };

  return {
    db: {
      select: selectMock,
      insert: insertMock,
      update: updateMock,
      transaction: (fn: (tx: unknown) => unknown) =>
        fn({ select: selectMock, insert: insertMock, update: updateMock }),
    },
  };
});

const { attachmentsUploadService } = await import("./attachments-upload.service");

describe("attachmentsUploadService", () => {
  beforeEach(() => {
    mockAttachments = [];
    mockInserted = null;
    mockUpdatedCount = 0;
    mockWorkOrderExists = true;
  });

  const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x01])], "file.pdf", {
    type: "application/pdf",
  });

  it("throws NotFoundError if work order does not exist", async () => {
    mockWorkOrderExists = false;
    await expect(
      attachmentsUploadService({
        workOrderId: "wo-uuid",
        category: "surat_jalan_perusahaan",
        file,
        uploadedBy: "user-uuid",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("inserts new attachment with version 1 if no existing attachment", async () => {
    mockAttachments = [];
    const result = await attachmentsUploadService({
      workOrderId: "wo-uuid",
      category: "surat_jalan_perusahaan",
      file,
      uploadedBy: "user-uuid",
    });

    expect(result.version).toBe(1);
    expect(mockInserted?.version).toBe(1);
    expect(mockUpdatedCount).toBe(0);
  });

  it("increments version and invalidates old attachment if it exists", async () => {
    mockAttachments = [{ id: "old-uuid", version: 2 }];
    const result = await attachmentsUploadService({
      workOrderId: "wo-uuid",
      category: "surat_jalan_perusahaan",
      file,
      uploadedBy: "user-uuid",
    });

    expect(result.version).toBe(3);
    expect(mockInserted?.version).toBe(3);
    expect(mockUpdatedCount).toBe(1);
  });

  it("increments version and invalidates old attachment of mandatory category even if the new file has a different name", async () => {
    mockAttachments = [{ id: "old-uuid", version: 1 }];
    const differentNameFile = new File(
      [new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x01])],
      "new_file_name.pdf",
      {
        type: "application/pdf",
      },
    );

    const result = await attachmentsUploadService({
      workOrderId: "wo-uuid",
      category: "surat_jalan_perusahaan",
      file: differentNameFile,
      uploadedBy: "user-uuid",
    });

    expect(result.version).toBe(2);
    expect(mockInserted?.version).toBe(2);
    expect(mockInserted?.originalName).toBe("new_file_name.pdf");
    expect(mockUpdatedCount).toBe(1);
  });

  it("does not invalidate existing others attachments if uploading a new others attachment with a different name", async () => {
    mockAttachments = [{ id: "old-uuid", version: 1, originalName: "old_others.pdf" }];
    const differentNameFile = new File(
      [new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x01])],
      "new_others.pdf",
      {
        type: "application/pdf",
      },
    );

    const result = await attachmentsUploadService({
      workOrderId: "wo-uuid",
      category: "others",
      file: differentNameFile,
      uploadedBy: "user-uuid",
    });

    expect(result.version).toBe(1);
    expect(mockInserted?.version).toBe(1);
    expect(mockInserted?.originalName).toBe("new_others.pdf");
    expect(mockUpdatedCount).toBe(0); // Should NOT invalidate!
  });
});
