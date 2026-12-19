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

- **No Voucher Status badge** — absent since SPK is still Ongoing
- **Top-right:** "Riwayat Pencairan" button only (no green badge)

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

- **Top-right:** Voucher Status badge (e.g., "Terbayar" green pill) + "Riwayat Pencairan" button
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

**Top-right:** Voucher Status badge (e.g., "Terbayar" green pill) + "Riwayat Pencairan" button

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

---

## User Management Page (Super Admin only)

**Pre-condition:** User clicks "User Management" from the sidebar.

**Page title:** "USER MANAGEMENT"

**Description:** "Halaman ini memungkinkan Anda untuk memantau perubahan data sistem, termasuk informasi tentang perubahan yang terjadi."

---

### Filter & Action Bar

**Search input:** placeholder "Search here"

**Button (right-aligned):** "+ Tambah User"

---

### Table

**Columns:** Nama | Username | Password | Role | Action

Password ditampilkan tersembunyi sebagai `***` (tidak pernah ditampilkan dalam bentuk plaintext).

Role ditampilkan sebagai badge berwarna:

- Fieldman 1 — hijau
- Fieldman 2 — ungu
- Superadmin — biru

**Example rows:**

| Nama            | Username   | Password | Role       | Action |
| --------------- | ---------- | -------- | ---------- | ------ |
| Wawan Frimawan  | wa.one     | `***`    | Fieldman 1 | `···`  |
| Tugimin Saputro | two.giemin | `***`    | Fieldman 2 | `···`  |
| Superadmin      | admin      | `***`    | Superadmin | `···`  |

**Action dropdown (`···`):**

- Update
- Delete

---

## Tambah Baru Side Panel (Super Admin)

**Pre-condition:** User clicks "Tambah User" button.

**Panel type:** Side drawer dari kanan (popside), lebar 500px.

**Panel title:** "TAMBAH BARU"

**Description:** "Please fill out form below correctly"

---

### Form

**Nama** — text input, placeholder "Type here", mandatory

**Username** — text input, placeholder "Type here", mandatory

**Password** — text input, placeholder "Type here", mandatory

**Role** — dropdown, placeholder "Select role", mandatory, options:

- "Fieldman 1"
- "Fieldman 2"
- "Superadmin"

---

### Buttons

- Cancel (outlined)
- **Simpan (blue)**

---

### Notifications

**On Simpan — success:**

- Green banner full-width di bagian atas konten: _"User berhasil ditambahkan"_
- Panel closes
- Table refreshes with new user row

---

## Update Data Side Panel (Super Admin)

**Pre-condition:** User clicks "Update" from `···` action dropdown on any table row.

**Panel type:** Side drawer dari kanan (popside), lebar 500px.

**Panel title:** "UPDATE DATA"

**Description:** "Please fill out form below correctly"

---

### Form

**Nama** — text input, pre-filled with existing data, editable

**Username** — text input, pre-filled with existing data, editable

**Password** — text input, empty by default, editable

**Role** — dropdown, pre-filled with current role, editable, options:

- "Fieldman 1"
- "Fieldman 2"
- "Superadmin"

---

### Buttons

- Cancel (outlined)
- **Simpan (blue)**

---

### Notifications

**On Simpan — success:**

- Green banner full-width di bagian atas konten: _"User berhasil diperbarui"_
- Panel closes
- Table refreshes with updated data

---

## Hapus Pengguna Confirmation Modal (Super Admin)

**Pre-condition:** User clicks "Delete" from `···` action dropdown.

**Modal title:** "Hapus pengguna" dengan icon trash (red)

**Description:** "Apa Anda yakin ingin menghapus **[username]** ini?"

Username ditampilkan dalam **bold** di dalam kalimat konfirmasi.

---

### Buttons

- Batal (outlined)
- **Ya, hapus (red, active)**

---

### Notifications

**On Ya, hapus — success:**

- Green banner full-width di bagian atas konten: _"User berhasil dihapus"_
- Modal closes
- Table refreshes — row dihapus

**On Batal:**

- Modal closes
- Tidak ada perubahan data

---

## Data Pelanggan Page (Super Admin only)

**Pre-condition:** User clicks "Data Pelanggan" from the sidebar.

**Page title:** "DATA PELANGGAN"

**Description:** "Halaman ini memungkinkan Anda untuk memantau perubahan data pelanggan secara menyeluruh."

**Header button (top-right):** "Download Template" dengan icon download

---

### Filter & Action Bar

**Search input:** placeholder "Search here"

**Buttons (right-aligned, kiri ke kanan):** Export Data | Import Data | + Tambah Pelanggan

---

### Table

**Columns (all sortable, ↑↓ icon):** Kode ID Pelanggan | Nama Pelanggan | Kategori Pelanggan | Inisial Pelanggan | Action

**Example rows:**

