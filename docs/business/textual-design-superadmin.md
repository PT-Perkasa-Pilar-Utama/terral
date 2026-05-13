# Textual Design Superadmin

---

## Work Order Management (SPK) — List Page (Ongoing) — Superadmin Role

**Pre-condition:** User logs in as Superadmin. Lands on Ongoing list.

Same layout as other roles' Ongoing list. Key difference is the **action dropdown** — Superadmin has the most options:

**Action dropdown (`···`):**

- View SPK
- Edit SPK
- Penambah UJ _(new — not present in other roles)_
- Reprint SPK
- Reprint Voucher UJ
- Print Voucher UJ Tambahan

No. SPK values are **blue clickable links** (same as Fieldman 2).

---

## View SPK Page (Superadmin — Ongoing)

**Pre-condition:** User clicks No. SPK link from the Ongoing list.

Same structure as Fieldman 2's View SPK (Ongoing), with one difference:

- **No "Voucher Redeemed" badge** — absent since SPK is still Ongoing
- **Top-right:** "Redeem History" button only (no green badge)

Section II and III remain collapsed. Kembali button only. Read-only.

---

## Edit SPK Page (Superadmin — Ongoing)

**Pre-condition:** User clicks "Edit SPK" from `···` dropdown on the Ongoing list.

Identical structure and behavior to Fieldman 1's Edit SPK. Field-by-field pencil unlock, same two-column form layout, same pre-filled values.

**Notable difference from Fieldman 2's Edit SPK (Done):** Some autocomplete fields (Lokasi Asal, Lokasi Tujuan, Nama Material, Nopol Kendaraan, Nama Sopir) show as **dropdowns** here rather than plain text inputs — suggesting Superadmin unlocks them as selectable dropdowns when editing, not free-text autocomplete.

---

### Button Flow

**Initial:** Kembali | Simpan (inactive) | Kirim (inactive)

**After any pencil clicked:** Kembali | **Simpan (active/blue)** | Kirim (inactive)

**After Simpan success:**

- Green banner top-right: "SPK berhasil disimpan"
- Kembali | Simpan (inactive) | **Kirim (active/blue)**

Kirim behavior on Ongoing: sends SPK, transitions status to Ready To Process.

---

## Penambahan Uang Jalan Page (Superadmin)

**Pre-condition:** User clicks "Penambah UJ" from `···` dropdown on Ongoing list.

**Breadcrumb:** ← 260110-0017 / UANG JALAN TAMBAHAN

**Description:** "Please fill out the form below to start creating a work order."

---

### Form

Same two-column layout as Edit SPK. All fields pre-filled and **fully read-only** (no pencil icons). Fields render as dropdowns but are locked.

**Conditional behavior on "Uang jalan dimuka" field:**

- If UJ **not yet redeemed:** checkbox and input are editable, "Uang jalan dimuka tambahan" field is hidden
- If UJ **already redeemed:** checkbox and input become **disabled/grayed out**, and **"Uang jalan dimuka tambahan"** field appears with an editable input (e.g. 100.000) — this is the only field the user fills

---

### Button Flow

**Initial (UJ redeemed, tambahan field visible but empty):**

- Kembali | Simpan (inactive) | Kirim (inactive)

**After entering Uang jalan dimuka tambahan value:**

- Kembali | **Simpan (active/blue)** | Kirim (inactive)

**On Simpan — success:**

- Green banner top-right: _"Uang Jalan Tambahan berhasil disimpan"_
- Kembali | Simpan (inactive) | **Kirim (active/blue)**

**On Kirim — success:**

- Green banner: _"Uang Jalan Tambahan berhasil dikirim"_
- Redirects to **Ongoing list page**
- Green toast notification persists on list: _"Uang Jalan Tambahan berhasil dikirim"_ with ✕ dismiss button (top-right of main content area)

---

## Reprint Voucher Uang Jalan (Superadmin — Ongoing)

**Pre-condition:** User clicks "Reprint Voucher UJ" from `···` dropdown on Ongoing list.

Opens browser's native **Print Preview** interface (not a new page in the app).

**Print Preview topbar:**

- Left: hamburger menu + "PRINT PREVIEW" label
- Center: page indicator (1/1), zoom controls (–, 100%, +), and print utility icons
- Right: download icon, print icon, more options (`⋮`)

**Document content:** Identical to the Voucher Uang Jalan PDF described earlier — same layout, same data fields, same QR code, same instructional text and "JANGAN SAMPAI HILANG" warning.

---

## Work Order Management (SPK) — List Page (Ready To Process) — Superadmin Role

**Pre-condition:** User clicks "Ready To Process" from sidebar.

