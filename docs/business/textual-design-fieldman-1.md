# Textual Design Fieldman 1

---

## Login Page

Centered card on a gray page background. No logo or branding.

**Heading:** "Welcome back,"
**Subheading:** "Please enter your detail to login."

**Fields (top to bottom):**

1. Username — left icon (person), placeholder "Username". **Error state:** red background tint, red placeholder text, inline error message below: "This field is required"
2. Password — left icon (key), placeholder "Password", right toggle (eye icon). **Error state:** same as above — red background tint, red placeholder text, inline error message below: "This field is required"

**Below fields:** "Forgot Password?" link, center-aligned.

**CTA:** "Login →" button, center-aligned, full-width-ish. Default/active state.

No sign-up link. No social login. No logo.

---

## Work Order Management (SPK) — List Page (Ongoing)

**Pre-condition:** User is logged in and navigates to Work Order (SPK) from the sidebar, with "Ongoing" sub-item active.

---

### Topbar

- Left: collapse sidebar button + PERKASA logo with tagline "Innovation Towards Intelligence"
- Right: bell icon (with notification dot) + avatar button ("AB" initials, red circle) with dropdown chevron

---

### Sidebar

- **Work Order (SPK)** — active parent item, red briefcase icon
  - **Ongoing** — active, red/bold text
  - Ready To Process
  - Done
- **Audit Trail** — shield icon, separate item below

---

### Main Content

**Page title:** "WORK ORDER MANAGEMENT (SPK)"

**Description:** "An in-depth description of the work order management system, highlighting current projects, their statuses, deadlines, and the main team members involved."

**Filter bar (left to right):**

- Search input — placeholder "Search here"
- Dropdown — default "No. SPK" (filter type selector)
- Text input — placeholder "Type No. SPK"
- Date range picker — placeholder "DD/MM/YY – DD/MM/YY"
- Button (right-aligned): "Create SPK" with document-plus icon

---

### Table

**Columns:** No. SPK | No. Surat Jalan | Nama Pelanggan | Jenis Order | Tanggal Order | Nopol | Created Date | Updated Date | Action

**Example rows:**

| No. SPK     | No. Surat Jalan | Nama Pelanggan | Jenis Order         | Tanggal Order   | Nopol      | Created Date | Updated Date |
| ----------- | --------------- | -------------- | ------------------- | --------------- | ---------- | ------------ | ------------ |
| 260110-0017 | 2600018         | PBI            | Trucking & Material | 10-01-2026, Sat | B 9898 AKK | 10-01-2026   | 10-01-2026   |
| 251231-1101 | 2504681         | KSK            | Trucking & Material | 31-12-2025, Wed | F 9888 BA  | 31-12-2025   | 31-12-2025   |
| 251231-1119 | 2504619         | ASS            | Trucking Only       | 31-12-2025, Wed | F 9123 DB  | 31-12-2025   | 31-12-2025   |
| 260108-0001 | 2600001         | TBQ            | Trucking Only       | 08-01-2026, Thu | F 9176 CK  | 08-01-2026   | 08-01-2026   |
| 260108-0002 | 2600002         | TBQ            | Trucking Only       | 08-01-2026, Thu | B 9765 AZ  | 08-01-2026   | 08-01-2026   |
| 260108-0003 | 2600003         | TBQ            | Trucking Only       | 08-01-2026, Thu | F 9656 AK  | 08-01-2026   | 08-01-2026   |

No Status column — status is implied by the active sidebar filter (Ongoing).

---

### Action Column

`···` three-dot menu per row. Dropdown options:

- Edit SPK (pencil icon)
- Reprint SPK (printer icon)
- Reprint Voucher UJ (printer icon)
- Print Voucher UJ Tambahan (printer icon)

---

## Voucher Uang Jalan (PDF Print View)

**Pre-condition:** User clicks "Reprint Voucher UJ" from the `···` action dropdown on any table row. Opens as a PDF in a new tab/redirect.

Single-page print document, centered on white background, bordered card.

**Title:** "VOUCHER UANG JALAN" — bold, centered, top of card.

**Data fields** (label : value, left-aligned, two-column colon-separated layout):

- Nama Sopir : Yusuf
- No. Kend. : B 9898 AKK
- Tujuan : Cianjur
- Nilai : Rp 500.000

