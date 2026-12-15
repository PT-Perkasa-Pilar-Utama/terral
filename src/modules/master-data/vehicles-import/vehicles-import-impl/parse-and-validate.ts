import { parseExcel, BadRequestError } from "../../bulk/bulk.utils";
import { vehicleCreateSchema } from "../../master-data.schema";
import type { ParsedVehicleRow } from "./types";

function mapExcelTypeToEnum(val: string): "internal" | "external" | null {
  const v = val.trim().toLowerCase();
  if (v === "internal") return "internal";
  if (v === "external") return "external";
  return null;
}

export async function parseAndValidateVehicles(
  fileBuffer: Buffer,
  validationConflicts: Array<{ row: number; key: string; field?: string; message: string }>,
  duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }>,
): Promise<ParsedVehicleRow[]> {
  const rawRows = await parseExcel(fileBuffer);
  if (rawRows.length === 0) {
    throw new BadRequestError("INVALID_FILE_FORMAT", "File import kosong atau tidak valid");
  }

  const parsedRows: ParsedVehicleRow[] = [];
  const seenPlates = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const rawPlate = typeof raw["Nopol Kendaraan"] === "string" ? raw["Nopol Kendaraan"] : "";
    const rawCategory = typeof raw["Jenis Kendaraan"] === "string" ? raw["Jenis Kendaraan"] : "";
    const rawType = typeof raw["Kategori Kendaraan"] === "string" ? raw["Kategori Kendaraan"] : "";
    const rawCapacity = typeof raw["Kapasitas (ton)"] === "string" ? raw["Kapasitas (ton)"] : "";
    const rawLength = typeof raw["P (CM)"] === "string" ? raw["P (CM)"] : "";
    const rawWidth = typeof raw["L (CM)"] === "string" ? raw["L (CM)"] : "";
    const rawHeight = typeof raw["T (CM)"] === "string" ? raw["T (CM)"] : "";
    let rawVolume = "";
    if (typeof raw["Volume (M3)"] === "string") {
      rawVolume = raw["Volume (M3)"];
    } else if (typeof raw["Volume (M3)"] === "number") {
      rawVolume = String(raw["Volume (M3)"]);
    }
    const rawSupplierName =
      typeof raw["Nama Pemasok Kendaraan"] === "string" ? raw["Nama Pemasok Kendaraan"] : "";

    const type = mapExcelTypeToEnum(rawType);
    if (!type) {
      validationConflicts.push({
        row: rowNum,
        key: rawPlate || `Baris ${rowNum}`,
        field: "vehicle_type",
        message: "Kategori kendaraan harus 'internal' atau 'external'",
      });
      continue;
    }

    const payload: Record<string, unknown> = {
      plate_number: rawPlate,
      vehicle_type: type,
      vehicle_category: rawCategory,
      capacity: rawCapacity || null,
    };

    if (rawLength) payload.length_cm = parseInt(rawLength, 10);
    if (rawWidth) payload.width_cm = parseInt(rawWidth, 10);
    if (rawHeight) payload.height_cm = parseInt(rawHeight, 10);
    if (rawVolume) payload.volume_m3 = parseFloat(rawVolume.replace(",", "."));

    const parsed = vehicleCreateSchema.safeParse(payload);
    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: rawPlate || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    // Apply exact business check for external vehicle requiring supplier
    if (type === "external" && !rawSupplierName.trim()) {
      validationConflicts.push({
        row: rowNum,
        key: parsed.data.plate_number,
        field: "supplier_id",
        message: "Pemasok wajib diisi untuk kendaraan eksternal",
      });
      continue;
    }

    if (type === "internal" && rawSupplierName.trim()) {
      validationConflicts.push({
        row: rowNum,
        key: parsed.data.plate_number,
        field: "supplier_id",
        message: "Pemasok tidak boleh diisi untuk kendaraan internal",
      });
      continue;
    }

    const normPlate = parsed.data.plate_number;

    if (seenPlates.has(normPlate.toLowerCase())) {
      duplicateConflicts.push({
        row: rowNum,
        key: normPlate,
        field: "plate_number",
        message: "Nopol Kendaraan terduplikasi di dalam file",
      });
      continue;
    }
    seenPlates.add(normPlate.toLowerCase());

    parsedRows.push({
      rowNumber: rowNum,
      plateNumber: normPlate,
      vehicleType: type,
      vehicleCategory: rawCategory,
      capacity: parsed.data.capacity || null,
      lengthCm: parsed.data.length_cm || null,
      widthCm: parsed.data.width_cm || null,
      heightCm: parsed.data.height_cm || null,
      volumeM3: parsed.data.volume_m3 || null,
      supplierName: type === "external" ? rawSupplierName.trim() : null,
    });
  }

  return parsedRows;
}