| Kode ID Pelanggan | Nama Pelanggan                    | Kategori Pelanggan | Inisial Pelanggan | Action |
| ----------------- | --------------------------------- | ------------------ | ----------------- | ------ |
| CUST0001          | ADHIMIX RMC INDONESIA, PT         | PERUSAHAAN         | ARI               | `···`  |
| CUST0002          | BANGKIT JAYA SAMPURNA, PT         | PERUSAHAAN         | BJS               | `···`  |
| CUST0003          | BANGUN RANCANG INDONESIA KITA, PT | PERUSAHAAN         | BRIK              | `···`  |
| CUST0004          | BRANTAS ABIPRAYA, PT              | PERUSAHAAN         | ABIP              | `···`  |
| CUST0005          | FARIKA BETON, PT                  | PERUSAHAAN         | FRKA              | `···`  |
| CUST0006          | HAKAASTON, PT                     | PERUSAHAAN         | HAKA              | `···`  |
| CUST0007          | MANDIRI SEJAHTERA SENTRA, PT      | PERUSAHAAN         | MSS               | `···`  |
| CUST0008          | NINDYA BETON, PT                  | PERUSAHAAN         | NDYA              | `···`  |
| CUST0009          | PIONIR BETON INDUSTRI, PT         | PERUSAHAAN         | PION              | `···`  |
| CUST0010          | RIFKI SUHENDAR, BPK               | PERORANGAN         | RSU               | `···`  |

**Action dropdown (`···`):**

- Update
- Delete

---

## Tambah Baru Side Panel — Data Pelanggan

**Pre-condition:** User clicks "+ Tambah Pelanggan" button.

**Panel type:** Side drawer dari kanan (popside), lebar 500px.

**Panel title:** "TAMBAH BARU"

**Description:** "Please fill out form below correctly"

---

### Form

**Nama Pelanggan** — text input, placeholder "Type here", mandatory

**Kategori Pelanggan** — dropdown, placeholder "Select", mandatory

**Inisial Pelanggan** — text input, placeholder "Type here", mandatory

---

### Buttons

- Cancel (outlined)
- **Simpan (blue)**

---

### Notifications

**On Simpan — success:**

- Green banner full-width di bagian atas konten: _"Data pelanggan berhasil ditambahkan"_
- Panel closes
- Table refreshes with new row

**On Simpan — failure (duplicate):**

- Red banner di dalam panel: _"Pelanggan sudah pernah ditambahkan"_
- Field Nama Pelanggan outlined red
- Panel stays open for correction

---

## Update Data Side Panel — Data Pelanggan

**Pre-condition:** User clicks "Update" from `···` action dropdown.

**Panel type:** Side drawer dari kanan (popside), lebar 500px.

**Panel title:** "UPDATE DATA"

**Description:** "Please fill out form below correctly"

---

### Form

**Nama Pelanggan** — text input, pre-filled with existing data, editable

**Kategori Pelanggan** — dropdown, pre-filled with existing value, editable

**Inisial Pelanggan** — text input, pre-filled with existing data, editable

---

### Buttons

- Cancel (outlined)
- **Simpan (blue)**

---

### Notifications

**On Simpan — success:**

- Green banner full-width di bagian atas konten: _"Data pelanggan berhasil diperbarui"_
- Panel closes
- Table refreshes with updated row

---

## Hapus Pelanggan Confirmation Modal

**Pre-condition:** User clicks "Delete" from `···` action dropdown.

**Modal title:** "Hapus pengguna" dengan icon trash (red)

**Description:** "Apa Anda yakin ingin menghapus **[nama pelanggan]** ini?"

Nama pelanggan ditampilkan dalam **bold** di dalam kalimat konfirmasi.

---

### Buttons

- Batal (outlined)
- **Ya, hapus (red, active)**

---

### Notifications

**On Ya, hapus — success:**

- Green banner full-width di bagian atas konten: _"Data pelanggan berhasil dihapus"_
- Modal closes
- Table refreshes — row dihapus

**On Batal:**

- Modal closes
- Tidak ada perubahan data

---

## Import Data — Data Pelanggan

**Pre-condition:** User clicks "Import Data" button. File picker terbuka.

File yang diterima: format Excel (.xlsx). Setelah file dipilih, sistem memproses dan menampilkan notifikasi di banner atas.

### Import Notifications

**Format salah:**

- Red banner: _"File harus memiliki format Excel"_

**Ukuran file melebihi batas:**

- Red banner: _"File maksimal memiliki ukuran 5 MB"_

**Data duplikat ditemukan:**

- Red banner: _"File gagal tersimpan. Terdapat [N] data duplikat. Data duplikat di [daftar nomor baris]"_

---

## Data Barang Dan Jasa Page (Super Admin only)

**Pre-condition:** User clicks "Data Barang Dan Jasa" from the sidebar.

**Page title:** "DATA BARANG DAN JASA"

**Description:** "Halaman ini memungkinkan Anda untuk memantau perubahan data barang dan jasa secara menyeluruh."

**Header button (top-right):** "Download Template" dengan icon download

---

### Filter & Action Bar

**Search input:** placeholder "Search here"

**Buttons (right-aligned, kiri ke kanan):** Export Data | Import Data | + Tambah Barang dan Jasa

---

### Table

**Columns (all sortable, ↑↓ icon):** Kode ID Barang | Nama Barang Dan Jasa | Kategori Barang Dan Jasa | Action

**Example rows:**