**Center:** QR code (large, centered below the fields).

**Below QR — instructional text (centered, uppercase, small):**
"SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN"
"UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL"

**Bottom — warning text (bold, large, centered):** "JANGAN SAMPAI HILANG"

No buttons, no interactive elements. Pure print layout.

---

## Create SPK Page

**Pre-condition:** User clicks "Create SPK" from the Work Order Management list page.

**Breadcrumb:** ← WORK ORDER MANAGEMENT (SPK) / CREATE SPK (back arrow navigates to list)

**Description:** "Please fill out the form below to start creating a work order."

---

### Form Layout

Two-column grid.

**Left column:**

- Tanggal Order — date picker, **default: current date**
- Jenis Order — dropdown, two options only: "Trucking Only" / "Trucking & Material"
- Nama Pelanggan — **autocomplete** text input
- Lokasi Asal — **autocomplete** text input
- Lokasi Tujuan — **autocomplete** text input
- Nama Material — **autocomplete**, **optional by default**; becomes **mandatory** when Jenis Order = "Trucking & Material"

**Right column:**

- Jenis Kendaraan — dropdown, placeholder "Select"
- Nopol Kendaraan — **autocomplete** text input
- Nama Sopir — **autocomplete** text input
- No. Surat Jalan — text input, placeholder "Type here", **mandatory**
- Nomor DO — text input, **optional by default**; becomes **mandatory** when Jenis Order = "Trucking & Material"
- Uang jalan dimuka — checkbox + "(optional)" tag. Input beside it disabled until checked.

---

### Button States & Behavior

**Initial state (form incomplete):**

- Batal, Simpan (inactive/gray), Kirim (inactive), Cetak (inactive)
- Simpan turns **active (blue)** once all mandatory fields are filled

**On Simpan — success:**

- Stay on page
- Green notification: _"SPK berhasil di simpan. Lanjut kirim SPK"_
- Kembali button disappears
- Simpan button disappears
- Only **Kirim** is active

**On Simpan — failure:**

- Relevant fields highlighted red (error state)
- Red notification with description, e.g.: _"SPK gagal disimpan. No Surat Jalan dan Nomor DO sudah terpakai"_
- Form stays editable for correction

**On Kirim — success:**

- Green notification: _"SPK berhasil di kirim."_
- **Kembali** button reappears
- **Cetak** becomes active
- Kirim button becomes inactive
- User can choose: go back to list or print

---

## Edit SPK Page

**Pre-condition:** User clicks "Edit SPK" from the `···` action dropdown on any table row.

**Breadcrumb:** ← 251231-0007 / EDIT SPK (SPK number is red, clickable back)

**Description:** "Please fill out the form below to start creating a work order."

---

### Form Layout

Same two-column grid as Create SPK, but all fields are **pre-filled** with existing data. Each field has a **pencil icon** on the right — fields are read-only by default.

**Example pre-filled values:**

- Tanggal Order: 31/12/2025
- Jenis Order: Trucking Only
- Nama Pelanggan: ASS (shows blue checkmark when in edit mode)
- Lokasi Asal: Cisarua
- Lokasi Tujuan: Cengkareng
- Nama Material: Select (empty)
- Jenis Kendaraan: Internal
- Nopol Kendaraan: F 9123 DB
- Nama Sopir: Asep Suraep
- No. Surat Jalan: 2504619
- Nomor DO: (empty, placeholder "Type here")
- Uang jalan dimuka: checked ✓, value 500.000
- Uang jalan dimuka tambahan: 100.000 _(additional field not present in Create SPK)_

---

### Field Edit Behavior

- Each field is **locked by default** (read-only, gray background)
- Clicking the **pencil icon** on a field enables that specific field for editing
- After editing, a **check icon** replaces the pencil — clicking it confirms the change
- **Simpan button activates (turns blue)** as soon as any pencil icon is first clicked

---

### Button States & Flow

**Initial state (no edits made):**

- Batal | Simpan (inactive) | Kirim (inactive)

**After any field is unlocked via pencil:**

- Batal | **Simpan (active/blue)** | Kirim (inactive)

**On Simpan — success:**

- Green notification top-right: _"SPK berhasil disimpan"_
- Batal disappears
- Simpan becomes inactive
- **Kirim becomes active (blue)**

**On Kirim — success:**

