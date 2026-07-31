import { describe, it, expect, beforeEach, mock } from "bun:test";
import { ConflictError } from "@/lib/errors";

// Define mock states
const mockState = {
  deliveryNoteExists: false,
  deliveryOrderExists: false,
};

// Reset mock states between tests
function resetMockState(): void {
  mockState.deliveryNoteExists = false;
  mockState.deliveryOrderExists = false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Recursive helper to traverse Drizzle query AST and check for column name
function hasColumnName(obj: unknown, name: string): boolean {
  if (!isRecord(obj)) return false;
  if ("name" in obj && obj.name === name) return true;
  if ("queryChunks" in obj && Array.isArray(obj.queryChunks)) {
    return obj.queryChunks.some((chunk: unknown) => hasColumnName(chunk, name));
  }
  if (Array.isArray(obj)) {
    return obj.some((item: unknown) => hasColumnName(item, name));
  }
  return false;
}

// Mock the database client
mock.module("@/db/client", () => {
  const selectMock = () => {
    return {
      from: () => {
        return {
          where: (condition: unknown) => {
            return {
              limit: async () => {
                const results: Array<{ id: string }> = [];

                const isNoteQuery = hasColumnName(condition, "delivery_note_number");
                const isOrderQuery = hasColumnName(condition, "delivery_order_number");

                if (isNoteQuery && mockState.deliveryNoteExists) {
                  results.push({ id: "existing-note-id" });
                } else if (isOrderQuery && mockState.deliveryOrderExists) {
                  results.push({ id: "existing-order-id" });
                }
                return results;
              },
            };
          },
        };
      },
    };
  };

  return {
    db: {
      select: selectMock,
    },
  };
});

// Import service after mock definitions
const { checkDuplicateService } = await import("./check-duplicate.service");

describe("POST /work-orders/check-duplicate validations and execution", () => {
  beforeEach(() => {
    resetMockState();
  });

  it("returns success if note and order are both unique", async () => {
    const result = await checkDuplicateService({
      delivery_note_number: "2600018",
      delivery_order_number: "260006",
      exclude_work_order_id: null,
    });

    expect(result.delivery_note_number).toBe("2600018");
    expect(result.delivery_order_number).toBe("260006");
    expect(result.is_duplicate_delivery_note).toBe(false);
    expect(result.is_duplicate_delivery_order).toBe(false);
  });

  it("throws ConflictError DUPLICATE_ENTRY when note and order both duplicate", async () => {
    mockState.deliveryNoteExists = true;
    mockState.deliveryOrderExists = true;

    await expect(
      checkDuplicateService({
        delivery_note_number: "2600018",
        delivery_order_number: "260006",
        exclude_work_order_id: null,
      }),
    ).rejects.toThrow(
      new ConflictError("DUPLICATE_ENTRY", "No. Surat Jalan dan No. DO sudah terpakai"),
    );
  });

  it("throws ConflictError DUPLICATE_DELIVERY_NOTE_NUMBER when note duplicates", async () => {
    mockState.deliveryNoteExists = true;
    mockState.deliveryOrderExists = false;

    await expect(
      checkDuplicateService({
        delivery_note_number: "2600018",
        delivery_order_number: "260006",
        exclude_work_order_id: null,
      }),
    ).rejects.toThrow(
      new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai"),
    );
  });

  it("throws ConflictError DUPLICATE_DELIVERY_ORDER_NUMBER when order duplicates", async () => {
    mockState.deliveryNoteExists = false;
    mockState.deliveryOrderExists = true;

    await expect(
      checkDuplicateService({
        delivery_note_number: "2600018",
        delivery_order_number: "260006",
        exclude_work_order_id: null,
      }),
    ).rejects.toThrow(
      new ConflictError("DUPLICATE_DELIVERY_ORDER_NUMBER", "No. DO sudah terpakai"),
    );
  });
});