| Kode ID Barang | Nama Barang Dan Jasa               | Kategori Barang Dan Jasa | Action |
| -------------- | ---------------------------------- | ------------------------ | ------ |
| BMI-001        | ABU BATU 0-5 MM EX BMI             | MATERIAL BATU            | `···`  |
| TBM-001        | BASE COURSE 0-50 MM EX TBM         | MATERIAL BATU            | `···`  |
| BMI-002        | BASE COURSE A 0-30 MM EX BMI       | MATERIAL CAMPURAN        | `···`  |
| BMI-003        | BASE COURSE B 0-50 MM EX BMI       | MATERIAL CAMPURAN        | `···`  |
| BMI-004        | BATU MAKADAM JUMBO 0-300 MM EX BMI | MATERIAL BATU            | `···`  |
| CLG-001        | PASIR AYAK EX CILEGON              | MATERIAL PASIR           | `···`  |
| BMI-005        | PASIR AYAK EX BMI                  | MATERIAL PASIR           | `···`  |
| BMI-006        | PASIR CUCI EX BMI                  | MATERIAL PASIR           | `···`  |
| CLG-002        | PASIR CUCI EX CILEGON              | MATERIAL PASIR           | `···`  |
| BMI-007        | BATU SCREENING 5-12 MM EX BMI      | MATERIAL BATU            | `···`  |

**Action dropdown (`···`):**

- Update
- Delete

---

## Tambah Baru Side Panel — Data Barang Dan Jasa

**Pre-condition:** User clicks "+ Tambah Barang dan Jasa" button.

**Panel type:** Side drawer dari kanan (popside), lebar 500px.

**Panel title:** "TAMBAH BARU"

**Description:** "Please fill out form below correctly"

---

### Form

**Kode ID Barang Dan Jasa** — text input, placeholder "Type here", mandatory

**Nama Barang Dan Jasa** — text input, placeholder "Type here", mandatory

**Kategori Barang Dan Jasa** — dropdown, placeholder "Select", mandatory

---

### Buttons

- Cancel (outlined)
- **Simpan (blue)**

---

### Notifications

**On Simpan — success:**

- Green banner full-width di bagian atas konten: _"Data barang dan jasa berhasil ditambahkan"_
- Panel closes
- Table refreshes with new row

---

## Update Data Side Panel — Data Barang Dan Jasa

**Pre-condition:** User clicks "Update" from `···` action dropdown.

**Panel type:** Side drawer dari kanan (popside), lebar 500px.

**Panel title:** "UPDATE DATA"

**Description:** "Please fill out form below correctly"

---

### Form

**Kode ID Barang Dan Jasa** — text input, pre-filled with existing data, editable

**Nama Barang Dan Jasa** — text input, pre-filled with existing data, editable

**Kategori Barang Dan Jasa** — dropdown, pre-filled with existing value, editable

---

### Buttons

- Cancel (outlined)
- **Simpan (blue)**

---

### Notifications

**On Simpan — success:**

- Green banner full-width di bagian atas konten: _"Data barang dan jasa berhasil diperbarui"_
- Panel closes
- Table refreshes with updated row

---

## Hapus Data Barang Dan Jasa Confirmation Modal

**Pre-condition:** User clicks "Delete" from `···` action dropdown.

**Modal title:** "Hapus pengguna" dengan icon trash (red)

**Description:** "Apa Anda yakin ingin menghapus **[nama barang]** ini?"

Nama barang ditampilkan dalam **bold** di dalam kalimat konfirmasi.

---

### Buttons

- Batal (outlined)
- **Ya, hapus (red, active)**

---

### Notifications

**On Ya, hapus — success:**

- Green banner full-width di bagian atas konten: _"Data barang dan jasa berhasil dihapus"_
- Modal closes
- Table refreshes — row dihapus

**On Batal:**

- Modal closes
- Tidak ada perubahan data

---

## Import Data — Data Barang Dan Jasa

**Pre-condition:** User clicks "Import Data" button. File picker terbuka.

File yang diterima: format Excel (.xlsx). Setelah file dipilih, sistem memproses dan menampilkan notifikasi di banner atas.

### Import Notifications

**Format salah:**

- Red banner: _"File harus memiliki format Excel"_

**Ukuran file melebihi batas:**

- Red banner: _"File maksimal memiliki ukuran 5 MB"_

**Data duplikat ditemukan:**

- Red banner: _"File gagal tersimpan. Terdapat [N] data duplikat. Data duplikat di [daftar nomor baris]"_

---

## Riwayat Pencairan Modal

**Pre-condition:** User clicks "Riwayat Pencairan" button from View SPK page.

**Modal title:** "RIWAYAT PENCAIRAN"

**Top Summary:**

- Total Voucher: [jumlah voucher dicetak]
- Total Pencairan: [jumlah voucher dicairkan]
- Total Uang Jalan: Rp [total uang jalan dicairkan]

**Table Columns:**
Jenis Voucher | No. Voucher | Tanggal Cetak | Tanggal Pencairan | Status | Diterima Oleh

**Example rows:**

| Jenis Voucher       | No. Voucher | Tanggal Cetak       | Tanggal Pencairan   | Status         | Diterima Oleh |
| ------------------- | ----------- | ------------------- | ------------------- | -------------- | ------------- |
| Voucher UJ          | UJ-001      | 10 Jan 2026 - 10:12 | 11 Jan 2026 - 11:12 | Terbayar       | Yusuf         |
| Voucher UJ Tambahan | UJ-002      | 11 Jan 2026 - 10:10 | -                   | Belum Terbayar | -             |

---

## Aturan Umum Master Data

> **Pengecekan Duplikat:** Seluruh pengecekan data duplikat pada Master Data (baik saat penambahan data baru maupun saat Import) bersifat **exact match**, yang artinya _spasi_ juga diperhitungkan dan termasuk dalam pengecekan duplikasi.

---

## Data Lokasi Page (Super Admin)

