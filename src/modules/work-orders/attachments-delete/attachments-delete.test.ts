import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NotFoundError, ForbiddenError } from "@/lib/errors";

let mockAttachmentResult: { id: string; category: string; isCurrent: boolean } | null = null;
let mockUpdatedCount = 0;

mock.module("@/db/client", () => {
  const chain = {
    select: () => chain,
    from: () => chain,
    where: () => chain,
    limit: () => {
      return Promise.resolve(mockAttachmentResult ? [mockAttachmentResult] : []);
    },
    update: () => chain,
    set: () => {
      mockUpdatedCount++;
      return chain;
    },
  };
  return {
    db: {
      ...chain,
      transaction: (fn: (tx: unknown) => unknown) => fn(chain),
    },
  };
});

const { attachmentsDeleteService } = await import("./attachments-delete.service");

describe("attachmentsDeleteService", () => {
  beforeEach(() => {
    mockAttachmentResult = null;
    mockUpdatedCount = 0;
  });

  it("throws NotFoundError if attachment does not exist or belongs to another work order", async () => {
    mockAttachmentResult = null;
    await expect(
      attachmentsDeleteService({ workOrderId: "wo-uuid", attachmentId: "att-uuid" }),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ForbiddenError if trying to delete a mandatory category", async () => {
    mockAttachmentResult = {
      id: "att-uuid",
      category: "surat_jalan_perusahaan",
      isCurrent: true,
    };

    await expect(
      attachmentsDeleteService({ workOrderId: "wo-uuid", attachmentId: "att-uuid" }),
    ).rejects.toThrow(ForbiddenError);
    expect(mockUpdatedCount).toBe(0);
  });

  it("soft-deletes attachment if category is 'others'", async () => {
    mockAttachmentResult = {
      id: "att-uuid",
      category: "others",
      isCurrent: true,
    };

    await attachmentsDeleteService({
      workOrderId: "wo-uuid",
      attachmentId: "att-uuid",
    });

    expect(mockUpdatedCount).toBe(1);
  });
});