- Green notification top-right: _"SPK berhasil dikirim"_
- Kirim becomes inactive
- **Kembali** button appears
- Simpan and Kirim remain inactive
- User can only go back

---

## Work Order Management (SPK) — List Page (Ready To Process)

**Pre-condition:** User clicks "Ready To Process" from the sidebar sub-items.

Same layout as Ongoing list page, with these differences:

- Sidebar active item: **Ready To Process** (red/bold)
- **No. SPK column** values are blue, clickable links (not plain text like Ongoing)
- **Action column** replaced: no `···` menu — each row shows a **"View SPK"** text link instead
- Rows shown are only Ready To Process status entries

**Example rows:**

| No. SPK     | No. Surat Jalan | Nama Pelanggan | Jenis Order         | Tanggal Order   | Nopol     | Created Date | Updated Date | Action   |
| ----------- | --------------- | -------------- | ------------------- | --------------- | --------- | ------------ | ------------ | -------- |
| 260109-0004 | 2600004         | VCT            | Trucking Only       | 09-01-2026, Fri | B 9211 BK | 09-01-2026   | 09-01-2026   | View SPK |
| 260109-0005 | 2600005         | VCT            | Trucking & Material | 09-01-2026, Fri | F 9888 AA | 09-01-2026   | 09-01-2026   | View SPK |
| 260109-0006 | 2600006         | BRK            | Trucking & Material | 09-01-2026, Fri | F 9888 AB | 09-01-2026   | 09-01-2026   | View SPK |

---

## View SPK Page (Ready To Process)

**Pre-condition:** User clicks "View SPK" from the Ready To Process list.

**Breadcrumb:** ← 260110-0017 / VIEW SPK

**Top-right actions:**

- Badge: Voucher Status (e.g., "Terbayar" green pill, or "Belum Terbayar" warning pill) for UJ / Additional UJ
- Button: "Riwayat Pencairan" (envelope/history icon, blue text)

---

### Sections (accordion-style, expandable with ⊕ / ⊖ icon)

**Section I — Detail SPK** (expanded by default)

Three-column data grid, label (light) + value (bold):

| Column 1       |                     | Column 2        |            | Column 3                     |            |
| -------------- | ------------------- | --------------- | ---------- | ---------------------------- | ---------- |
| Nomor SPK      | 260110-0017         | Lokasi Asal     | Ciamis     | Nomor Surat Jalan            | 2600018    |
| Tanggal Order  | 10 January 2026     | Lokasi Tujuan   | Cianjur    | Nomor DO                     | 260006     |
| Jenis Order    | Trucking & Material | Jenis Kendaraan | Internal   | Uang Jalan dimuka            | Rp 500.000 |
| Nama Pelanggan | PBI                 | Nopol Kendaraan | B 9898 AKK | Penambahan Uang Jalan dimuka | Rp 100.000 |
| Nama Material  | Screening Item B    | Nama Sopir      | Yusuf      | Total Uang Jalan dimuka      | Rp 600.000 |

**Section II — Detail Volume** (collapsed)

**Section III — Detail Lampiran** (collapsed)

---

**Bottom-right:** "Kembali" button (outlined, navigates back to list)

---

## Work Order Management (SPK) — List Page (Done)

**Pre-condition:** User clicks "Done" from the sidebar sub-items.

Same base layout as other list views, with these differences:

- Sidebar active item: **Done** (red/bold)
- **No. SPK** values are blue clickable links, with a different naming format: prefixed by type+direction code, e.g. `TM.INT.251231-1101`, `TO.EXT.251231-1119`
- **Action column:** "View SPK" text link per row (same as Ready To Process)
- **Search input:** shows active/focused state (purple border outline)
- Two additional columns compared to Ongoing: **Tanggal Selesai** and **Nama Material**, inserted after Tanggal Order

**Columns:** No. SPK | No. Surat Jalan | Nama Pelanggan | Jenis Order | Tanggal Order | Tanggal Selesai | Nama Material | Created Date | Updated Date | Nopol | Action

**Example rows (truncated dates with "..."):**