**Pre-condition:** User clicks "Data Lokasi" from the sidebar.

**Page title:** "DATA LOKASI"

**Header button (top-right):** "Download Template" with download icon

### Filter & Action Bar

**Filter/Action Bar:** Search bar (placeholder "Cari Kode atau Nama Lokasi...") | Export Data Lokasi | Import Data Lokasi | + Tambah Lokasi

### Table

_(Default sort: Ascending)_
**Columns:** Kode ID Lokasi | Lokasi Asal dan Tujuan | Action

**Example row:**

| Kode ID Lokasi | Lokasi Asal dan Tujuan     | Action |
| -------------- | -------------------------- | ------ |
| ADMX-PL01      | PLANT ADHIMIX BEKASI TIMUR | `···`  |

**Action dropdown (`···`):**

- Edit Lokasi
- Hapus Lokasi

### Modals & Panels

- **Add New Side Modal ("Tambah Lokasi Baru"):** _(Note: FE enforces max length limits pada input teks sesuai atribut BE)._ Fields for "Kode ID Lokasi" (manual free text) and "Lokasi Asal dan Tujuan". Default Tipe Lokasi is `bidirectional`. Stored in uppercase. All fields mandatory. Max length: Nama 100, Kode 20. Validates duplicates. Notification success: "Lokasi baru berhasil ditambahkan". Duplicate error: "Lokasi sudah pernah ditambahkan".
- **Update Side Modal ("Edit Lokasi"):** Pre-filled with existing data. Notification success: "Lokasi berhasil diperbaharui".
- **Delete Confirmation:** "Apa Anda yakin ingin menghapus lokasi ini?" with "Iya, Hapus" and "Batal". Notification success: "Lokasi berhasil dihapus". (Supports soft-delete: Menambahkan kembali data yang sama setelah dihapus akan membuat baris data baru, bukan me-restore data lama).
- **Import:** Select Excel file (max 5 MB). Validations:
  - File > 5MB: "File maksimal memiliki ukuran 5 MB"
  - Not Excel: "File harus memiliki format Excel"
  - Empty/headers only: "File gagal tersimpan. File Import Kosong atau Tidak Valid"
  - Duplicate: "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
  - Row-level validations: Jika ada baris dengan field wajib yang kosong, max length terlampaui, atau foreign key tidak match dengan DB (contoh: kategori tidak ada), maka gagalkan seluruh file import dengan error yang jelas per baris.
  - (Duplicate checked by: Kode ID Lokasi atau Nama Lokasi). Notification success: "Data Lokasi baru berhasil ditambahkan".

---

## Daftar Uang Jalan Page (Super Admin)

**Pre-condition:** User clicks "Daftar Uang Jalan" from the sidebar.

**Page title:** "DATA UANG JALAN"

**Header button (top-right):** "Download Template" with download icon

### Filter & Action Bar

**Filter/Action Bar:** Search bar (placeholder "Cari Lokasi Asal, Lokasi Tujuan, atau Kategori Kendaraan...") | Export Uang Jalan | Import File Uang Jalan | + Tambah Uang Jalan

### Table

_(Default sort: Ascending)_
**Columns:** Lokasi Asal | Lokasi Tujuan | Kategori Kendaraan | Uang Jalan | Action

**Example row:**

| Lokasi Asal               | Lokasi Tujuan      | Kategori Kendaraan | Uang Jalan | Action |
| ------------------------- | ------------------ | ------------------ | ---------- | ------ |
| Q Bukit Mutiara Indonesia | Plant PBI Jatiasih | DTT GEARBOX        | 700000     | `···`  |

**Action dropdown (`···`):**

- Edit Uang Jalan
- Hapus Uang Jalan

### Modals & Panels

- **Add New Side Modal ("Tambah Uang Jalan"):** _(Note: FE enforces max length limits pada input teks sesuai atribut BE)._ Autocomplete fields for "Lokasi Asal" (filtered to origin/bidirectional) and "Lokasi Tujuan" (filtered to destination/bidirectional), Dropdown for "Kategori Kendaraan" (fetched from master kategori type Kendaraan), Number field for "Uang Jalan". All fields mandatory. Origin and Destination must not be the same. Validation error: "Lokasi Asal dan Lokasi Tujuan tidak boleh sama". Notification success: "Uang Jalan berhasil ditambahkan". Duplicate error: "Aturan Uang Jalan sudah tersimpan".
- **Update Side Modal ("Edit Uang Jalan"):** Pre-filled with existing data. Notification success: "Uang Jalan berhasil diperbaharui".
- **Delete Confirmation:** "Apa Anda yakin ingin menghapus aturan uang jalan ini?" with "Iya, Hapus" and "Batal". Notification success: "Aturan Uang Jalan berhasil dihapus". (Supports soft-delete: Menambahkan kembali data yang sama setelah dihapus akan membuat baris data baru, bukan me-restore data lama).
- **Import:** Select Excel file (max 5 MB). Similar validations to Lokasi. (Duplicate checked by: combo Lokasi Asal, Lokasi Tujuan, dan Kategori Kendaraan). Notification success: "Data Uang Jalan baru berhasil ditambahkan".

---

## Data Pemasok Page (Super Admin)

**Pre-condition:** User clicks "Data Pemasok" from the sidebar.

**Page title:** "DATA PEMASOK"

**Header button (top-right):** "Download Template" with download icon

### Filter & Action Bar

