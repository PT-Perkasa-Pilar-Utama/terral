# Textual Design Fieldman 2

---

## Work Order Management (SPK) — List Page (Ongoing) — Fieldman 2 Role

**Pre-condition:** User logs in as Fieldman 2. Lands on Ongoing list.

Same layout as Fieldman 1 Ongoing list, with these differences:

**No. SPK column:** values are now **blue clickable links** (Fieldman 1 had plain text).

**Action dropdown (`···`) — reduced options:**

- View SPK
- Selesai

> Clicking **"Selesai"** changes the SPK status to "Ready To Process" — row moves out of Ongoing list.

No Edit SPK, Reprint SPK, or Voucher print options available for this role.

---

## View SPK Page (Fieldman 2 — Ongoing)

**Pre-condition:** User clicks No. SPK link from the Ongoing list.

Structurally identical to Fieldman 1's View SPK (Ready To Process), with these differences:

- Sidebar active: **Ongoing** (not Ready To Process)
- **Jenis Order** is plain text, not a blue link (unlike Done view)
- Section II and III remain **collapsed** (no volume/lampiran data yet — SPK not finished)
- No edit controls — read-only view only
- **Kembali** button bottom-right

Everything else (breadcrumb format, top-right badges, Section I data grid, accordion structure) is the same.

---

## Work Order Management (SPK) — List Page (Ready To Process) — Fieldman 2 Role

**Pre-condition:** User clicks "Ready To Process" from the sidebar.

Same structure as Fieldman 1's Ready To Process list, with one difference:

- **Action column:** "View SPK" replaced with **"Proses SPK"** (blue text link)

> Clicking **"Proses SPK"** opens the process flow for that SPK (Status = Ready To Process).

No. SPK values remain blue clickable links. No `···` dropdown — single action per row only.

---

## Proses SPK Page (Fieldman 2 — Ready To Process)

**Pre-condition:** User clicks "Proses SPK" from the Ready To Process list.

**Breadcrumb:** ← 260110-0017 / PROSES SPK

**Top-right:** Voucher Status badge (e.g., "Terbayar" green pill) + "Riwayat Pencairan" button

---

### Section I — Detail SPK (expanded, ⊖)

Same read-only data grid as View SPK. Two action buttons appear **at the bottom of Section I** (not the page footer):

- **Edit SPK** (pencil icon, outlined) — allows editing Section I data
- **Section 1 Checked** (checkmark icon, blue/active) — confirms Section I is verified

> Clicking "Section 1 Checked" unlocks/opens **Section II — Detail Volume**.

---

### Section II — Detail Volume (collapsed, ⊕, locked until Section I checked)

### Section III — Detail Lampiran (collapsed, ⊕, locked until Section II checked)

---

### Page Footer Buttons (bottom-right)

- **Kembali** — outlined
- **Simpan** — outlined, inactive (save icon)
- **Kirim** — outlined, inactive (send icon)

Simpan and Kirim activate progressively as sections are completed.

---

## Proses SPK — After Section 1 Checked (Section II Open)

**Section I** collapses to header only (⊕), no longer expanded.

**Section II — Detail Volume** expands (⊖, bold title). Contains an editable form:

| Field              | Col: Tonase (Ton)                     | Col: Kubikasi (M3) |
| ------------------ | ------------------------------------- | ------------------ |
| Tanggal Selesai    | date picker, placeholder "DD/MM/YYYY" | —                  |
| Unit Satuan Angkut | Tonase (Ton)                          | Kubikasi (M3)      |
| Density            | 1.4                                   | 1                  |
| Volume Loading     | 35                                    | 25                 |
| Volume Unloading   | 34                                    | 24.29              |
| Selisih Volume     | 1                                     | 0.71               |

Bottom-right of Section II: **"Save"** button (blue, active, save icon).

> Clicking **"Save"** on Section II unlocks **Section III — Detail Lampiran**.

**Section III** remains collapsed (⊕, locked).

**Page footer:** Kembali | Simpan (inactive) | Kirim (inactive) — unchanged.

---

## Proses SPK — After Section II Saved (Section III Open)

Section I and II both collapse to headers only (⊕).