| No. SPK            | No. Surat Jalan | Nama Pelanggan | Jenis Order   | Tanggal Order | Tanggal Selesai | Nama Material | Nopol     |
| ------------------ | --------------- | -------------- | ------------- | ------------- | --------------- | ------------- | --------- |
| TM.INT.251231-1101 | 2504681         | KSK            | Trucking &... | 31-12-2025... | 31-12-2025...   | Screening     | F 9888 BA |
| TO.EXT.251231-1119 | 2504619         | ASS            | Trucking Only | 31-12-2025... | 31-12-2025...   | Screening     | F 9123 DB |
| TO.EXT.260108-0001 | 2600001         | TBQ            | Trucking Only | 08-01-202...  | 08-01-202...    | Screening     | F 9176 CK |
| TO.INT.260108-0003 | 2600003         | TBQ            | Trucking Only | 08-01-202...  | 08-01-202...    | Screening     | F 9656 AK |

---

## View SPK Page (Done)

**Pre-condition:** User clicks "View SPK" from the Done list.

**Breadcrumb:** ← TM.INT.260110-0017 / VIEW SPK (SPK number in red)

**Top-right:** Voucher Status badge (e.g., "Terbayar" green pill) + "Riwayat Pencairan" button (envelope icon, blue text)

---

### Section I — Detail SPK (expanded, ⊖)

Same three-column data grid as Ready To Process view. "Jenis Order" label is a blue clickable link.

| Column 1       |                     | Column 2        |            | Column 3                     |            |
| -------------- | ------------------- | --------------- | ---------- | ---------------------------- | ---------- |
| Nomor SPK      | 260110-0017         | Lokasi Asal     | Ciamis     | Nomor Surat Jalan            | 2600018    |
| Tanggal Order  | 10 January 2026     | Lokasi Tujuan   | Cianjur    | Nomor DO                     | 260006     |
| Jenis Order    | Trucking & Material | Jenis Kendaraan | Internal   | Uang Jalan dimuka            | Rp 500.000 |
| Nama Pelanggan | PBI                 | Nopol Kendaraan | B 9898 AKK | Penambahan Uang Jalan dimuka | Rp 100.000 |
| Nama Material  | Screening Item B    | Nama Sopir      | Yusuf      | Total Uang Jalan dimuka      | Rp 600.000 |

---

### Section II — Detail Volume (expanded, ⊖)

Two sub-columns: **Tonase (Ton)** and **Kubikasi (M3)**

| Field              | Tonase (Ton)    | Kubikasi (M3) |
| ------------------ | --------------- | ------------- |
| Tanggal Selesai    | 11 January 2026 | —             |
| Unit Satuan Angkut | Tonase (Ton)    | Kubikasi (M3) |
| Density            | 1.4             | 1             |
| Volume Loading     | 35              | 25            |
| Volume Unloading   | 34              | 24.29         |
| Selisih Volume     | 1               | 0.71          |

---

### Section III — Detail Lampiran (expanded, ⊖)

Five file cards in a horizontal row, each with:

- Document icon
- File label (title)
- Filename (e.g. `surat_jalan_perusahaan.pdf`)
- "Download file" link (blue, download icon)

Files:

1. Surat Jalan Perusahaan — `surat_jalan_perusahaan.pdf`
2. Surat Jalan Asal (Quarry) — `surat_jalan_quarry.pdf`
3. Surat Penjualan Asal (Quarry) — `surat_penjualan_quary.pdf`
4. Surat Penerimaan Tujuan (Pelanggan) — `spt_pelanggan.pdf`
5. Lain-Lain — `file_pendukung.pdf`

---

**Bottom-right:** "Kembali" button (outlined, navigates back to list)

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

| Jenis Voucher       | Nomor Voucher | Tanggal Cetak       | Tanggal Pencairan | Status         | Diterima Oleh |
| ------------------- | ------------- | ------------------- | ----------------- | -------------- | ------------- |
| Voucher UJ          | UJ-001        | 10 Jan 2026 - 10:12 | 11 Jan 2026 11:12 | Terbayar       | Yusuf         |
| Voucher UJ Tambahan | UJ-002        | 11 Jan 2026 - 10:10 | -                 | Belum Terbayar | -             |

---

## Role Access Restrictions

> **Note:** Fieldman 1 role tidak memiliki akses ke menu **Manajemen User**. Menu ini hanya tersedia untuk **Super Admin**. Fieldman 1 hanya dapat mengelola data SPK dan tidak memiliki hak akses untuk menambah, mengedit, atau menghapus akun pengguna lainnya.