**Filter/Action Bar:** Search bar (placeholder "Cari Kode, Nama, atau Inisial...") | Export Data Pemasok | Import Data Pemasok | + Tambah Pemasok

### Table

_(Default sort: Ascending)_
**Columns:** Kode ID Pemasok | Nama Pemasok | Kategori Pemasok | Inisial Pemasok | Action

**Example row:**

| Kode ID Pemasok | Nama Pemasok           | Kategori Pemasok | Inisial Pemasok | Action |
| --------------- | ---------------------- | ---------------- | --------------- | ------ |
| SUPP0001        | PT TARABATUH MANUNGGAL | Perusahaan       | TBM             | `···`  |

**Action dropdown (`···`):**

- Edit Pemasok
- Hapus Pemasok

### Modals & Panels

- **Add New Side Modal ("Tambah Pemasok Baru"):** _(Note: FE enforces max length limits pada input teks sesuai atribut BE)._ Field for "Nama Pemasok" (Max length 100), Dropdown for "Kategori Pemasok" (fetched from master kategori type Pemasok), Field for "Inisial Pemasok". Kode ID Pemasok is auto-generated (e.g. SUPPXXXX). Notification success: "Pemasok baru berhasil ditambahkan". Validates duplicate name ("Nama Pemasok sudah tersimpan") or initials ("Inisial Pemasok sudah tersimpan").
- **Update Side Modal ("Edit Pemasok"):** Pre-filled with existing data. Notification success: "Data pemasok berhasil diperbaharui".
- **Delete Confirmation:** "Apa Anda yakin ingin menghapus data pemasok ini?" with "Iya, Hapus" and "Batal". Notification success: "Data pemasok berhasil dihapus". (Supports soft-delete: Menambahkan kembali data yang sama setelah dihapus akan membuat baris data baru, bukan me-restore data lama).
- **Import:** Select Excel file (max 5 MB). Similar validations to Lokasi. (Duplicate checked by: Nama Pemasok atau Inisial Pemasok). Notification success: "Data Pemasok baru berhasil ditambahkan".

---

## Data Kendaraan Page (Super Admin)

**Pre-condition:** User clicks "Data Kendaraan" from the sidebar.

**Page title:** "DATA KENDARAAN"

**Header button (top-right):** "Download Template" with download icon

### Filter & Action Bar

**Filter/Action Bar:** Search bar (placeholder "Cari Nopol, Kategori Kendaraan, atau Nama Pemasok...") | Export Data Kendaraan | Import Data Kendaraan | + Tambah Kendaraan

### Table

_(Default sort: Ascending)_
**Columns:** Nopol Kendaraan | P (CM) | L (CM) | T (CM) | Volume (M3) | Kategori Kendaraan | Jenis Kendaraan | Nama Pemasok Kendaraan | Action

**Example row:**

| Nopol Kendaraan | P (CM) | L (CM) | T (CM) | Volume (M3) | Kategori Kendaraan | Jenis Kendaraan | Nama Pemasok Kendaraan | Action |
| --------------- | ------ | ------ | ------ | ----------- | ------------------ | --------------- | ---------------------- | ------ |
| B 9898 AKK      | 640    | 235    | 170    | 25,56       | DTT BU             | External        | BPK Yudi Iskandar      | `···`  |

**Action dropdown (`···`):**

- Edit Kendaraan
- Hapus Kendaraan

### Modals & Panels

- **Add New Side Modal ("Tambah Kendaraan Baru"):** _(Note: FE enforces max length limits pada input teks sesuai atribut BE)._ Fields for Nopol Kendaraan (Max length 50. **Aturan Nopol:** Output/display Nopol di FE maupun yang disimpan di DB selalu diformat dengan spasi, misal "B 1234 CD", dan pengecekan duplikat membaca spasi tersebut), P (CM), L (CM), T (CM), Volume (M3) (Manual calculation/input). Dropdown for "Kategori Kendaraan" (fetched from master kategori type Kendaraan). Dropdown for Jenis Kendaraan (Internal/External). Dropdown for Nama Pemasok Kendaraan. **Aturan Jenis Kendaraan:** Di FE ketika milih Internal, field nama pemasok disabled dan tidak bisa diedit. Di BE juga dicek pastikan ketika edit data internal, supplier id diset `null`. Note: P, L, T, and Volume are optional, all other fields are mandatory. Notification success: "Kendaraan baru berhasil ditambahkan". Duplicate error: "Nopol Kendaraan sudah tersimpan".
- **Update Side Modal ("Edit Data Kendaraan"):** Pre-filled with existing data. Menerapkan **Aturan Jenis Kendaraan** yang sama (Internal = Pemasok disabled di FE, divalidasi `null` di BE). Notification success: "Data Kendaraan berhasil diperbaharui".
- **Delete Confirmation:** "Apa Anda yakin ingin menghapus kendaraan [plat nomor kendaraan]?" with "Iya, Hapus" and "Batal". Notification success: "Kendaraan berhasil dihapus". (Supports soft-delete: Menambahkan kembali data yang sama setelah dihapus akan membuat baris data baru, bukan me-restore data lama).
- **Import:** Select Excel file (max 5 MB). Similar validations to Lokasi. (Duplicate checked by: Nopol Kendaraan). Notification success: "Data Kendaraan baru berhasil ditambahkan".

---

## Data Sopir Page (Super Admin)

