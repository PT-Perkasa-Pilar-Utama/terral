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
