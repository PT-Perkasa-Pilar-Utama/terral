import { describe, it, expect, mock, beforeEach } from "bun:test";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { workOrders, workOrderAttachments } from "@/db/schema";

const mockPresignedGetUrl = mock((key: string) => `https://s3.example.test/${key}`);

let lastTable: unknown = null;
let mockWorkOrderExists = true;
let mockAttachmentExists = true;

mock.module("@/db/client", () => {
  const chain = {
    select: () => chain,
    from: (table: unknown) => {
      lastTable = table;
      return chain;
    },
    where: () => chain,
    limit: () => {
      if (lastTable === workOrders) {
        return Promise.resolve(mockWorkOrderExists ? [{ id: "wo-id" }] : []);
      }
      if (lastTable === workOrderAttachments) {
        return Promise.resolve(mockAttachmentExists ? [{ id: "att-id" }] : []);
      }
      return Promise.resolve([]);
    },
  };
  return { db: chain };
});

mock.module("@/lib/s3", () => ({
  presignedGetUrl: mockPresignedGetUrl,
  putObject: mock(async () => {}),
  s3Key: (key: string) => `dev/${key}`,
  deleteObject: mock(async () => {}),
  __setS3ClientForTests: () => {},
}));

const { presignedService } = await import("./presigned.service");

describe("presignedService execution", () => {
  beforeEach(() => {
    mockWorkOrderExists = true;
    mockAttachmentExists = true;
  });

  it("generates presigned URL for key under allowed scope", async () => {
    const key = "work-orders/260110-0017/surat_jalan.pdf";
    const result = await presignedService({ key });

    expect(result.download_url).toBe(`https://s3.example.test/${key}`);
    expect(result.expires_at).toBeDefined();
  });

  it("throws ForbiddenError for keys outside allowed scopes", async () => {
    await expect(presignedService({ key: "malicious/unauthorized-file.txt" })).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("throws NotFoundError when the work order does not exist in DB", async () => {
    mockWorkOrderExists = false;
    const key = "work-orders/999999-9999/surat_jalan.pdf";
    await expect(presignedService({ key })).rejects.toThrow(
      new NotFoundError("Lampiran tidak ditemukan"),
    );
  });

  it("throws NotFoundError when the work order exists but the attachment is not registered in DB", async () => {
    mockAttachmentExists = false;
    const key = "work-orders/260110-0017/nonexistent_file.pdf";
    await expect(presignedService({ key })).rejects.toThrow(
      new NotFoundError("Lampiran tidak ditemukan"),
    );
  });
});
