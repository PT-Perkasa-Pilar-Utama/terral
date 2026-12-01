import { describe, it, expect } from "bun:test";
import {
  formatRelativeTime,
  stripDeletedSuffix,
  tokenizeSearch,
  todayJakarta,
  formatDateTime,
} from "../utils";

describe("stripDeletedSuffix", () => {
  it("removes soft delete suffixes starting with _d_ followed by alphanumeric characters", () => {
    expect(stripDeletedSuffix("GABUNGAN_d_mrn192pt")).toBe("GABUNGAN");
    expect(stripDeletedSuffix("Perusahaan_d_12345")).toBe("Perusahaan");
    expect(stripDeletedSuffix("SUPP0001_d_jpt6x5kw")).toBe("SUPP0001");
  });

  it("does not alter names that do not end with a soft delete suffix", () => {
    expect(stripDeletedSuffix("GABUNGAN")).toBe("GABUNGAN");
    expect(stripDeletedSuffix("GABUNGAN_d_")).toBe("GABUNGAN_d_");
    expect(stripDeletedSuffix("GABUNGAN_d")).toBe("GABUNGAN_d");
    expect(stripDeletedSuffix("GABUNGAN_d_123_test")).toBe("GABUNGAN_d_123_test");
  });

  it("handles null, undefined, or empty strings gracefully while preserving nullability", () => {
    expect(stripDeletedSuffix(null)).toBe(null);
    expect(stripDeletedSuffix(undefined)).toBe(undefined);
    expect(stripDeletedSuffix("")).toBe("");
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-11-17T12:00:00.000Z");
  const ago = (ms: number): string => new Date(now.getTime() - ms).toISOString();
  const MIN = 60_000;
  const HOUR = 60 * MIN;

  it("returns Baru saja under a minute and for future timestamps", () => {
    expect(formatRelativeTime(ago(30_000), now)).toBe("Baru saja");
    expect(formatRelativeTime(ago(-5 * MIN), now)).toBe("Baru saja");
  });
  it("returns minutes", () => expect(formatRelativeTime(ago(5 * MIN), now)).toBe("5 mnt lalu"));
  it("returns hours", () => expect(formatRelativeTime(ago(3 * HOUR), now)).toBe("3 jam lalu"));
  it("returns Kemarin between 24 and 48 hours", () =>
    expect(formatRelativeTime(ago(30 * HOUR), now)).toBe("Kemarin"));
  it("returns days under a week", () =>
    expect(formatRelativeTime(ago(72 * HOUR), now)).toBe("3 hari lalu"));
  it("falls back to a date after a week", () =>
    expect(formatRelativeTime(ago(10 * 24 * HOUR), now)).toMatch(/^\d{2}-\d{2}-\d{4}$/));
  it("returns empty string for invalid input", () =>
    expect(formatRelativeTime("not-a-date", now)).toBe(""));
});

describe("tokenizeSearch", () => {
  it("returns empty array for empty or whitespace-only strings", () => {
    expect(tokenizeSearch("")).toEqual([]);
    expect(tokenizeSearch("   ")).toEqual([]);
    expect(tokenizeSearch("\t \n ")).toEqual([]);
  });

  it("splits query by spaces and lowercases each token", () => {
    expect(tokenizeSearch("Budi Hino")).toEqual(["budi", "hino"]);
    expect(tokenizeSearch("  KAYU   batu   Pasir  ")).toEqual(["kayu", "batu", "pasir"]);
  });

  it("caps token count at 10 by default", () => {
    const input = "one two three four five six seven eight nine ten eleven twelve";
    const tokens = tokenizeSearch(input);
    expect(tokens).toHaveLength(10);
    expect(tokens).toEqual([
      "one",
      "two",
      "three",
      "four",
      "five",
      "six",
      "seven",
      "eight",
      "nine",
      "ten",
    ]);
  });

  it("respects custom maxTokens parameter", () => {
    expect(tokenizeSearch("alpha beta gamma delta", 2)).toEqual(["alpha", "beta"]);
  });
});

describe("todayJakarta", () => {
  it("returns YYYY-MM-DD format for current date in Asia/Jakarta", () => {
    const today = todayJakarta();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("correctly handles timezone crossing (Asia/Jakarta is UTC+7)", () => {
    // 2026-01-10 18:30 UTC = 2026-01-11 01:30 WIB
    const d1 = new Date("2026-01-10T18:30:00.000Z");
    expect(todayJakarta(d1)).toBe("2026-01-11");

    // 2026-01-10 16:59 UTC = 2026-01-10 23:59 WIB
    const d2 = new Date("2026-01-10T16:59:00.000Z");
    expect(todayJakarta(d2)).toBe("2026-01-10");
  });
});

describe("formatDateTime", () => {
  it("returns '-' when input is null or empty string", () => {
    expect(formatDateTime(null)).toBe("-");
    expect(formatDateTime("")).toBe("-");
  });

  it("formats valid ISO string to DD-MM-YYYY HH:mm", () => {
    const d = new Date(2026, 0, 10, 9, 15);
    expect(formatDateTime(d.toISOString())).toBe("10-01-2026 09:15");
  });
});
