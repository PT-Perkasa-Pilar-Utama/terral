# 12. Master-Data Autocomplete Strategy

Every master-data field on the `"Create SPK"` and `"Edit SPK"` forms is an
autocomplete. The behaviour is the same across all six tables — customers,
materials, locations, vehicles, drivers, users — so this spec is the single
source of truth. Backend endpoints live in `api-specs/07-master-data.md`;
the frontend component lands as `FE-S1-09` (`AutocompleteField`).

> If a behaviour appears in this document, do **not** repeat it in a card.
> Cards cite this section. If a decision changes, update this file first and
> link the PR.

## 12.1 Decision matrix

| Concern               | Decision                                                                                  | Rationale                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Debounce              | **300 ms**                                                                                | Standard for non-typeahead autocompletes; balances chattiness vs. perceived latency.       |
| Min chars to fire     | **0** — empty input triggers the first request on focus                                   | Short codes (`M`, `SC`) must work; the Redis cache absorbs the empty-query baseline.       |
| Open-on-focus         | **Yes** — first 20 active rows render the instant the input is focused                    | Single-letter products like `M` are common; users should not have to type to see anything. |
| Inflight cancellation | **Yes** — `AbortController` on every new keystroke before the debounce settles            | Required to prevent stale-response races at 300 ms.                                        |
| Client-side cache     | **None** — every request hits the server                                                  | A newly-created `pelanggan` must appear immediately; relying solely on Redis 60 s TTL.     |
| Result limit shown    | **20** (matches the server default `limit=20`)                                            | Past 20, the user is expected to refine via `q=`; no infinite scroll inside the dropdown.  |
| Pagination inside UI  | **None** in dropdown; a `"Tampilkan lebih banyak"` link opens the Master Data page        | Keeps the dropdown ergonomic; CRUD lives outside.                                          |
| Empty state           | `"Data tidak ditemukan"`                                                                  | AC-02.09. Bahasa Indonesia copy is final.                                                  |
| Case sensitivity      | **Insensitive** end-to-end (server + client filtering)                                    | AC-02.08.                                                                                  |
| Match field           | Server: partial match on `code` AND `name`                                                | `api-specs/07-master-data.md`. Code first, then name; the API decides.                     |
| Active-only filter    | **Always** — `is_active = false` rows are invisible from autocomplete                     | Soft-deleted rows must not pollute the dropdown. `BE-S1-04`.                               |
| Availability filter   | `vehicles` and `drivers` exclude rows tied to a `work_orders.status = 'ongoing'` row      | AC-06.02 / 06.03. Server-side; the client passes no flag.                                  |
| Lokasi type filter    | Client sends `type=origin,bidirectional` for Asal; `destination,bidirectional` for Tujuan | AC-02.04.                                                                                  |
| Selection contract    | Client stores the selected row's `id`, never the `name` or `code` text alone              | Renames in master data must propagate. The label is rendered from the cached entity.       |
| Keyboard              | `↑` / `↓` to navigate, `Enter` to select, `Esc` to close                                  | Web standard.                                                                              |
| Clearing              | `Backspace` on empty selection clears; an `×` icon clears in one click                    | AC-02.10.                                                                                  |

## 12.2 Request shape

```http
GET /api/v1/master-data/<resource>?q=<partial>&page=1&limit=20[&type=<comma-sep>]
Authorization: Bearer <jwt>
```

Server normalises `q` to lowercase, trims whitespace, applies `ILIKE '%<q>%'`
on `code` and `name`, returns `{ items: Row[], total: number, page, limit }`.
On cache miss the query is held in Redis `mdcache:<resource>:<q>:<type>` with
a **60 s TTL**. Any POST / PATCH / DELETE on the same resource invalidates
the whole `mdcache:<resource>:*` namespace (`SCAN` + `DEL`, atomic via
Lua script — see `lib/cache.ts` when it lands).

## 12.3 Performance targets

| Path                                | Target            | Source                                    |
| ----------------------------------- | ----------------- | ----------------------------------------- |
| Redis cache hit                     | **≤ 120 ms**      | `08-non-functional-requirements.md`       |
| Redis cache miss (Postgres `ILIKE`) | **≤ 300 ms**      | `08-non-functional-requirements.md`       |
| Debounce (client)                   | 300 ms            | This document, §12.1                      |
| Inflight cancellation               | 0 stale responses | `AbortController` on the underlying fetch |

The 300 ms client debounce + 300 ms cache-miss server budget puts the
worst-case keystroke-to-result latency at ~**600 ms**. That is the number
to optimise against; do not regress it without updating both this section
and `08-non-functional-requirements.md`.