**Pre-condition:** User clicks "Data Sopir" from the sidebar.

**Page title:** "DATA SOPIR"

**Header button (top-right):** "Download Template" with download icon

### Filter & Action Bar

**Filter/Action Bar:** Search bar (placeholder "Cari Kode ID atau Nama Sopir...") | Export Data Sopir | Import Data Sopir | + Tambah Sopir

### Table

_(Default sort: Ascending)_
**Columns:** Kode ID Sopir | Nama Sopir | Action

**Example row:**

| Kode ID Sopir | Nama Sopir | Action |
| ------------- | ---------- | ------ |
| 9001          | Yusuf      | `···`  |

**Action dropdown (`···`):**

- Edit Sopir
- Hapus Sopir

### Modals & Panels

- **Add New Side Modal ("Tambah Sopir Baru"):** _(Note: FE enforces max length limits pada input teks sesuai atribut BE)._ Fields for "Kode ID Sopir" (manual free text, Max length 20) and "Nama Sopir" (Max length 100). All fields mandatory. Stored in uppercase. Notification success: "Sopir baru berhasil ditambahkan". Duplicate error: "Data sopir sudah tersimpan".
- **Update Side Modal ("Edit Data Supir"):** Pre-filled with existing data. Notification success: "Data sopir berhasil diperbaharui".
- **Delete Confirmation:** "Apa Anda yakin ingin menghapus data sopir ini?" with "Iya, Hapus" and "Batal". Notification success: "Data sopir berhasil dihapus". (Supports soft-delete: Menambahkan kembali data yang sama setelah dihapus akan membuat baris data baru, bukan me-restore data lama).
- **Import:** Select Excel file (max 5 MB). Similar validations to Lokasi. (Duplicate checked by: Kode ID Sopir atau Nama Sopir). Notification success: "Data Sopir baru berhasil ditambahkan".

---

## Manajemen Kategori Page (Super Admin)

**Pre-condition:** User clicks "Manajemen Kategori" from the sidebar.

**Page title:** "MANAJEMEN KATEGORI"

**Header button (top-right):** "Download Template" with download icon

### Filter & Action Bar

**Filter/Action Bar:** Search bar (placeholder "Cari Nama Kategori...") | Export Kategori | Import Kategori Baru | + Tambah Kategori

### Table

_(Default sort: Ascending)_
**Columns:** Jenis Kategori | Nama Kategori | Action

**Example row:**

| Jenis Kategori | Nama Kategori | Action |
| -------------- | ------------- | ------ |
| PEMASOK        | PERORANGAN    | `···`  |

**Action dropdown (`···`):**

- Edit Kategori
- Hapus Kategori

### Modals & Panels

- **Add New Side Modal ("Tambah Kategori Baru"):** _(Note: FE enforces max length limits pada input teks sesuai atribut BE)._ Dropdown for "Pilih Jenis Kategori" (Pemasok, Pelanggan, Barang dan Jasa, Kendaraan, Unit Jual dan Beli). Field for "Nama Kategori" (Max length 100). All fields mandatory. Notification success: "Kategori baru berhasil ditambahkan". Duplicate error: "Kategori sudah tersedia".
- **Update Side Modal ("Edit Kategori"):** Pre-filled with existing data. Notification success: "Kategori berhasil diperbaharui".
- **Delete Confirmation:** "Apa Anda yakin ingin menghapus kategori ini?" with "Iya, Hapus" and "Batal". Notification success: "Kategori berhasil dihapus". (Supports soft-delete: Menambahkan kembali data yang sama setelah dihapus akan membuat baris data baru, bukan me-restore data lama).
- **Import:** Select Excel file (max 5 MB). Similar validations to Lokasi. (Duplicate checked by: Nama Kategori). Notification success: "Kategori baru berhasil ditambahkan".

---

## Reporting — Sidebar Menu (Superadmin only)

**Spec:** `acceptance-criteria-breakdown/acceptance-criteria-sprint-5.md` (US-R01–US-R32).

> Note: Deliberate decisions vs the raw ACs. (1) Column sorting (US-R31) carries no acceptance criteria and is **deferred**; the table ships TANGGAL-ascending with no sort control. (2) Loading uses the **standard list/master-data loading spinner** (Export button disabled while loading), not the "Loading Percentage" progress bar in the access ACs. (3) Pagination is fixed at **10 rows per page** (not customizable). (4) Export filename uses underscores (`Rekapitulasi_<Page>_<YYYYMMDD>_<HHMM>.xlsx`). (5) The report filter/column is labeled **"Jenis Kendaraan"**, matching the master-data Kendaraan page (US-R00); it holds the vehicle category (DT TRONTON, etc.), and the underlying `vehicle_category_id` is unchanged.

Sidebar "Reporting" group (menu label stays "Reporting"; page labels read "Rekapitulasi"):

- **Rekapitulasi Pembelian** → "Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal", "Rekapitulasi Pembelian Material"
- **Rekapitulasi Penjualan** → "Rekapitulasi Penjualan Jasa Angkut", "Rekapitulasi Penjualan Material"
- **Rekapitulasi Uang Jalan**

This sprint covers all **five** pages. The full layout is documented under **Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal**; the other four are described as deltas. Behaviour common to all five (data source, date validation, cascading, column auto-hide, dropdown, export) lives in **Aturan Umum Reporting** below.

---

## Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal Page (Superadmin only)

**Pre-condition:** User clicks "Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal" from the sidebar.