Same structure as other roles' Ready To Process list. Key difference is the **action dropdown:**

**Action dropdown (`···`):**

- View SPK
- Reprint SPK

> Fewer options than Ongoing. No Edit, no Voucher print options at this status.

No. SPK values are blue clickable links.

---

## View SPK Page (Superadmin — Ready To Process)

**Pre-condition:** User clicks "View SPK" from the dropdown.

Identical to Fieldman 1's View SPK (Ready To Process):

- **Top-right:** "Voucher Redeemed" badge (green pill) + "Redeem History" button
- Section I expanded, Sections II and III collapsed
- Read-only, Kembali button only

---

## Work Order Management (SPK) — List Page (Done) — Superadmin Role

Same structure as Fieldman 2's Done list. Action dropdown identical:

**Action dropdown (`···`):**

- View SPK
- Edit SPK

---

## View SPK Page (Superadmin — Done)

Identical to Fieldman 2's View SPK (Done) — all three sections expanded, fully read-only, Download file per attachment card. Kembali only.

---

## Edit SPK Page (Superadmin — Done) — "Proses SPK" mode

**Pre-condition:** User clicks "Edit SPK" from `···` on Done list.

**Breadcrumb:** ← 260110-0017 / PROSES SPK _(note: breadcrumb shows PROSES SPK, not EDIT SPK)_

**Top-right:** "Voucher Redeemed" badge + "Redeem History" button

All three sections expanded simultaneously.

**Section I — Detail SPK:** Read-only data grid. Single button at bottom-right of section: **"Edit SPK"** (pencil icon, outlined) — clicking navigates to the standard Edit SPK form for Section I fields only.

**Section II — Detail Volume:** Each row has a pencil icon. Partial field-level editing (same as Fieldman 2's Done edit behavior). **Save** button at bottom-right of section, activates when any pencil clicked.

**Section III — Detail Lampiran:** All five cards show filenames with **"Change file"** links — always editable.

**Footer:** Kembali | **Simpan (active/blue)** | Kirim (inactive)

> Simpan is pre-active here — presence of uploaded files and filled volume data satisfies the validation. Kirim activates after Simpan succeeds.

---

## Edit SPK Page (Superadmin — from Section I "Edit SPK" button, Done status)

**Pre-condition:** User clicks "Edit SPK" button at the bottom of Section I on the Proses SPK (Done) page.

**Breadcrumb:** ← 251231-0007 / EDIT SPK

Identical structure to other Edit SPK forms — two-column, all fields pre-filled with pencil icons per field.

---

### Button Flow

**Initial:** Kembali | Simpan (inactive) | Kirim (inactive)

**After any pencil clicked:** Kembali | **Simpan (active/blue)** | Kirim (inactive)

**On Simpan — success:**

- Green banner: _"SPK berhasil disimpan"_
- Kembali | Simpan (inactive) | **Kirim (active/blue)**

**On Kirim:** Redirects back to **Proses SPK (Edit SPK Done)** page — returning user to the full three-section view where Section II and III edits continue.

---

## Audit Trail Page (Superadmin only)

**Pre-condition:** User clicks "Audit Trail" from the sidebar.

**Page title:** "AUDIT TRAIL"

**Description:** "Track the history of data changes across the system. View who modified a record, when it happened, and exactly what information was updated."

---

### Filter Bar

- Dropdown: Module selector — default "SPK"
- Dropdown: Action type — default "Update"
- Date range picker — pre-filled example: "01/12/2025 – 31/12/2025"

---

### Table

**Columns (all sortable, ↑↓ icon):** Module | Action | Record ID | Field | Old Value | New Value | User | Timestamp | IP Address

**Example rows:**

| Module | Action | Record ID         | Field           | Old Value | New Value | User  | Timestamp        | IP Address   |
| ------ | ------ | ----------------- | --------------- | --------- | --------- | ----- | ---------------- | ------------ |
| SPK    | Update | TO.INT.25TH0-1234 | Nama Sopir      | Yanto     | Yusuf     | Yanto | Mon, 04 Dec 2025 | 192.168.1.1  |
| SPK    | Update | TO.INT.25TH0-1234 | Nomor Surat     | 2500017   | 2500018   | Yanto | Fri, 01 Dec 2025 | 10.0.0.5     |
| SPK    | Update | TO.INT.25TH0-1234 | Lokasi Asal     | Cianjur   | Bogor     | Yanto | Tue, 05 Dec 2025 | 172.16.254.3 |
| SPK    | Update | TO.INT.25TH0-1234 | Jenis Kendaraan | Internal  | Eksternal | Yanto | Wed, 06 Dec 2025 | 192.168.0.10 |

No action column. Read-only view. No pagination visible in this state.