## 12.4 Rate limit

Master-data GETs are rate-limited at **300 requests / minute / authenticated
user** (`07-security.md` §7.5). The 300 ms client debounce + 0 ms min-char
threshold can produce at most ~3 requests/second; the server caps any
malicious or runaway client. There is no per-IP limit because every request
is authenticated.

## 12.5 Client component (`AutocompleteField`)

```
src/components/forms/
  autocomplete-field.tsx     # the controlled <input> + popover
  autocomplete-field.test.ts # mocks `apiClient.get`, asserts debounce + cancel
  use-autocomplete.ts        # the React hook (debounce, AbortController, cache key)
```

Public API (locked by `FE-S1-09`):

```ts
type AutocompleteFieldProps<TRow> = {
  label: string; // Bahasa Indonesia label
  placeholder?: string;
  resource: AutocompleteResource; // 'customers' | 'materials' | ...
  // Extra query params for resource-specific filtering (lokasi type).
  filter?: Record<string, string>;
  // Controlled value: stores the selected row's id; the component
  // re-renders the visible text from the cached entity.
  value: string | null;
  onChange: (id: string | null, row: TRow | null) => void;
  // Optional override for the placeholder before-data state.
  initialOpenOnFocus?: boolean; // default true
  disabled?: boolean; // Fieldman 1 can't edit order_type
  // on Edit SPK (AC-10.02); the parent passes disabled.
};
```

Internal hook contract:

```ts
function useAutocomplete<TRow>({
  resource,
  filter,
  query, // raw user input
  debounceMs = 300,
  minChars = 0,
}): {
  items: TRow[];
  loading: boolean;
  error: ApiError | null;
};
```

The hook owns:

- The 300 ms debounce timer.
- One `AbortController` per inflight request. Aborts on:
  - new keystroke before debounce settles
  - component unmount
  - parent form submit (so the dropdown can't repopulate after success)
- A keyed query cache **inside the hook instance only** (not module-scoped).
  This is purely to avoid re-rendering with stale `items` between matched
  keystrokes; it is not a persistent cache and is dropped on unmount.

## 12.6 What the autocomplete does NOT do

- It does **not** validate uniqueness. `No. Surat Jalan` and `Nomor DO`
  uniqueness checks (AC-01.19 / 01.20 / 01.21) live on the form submit, not
  in the dropdown. The dropdown only chooses an existing row.
- It does **not** create new master-data rows. Master data is Super Admin
  only (Sprint 4 — US-18). If a Fieldman cannot find a row, the answer is
  "ask the Super Admin to create it," not "type a new value." This is
  intentional and matches the textual design.
- It does **not** pre-fetch the entire table. The 60 s Redis TTL plus the
  active-only filter is the optimisation; pre-fetching defeats both.

## 12.7 Cross-references

| Concern                        | Source                                                 |
| ------------------------------ | ------------------------------------------------------ |
| Backend endpoints              | `api-specs/07-master-data.md`                          |
| Cache + invalidation rules     | `technical-specs/10-integration-points.md` §10.2       |
| Performance budgets            | `technical-specs/08-non-functional-requirements.md`    |
| Rate limit                     | `technical-specs/07-security.md` §7.5                  |
| Acceptance criteria            | `business/acceptance-criteria.md` US-02 (AC-02.01..10) |
| `Selesai` availability free-up | `BE-S2-02` in `TASK_BREAKDOWN.md`                      |
| Edit-mode dropdown variant     | `business/textual-design-superadmin.md` §Edit SPK      |
| Existing component card        | `FE-S1-09` in `TASK_BREAKDOWN.md`                      |

## 12.8 Open follow-ups

These are unresolved enough to defer past Sprint 1 but worth flagging:

- **Server-side debounce smoothing.** If the Redis cache miss rate climbs
  above ~10% under real Fieldman load, consider buffering identical `q`
  values within a 50 ms window before hitting Postgres.
- **Edit SPK dropdown-vs-autocomplete divergence.** The Super Admin Edit
  variant renders some fields as dropdowns of the full active set rather
  than free-text autocomplete (per textual-design-superadmin.md §Edit SPK).
  `AutocompleteField` currently does not have a `mode: "dropdown"` prop —
  add when the Super Admin Edit card (FE-S3-05 candidate) is scheduled.
- **Master-data delete on a row that's been selected on an open form.** If
  a Super Admin soft-deletes `Driver A` while a Fieldman has `Driver A`
  selected on an in-progress form, the form should warn on submit, not on
  the next keystroke. Confirm UX with PM before implementing.
