import { describe, it, expect } from "bun:test";
import { validateImportFile, exportToExcel, parseExcel, BadRequestError } from "./bulk.utils";

describe("validateImportFile", () => {
  it("allows .xlsx and .xls extensions", () => {
    const fileXlsx = new File(["dummy"], "data.xlsx", { type: "application/vnd.ms-excel" });
    const fileXls = new File(["dummy"], "data.xls", { type: "application/vnd.ms-excel" });
    expect(() => validateImportFile(fileXlsx)).not.toThrow();
    expect(() => validateImportFile(fileXls)).not.toThrow();
  });

  it("throws INVALID_FILE_FORMAT for other extensions", () => {
    const fileTxt = new File(["dummy"], "data.txt", { type: "text/plain" });
    expect(() => validateImportFile(fileTxt)).toThrow(
      new BadRequestError("INVALID_FILE_FORMAT", "Format file harus .xlsx atau .xls"),
    );
  });

  it("throws FILE_TOO_LARGE if size exceeds 5MB", () => {
    // 5MB + 1 byte
    const largeContent = new Uint8Array(5 * 1024 * 1024 + 1);
    const fileLarge = new File([largeContent], "data.xlsx", { type: "application/vnd.ms-excel" });
    expect(() => validateImportFile(fileLarge)).toThrow(
      new BadRequestError("FILE_TOO_LARGE", "Ukuran file maksimal 5 MB"),
    );
  });
});

describe("exportToExcel & parseExcel", () => {
  it("correctly exports and parses a simple sheet", async () => {
    const headers = ["Nama", "Umur", "Kota"];
    const data = [
      { Nama: "Alice", Umur: "25", Kota: "Jakarta" },
      { Nama: "Bob", Umur: "30", Kota: "Bandung" },
    ];

    const buffer = await exportToExcel("Test Sheet", headers, data);
    expect(buffer).toBeInstanceOf(Buffer);

    const parsed = await parseExcel(buffer);
    expect(parsed.length).toBe(2);
    expect(parsed[0]?.Nama).toBe("Alice");
    expect(parsed[0]?.Umur).toBe("25");
    expect(parsed[0]?.Kota).toBe("Jakarta");
    expect(parsed[0]?._rowNumber).toBe(2);
    expect(parsed[1]?.Nama).toBe("Bob");
    expect(parsed[1]?.Umur).toBe("30");
    expect(parsed[1]?.Kota).toBe("Bandung");
    expect(parsed[1]?._rowNumber).toBe(3);
  });
});