**Page title:** "Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal"

### Loading

Same loading behaviour as the master-data list pages (standard loading state while the table fetches; no bespoke progress bar). The "Export Report" button is enabled once the table has finished loading (see Aturan Umum Reporting).

### Filter Bar

- **Tanggal** — date-range picker. Default: current calendar month (day 1 to today). Rules in Aturan Umum Reporting.
- **Nama Pemasok** — searchable autocomplete (list can be large). Default: semua.
- **Lokasi Asal** — searchable autocomplete. Default: semua.
- **Lokasi Tujuan** — searchable autocomplete. Default: semua.
- **Jenis Kendaraan** — plain multi-select dropdown (small fixed category list, no search needed). Default: semua.

Filter input rule (see Aturan Umum Reporting): large master lists use a searchable autocomplete; the small Jenis Kendaraan list uses a plain dropdown.

Cascading order: Tanggal → Nama Pemasok → Lokasi Asal → Lokasi Tujuan (Jenis Kendaraan filters NOPOL).

### Table

**Columns:** NO | TANGGAL | NAMA PEMASOK | ASAL | TUJUAN | NO. S/J BDS | NOPOL | NAMA MATERIAL | QTY (TON) | QTY (M3) | HARSAT | DPP | PPN | TOTAL

Default order TANGGAL oldest first (no sort control this phase; US-R31 has no AC). 10 rows per page; Total row below the table. (`PPH21/23` is not a column.)

- **Baris "Total":** sums QTY (TON), QTY (M3), DPP, PPN, TOTAL over the currently filtered rows (recalculates on every filter change).
- **"Export Report"** button and **Pagination** (same component as existing list pages).

**Column auto-hide (per MRTM):** NAMA PEMASOK, ASAL, and TUJUAN collapse when their filter resolves to a single value; NOPOL is always shown. Full matrix: [MRTM Kolom Tabel](acceptance-criteria-breakdown/mrtm-table-columns.md).

---

## Rekapitulasi Pembelian Material Page (Superadmin only)

**Pre-condition:** User clicks "Rekapitulasi Pembelian Material" from the sidebar.

**Page title:** "Rekapitulasi Pembelian Material"

Same layout as Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal, with these differences:

- **Filter Bar:** Tanggal | Nama Pemasok | Nama Material (no Lokasi Asal/Tujuan, no Jenis Kendaraan). All dropdowns default: semua. Cascading order: Tanggal → Nama Pemasok → Nama Material.
- **Scope:** only **Trucking & Material** SPKs appear.
- **Nama Pemasok source:** the "Nama Pemasok" filter and column are taken from the SPK **Lokasi Asal** (origin) — for a material purchase the pickup point is the vendor. The label stays "Nama Pemasok"; its dropdown lists origin locations and the NAMA PEMASOK column shows the origin location name.
- **Columns:** NO | TANGGAL | NAMA PEMASOK | NO. DO BDS | NO. S/J BDS | NOPOL | NAMA MATERIAL | QTY (TON) | QTY (M3) | HARSAT | DPP | PPN | TOTAL — adds **NO. DO BDS**; drops ASAL and TUJUAN.
- **Column auto-hide (per MRTM):** NAMA PEMASOK and NAMA MATERIAL collapse when their filter resolves to a single value.

---

## Rekapitulasi Penjualan Material Page (Superadmin only)

**Pre-condition:** User clicks "Rekapitulasi Penjualan Material" from the sidebar.

**Page title:** "Rekapitulasi Penjualan Material"

Same layout as Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal, with these differences:

- **Filter Bar:** Tanggal | Nama Pelanggan | Jenis Kendaraan | Nama Material. All dropdowns default: semua. Cascading order: Tanggal → Nama Pelanggan → (Jenis Kendaraan, Nama Material).
- **Scope:** only **Trucking & Material** SPKs appear.
- **Columns:** NO | TANGGAL | NAMA PELANGGAN | NO. S/J BDS | NOPOL | NAMA MATERIAL | QTY (TON) | QTY (M3) | HARSAT | DPP | PPN | TOTAL — NAMA PELANGGAN replaces NAMA PEMASOK; no ASAL/TUJUAN.
- **Column auto-hide (per MRTM):** by the value counts of Nama Pelanggan (per the sale matrix). Full matrix: [MRTM Kolom Tabel](acceptance-criteria-breakdown/mrtm-table-columns.md).

---

## Rekapitulasi Penjualan Jasa Angkut Page (Superadmin only)

**Pre-condition:** User clicks "Rekapitulasi Penjualan Jasa Angkut" from the sidebar.

**Page title:** "Rekapitulasi Penjualan Jasa Angkut"

Same layout as Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal, with these differences:

