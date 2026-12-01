import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * Fills an autocomplete field, waits for the debounced fetch to return a
 * result matching `optionName`, selects it, then taps a neutral element to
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
 * `query` is what gets typed into the field. The backend search still matches
 * on codes as well as names, so a code is fine here.
 *
 * `optionName` must be the exact visible NAME of the option. The Create/Edit
 * SPK autocompletes use `hideCode`, so dropdown items render only the name
 * (e.g. "PLANT PBI CIKARANG"), never "<code> - <name>". Do not pass a code:
 * it is not part of the rendered text and the option will never be found.
 */
export async function selectAutocomplete(
  page: Page,
  placeholder: string,
  query: string,
  optionName: string,
): Promise<void> {
  const input = page.getByPlaceholder(placeholder);
  await input.click();
  await input.fill(query);

  const result = page.getByText(optionName, { exact: true });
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
