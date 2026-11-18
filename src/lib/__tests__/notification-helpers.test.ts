import { describe, it, expect } from "bun:test";
import { notifyImportError, MAX_NOTIFICATION_DETAILS } from "@/lib/notification-helpers";
import type { NewNotification } from "@/contexts/notification-context";

function collect(): { calls: NewNotification[]; add: (input: NewNotification) => void } {
  const calls: NewNotification[] = [];
  return { calls, add: (input) => calls.push(input) };
}

describe("notifyImportError", () => {
  it("recovers row/key/field from runtime details", () => {
    const { calls, add } = collect();
    notifyImportError(add, "Pelanggan", [
      { row: 2, key: "name", field: "name", message: "Wajib diisi" },
      { row: 5, message: "Terduplikasi" },
    ]);

    expect(calls.length).toBe(1);
    expect(calls[0]?.title).toBe("Import Pelanggan gagal");
    expect(calls[0]?.type).toBe("import_error");
    expect(calls[0]?.body).toBe("2 kesalahan ditemukan pada file import.");
    expect(calls[0]?.details).toEqual([
      { row: 2, key: "name", field: "name", message: "Wajib diisi" },
      { row: 5, message: "Terduplikasi" },
    ]);
  });

  it("drops entries without a string message and ignores wrong-typed optionals", () => {
    const { calls, add } = collect();
    notifyImportError(add, "Material", [
      null,
      "x",
      { row: 1 },
      { row: "3", message: "Salah tipe baris" },
    ]);
    expect(calls[0]?.details).toEqual([{ message: "Salah tipe baris" }]);
  });

  it("does nothing for non-arrays and empty/invalid arrays", () => {
    const { calls, add } = collect();
    notifyImportError(add, "Material", undefined);
    notifyImportError(add, "Material", { message: "x" });
    notifyImportError(add, "Material", []);
    notifyImportError(add, "Material", [{ row: 1 }]);
    expect(calls.length).toBe(0);
  });

  it("caps details and says so in the body", () => {
    const { calls, add } = collect();
    const many = Array.from({ length: MAX_NOTIFICATION_DETAILS + 20 }, (_, i) => ({
      row: i + 2,
      message: "Tidak valid",
    }));
    notifyImportError(add, "Kendaraan", many);
    expect(calls[0]?.details?.length).toBe(MAX_NOTIFICATION_DETAILS);
    expect(calls[0]?.body).toContain(`menampilkan ${MAX_NOTIFICATION_DETAILS} pertama`);
  });
});
