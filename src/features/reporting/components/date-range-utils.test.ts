import { describe, it, expect } from "bun:test";
import {
  MONTH_NAMES,
  DAY_NAMES,
  MAX_DATE_RANGE_DAYS,
  MAX_DATE_DIFF_DAYS,
  getEarliestSelectableDate,
  isDateDisabled,
  validateDateRange,
  formatDisplayDate,
  calculateDaysBetween,
  getDefaultDateRange,
  parseYearMonth,
  toIsoDate,
} from "./date-range-utils";

describe("date-range-utils (FE-S5-02 / AC-R03.*)", () => {
  const referenceToday = "2026-10-13";

  describe("Constants", () => {
    it("defines 62 inclusive days and a maximum difference of 61", () => {
      expect(MAX_DATE_RANGE_DAYS).toBe(62);
      expect(MAX_DATE_DIFF_DAYS).toBe(61);
    });
  });

  describe("AC-R03.01: 62-day selectable window bound (inclusive of today)", () => {
    it("calculates earliest selectable date as 61 days before today (13 Agustus 2026)", () => {
      const earliest = getEarliestSelectableDate(referenceToday);
      expect(earliest).toBe("2026-08-13");
      expect(calculateDaysBetween(earliest, referenceToday)).toBe(61);
      // inclusive count: both ends counted = 62 days
      expect(calculateDaysBetween(earliest, referenceToday) + 1).toBe(62);
    });

    it("enables all dates within the 62-day window (13 Agustus to 13 Oktober 2026)", () => {
      expect(isDateDisabled("2026-08-13", referenceToday)).toBe(false);
      expect(isDateDisabled("2026-09-01", referenceToday)).toBe(false);
      expect(isDateDisabled("2026-10-01", referenceToday)).toBe(false);
      expect(isDateDisabled("2026-10-13", referenceToday)).toBe(false);
    });

    it("disables dates outside the 62-day window", () => {
      expect(isDateDisabled("2026-08-12", referenceToday)).toBe(true);
      expect(isDateDisabled("2026-08-11", referenceToday)).toBe(true);
      expect(isDateDisabled("2026-08-01", referenceToday)).toBe(true);
    });

    it("disables dates in the future", () => {
      expect(isDateDisabled("2026-10-14", referenceToday)).toBe(true);
      expect(isDateDisabled("2026-11-01", referenceToday)).toBe(true);
    });
  });

  describe("AC-R03.01 (boundary): off-by-one with today = 28 Oktober 2026", () => {
    const today = "2026-10-28";

    it("earliest selectable date is 28 Agustus 2026", () => {
      expect(getEarliestSelectableDate(today)).toBe("2026-08-28");
    });

    it("enables 28 Agustus and disables 27 Agustus", () => {
      expect(isDateDisabled("2026-08-28", today)).toBe(false);
      expect(isDateDisabled("2026-08-27", today)).toBe(true);
    });

    it("accepts 28/08 to 28/10 (62 days inclusive) and rejects from 27/08", () => {
      expect(validateDateRange("2026-08-28", "2026-10-28", today)).toBeNull();
      expect(validateDateRange("2026-08-27", "2026-10-28", today)).toBe(
        "Rentang tanggal maksimal adalah 62 hari",
      );
    });
  });

  describe("AC-R03.02: Forbid dates older than 62 days", () => {
    it("forbids clicking on 31 Juli 2026 when today is 13 Oktober 2026", () => {
      expect(isDateDisabled("2026-07-31", referenceToday)).toBe(true);
    });
  });

  describe("AC-R03.03: 62-day maximum span acceptance (inclusive)", () => {
    it("accepts a span of exactly 62 days inclusive (difference of 61)", () => {
      const error = validateDateRange("2026-08-13", "2026-10-13", referenceToday);
      expect(error).toBeNull();
      expect(calculateDaysBetween("2026-08-13", "2026-10-13")).toBe(61);
    });

    it("formats 62-day range as 13/08/26 - 13/10/26", () => {
      const fromFormatted = formatDisplayDate("2026-08-13");
      const toFormatted = formatDisplayDate("2026-10-13");
      expect(`${fromFormatted} - ${toFormatted}`).toBe("13/08/26 - 13/10/26");
    });

    it("rejects a span of 63 days inclusive (difference of 62)", () => {
      const error = validateDateRange("2026-08-12", "2026-10-13", referenceToday);
      expect(error).toBe("Rentang tanggal maksimal adalah 62 hari");
    });

    it("rejects a span far exceeding 62 days", () => {
      const error = validateDateRange("2026-08-01", "2026-10-15", "2026-10-15");
      expect(error).toBe("Rentang tanggal maksimal adalah 62 hari");
    });

    it("rejects a start date older than 62 days even when the span is short", () => {
      const error = validateDateRange("2026-08-12", "2026-09-01", referenceToday);
      expect(error).toBe("Tanggal awal tidak boleh lebih dari 62 hari yang lalu");
    });

    it("accepts a start date exactly on the oldest selectable day with a short span", () => {
      const error = validateDateRange("2026-08-13", "2026-09-01", referenceToday);
      expect(error).toBeNull();
    });
  });

  describe("AC-R03.04: Single day range acceptance", () => {
    it("accepts single day where date_from equals date_to", () => {
      const error = validateDateRange("2026-10-12", "2026-10-12", referenceToday);
      expect(error).toBeNull();
      expect(calculateDaysBetween("2026-10-12", "2026-10-12")).toBe(0);
    });

    it("formats single day range as 12/10/26 - 12/10/26", () => {
      const formatted = formatDisplayDate("2026-10-12");
      expect(`${formatted} - ${formatted}`).toBe("12/10/26 - 12/10/26");
    });
  });

  describe("AC-R03.05: End date earlier than start date", () => {
    it("returns error message when date_to is before date_from", () => {
      const error = validateDateRange("2026-10-10", "2026-10-05", referenceToday);
      expect(error).toBe("Tanggal akhir tidak boleh lebih awal dari tanggal awal");
    });
  });

  describe("Default date range", () => {
    it("defaults to current calendar month (day 1 to today)", () => {
      const range = getDefaultDateRange("2026-10-13");
      expect(range.dateFrom).toBe("2026-10-01");
      expect(range.dateTo).toBe("2026-10-13");
    });
  });

  describe("Month labels and parsing", () => {
    it("contains Indonesian month names with Oktober at index 9", () => {
      expect(MONTH_NAMES[9]).toBe("Oktober");
      expect(MONTH_NAMES.length).toBe(12);
    });

    it("contains Indonesian day abbreviations starting with Min", () => {
      expect(DAY_NAMES).toEqual(["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]);
    });

    it("parses year and month correctly", () => {
      const { year, month } = parseYearMonth("2026-10-13");
      expect(year).toBe(2026);
      expect(month).toBe(9); // 0-indexed: 9 = Oktober
    });

    it("formats ISO date string properly with zero padding", () => {
      expect(toIsoDate(2026, 9, 5)).toBe("2026-10-05");
      expect(toIsoDate(2026, 0, 1)).toBe("2026-01-01");
    });
  });
});
