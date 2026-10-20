import type { ReportType } from "./export.constants";
import type { ReportingExportQuery } from "./export.schema";

export function computeExportVisibleColumns(
  report: ReportType,
  filters: ReportingExportQuery,
): string[] {
  const hidden = new Set<string>();

  switch (report) {
    case "purchase-haulage": {
      if (filters.supplier_id && filters.supplier_id.length === 1) hidden.add("nama_pemasok");
      if (filters.origin_id && filters.origin_id.length === 1) hidden.add("asal");
      if (filters.destination_id && filters.destination_id.length === 1) hidden.add("tujuan");

      const all = [
        "no",
        "tanggal",
        "nama_pemasok",
        "asal",
        "tujuan",
        "no_sj_bds",
        "nopol",
        "nama_material",
        "qty_ton",
        "qty_m3",
        "harsat",
        "dpp",
        "ppn",
        "total",
      ];
      return all.filter((c) => !hidden.has(c));
    }

    case "purchase-material": {
      if (filters.origin_id && filters.origin_id.length === 1) hidden.add("nama_pemasok");
      if (filters.material_id && filters.material_id.length === 1) hidden.add("nama_material");

      const all = [
        "no",
        "tanggal",
        "nama_pemasok",
        "no_do_bds",
        "no_sj_bds",
        "nopol",
        "nama_material",
        "qty_ton",
        "qty_m3",
        "harsat",
        "dpp",
        "ppn",
        "total",
      ];
      return all.filter((c) => !hidden.has(c));
    }

    case "sale-material": {
      if (filters.customer_id && filters.customer_id.length === 1) hidden.add("nama_pelanggan");

      const all = [
        "no",
        "tanggal",
        "nama_pelanggan",
        "no_sj_bds",
        "nopol",
        "nama_material",
        "qty_ton",
        "qty_m3",
        "harsat",
        "dpp",
        "ppn",
        "total",
      ];
      return all.filter((c) => !hidden.has(c));
    }

    case "sale-haulage": {
      if (filters.customer_id && filters.customer_id.length === 1) hidden.add("nama_pelanggan");
      if (filters.origin_id && filters.origin_id.length === 1) hidden.add("asal");
      if (filters.destination_id && filters.destination_id.length === 1) hidden.add("tujuan");

      const qType = filters.quantity_type ?? "all";
      if (qType === "loading") {
        hidden.add("qty_unloading_ton");
        hidden.add("qty_unloading_m3");
        hidden.add("selisih_ton");
        hidden.add("selisih_m3");
      } else if (qType === "unloading") {
        hidden.add("qty_loading_ton");
        hidden.add("qty_loading_m3");
        hidden.add("selisih_ton");
        hidden.add("selisih_m3");
      }

      const all = [
        "no",
        "tanggal",
        "nama_pelanggan",
        "asal",
        "tujuan",
        "no_sj_bds",
        "nopol",
        "nama_material",
        "qty_loading_ton",
        "qty_loading_m3",
        "qty_unloading_ton",
        "qty_unloading_m3",
        "selisih_ton",
        "selisih_m3",
        "harsat",
        "dpp",
        "ppn",
        "total",
      ];
      return all.filter((c) => !hidden.has(c));
    }

    case "travel-allowance": {
      if (filters.driver_id && filters.driver_id.length === 1) hidden.add("nama_sopir");
      if (filters.origin_id && filters.origin_id.length === 1) hidden.add("asal");
      if (filters.destination_id && filters.destination_id.length === 1) hidden.add("tujuan");

      const all = [
        "no",
        "tanggal",
        "nama_sopir",
        "nopol",
        "jenis_kendaraan",
        "no_sj_bds",
        "nama_material",
        "asal",
        "tujuan",
        "uang_jalan",
      ];
      return all.filter((c) => !hidden.has(c));
    }
  }
}