**Section III — Detail Lampiran** expands (⊖, bold title). Contains a file upload grid:

Five fixed upload cards in a row, each with:

- Document icon (gray)
- File label (bold)
- "No file uploaded" — placeholder text
- "Select file" link (blue, upload icon)

Cards:

1. Surat Jalan Perusahaan
2. Surat Jalan Asal (Quarry)
3. Surat Penjualan Asal (Quarry)
4. Surat Penerimaan Tujuan (Pelanggan)
5. Lain-Lain

**Below the five cards:** One additional empty card with a **⊕ (plus) button** — allows adding extra attachment slots beyond the default five.

**Page footer:** Kembali | Simpan (inactive) | Kirim (inactive)

> Simpan activates once files are uploaded; Kirim activates after Simpan succeeds.

---

## Proses SPK — All Sections Filled (Simpan Active)

All three sections now expanded simultaneously on this state.

**Section I** — expanded, read-only data grid (same as before).

**Section II** — expanded, volume data filled. "Save" button (blue) still visible at bottom-right of the section.

**Section III** — expanded, all five file cards now show uploaded files. "Select file" replaced with **"Change file"** (upload icon, blue) per card. Filenames shown below each label:

1. Surat Jalan Perusahaan — `surat_jalan_perusahaan.pdf`
2. Surat Jalan Asal (Quarry) — `surat_jalan_quarry.pdf`
3. Surat Penjualan Asal (Quarry) — `surat_penjualan_quarry.pdf`
4. Surat Penerimaan Tujuan (Pelanggan) — `spt_pelanggan.pdf`
5. Lain-Lain — `file_pendukung.pdf`

⊕ add-more card still present below.

**Validation rule:** Simpan in page footer activates once all mandatory uploads are completed.

**Page footer:**

- Kembali
- **Simpan (active/blue)** — save icon
- Kirim (inactive)

> Clicking Simpan succeeds → "Data SPK berhasil disimpan" notification → **Kirim activates**.

---

## Edit SPK Page (accessed from Proses SPK — Section I)

**Pre-condition:** User clicks "Edit SPK" button within Section I of the Proses SPK page (after Section 1 is checked/open).

**Breadcrumb:** ← 251231-0007 / EDIT SPK

**Description:** "Please fill out the form below to start creating a work order."

---

### Form

Identical structure to Edit SPK (Fieldman 1) — all fields pre-filled, each with a pencil icon. Field edit behavior is the same: click pencil to unlock, check icon to confirm.

**Pre-filled example values:**

- Tanggal Order: 31/12/2025
- Jenis Order: Trucking Only
- Nama Pelanggan: ASS (blue checkmark — field currently in edit/confirmed state)
- Lokasi Asal: Cisarua
- Lokasi Tujuan: Cengkareng
- Nama Material: Select (empty)
- Jenis Kendaraan: Internal
- Nopol Kendaraan: F 9123 DB
- Nama Sopir: Asep Suraep
- No. Surat Jalan: 2504619
- Nomor DO: empty ("Type here")
- Uang jalan dimuka: checked ✓, value 500.000
- Uang jalan dimuka tambahan: 100.000

---

### Footer Buttons (initial state — no pencil clicked yet)

- **Kembali**
- Simpan (inactive)
- Kirim (inactive)

Same activation rules as before: Simpan turns blue on first pencil click; flow proceeds identically to Fieldman 1 Edit SPK behavior.

---

## Edit SPK — After Berhasil Simpan (Fieldman 2)

Identical to Fieldman 1's post-Simpan state, with one difference in the footer:

**Top-right notification:** Green banner — "SPK berhasil disimpan"

**Footer:**

- Kembali
- Simpan (inactive)
- **Kirim (active/blue)** — send icon

> Clicking **Kirim** redirects user back to the **Proses SPK page** (not the list), returning to where they left off — Section II now unlocked and ready to fill.

---

## Work Order Management (SPK) — List Page (Done) — Fieldman 2 Role

**Pre-condition:** User clicks Kirim on Proses SPK (after Section III saved). Redirected here automatically.

