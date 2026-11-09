import { describe, it, expect } from "bun:test";
import { renderToString } from "react-dom/server";
import { DateRangeFilter } from "./date-range-filter";
import { DateRangePopover } from "./date-range-popover";

function getDayButtonTag(html: string, iso: string): string {
  const match = html.match(new RegExp(`<button[^>]*date-picker-day-${iso}[^>]*>`));
  return match ? match[0] : "";
}

describe("DateRangeFilter and DateRangePopover (FE-S5-02 / AC-R03.*)", () => {
  const referenceToday = "2026-10-13";

  it("renders trigger with default label 'Tanggal' and aria-label 'Filter Tanggal' (AC-R03.01)", () => {
    const html = renderToString(
      <DateRangeFilter
        dateFrom="2026-10-01"
        dateTo="2026-10-13"
        onDateChange={() => {}}
        referenceToday={referenceToday}
      />,
    );

    expect(html).toContain("Tanggal");
    expect(html).toContain('aria-label="Filter Tanggal"');
    expect(html).toContain("01/10/26 - 13/10/26");
  });

  it("renders 62-day (inclusive) date range in trigger display without error (AC-R03.03)", () => {
    const html = renderToString(
      <DateRangeFilter
        dateFrom="2026-08-13"
        dateTo="2026-10-13"
        onDateChange={() => {}}
        referenceToday={referenceToday}
      />,
    );

    expect(html).toContain("13/08/26 - 13/10/26");
    expect(html).not.toContain('role="alert"');
  });

  it("renders error for a 63-day (inclusive) date range (AC-R03.03 boundary)", () => {
    const html = renderToString(
      <DateRangeFilter
        dateFrom="2026-08-12"
        dateTo="2026-10-13"
        onDateChange={() => {}}
        referenceToday={referenceToday}
      />,
    );

    expect(html).toContain("12/08/26 - 13/10/26");
    expect(html).toContain("Rentang tanggal maksimal adalah 62 hari");
    expect(html).toContain('role="alert"');
  });

  it("renders single day date range format '12/10/26 - 12/10/26' (AC-R03.04)", () => {
    const html = renderToString(
      <DateRangeFilter
        dateFrom="2026-10-12"
        dateTo="2026-10-12"
        onDateChange={() => {}}
        referenceToday={referenceToday}
      />,
    );

    expect(html).toContain("12/10/26 - 12/10/26");
  });

  it("renders validation error when date_to is before date_from (AC-R03.05)", () => {
    const html = renderToString(
      <DateRangeFilter
        dateFrom="2026-10-10"
        dateTo="2026-10-05"
        onDateChange={() => {}}
        referenceToday={referenceToday}
      />,
    );

    expect(html).toContain("Tanggal akhir tidak boleh lebih awal dari tanggal awal");
    expect(html).toContain('role="alert"');
  });

  describe("DateRangePopover calendar details", () => {
    it("renders month header 'Oktober 2026' and navigation buttons '<' and '>' (AC-R03.01)", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={9} // Oktober (0-indexed)
          dateFrom="2026-10-01"
          dateTo="2026-10-13"
          referenceToday={referenceToday}
          rangeError={null}
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      expect(html).toContain("Oktober 2026");
      expect(html).toContain('aria-label="Bulan sebelumnya"');
      expect(html).toContain('aria-label="Bulan selanjutnya"');
      expect(html).toContain("&lt;");
      expect(html).toContain("&gt;");
    });

    it("enables today (13 Oktober) and disables future dates (14 Oktober) (AC-R03.01)", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={9}
          dateFrom="2026-10-01"
          dateTo="2026-10-13"
          referenceToday={referenceToday}
          rangeError={null}
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      const todayButton = getDayButtonTag(html, "2026-10-13");
      expect(todayButton).not.toContain('disabled=""');
      expect(todayButton).toContain('aria-disabled="false"');

      const futureButton = getDayButtonTag(html, "2026-10-14");
      expect(futureButton).toContain('disabled=""');
      expect(futureButton).toContain('aria-disabled="true"');
    });

    it("allows clicking on 31 Juli 2026, a historical date (AC-R03.02)", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={6} // Juli (0-indexed)
          dateFrom=""
          dateTo=""
          referenceToday={referenceToday}
          rangeError={null}
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      expect(html).toContain("Juli 2026");
      const july31 = getDayButtonTag(html, "2026-07-31");
      expect(july31).not.toContain('disabled=""');
      expect(july31).toContain('aria-disabled="false"');
      expect(july31).not.toContain("cursor-not-allowed");
    });

    it("enables 12 Agustus 2026, which is older than 62 days (no start floor)", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={7} // Agustus (0-indexed)
          dateFrom=""
          dateTo=""
          referenceToday={referenceToday}
          rangeError={null}
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      expect(html).toContain("Agustus 2026");
      const aug13 = getDayButtonTag(html, "2026-08-13");
      expect(aug13).not.toContain('disabled=""');
      expect(aug13).toContain('aria-disabled="false"');

      const aug12 = getDayButtonTag(html, "2026-08-12");
      expect(aug12).not.toContain('disabled=""');
      expect(aug12).toContain('aria-disabled="false"');
    });

    it("enables 28 Agustus 2026 and 27 Agustus 2026 when today is 28 Oktober", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={7} // Agustus (0-indexed)
          dateFrom=""
          dateTo=""
          referenceToday="2026-10-28"
          rangeError={null}
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      const aug28 = getDayButtonTag(html, "2026-08-28");
      expect(aug28).not.toContain('disabled=""');
      expect(aug28).toContain('aria-disabled="false"');

      const aug27 = getDayButtonTag(html, "2026-08-27");
      expect(aug27).not.toContain('disabled=""');
      expect(aug27).toContain('aria-disabled="false"');
    });

    it("sets no start floor on native date inputs, only a max of today", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={9}
          dateFrom="2026-10-01"
          dateTo="2026-10-13"
          referenceToday={referenceToday}
          rangeError={null}
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      expect(html).not.toContain('min="');
      expect(html).toContain('max="2026-10-13"');
    });

    it("sets no native date input min when today is 28 Oktober, only a max", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={9}
          dateFrom=""
          dateTo=""
          referenceToday="2026-10-28"
          rangeError={null}
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      expect(html).not.toContain('min="');
      expect(html).toContain('max="2026-10-28"');
    });

    it("displays error message in popover when rangeError is provided (AC-R03.05)", () => {
      const html = renderToString(
        <DateRangePopover
          viewYear={2026}
          viewMonth={9}
          dateFrom="2026-10-10"
          dateTo="2026-10-05"
          referenceToday={referenceToday}
          rangeError="Tanggal akhir tidak boleh lebih awal dari tanggal awal"
          onPrevMonth={() => {}}
          onNextMonth={() => {}}
          onDayClick={() => {}}
          onDateChange={() => {}}
        />,
      );

      expect(html).toContain("Tanggal akhir tidak boleh lebih awal dari tanggal awal");
      expect(html).toContain('data-testid="date-picker-error"');
    });
  });
});
