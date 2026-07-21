import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * Fills an autocomplete field, waits for the debounced fetch to return a
 * result matching `resultText`, selects it, then taps a neutral element to
 * force a real blur.
 *
 * Ported from a Maestro-specific workaround: after selecting an autocomplete
 * result, the app's re-render can steal focus mid-keystroke into whatever
 * field you interact with next (first character lands, the rest gets
 * redirected back into the just-selected field). Tapping a neutral, static
 * element first avoids that race. Playwright's auto-waiting makes this less
 * likely than it was under Maestro, but the workaround is kept since it's
 * cheap and was confirmed necessary in the original flow.
 *
 * `resultText` should be a value that renders in its OWN <span> in the
 * dropdown item (dropdown items render as "<span>{code}</span> - {name}"),
 * since matching on the full "{code} - {name}" string won't work — the text
 * is split across DOM nodes. Use the code (e.g. "CUST0009", "PBI-PL01",
 * "9050"), not the name.
 */
export async function selectAutocomplete(
  page: Page,
  placeholder: string,
  query: string,
  resultText: string,
): Promise<void> {
  const input = page.getByPlaceholder(placeholder);
  await input.click();
  await input.fill(query);

  const result = page.getByText(resultText, { exact: true });
  await expect(result).toBeVisible();
  await result.click();

  await blurViaNeutralTap(page);
}

/** Taps a known-neutral, always-present element to force a blur. */
export async function blurViaNeutralTap(page: Page): Promise<void> {
  const neutral = page.getByText("Lengkapi formulir", { exact: false });
  await expect(neutral).toBeVisible();
  await neutral.click();
}