- **Filter Bar:** Tanggal | Nama Pelanggan | Lokasi Asal | Lokasi Tujuan | Jenis Kendaraan | Jenis Kuantitas. All dropdowns default: semua. Cascading order: Tanggal → Nama Pelanggan → Lokasi Asal → Lokasi Tujuan → Jenis Kendaraan → Jenis Kuantitas (Jenis Kendaraan filters NOPOL).
- **Scope:** only **Trucking Only** SPKs appear. Trucking-only jobs carry no material, so the **NAMA MATERIAL** column is left blank for now.
- **Jenis Kuantitas** — plain single-select dropdown, disabled until Jenis Kendaraan holds a value (cascades after it). Options: "QTY LOADING", "QTY UNLOADING", "SEMUA JENIS" (default semua). Only one value at a time. Drives which QTY group shows: "QTY LOADING" hides the UNLOADING + SELISIH columns, "QTY UNLOADING" hides the LOADING + SELISIH columns, "SEMUA JENIS" shows all six (AC-R22.08, AC-R24.07).
- **Columns:** NO | TANGGAL | NAMA PELANGGAN | ASAL | TUJUAN | NO. S/J BDS | NOPOL | NAMA MATERIAL | QTY LOADING (TON) | QTY LOADING (M3) | QTY UNLOADING (TON) | QTY UNLOADING (M3) | SELISIH LOAD-UNLOAD (TON) | SELISIH LOAD-UNLOAD (M3) | HARSAT | DPP | PPN | TOTAL — NAMA PELANGGAN replaces NAMA PEMASOK; the single QTY pair is replaced by the six Loading/Unloading/Selisih columns, shown per the Jenis Kuantitas filter.
- **Baris "Total":** sums every visible QTY column (the Loading/Unloading/Selisih group per Jenis Kuantitas) plus DPP, PPN, TOTAL over the filtered rows.
- **Column auto-hide (per MRTM):** NAMA PELANGGAN, ASAL, and TUJUAN collapse when their filter resolves to a single value; NOPOL always shown.

---

## Rekapitulasi Uang Jalan Page (Superadmin only)

**Pre-condition:** User clicks "Rekapitulasi Uang Jalan" from the sidebar.

**Page title:** "Rekapitulasi Uang Jalan"

Same layout as Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal, with these differences:

- **Filter Bar:** Tanggal | Nama Sopir | Jenis Kendaraan | Lokasi Asal | Lokasi Tujuan. All dropdowns default: semua.
- **Columns:** NO | TANGGAL | NAMA SOPIR | NOPOL | JENIS KENDARAAN | NO. S/J BDS | NAMA MATERIAL | ASAL | TUJUAN | UANG JALAN — no QTY and no purchase/sale financial columns; JENIS KENDARAAN is a visible column here.
- **Baris "Total":** sums **UANG JALAN** only.
- **Real data:** the `"UANG JALAN"` value comes from the SPK's `travel_allowance_amount`, which exists today, so this report is not blocked by the next-phase finance module (unlike the four purchase/sale reports).

> Note: superseded by issue #396. `"UANG JALAN"` is the redeemed UJ Dimuka (primary voucher) amount, or 0 if none was redeemed; UJ Tambahan is excluded.

---

## Aturan Umum Reporting

Applies to all five reporting pages above.

- **Data source:** only SPK with status **done** appear. The TANGGAL column shows the **Tanggal SPK**.
- **Empty values:** on the four purchase/sale reports, rows not yet filled show "-" for every financial column (HARSAT, DPP, PPN, TOTAL) pending the finance module. The Uang Jalan report's UANG JALAN column is sourced today.
- **Row order:** fixed TANGGAL, oldest → newest. No sort control this phase — US-R31 (column sorting) carries no acceptance criteria and is deferred.
- **Pagination:** fixed at **10 rows per page** (not customizable, unlike the master-data lists). The Total row is shown **below** the table.
- **Filter input:** large master lists (Nama Pemasok, Nama Pelanggan, Nama Material, Nama Sopir, Lokasi Asal, Lokasi Tujuan) use a searchable autocomplete (server-backed); the small Jenis Kendaraan list and the sale-haulage Jenis Kuantitas list use a plain dropdown.
- **Total row:** always recalculated from the currently displayed (filtered) rows.
- **Date range (Tanggal picker):** any date up to today is selectable, including dates older than 62 days; future dates are not clickable; month navigation via `<` / `>`. Max span 62 days; a single day (start = end) is allowed, both bounds inclusive. End earlier than start → message "Tanggal akhir tidak boleh lebih awal dari tanggal awal". Range with no transactions → "Data tidak ditemukan".
- **Cascading filters:** changing a parent filter resets every descendant filter to its default; a child dropdown is disabled (nonaktif) until its parent holds a value. Detailed order matrix: [MRTM Urutan Filter](acceptance-criteria-breakdown/mrtm-filter-order.md).
  > Note: Per client meeting 2026-11-05 (issue #326), child filters remain selectable when parent filters are "Semua", and parent filters do not gate sub-filter interactivity.
- **Column auto-hide:** a filter whose selection resolves to one value labels as "<nama> (SATU)" and its matching table column is hidden; otherwise the label reads "BEBERAPA / SEMUA <...>" and the column stays. NOPOL is never hidden.
- **Filter dropdown:** contains a search bar, a "Semua <entity>" option, and the currently selected values as chips each with a ✕ (silang) to deselect. Removing the last selection returns the filter to "BEBERAPA / SEMUA". Search is partial/substring match, per-word (tokenized).
- **Export Report:** disabled until the table has finished loading. Downloads `Rekapitulasi_<Page>_<YYYYMMDD>_<HHMM>.xlsx` (underscores between parts, example `Rekapitulasi_Penjualan_Material_20261026_1500.xlsx`) containing: two title rows ("PT. BANGUN DJAJA SENTOSA" and the report name in caps), one header line per active filter ("Tanggal : Semua", "Nama Pemasok : PT X", …), the full table, and the Total row. Honours the active filters and merges all pages into a single sheet. Excel only this phase (PDF pending re-confirmation).