Same structure as Fieldman 1's Done list, with one difference in the action dropdown:

**Action dropdown (`···`):**

- View SPK
- Edit SPK

> Fieldman 2 has Edit SPK access on Done items — unlike Fieldman 1 who had no edit option on Done.

Everything else identical: same columns (No. SPK | No. Surat Jalan | Nama Pelanggan | Jenis Order | Tanggal Order | Tanggal Selesai | Nama Material | Created Date | Updated Date | Nopol | Action), same blue clickable No. SPK links, same prefixed SPK number format (TM.INT, TO.EXT, etc).

---

## View SPK Page (Fieldman 2 — Done)

**Pre-condition:** User clicks No. SPK link from the Done list.

Identical to Fieldman 1's View SPK (Done) — all three sections expanded and fully populated, read-only.

**Breadcrumb:** ← TM.INT.260110-0017 / VIEW SPK

**Top-right:** Voucher Status badge (e.g., "Terbayar" green pill) + "Riwayat Pencairan" button

All sections expanded (⊖) by default:

- **Section I** — full Detail SPK data grid
- **Section II** — Detail Volume with Tanggal Selesai (11 January 2026) and all volume figures
- **Section III** — five file cards, each showing filename + "Download file" link

**Bottom-right:** Kembali only. No edit controls.

---

## Edit SPK Page (Fieldman 2 — accessed from Done list)

**Pre-condition:** User clicks "Edit SPK" from `···` dropdown on the Done list.

**Breadcrumb:** ← TM.INT.260110-0017 / VIEW SPK

**Top-right:** Voucher Status badge (e.g., "Terbayar" green pill) + "Riwayat Pencairan" button

---

### Key difference from Fieldman 1's Edit SPK

All three sections are visible and expanded simultaneously. Editing is **partial/per-field** via pencil icons — not a full form unlock.

**Section I — Detail SPK:** Read-only, no pencil icons. Not editable from this entry point.

**Section II — Detail Volume:** Each row has a pencil icon on the right. Clicking pencil on a specific row (e.g. Density) unlocks only that row's inputs — **partial edit, not full section unlock**. A **Save** button appears at the bottom of Section II once any pencil is clicked (turns blue). Save becomes inactive again if no field is being edited.

**Section III — Detail Lampiran:** All five file cards show existing filenames with **"Change file"** (pencil+upload icon) — always editable, no pencil unlock needed.

---

### Footer Button States

**Initial (no edits):**

- Batal | Simpan (inactive) | Kirim (inactive)

**After any pencil clicked in Section II:**

- Batal | **Simpan (active/blue)** | Kirim (inactive)

**After Simpan success:**

- Batal disappears
- Simpan inactive
- **Kirim active**

---

## Riwayat Pencairan Modal

**Pre-condition:** User clicks "Riwayat Pencairan" button from View SPK page.

**Modal title:** "RIWAYAT PENCAIRAN"

**Top Summary:**

- Total Voucher: [jumlah voucher dicetak]
- Total Pencairan: [jumlah voucher dicairkan]
- Total Uang Jalan: Rp [total uang jalan dicairkan]

**Table Columns:**
Jenis Voucher | Nomor Voucher | Tanggal Cetak | Tanggal Pencairan | Status | Diterima Oleh

**Example rows:**

| Jenis Voucher       | Nomor Voucher | Tanggal Cetak       | Tanggal Pencairan   | Status         | Diterima Oleh |
| ------------------- | ------------- | ------------------- | ------------------- | -------------- | ------------- |
| Voucher UJ          | UJ-001        | 10 Jan 2026 - 10:12 | 11 Jan 2026 - 11:12 | Terbayar       | Yusuf         |
| Voucher UJ Tambahan | UJ-002        | 11 Jan 2026 - 10:10 | -                   | Belum Terbayar | -             |

---

## Role Access Restrictions

> **Note:** Fieldman 2 role tidak memiliki akses ke menu **Manajemen User**. Menu ini hanya tersedia untuk **Super Admin**. Fieldman 2 hanya dapat mengelola data SPK dan tidak memiliki hak akses untuk menambah, mengedit, atau menghapus akun pengguna lainnya.
