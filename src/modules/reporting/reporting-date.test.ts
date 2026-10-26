import { describe, it, expect } from "bun:test";
import { ValidationError } from "@/lib/errors";
import { validateDateWindow, getTodayInJakarta } from "./reporting-date";

describe("Reporting: Date Window Validation", () => {
  const today = getTodayInJakarta();

  it("throws ValidationError when date_to is before date_from (AC-R03.05, AC-R09.05)", () => {
    expect(() => {
      validateDateWindow("2026-10-10", "2026-10-05", today);
    }).toThrow(new ValidationError("Tanggal akhir tidak boleh lebih awal dari tanggal awal"));
  });

  it("throws ValidationError when date range exceeds 62 days", () => {
    expect(() => {
      validateDateWindow("2026-08-01", "2026-10-15", "2026-10-15");
    }).toThrow(new ValidationError("Rentang tanggal maksimal 62 hari"));
  });

  it("throws ValidationError when date_from is more than 62 days before today", () => {
    expect(() => {
      validateDateWindow("2026-07-01", "2026-07-20", "2026-10-19");
    }).toThrow(new ValidationError("Tanggal awal tidak boleh lebih dari 62 hari yang lalu"));
  });

  it("accepts valid date window within 62 days (AC-R09.03)", () => {
    expect(() => {
      validateDateWindow("2026-10-01", "2026-10-15", "2026-10-19");
    }).not.toThrow();
  });

  it("accepts a window that starts exactly 62 days before today (AC-R03.02)", () => {
    expect(() => {
      validateDateWindow("2026-08-15", "2026-10-15", "2026-10-16");
    }).not.toThrow();
  });

  it("throws ValidationError when date_to is in the future", () => {
    expect(() => {
      validateDateWindow("2026-10-10", "2026-10-20", "2026-10-19");
    }).toThrow(new ValidationError("Tanggal akhir tidak boleh melebihi hari ini"));
  });

  it("accepts single day range where date_from equals date_to (AC-R09.04)", () => {
    expect(() => {
      validateDateWindow("2026-10-15", "2026-10-15", "2026-10-19");
    }).not.toThrow();
  });

  it("throws ValidationError for malformed date formats", () => {
    expect(() => {
      validateDateWindow("invalid-date", "2026-10-15", today);
    }).toThrow(new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)"));

    expect(() => {
      validateDateWindow("2026-10-01", "15-10-2026", today);
    }).toThrow(new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)"));
  });
});
