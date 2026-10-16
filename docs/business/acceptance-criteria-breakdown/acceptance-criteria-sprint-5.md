# Acceptance Criteria — Sprint 5

Source of truth for Sprint 5 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

> IDs carry an `R` (Reporting) prefix (`US-R01`, `AC-R01.01`) that maps 1:1 to the BA reporting requirements (strip the `R`); the prefix keeps them from colliding with the existing US-01..US-29.

The `[MRTM]` acceptance criteria below reference two test matrices: [MRTM Urutan Filter](mrtm-filter-order.md) and [MRTM Kolom Tabel](mrtm-table-columns.md).

## User Stories in Scope

- **US-R01** Mengakses laman Rekapitulasi Pembelian jasa angkut — Superadmin
- **US-R02** Filter data di laman Rekapitulasi Pembelian jasa angkut — Superadmin
- **US-R03** Validasi rentang tanggal di laman Rekapitulasi Pembelian jasa angkut — Superadmin
- **US-R04** Filter bertingkat (cascading) di laman Rekapitulasi Pembelian jasa angkut — Superadmin
- **US-R05** Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Pembelian jasa angkut — Superadmin
- **US-R06** Mengelola pilihan pada dropdown filter di laman Rekapitulasi Pembelian jasa angkut — Superadmin
- **US-R07** Mengakses laman Rekapitulasi Pembelian material — Superadmin
- **US-R08** Filter data di laman Rekapitulasi Pembelian Material — Superadmin
- **US-R09** Validasi rentang tanggal di laman Rekapitulasi Pembelian material — Superadmin
- **US-R10** Filter bertingkat (cascading) di laman Rekapitulasi Pembelian material — Superadmin
- **US-R11** Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Pembelian material — Superadmin
- **US-R12** Mengelola pilihan pada dropdown filter di laman Rekapitulasi Pembelian material — Superadmin
- **US-R13** Mengakses laman Rekapitulasi Penjualan material — Superadmin
- **US-R14** Filter data di laman Rekapitulasi Penjualan material — Superadmin
- **US-R15** Validasi rentang tanggal di laman Rekapitulasi Penjualan material — Superadmin
- **US-R16** Filter bertingkat (cascading) di laman Rekapitulasi Penjualan material — Superadmin
- **US-R17** Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Penjualan material — Superadmin
- **US-R18** Mengelola pilihan pada dropdown filter di laman Rekapitulasi Penjualan material — Superadmin
- **US-R19** Mengakses laman Rekapitulasi Penjualan jasa angkut — Superadmin
- **US-R20** Filter data di laman Rekapitulasi Penjualan jasa angkut — Superadmin
- **US-R21** Validasi rentang tanggal di laman Rekapitulasi Penjualan jasa angkut — Superadmin
- **US-R22** Filter bertingkat (cascading) di laman Rekapitulasi Penjualan jasa angkut — Superadmin
- **US-R23** Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Penjualan jasa angkut — Superadmin
- **US-R24** Mengelola pilihan pada dropdown filter di laman Rekapitulasi Penjualan jasa angkut — Superadmin
- **US-R25** Mengakses laman Rekapitulasi Uang jalan — Superadmin
- **US-R26** Filter data di laman Rekapitulasi Uang jalan — Superadmin
- **US-R27** Validasi rentang tanggal di laman Rekapitulasi Uang jalan — Superadmin
- **US-R28** Filter bertingkat (cascading) di laman Rekapitulasi Uang jalan — Superadmin
- **US-R29** Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Uang jalan — Superadmin
- **US-R30** Mengelola pilihan pada dropdown filter di laman Rekapitulasi Uang jalan — Superadmin
- **US-R31** Mengurutkan tabel berdasarkan kolom — Superadmin
- **US-R32** Export ke format xlsx — Superadmin

---

## US-R01 — Mengakses laman Rekapitulasi Pembelian jasa angkut (Superadmin)

### AC-R01.01 — mengakses navigation bar

```gherkin
Given saya adalah superadmin
  And saya berada di laman login
When saya mengisi username 'admin2'
  And password 'Password345!'
  And klik tombol 'Login'
Then sistem menampilkan:
  - logo 'PT Bangun Djaja Sentosa"
  - lonceng notifikasi
  - foto profil pengguna
  - collapse navigation bar
  - navigation bar yang berisikan:
    - Menu 'Work Order (SPK)'
      - Sub Menu 'Ongoing'
      - Sub Menu 'Ready To Process'
      - Sub Menu 'Done'
    - Menu 'Audit Trail'
    - Menu 'Manajemen User'
    - Menu 'Master Data'
      - Sub Menu 'Data Pelanggan'
      - Sub Menu 'Data Barang Dan Jasa'
      - Sub Menu 'Data Lokasi'
      - Sub Menu 'Data Uang Jalan'
      - Sub Menu 'Data Pemasok'
      - Sub Menu 'Data Kendaraan'
      - Sub Menu 'Data Sopir'
      - Sub Menu 'Manajemen Kategori'
    - Menu 'Reporting'
      - Sub Menu 'Rekapitulasi Pembelian'
        - Sub Sub Menu 'Rekapitulasi Pembelian Jasa Angkut'
        - Sub Sub Menu 'Rekapitulasi Pembelian Material'
      - Sub Menu 'Rekapitulasi Penjualan'
        - Sub Sub Menu 'Rekapitulasi Penjualan Jasa Angkut'
        - Sub Sub Menu 'Rekapitulasi Penjualan Material'
      - Sub Menu 'Rekapitulasi Uang Jalan'
  - laman "Work Order Management (SPK) / Ongoing"
```

### AC-R01.02 — mengakses laman Rekapitulasi Pembelian jasa angkut, data belum semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data baru muncul 90%
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Pembelian Jasa Angkut'
Then sistem menampilkan laman 'Rekapitulasi Pembelian Jasa Angkut' dengan komponen:
  - Section "Loading Percentage" yang terdiri dari:
    - Grafik Progress Bar
    - Label Keterangan "90% dari 100% data ditampilkan (900 dari 1000 baris)"
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pemasok" default: semua
    - Filter dropdown and search "Lokasi Asal" default: semua
    - Filter dropdown and search "Lokasi Tujuan" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PEMASOK" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R01.03 — mengakses laman Rekapitulasi Pembelian jasa angkut, data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data sudah muncul semua
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Pembelian Jasa Angkut'
Then sistem menampilkan laman 'Rekapitulasi Pembelian Jasa Angkut' dengan komponen:
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pemasok" default: semua
    - Filter dropdown and search "Lokasi Asal" default: semua
    - Filter dropdown and search "Lokasi Tujuan" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PEMASOK" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R01.04 — melihat data SPK berstatus done pada tabel Rekapitulasi Pembelian

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Pembelian Jasa Angkut'
Then sistem hanya menampilkan data SPK yang sudah berstatus done
```

### AC-R01.05 — melihat tanggal SPK

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Pembelian Jasa Angkut'
Then sistem menampilkan kolom 'Tanggal' dengan value 'Tanggal SPK'
```

### AC-R01.06 — melihat data yang masih kosong

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Pembelian Jasa Angkut'
Then sistem menampilkan nilai "-" untuk semua baris mulai dari "HARSAT" hingga ""
```

> Note: BA sheet leaves the closing column name blank ("hingga \"\""). Carried verbatim pending BA clarification; sibling AC in other reports (e.g. AC-R19.06) reads "hingga \"TOTAL\"".

## US-R02 — Filter data di laman Rekapitulasi Pembelian jasa angkut (Superadmin)

### AC-R02.01 — Menyaring data berdasarkan satu Nama Pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya pilih "BBSR, PT" di dropdown Nama Pemasok
Then sistem menampilkan tabel yang hanya menampilkan transaksi dengan pemasok "BBSR, PT" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" tidak ditampilkan di tabel
```

### AC-R02.02 — Menyaring data berdasarkan beberapa Nama Pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya pilih "BBSR, PT" dan "PAS, PT" di dropdown Nama Pemasok
Then sistem menampilkan tabel yang hanya menampilkan baris transaksi dengan pemasok "BBSR, PT" dan "PAS, PT"
  And kolom "NAMA PEMASOK" tetap ditampilkan di tabel
```

### AC-R02.03 — Mengubah rentang Tanggal kustom yang valid

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
When Saya pilih "01/10/26 - 10/10/26" pada filter "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL dari 01/10/26 sampai 10/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R02.04 — Menyaring berurutan hingga semua filter terisi satu nilai

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
When Saya mengatur filter:
  - "01/10/26 - 10/10/26" di date picker "Tanggal"
  - "BBSR, PT" di dropdown "Nama Pemasok"
  - "BMI" di dropdown "Lokasi Asal"
  - "PBI A" di dropdown "Lokasi Tujuan"
  - "DT TRONTON" di dropdown "Jenis Kendaraan"
Then sistem menampilkan tabel yang hanya menampilkan baris yang memenuhi seluruh filter
  And kolom "NAMA PEMASOK", "ASAL", "TUJUAN" tidak ditampilkan
  And kolom "NOPOL" tetap ditampilkan dan hanya berisi nopol berjenis "DT TRONTON"
```

### AC-R02.05 — Menyaring data berdasarkan Jenis Kendaraan (hasil terfilter di kolom NOPOL)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "01/10/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BBSR, PT (SATU)"
  And filter "Jenis Kendaraan" bernilai "BEBERAPA / SEMUA JENIS"
When saya memilih "DT TRONTON" di dropdown "Jenis Kendaraan"
Then sistem menampilkan tabel  yang hanya menampilkan baris dengan NOPOL kendaraan berjenis "DT TRONTON"
  And kolom "NOPOL" tetap ditampilkan
  And kolom "NAMA PEMASOK" tetap tidak ditampilkan karena filter "Nama Pemasok" bernilai satu
```

### AC-R02.06 — Baris TOTAL dihitung ulang berdasarkan data hasil filter

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And baris "TOTAL" menjumlahkan kolom "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL" dari seluruh baris yang tampil
When saya memilih "BBSR, PT" di dropdown "Nama Pemasok"
Then sistem menampilkan baris "TOTAL" untuk kolom "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL" hanya berdasarkan baris "BBSR, PT"
```

## US-R03 — Validasi rentang tanggal di laman Rekapitulasi Pembelian jasa angkut (Superadmin)

### AC-R03.01 — mengakses filter Date Picker

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And berada di laman 'Rekapitulasi Pembelian Jasa Angkut'
When saya klik kolom 'Filter Tanggal'
Then sistem menampilkan fitur "Date Picker" dengan ketentuan:
  - hanya enabled pada tanggal 62 hari terakhir (12 Agustus - 13 Oktober 2026)
  - tombol bulan sebelumnya '<'
  - keterangan bulan 'Oktober 2026'
  - tombol bulan selanjutnya '>'
  - kalender bulan Oktober 2026
```

### AC-R03.02 — tidak bisa memilih tanggal yang sudah lebih dari dua bulan

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And saya berada di "Date Picker"
When saya mengarahkan kursor ke tanggal 31 Juli 2026
Then sistem melarang klik pada tanggal tersebut
```

### AC-R03.03 — Rentang Tanggal tepat 62 hari (batas maksimum) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
When Saya pilih "12/08/26" - "13/10/26" (rentang 62 hari) pada date picker "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL dari 12/10/26 sampai 13/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R03.04 — Rentang Tanggal 1 hari (tanggal awal sama dengan tanggal akhir) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
When Saya pilih "12/10/26 - 12/10/26" pada date picker "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL 12/10/26
```

### AC-R03.05 — Tanggal akhir lebih awal dari tanggal awal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
When Saya pilih pada date picker "Tanggal":
  - tanggal awal "10/10/26"
  - tanggal akhir "05/10/26"
Then sistem menampilkan pesan "Tanggal akhir tidak boleh lebih awal dari tanggal awal"
```

### AC-R03.06 — Rentang Tanggal tanpa data transaksi

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And pada tanggal 7 Oktober tidak ada transaksi
When Saya pilih "07/10/26" pada date picker "Tanggal"
Then sistem menampilkan teks "Data tidak ditemukan"
```

## US-R04 — Filter bertingkat (cascading) di laman Rekapitulasi Pembelian jasa angkut (Superadmin)

### AC-R04.01 — Mengubah Tanggal mereset filter Nama Pemasok, Lokasi Asal, Lokasi Tujuan, dan Jenis Kendaraan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pemasok" bernilai "BBSR, PT (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "PBI A (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
When Saya mengisi pada filter "Tanggal":
  - tanggal awal "01/10/26"
  - tanggal akhir "05/10/26"
Then sistem menampilkan laman "Rekapitulasi Pembelian Jasa Angkut" dengan komponen:
  - Filter "Tanggal" bernilai "01/10/26 - 05/10/26"
  - Filter "Nama Pemasok", "Lokasi Asal", "Lokasi Tujuan", dan "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh data pada rentang "01/10/26 - 05/10/26"
```

### AC-R04.02 — Mengubah Nama Pemasok mereset filter Lokasi Asal, Lokasi Tujuan, dan Jenis Kendaraan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pemasok" bernilai "BBSR, PT (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "PBI A (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
When Saya mengganti pilihan dari "BBSR, PT" ke "PAS, PT" pada dropdown "Nama Pemasok"
Then sistem menampilkan laman "Rekapitulasi Pembelian Jasa Angkut" dengan komponen:
  - Filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  - Filter "Nama Pemasok" bernilai "PAS, PT (SATU)"
  - Filter "Lokasi Asal", "Lokasi Tujuan", dan "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh baris pemasok "PAS, PT" pada rentang "01/09/26 - 30/09/26"
```

### AC-R04.03 — Mengubah Lokasi Asal mereset filter Lokasi Tujuan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pemasok" bernilai "BBSR, PT (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "PBI A (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
  And tersedia transaksi dengan pemasok "BBSR, PT" dan asal "TBM"
When Saya mengganti pilihan dari "BMI" ke "TBM" pada dropdown "Lokasi Asal"
Then sistem menampilkan laman "Rekapitulasi Pembelian Jasa Angkut" dengan komponen:
  - filter "Tanggal", "Nama Pemasok", dan "Jenis Kendaraan" tetap bernilai "01/09/26 - 30/09/26", "BBSR, PT (SATU)", dan "DT TRONTON (SATU)"
  - Filter "Lokasi Asal" bernilai "TBM (SATU)"
  - filter "Lokasi Tujuan" kembali bernilai "BEBERAPA / SEMUA TUJUAN"
  - tabel hanya menampilkan baris dengan pemasok "BBSR, PT", asal "TBM", dan kendaraan berjenis "DT TRONTON"
```

### AC-R04.04 — Lokasi Asal tidak dapat dipilih sebelum Nama Pemasok dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK" dan belum ada pemasok yang dipilih
When Saya mengarahkan kursor ke dropdown "Lokasi Asal"
Then sistem menampilkan dropdown "Lokasi Asal" yang nonaktif
```

### AC-R04.05 — Lokasi Tujuan tidak dapat dipilih sebelum Lokasi Asal dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pemasok" bernilai "BBSR, PT (SATU)"
  And filter "Lokasi Asal" bernilai "BEBERAPA / SEMUA ASAL" dan belum ada asal yang dipilih
When Saya mengarahkan kursor ke dropdown "Lokasi Tujuan"
Then sistem menampilkan dropdown "Lokasi Tujuan" yang nonaktif
```

### AC-R04.06 — [MRTM] Urutan pemilihan filter mengikuti aturan cascading (Tanggal, Nama Pemasok, Lokasi Asal, Lokasi Tujuan)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And kondisi filter "Tanggal", "Nama Pemasok", dan "Lokasi Asal" sesuai baris MRTM yang diuji
When Saya mengoperasikan filter pada kolom "Filter yang Dioperasikan" sesuai "Urutan Pemilihan Filter" di baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan isian dalam MRTM Urutan Filter
```

## US-R05 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Pembelian jasa angkut (Superadmin)

### AC-R05.01 — [MRTM] Kolom tabel yang disembunyikan berdasarkan jumlah nilai pada filter Nama Pemasok, Lokasi Asal, dan Lokasi Tujuan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And tabel menampilkan data transaksi pada rentang "01/09/26 - 30/09/26"
When Saya memilih nilai pada filter "Nama Pemasok", "Lokasi Asal", dan "Lokasi Tujuan" sesuai kombinasi pada baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan isian dalam "MRTM Kolom Tabel"
```

## US-R06 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Pembelian jasa angkut (Superadmin)

### AC-R06.01 — Membuka dropdown Nama Pemasok setelah lebih dari satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And saya sudah memilih "BBSR, PT"
  And saya sudah memilih "PAS, PT"
When Saya mengklik dropdown "Nama Pemasok"
Then sistem menampilkan dropdown "Nama Pemasok" yang berisi:
  - search bar nama pemasok
  - opsi "Semua Pemasok"
  - "BBSR, PT" dengan tombol silang
  - "PAS, PT" dengan tombol silang
  - nama-nama pemasok lainnya yang ada di "Data Pemasok"
```

### AC-R06.02 — Membatalkan salah satu opsi Nama Pemasok yang sudah dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And saya sudah memilih "BBSR, PT"
  And saya sudah memilih "PAS, PT"
When saya mengklik tombol silang pada opsi "BBSR, PT" di dropdown "Nama Pemasok"
Then sistem menampilkan filter "Nama Pemasok" bernilai "PAS, PT (SATU)"
  And tabel hanya menampilkan baris transaksi dengan pemasok "PAS, PT" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" kembali tidak ditampilkan di tabel
```

### AC-R06.03 — Membuka dropdown Nama Pemasok setelah hanya satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "PAS, PT (SATU)"
When Saya mengklik dropdown "Nama Pemasok"
Then sistem menampilkan dropdown "Nama Pemasok" yang berisi:
  - search bar nama pemasok
  - opsi "Semua Pemasok"
  - "PAS, PT" dengan tombol silang
  - nama-nama pemasok lainnya yang ada di "Data Pemasok"
```

### AC-R06.04 — Membatalkan satu-satunya opsi Nama Pemasok yang dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "PAS, PT (SATU)"
When saya mengklik tombol silang pada opsi "PAS, PT" di dropdown "Nama Pemasok"
Then sistem menampilkan filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And tabel menampilkan seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" kembali ditampilkan di tabel
```

### AC-R06.05 — Memilih semua pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When saya memilih opsi "Semua Pemasok" di dropdown "Nama Pemasok"
Then sistem menampilkan filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And tabel menampilkan seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" kembali ditampilkan di tabel
```

### AC-R06.06 — Mendapat hasil pencarian partial match / substring search pada dropdown Lokasi Asal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "TARABATUH MANUNGGAL, PT (SATU)"
When saya mengetik "Selatan Jakarta" pada search bar dropdown "Lokasi Asal"
Then sistem menampilkan seluruh lokasi asal yang mengandung kata "Selatan" dan "Jakarta" dalam nama lokasi asal yang sama
```

## US-R07 — Mengakses laman Rekapitulasi Pembelian material (Superadmin)

### AC-R07.01 — mengakses laman Rekapitulasi Pembelian material, data belum semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data baru muncul 90%
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Pembelian Material'
Then sistem menampilkan laman 'Rekapitulasi Pembelian Material' dengan komponen:
  - Section "Loading Percentage" yang terdiri dari:
    - Grafik Progress Bar
    - Label Keterangan "90% dari 100% data ditampilkan (900 dari 1000 baris)"
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pemasok" default: semua
    - Filter dropdown and search "Nama Material" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PEMASOK" dengan fitur sort
    - "NO. DO BDS" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R07.02 — mengakses laman Rekapitulasi Pembelian material, data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data sudah muncul semua
  And tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Pembelian Material'
Then sistem menampilkan laman 'Rekapitulasi Pembelian Material' dengan komponen:
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pemasok" default: semua
    - Filter dropdown and search "Nama Material" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PEMASOK" dengan fitur sort
    - "NO. DO BDS" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R07.03 — melihat data SPK berstatus done pada tabel Rekapitulasi Pembelian

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Pembelian Material'
Then sistem menampilkan data SPK yang sudah berstatus done
```

### AC-R07.04 — kolom tanggal merupakan tanggal SPK

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Pembelian Material'
Then sistem menampilkan kolom 'Tanggal' dengan value 'Tanggal SPK'
```

### AC-R07.05 — melihat data yang masih kosong

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Pembelian Material'
Then sistem menampilkan nilai "-" untuk semua baris mulai dari "HARSAT" hingga ""
```

> Note: BA sheet leaves the closing column name blank ("hingga \"\""). Carried verbatim pending BA clarification; sibling AC in other reports (e.g. AC-R19.06) reads "hingga \"TOTAL\"".

## US-R08 — Filter data di laman Rekapitulasi Pembelian Material (Superadmin)

### AC-R08.01 — Menyaring data berdasarkan satu Nama Pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And tabel menampilkan transaksi dari pemasok "BMI, PT" dan "TBM, PT"
When Saya memilih "BMI, PT" pada dropdown "Nama Pemasok"
Then sistem menampilkan tabel yang hanya menampilkan baris transaksi dengan pemasok "BMI, PT" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" tidak ditampilkan di tabel
```

### AC-R08.02 — Menyaring data berdasarkan beberapa Nama Pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And tabel menampilkan transaksi dari pemasok "BMI, PT" dan "TBM, PT"
When Saya memilih "BMI, PT", "TBM, PT" pada dropdown "Nama Pemasok"
Then sistem menampilkan tabel yang hanya menampilkan baris transaksi dengan pemasok "BMI, PT" dan "TBM, PT"
  And kolom "NAMA PEMASOK" tetap ditampilkan di tabel
```

### AC-R08.03 — Mengubah rentang Tanggal kustom yang valid

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And tabel menampilkan data transaksi pada rentang "12/08/26 - 12/10/26"
When Saya memilih tanggal "01/10/26" - "10/10/26" pada date picker "Tanggal"
Then sistem menampilkan tabel hanya menampilkan baris dengan TANGGAL dari 01/10/26 sampai 10/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R08.04 — Baris TOTAL dihitung ulang berdasarkan data hasil filter

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And baris "TOTAL" menjumlahkan kolom "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL" dari seluruh baris yang tampil
When Saya memilih "BMI, PT" pada dropdown "Nama Pemasok"
Then sistem menampilkan baris "TOTAL" untuk kolom "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL" hanya dari baris pemasok "BMI, PT"
```

## US-R09 — Validasi rentang tanggal di laman Rekapitulasi Pembelian material (Superadmin)

### AC-R09.01 — mengakses filter Date Picker

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And berada di laman 'Rekapitulasi Pembelian Material"
When saya klik kolom 'Filter Tanggal'
Then sistem menampilkan fitur "Date Picker" dengan ketentuan:
  - hanya enabled pada tanggal 62 hari terakhir (12 Agustus - 13 Oktober 2026)
  - tombol bulan sebelumnya '<'
  - keterangan bulan 'Oktober 2026'
  - tombol bulan selanjutnya '>'
  - kalender bulan Oktober 2026
```

### AC-R09.02 — tidak bisa memilih tanggal yang sudah lebih dari dua bulan

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And saya berada di "Date Picker"
When saya mengarahkan kursor ke tanggal 31 Juli 2026
Then sistem melarang klik pada tanggal tersebut
```

### AC-R09.03 — Rentang Tanggal tepat 62 hari (batas maksimum) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya memilih tanggal "12/08/26" - "12/10/26" pada date picker "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL dari 12/08/26 sampai 12/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R09.04 — Rentang Tanggal 1 hari (tanggal awal sama dengan tanggal akhir) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya memilih tanggal "30/09/26" pada date picker "Tanggal"
Then sistem menampilkan tabel hanya menampilkan baris dengan TANGGAL "30/09/26"
```

### AC-R09.05 — Tanggal akhir lebih awal dari tanggal awal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya mengklik filter "Tanggal":
  - memilih tanggal awal "10/10/26"
  - memilih tanggal akhir "05/10/26"
Then sistem menampilkan pesan "Tanggal akhir tidak boleh lebih awal dari tanggal awal"
```

### AC-R09.06 — Rentang Tanggal tanpa data transaksi

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And tidak ada transaksi pembelian material pada rentang "01/06/26 - 30/06/26"
When Saya mengklik filter "Tanggal":
  - memilih tanggal awal "01/06/26"
  - memilih tanggal akhir "30/06/26"
Then sistem menampilkan pesan "Data tidak ditemukan"
```

## US-R10 — Filter bertingkat (cascading) di laman Rekapitulasi Pembelian material (Superadmin)

### AC-R10.01 — Mengubah Tanggal mereset filter Nama Pemasok dan Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BMI, PT (SATU)"
  And filter "Nama Material" bernilai "SPLIT 5-25 EX BMI (SATU)"
When Saya mengklik filter "Tanggal":
  - memilih tanggal awal "01/09/26"
  - memilih tanggal akhir "30/09/26"
Then sistem menampilkan laman "Rekapitulasi Pembelian Material" dengan komponen:
  - Filter "Tanggal" bernilai "01/10/26 - 05/10/26"
  - Filter "Nama Pemasok" dan "Nama Material" kembali bernilai default
  - tabel menampilkan seluruh data pada rentang "01/09/26 - 30/09/26"
```

### AC-R10.02 — Mengubah Nama Pemasok mereset filter Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BMI, PT (SATU)"
  And filter "Nama Material" bernilai "SPLIT 5-25 EX BMI (SATU)"
When Saya mengganti pilihan "BMI, PT" menjadi "TBM, PT" pada dropdown "Nama Pemasok"
Then sistem menampilkan laman "Rekapitulasi Pembelian Material" dengan komponen:
  - Filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  - Filter "Nama Pemasok" bernilai "TBM, PT (SATU)"
  - Filter "Nama Material" kembali bernilai default
  - tabel menampilkan seluruh baris pemasok "TBM, PT" pada rentang "12/08/26 - 12/10/26"
```

### AC-R10.03 — Nama Material tidak dapat dipilih sebelum Nama Pemasok dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "01/10/26 - 10/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK" dan belum ada pemasok yang dipilih
When Saya mengarahkan kursor ke dropdown "Nama Material"
Then sistem menampilkan dropdown "Nama Material" tampil nonaktif dan tidak dapat dipilih
```

### AC-R10.04 — [MRTM] Urutan pemilihan filter mengikuti aturan cascading (Tanggal, Nama Pemasok, Nama Material)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And kondisi filter "Tanggal" dan "Nama Pemasok" sesuai baris MRTM yang diuji
When Saya mengoperasikan filter pada kolom "Filter yang Dioperasikan" sesuai "Urutan Pemilihan Filter" di baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan MRTM Urutan Filter
```

## US-R11 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Pembelian material (Superadmin)

### AC-R11.01 — [MRTM] Kolom tabel yang disembunyikan berdasarkan jumlah nilai pada filter Nama Pemasok dan Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And tabel menampilkan data transaksi pada rentang "12/08/26 - 12/10/26"
When Saya memilih nilai pada filter "Nama Pemasok" dan "Nama Material" sesuai kombinasi pada baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan MRTM Kolom Tabel
```

## US-R12 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Pembelian material (Superadmin)

### AC-R12.01 — Membuka dropdown Nama Pemasok setelah lebih dari satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And saya sudah memilih "BMI, PT"
  And saya sudah memilih "TBM, PT"
When Saya mengklik dropdown "Nama Pemasok"
Then sistem menampilkan dropdown "Nama Pemasok" yang berisi:
  - search bar nama pemasok
  - opsi "Semua Pemasok"
  - "BMI, PT" dengan tombol silang
  - "TBM, PT" dengan tombol silang
  - nama-nama pemasok lainnya yang ada di "Data Pemasok"
```

### AC-R12.02 — Membatalkan salah satu opsi Nama Pemasok yang sudah dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BEBERAPA / SEMUA PEMASOK"
  And saya sudah memilih "BMI, PT"
  And saya sudah memilih "TBM, PT"
When saya mengklik tombol silang pada opsi "BMI, PT" di dropdown "Nama Pemasok"
Then sistem menampilkan tabel hanya menampilkan baris transaksi dengan pemasok "TBM, PT" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" kembali tidak ditampilkan di tabel
```

### AC-R12.03 — Membuka dropdown Nama Pemasok setelah hanya satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "TBM, PT (SATU)"
When Saya mengklik dropdown "Nama Pemasok"
Then sistem menampilkan dropdown "Nama Pemasok" yang berisi:
  - search bar nama pemasok
  - opsi "Semua Pemasok"
  - "TBM, PT" dengan tombol silang
  - nama-nama pemasok lainnya yang ada di "Data Pemasok"
```

### AC-R12.04 — Membatalkan satu-satunya opsi Nama Pemasok yang dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "TBM, PT (SATU)"
When saya mengklik tombol silang pada opsi "TBM, PT" di dropdown "Nama Pemasok"
Then sistem menampilkan tabel dengan isi seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" kembali ditampilkan di tabel
```

### AC-R12.05 — Memilih semua pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When saya memilih opsi "Semua Pemasok" di dropdown "Nama Pemasok"
Then sistem menampilkan tabel dengan isi seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PEMASOK" kembali ditampilkan di tabel
```

### AC-R12.06 — Mendapat hasil pencarian partial match / substring search pada dropdown Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Pembelian Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pemasok" bernilai "BMI, PT (SATU)"
When saya mengetik "Split BMI" pada search bar di dropdown "Nama Material"
Then sistem menampilkan hasil pencarian yakni seluruh material yang mengandung kata "Split" dan "BMI" dalam nama material yang sama
```

## US-R13 — Mengakses laman Rekapitulasi Penjualan material (Superadmin)

### AC-R13.01 — mengakses laman Rekapitulasi Penjualan material, data belum semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data baru muncul 90%
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Penjualan Material'
Then sistem menampilkan laman 'Rekapitulasi Penjualan Material' dengan komponen:
  - Section "Loading Percentage" yang terdiri dari:
    - Grafik Progress Bar
    - Label Keterangan "90% dari 100% data ditampilkan (900 dari 1000 baris)"
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pelanggan" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
    - Filter dropdown and search "Nama Material" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PELANGGAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R13.02 — mengakses laman Rekapitulasi Penjualan material, data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data sudah muncul semua
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Penjualan Material'
Then sistem menampilkan laman 'Rekapitulasi Penjualan Material' dengan komponen:
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pelanggan" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
    - Filter dropdown and search "Nama Material" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PELANGGAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R13.03 — melihat data SPK berstatus done pada tabel Rekapitulasi Penjualan

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Penjualan Material'
Then sistem menampilkan data SPK yang sudah berstatus done
```

### AC-R13.04 — kolom tanggal merupakan tanggal SPK

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Penjualan Material'
Then sistem menampilkan kolom 'Tanggal' dengan value 'Tanggal SPK'
```

### AC-R13.05 — melihat data yang masih kosong

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Penjualan Material'
Then sistem menampilkan nilai "-" untuk semua baris mulai dari "HARSAT" hingga ""
```

> Note: BA sheet leaves the closing column name blank ("hingga \"\""). Carried verbatim pending BA clarification; sibling AC in other reports (e.g. AC-R19.06) reads "hingga \"TOTAL\"".

## US-R14 — Filter data di laman Rekapitulasi Penjualan material (Superadmin)

### AC-R14.01 — Menyaring data berdasarkan satu Nama Pelanggan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN"
  And tabel menampilkan transaksi ke pelanggan "WASKITA, PT", "BRIK, PT", dan "ADHIMIX, PT"
When Saya pilih "WASKITA, PT" pada dropdown "Nama Pelanggan"
Then sistem menampilkan tabel yang hanya menampilkan baris transaksi dengan pelanggan "WASKITA, PT" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" disembunyikan di tabel
```

### AC-R14.02 — Menyaring data berdasarkan beberapa Nama Pelanggan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN"
  And tabel menampilkan transaksi ke pelanggan "WASKITA, PT", "BRIK, PT", dan "ADHIMIX, PT"
When saya pilih "WASKITA, PT" dan "BRIK, PT" pada dropdown "Nama Pelanggan"
Then sistem menampilkan tabel yang hanya menampilkan baris transaksi dengan pelanggan "WASKITA, PT" dan "BRIK, PT"
  And kolom "NAMA PELANGGAN" tetap ditampilkan di tabel
```

### AC-R14.03 — Mengubah rentang Tanggal kustom yang valid

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And tabel menampilkan data transaksi pada rentang "12/08/26 - 12/10/26"
When Saya pilih tanggal "01/10/26" - "10/10/26" pada date picker Tanggal
Then sistem menampilkan  tabel yang hanya menampilkan baris dengan TANGGAL dari 01/10/26 sampai 10/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R14.04 — Menyaring berurutan hingga Nama Pelanggan, Jenis Kendaraan, dan Nama Material terisi satu nilai

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan", "Jenis Kendaraan", dan "Nama Material" masih bernilai default ("BEBERAPA / SEMUA ...")
  And tersedia transaksi dengan pelanggan "WASKITA, PT", kendaraan berjenis "DT TRONTON", dan material "SPLIT 5-25 EX BMI"
When Saya mengatur filter:
  - "WASKITA, PT" di dropdown "Nama Pelanggan"
  - "DT TRONTON" di dropdown "Jenis Kendaraan"
  - "SPLIT 5-25 EX BMI" di dropdown "Nama Material"
Then sistem menampilkan tabel yang hanya menampilkan baris yang memenuhi seluruh filter
```

### AC-R14.05 — Menyaring data berdasarkan Jenis Kendaraan (hasil terfilter di kolom NOPOL)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "WASKITA, PT (SATU)"
  And filter "Jenis Kendaraan" bernilai "BEBERAPA / SEMUA JENIS"
When Saya pilih "DT TRONTON" pada dropdown "Jenis Kendaraan"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan NOPOL kendaraan berjenis "DT TRONTON"
```

### AC-R14.06 — Baris TOTAL dihitung ulang berdasarkan data hasil filter

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN"
  And baris "TOTAL" menjumlahkan kolom "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL" dari seluruh baris yang tampil
When saya memilih "WASKITA, PT" di dropdown "Nama Pelanggan'
Then sistem menampilkan baris "TOTAL" untuk kolom "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL" hanya dari baris pelanggan "WASKITA, PT"
```

## US-R15 — Validasi rentang tanggal di laman Rekapitulasi Penjualan material (Superadmin)

### AC-R15.01 — mengakses filter Date Picker

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And berada di laman 'Rekapitulasi Penjualan Material"
When saya klik kolom 'Filter Tanggal'
Then sistem menampilkan fitur "Date Picker" dengan ketentuan:
  - hanya enabled pada tanggal 62 hari terakhir (12 Agustus - 13 Oktober 2026)
  - tombol bulan sebelumnya '<'
  - keterangan bulan 'Oktober 2026'
  - tombol bulan selanjutnya '>'
  - kalender bulan Oktober 2026
```

### AC-R15.02 — tidak bisa memilih tanggal yang sudah lebih dari dua bulan

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And saya berada di "Date Picker"
When saya mengarahkan kursor ke tanggal 31 Juli 2026
Then sistem melarang klik pada tanggal tersebut
```

### AC-R15.03 — Rentang Tanggal tepat 62 hari (batas maksimum) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
When saya memilih tanggal "11/08/26" - tanggal akhir "12/10/26" (rentang 62 hari)
Then sistem menampilkan tabel yang hanya terdiri dari baris dengan TANGGAL dari 11/10/26 sampai 12/10/26
```

### AC-R15.04 — Rentang Tanggal 1 hari (tanggal awal sama dengan tanggal akhir) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
When Saya memilih tanggal "01/10/26" pada date picker
Then sistem menampilkan tabel yang hanya terdiri dari TANGGAL 01/10/26
```

### AC-R15.05 — Tanggal akhir lebih awal dari tanggal awal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
When Saya atur tanggal dalam filter "Tanggal":
  - tanggal awal "10/10/26"
  - tanggal akhir "05/10/26"
Then sistem menampilkan pesan "Tanggal akhir tidak boleh lebih awal dari tanggal awal"
```

### AC-R15.06 — Rentang Tanggal tanpa data transaksi

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And tidak ada transaksi penjualan material pada rentang "07/10/26"
When saya memilih tanggal "07/10/26" pada date picker Tanggal
Then sistem menampilkan pesan "Data tidak ditemukan" pada area tabel
```

## US-R16 — Filter bertingkat (cascading) di laman Rekapitulasi Penjualan material (Superadmin)

### AC-R16.01 — Mengubah Tanggal mereset filter Nama Pelanggan, Jenis Kendaraan, dan Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "WASKITA, PT (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
  And filter "Nama Material" bernilai "SPLIT 5-25 EX BMI (SATU)"
When saya memilih tanggal "01/09/26" - "30/09/26" pada date picker "Tanggal"
Then sistem menampilkan laman "Rekapitulasi Penjualan Material" dengan komponen:
  - Filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  - Filter "Nama Pelanggan", "Nama Material", "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh data pada rentang ""01/09/26 - 30/09/26"
```

### AC-R16.02 — Mengubah Nama Pelanggan mereset filter Jenis Kendaraan dan Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "WASKITA, PT (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
  And filter "Nama Material" bernilai "SPLIT 5-25 EX BMI (SATU)"
When saya mengganti pilihan dari "WASKITA, PT" jadi "BRIK, PT" pada dropdown "Nama Pelanggan"
Then sistem menampilkan laman "Rekapitulasi Penjualan Material" dengan komponen:
  - Filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  - Filter "Nama Pelanggan" bernilai "BRIK, PT"
  - Filter "Nama Material", "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh data pada rentang "12/08/26 - 12/10/26" milik "BRIK, PT"
```

### AC-R16.03 — Jenis Kendaraan tidak dapat dipilih sebelum Nama Pelanggan dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "01/10/26 - 10/10/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN" dan belum ada pelanggan yang dipilih
When Saya mengarahkan kursor ke dropdown "Jenis Kendaraan"
Then sistem menampilkan dropdown "Jenis Kendaraan" yang nonaktif dan tidak dapat dipilih
```

### AC-R16.04 — Nama Material tidak dapat dipilih sebelum Nama Pelanggan dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "01/10/26 - 10/10/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN" dan belum ada pelanggan yang dipilih
When Saya mengarahkan kursor ke dropdown "Nama Material"
Then sistem menampilkan dropdown "Nama Material" tampil nonaktif dan tidak dapat dipilih
```

### AC-R16.05 — [MRTM] Urutan pemilihan filter mengikuti aturan cascading (Tanggal, Nama Pelanggan, Lain-lain)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And kondisi filter "Tanggal" dan "Nama Pelanggan" sesuai baris MRTM yang diuji
When Saya mengoperasikan filter pada kolom "Filter yang Dioperasikan" sesuai "Urutan Pemilihan Filter" di baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan MRTM Urutan Filter
```

## US-R17 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Penjualan material (Superadmin)

### AC-R17.01 — [MRTM] Kolom tabel yang ditampilkan berdasarkan jumlah nilai pada filter Nama Pelanggan, Jenis Kendaraan, dan Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And tabel menampilkan data transaksi pada rentang "12/08/26 - 12/10/26"
When Saya memilih nilai pada filter "Nama Pelanggan", "Jenis Kendaraan", dan "Nama Material" sesuai kombinasi pada baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan MRTM Kolom Tabel
```

## US-R18 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Penjualan material (Superadmin)

### AC-R18.01 — Membuka dropdown Nama Pelanggan setelah lebih dari satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN"
  And saya sudah memilih "WASKITA, PT"
  And saya sudah memilih "BRIK, PT"
When Saya mengklik dropdown "Nama Pelanggan"
Then sistem menampilkan dropdown "Nama Pelanggan" yang berisi:
  - search bar nama pelanggan
  - opsi "Semua Pelanggan"
  - "WASKITA, PT" dengan tombol silang
  - "BRIK, PT" dengan tombol silang
  - nama-nama pelanggan lainnya yang ada di "Data Pelanggan"
```

### AC-R18.02 — Membatalkan salah satu opsi Nama Pelanggan yang sudah dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN"
  And saya sudah memilih "WASKITA, PT"
  And saya sudah memilih "BRIK, PT"
When saya mengklik tombol silang pada opsi "WASKITA, PT" di dropdown "Nama Pelanggan"
Then sistem menampilkan tabel berisikan baris transaksi dengan pelanggan "BRIK, PT" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" disembunyikan di tabel
```

### AC-R18.03 — Membuka dropdown Nama Pelanggan setelah hanya satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "BRIK, PT (SATU)"
When Saya mengklik dropdown "Nama Pelanggan"
Then sistem menampilkan dropdown "Nama Pelanggan" yang berisi:
  - search bar nama pelanggan
  - opsi "Semua Pelanggan"
  - "BRIK, PT" dengan tombol silang
  - nama-nama pelanggan lainnya yang ada di "Data Pelanggan"
```

### AC-R18.04 — Membatalkan satu-satunya opsi Nama Pelanggan yang dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "BRIK, PT (SATU)"
When saya mengklik tombol silang pada opsi "BRIK, PT" di dropdown "Nama Pelanggan"
Then sistem menampilkan tabel berisikan seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" kembali ditampilkan di tabel
```

### AC-R18.05 — Memilih semua pelanggan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When saya memilih opsi "Semua Pelanggan" di dropdown "Nama Pelanggan"
Then sistem menampilkan tabel dengan isi seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" tetap ditampilkan di tabel
```

### AC-R18.06 — Mendapat hasil pencarian partial match / substring search pada dropdown Nama Material

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Material"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "WASKITA, PT (SATU)"
When saya mengetik "Split BMI" pada search bar di dropdown "Nama Material"
Then sistem menampilkan hasil pencarian yakni seluruh material yang mengandung kata "Split" dan "BMI" dalam nama material yang sama
```

## US-R19 — Mengakses laman Rekapitulasi Penjualan jasa angkut (Superadmin)

### AC-R19.01 — mengakses laman Rekapitulasi Penjualan jasa angkut, data belum semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data baru muncul 90%
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Penjualan Jasa Angkut'
Then sistem menampilkan laman 'Rekapitulasi Penjualan Jasa Angkut' dengan komponen:
  - Section "Loading Percentage" yang terdiri dari:
    - Grafik Progress Bar
    - Label Keterangan "90% dari 100% data ditampilkan (900 dari 1000 baris)"
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pelanggan" default: semua
    - Filter dropdown and search "Lokasi Asal" default: semua
    - Filter dropdown and search "Lokasi Tujuan" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PELANGGAN" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R19.02 — mengakses laman Rekapitulasi Penjualan jasa angkut, data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data sudah muncul semua
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Penjualan Jasa Angkut'
Then sistem menampilkan laman 'Rekapitulasi Penjualan Jasa Angkut' dengan komponen:
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Pelanggan" default: semua
    - Filter dropdown and search "Lokasi Asal" default: semua
    - Filter dropdown and search "Lokasi Tujuan" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PELANGGAN" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R19.03 — melihat data SPK berstatus done pada tabel Rekapitulasi Penjualan

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Penjualan Jasa Angkut'
Then sistem hanya menampilkan data SPK yang sudah berstatus done
```

### AC-R19.04 — melihat tanggal SPK

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Penjualan Jasa Angkut'
Then sistem menampilkan kolom 'Tanggal' dengan value 'Tanggal SPK'
```

### AC-R19.05 — melihat data yang masih kosong

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Penjualan Jasa Angkut'
Then sistem menampilkan nilai "-" untuk semua baris mulai dari "HARSAT" hingga "TOTAL"
```

### AC-R19.06 — melihat nama pelanggan

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Penjualan Jasa Angkut'
Then sistem menampilkan kolom 'Tanggal' dengan value diambil dari kolom "Pemasok Kendaraan" pada "Data Kendaraan"
```

## US-R20 — Filter data di laman Rekapitulasi Penjualan jasa angkut (Superadmin)

### AC-R20.01 — Menyaring data berdasarkan satu Nama Pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya pilih "TBM, PT" di dropdown nama pelanggan
Then sistem menampilkan tabel yang hanya menampilkan transaksi dengan pelanggan "TBM, PT" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" tidak ditampilkan di tabel
```

### AC-R20.02 — Menyaring data berdasarkan beberapa Nama Pemasok

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya pilih "TBM, PT" dan "MSS, PT" di dropdown
Then sistem menampilkan tabel yang hanya menampilkan baris transaksi dengan pemasok "TBM, PT" dan "MSS, PT"
  And kolom "NAMA PELANGGAN" tetap ditampilkan di tabel
```

### AC-R20.03 — Mengubah rentang Tanggal kustom yang valid

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
When Saya pilih "01/10/26 - 10/10/26" pada filter "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL dari 01/10/26 sampai 10/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R20.04 — Menyaring berurutan hingga semua filter terisi satu nilai

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
When Saya mengatur filter:
  - "01/10/26 - 10/10/26" di date picker "Tanggal"
  - "TBM, PT" di dropdown "Nama Pelanggan"
  - "TBM" di dropdown "Lokasi Asal"
  - "PBI A" di dropdown "Lokasi Tujuan"
  - "DT TRONTON" di dropdown "Jenis Kendaraan"
Then sistem menampilkan tabel yang hanya menampilkan baris yang memenuhi seluruh filter
  And kolom "NAMA PELANGGAN", "ASAL", "TUJUAN" tidak ditampilkan
  And kolom "NOPOL" tetap ditampilkan dan hanya berisi nopol berjenis "DT TRONTON"
```

### AC-R20.05 — Menyaring data berdasarkan Jenis Kendaraan (hasil terfilter di kolom NOPOL)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/10/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "TBM, PT (SATU)"
  And filter "Lokasi Asal" bernilai "TBM"
  And filter "Lokasi Tujuan" bernilai "PBI A"
  And filter "Jenis Kendaraan" bernilai "BEBERAPA / SEMUA JENIS"
When saya memilih "DT TRONTON" di dropdown "Jenis Kendaraan"
Then sistem menampilkan tabel  yang hanya menampilkan baris dengan NOPOL kendaraan berjenis "DT TRONTON"
  And kolom "NOPOL" tetap ditampilkan
  And kolom "NAMA PELANGGAN" tetap tidak ditampilkan karena filter "Nama Pelanggan" bernilai satu
```

### AC-R20.06 — Baris TOTAL dihitung ulang berdasarkan data hasil filter

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PEMASOK"
When saya memilih "TBM, PT" di dropdown "Nama Pelanggan"
Then sistem menampilkan baris "TOTAL" untuk kolom "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL" hanya berdasarkan baris "TBM, PT"
```

## US-R21 — Validasi rentang tanggal di laman Rekapitulasi Penjualan jasa angkut (Superadmin)

### AC-R21.01 — mengakses filter Date Picker

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And berada di laman 'Rekapitulasi Penjualan Jasa Angkut'
When saya klik kolom 'Filter Tanggal'
Then sistem menampilkan fitur "Date Picker" dengan ketentuan:
  - hanya enabled pada tanggal 62 hari terakhir (12 Agustus - 13 Oktober 2026)
  - tombol bulan sebelumnya '<'
  - keterangan bulan 'Oktober 2026'
  - tombol bulan selanjutnya '>'
  - kalender bulan Oktober 2026
```

### AC-R21.02 — tidak bisa memilih tanggal yang sudah lebih dari dua bulan

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And saya berada di "Date Picker"
When saya mengarahkan kursor ke tanggal 31 Juli 2026
Then sistem melarang klik pada tanggal tersebut
```

### AC-R21.03 — Rentang Tanggal tepat 62 hari (batas maksimum) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
When Saya pilih "12/08/26" - "13/10/26" (rentang 62 hari) pada date picker "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL dari 12/08/26 sampai 13/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R21.04 — Rentang Tanggal 1 hari (tanggal awal sama dengan tanggal akhir) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
When Saya pilih "12/10/26 - 12/10/26" pada date picker "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL 12/10/26
```

### AC-R21.05 — Tanggal akhir lebih awal dari tanggal awal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
When Saya pilih pada date picker "Tanggal":
  - tanggal awal "10/10/26"
  - tanggal akhir "05/10/26"
Then sistem menampilkan pesan "Tanggal akhir tidak boleh lebih awal dari tanggal awal"
```

### AC-R21.06 — Rentang Tanggal tanpa data transaksi

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And pada tanggal 7 Oktober tidak ada transaksi
When Saya pilih "07/10/26" pada date picker "Tanggal"
Then sistem menampilkan teks "Data tidak ditemukan"
```

## US-R22 — Filter bertingkat (cascading) di laman Rekapitulasi Penjualan jasa angkut (Superadmin)

### AC-R22.01 — Mengubah Tanggal mereset filter Nama Pemasok, Lokasi Asal, Lokasi Tujuan, dan Jenis Kendaraan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pelanggan" bernilai "YUDI (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "STOCKPILE A (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
When Saya mengisi pada filter "Tanggal":
  - tanggal awal "01/10/26"
  - tanggal akhir "05/10/26"
Then sistem menampilkan laman "Rekapitulasi Penjualan Jasa Angkut" dengan komponen:
  - Filter "Tanggal" bernilai "01/10/26 - 05/10/26"
  - Filter "Nama Pelanggan", "Lokasi Asal", "Lokasi Tujuan", dan "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh data pada rentang "01/10/26 - 05/10/26"
```

### AC-R22.02 — Mengubah Nama Pelanggan mereset filter Lokasi Asal, Lokasi Tujuan, dan Jenis Kendaraan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pelanggan" bernilai "YUDI (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "STOCKPILE A (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
When Saya mengganti pilihan dari "YUDI" ke "MSS, PT" pada dropdown "Nama Pelanggan"
Then sistem menampilkan laman "Rekapitulasi Penjualan Jasa Angkut" dengan komponen:
  - Filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  - Filter "Nama Pelanggan" bernilai "MSS, PT (SATU)"
  - Filter "Lokasi Asal", "Lokasi Tujuan", dan "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh baris pelanggan "MSS, PT" pada rentang "01/09/26 - 30/09/26"
```

### AC-R22.03 — Mengubah Lokasi Asal mereset filter Lokasi Tujuan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pelanggan" bernilai "YUDI (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "STOCKPILE A (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
When Saya mengganti pilihan dari "BMI" ke "PBI" pada dropdown "Lokasi Asal"
Then sistem menampilkan laman "Rekapitulasi Penjualan Jasa Angkut" dengan komponen:
  - filter "Tanggal", "Nama Pelanggan", dan "Jenis Kendaraan" tetap bernilai "01/09/26 - 30/09/26", "YUDI (SATU)", dan "DT TRONTON (SATU)"
  - Filter "Lokasi Asal" bernilai "PBI (SATU)"
  - filter "Lokasi Tujuan" kembali bernilai "BEBERAPA / SEMUA TUJUAN"
  - tabel hanya menampilkan baris dengan pelanggan "YUDI", asal "PBI", dan kendaraan berjenis "DT TRONTON"
```

### AC-R22.04 — Lokasi Asal tidak dapat dipilih sebelum Nama Pelanggan dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PEMASOK" dan belum ada pemasok yang dipilih
When Saya mengarahkan kursor ke dropdown "Lokasi Asal"
Then sistem menampilkan dropdown "Lokasi Asal" yang nonaktif
```

### AC-R22.05 — Lokasi Tujuan tidak dapat dipilih sebelum Lokasi Asal dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pelanggan" bernilai "YUDI (SATU)"
  And filter "Lokasi Asal" bernilai "BEBERAPA / SEMUA ASAL" dan belum ada asal yang dipilih
When Saya mengarahkan kursor ke dropdown "Lokasi Tujuan"
Then sistem menampilkan dropdown "Lokasi Tujuan" yang nonaktif
```

### AC-R22.06 — [MRTM] Urutan pemilihan filter mengikuti aturan cascading (Tanggal, Nama Pelanggan, Lokasi Asal, Lokasi Tujuan, Jenis Kendaraan)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And kondisi filter "Tanggal", "Nama Pelanggan", dan "Lokasi Asal" sesuai baris MRTM yang diuji
When Saya mengoperasikan filter pada kolom "Filter yang Dioperasikan" sesuai "Urutan Pemilihan Filter" di baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan isian dalam MRTM Urutan Filter
```

### AC-R22.07 — Jenis Kendaraan tidak dapat dipilih sebelum Lokasi Tujuan dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Pelanggan" bernilai "YUDI (SATU)"
  And filter "Lokasi Asal" bernilai "PBI"
  And filter "Lokasi Tujuan" belum ada yang dipilih
When Saya mengarahkan kursor ke dropdown "Jenis Kendaraan"
Then sistem menampilkan dropdown "Jenis Kendaraan" yang nonaktif
```

## US-R23 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Penjualan jasa angkut (Superadmin)

### AC-R23.01 — [MRTM] Kolom tabel yang disembunyikan berdasarkan jumlah nilai pada filter Nama Pelanggan, Lokasi Asal, dan Lokasi Tujuan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And tabel menampilkan data transaksi pada rentang "01/09/26 - 30/09/26"
When Saya memilih nilai pada filter "Nama Pelanggan", "Lokasi Asal", dan "Lokasi Tujuan" sesuai kombinasi pada baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan isian dalam "MRTM Kolom Tabel"
```

## US-R24 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Penjualan jasa angkut (Superadmin)

### AC-R24.01 — Membuka dropdown Nama Pelanggan setelah lebih dari satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And saya sudah memilih "YUDI" di Nama Pelanggan
  And saya sudah memilih "MSS, PT" di Nama Pelanggan
When Saya mengklik dropdown "Nama Pelanggan"
Then sistem menampilkan dropdown "Nama Pelanggan" yang berisi:
  - search bar nama pelanggan
  - opsi "Semua Pelanggan"
  - "YUDI, PT" dengan tombol silang
  - "MSS, PT" dengan tombol silang
  - nama-nama pelanggan lainnya yang ada di "Data Pelanggan"
```

### AC-R24.02 — Membatalkan salah satu opsi Nama Pelanggan yang sudah dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And saya sudah memilih "MSS, PT"
  And saya sudah memilih "YUDI"
When saya mengklik tombol silang pada opsi "MSS, PT" di dropdown "Nama Pelanggan"
Then sistem menampilkan filter "Nama Pelanggan" bernilai "YUDI"
  And tabel hanya menampilkan baris transaksi dengan pelanggan "YUDI" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" kembali tidak ditampilkan di tabel
```

### AC-R24.03 — Membuka dropdown Nama Pelanggan setelah hanya satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "YUDI (SATU)"
When Saya mengklik dropdown "Nama Pelanggan"
Then sistem menampilkan dropdown "Nama Pelanggan" yang berisi:
  - search bar nama pelanggan
  - opsi "Semua Pelanggan"
  - "YUDI" dengan tombol silang
  - nama-nama pelanggan lainnya yang ada di "Data Pelanggan"
```

### AC-R24.04 — Membatalkan satu-satunya opsi Nama Pelanggan yang dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "YUDI"
When saya mengklik tombol silang pada opsi "YUDI" di dropdown "Nama Pelanggan"
Then sistem menampilkan filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN"
  And tabel menampilkan seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" kembali ditampilkan di tabel
```

### AC-R24.05 — Memilih semua pelanggan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When saya memilih opsi "Semua Pelanggan" di dropdown "Nama Pelanggan"
Then sistem menampilkan filter "Nama Pelanggan" bernilai "BEBERAPA / SEMUA PELANGGAN"
  And tabel menampilkan seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA PELANGGAN" kembali ditampilkan di tabel
```

### AC-R24.06 — Mendapat hasil pencarian partial match / substring search pada dropdown Lokasi Asal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Penjualan Jasa Angkut"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Pelanggan" bernilai "TARABATUH MANUNGGAL, PT (SATU)"
When saya mengetik "Selatan Jakarta" pada search bar dropdown "Lokasi Asal"
Then sistem menampilkan seluruh lokasi asal yang mengandung kata "Selatan" dan "Jakarta" dalam nama lokasi asal yang sama
```

## US-R25 — Mengakses laman Rekapitulasi Uang jalan (Superadmin)

### AC-R25.01 — mengakses laman Rekapitulasi uang jalan, data belum semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data baru muncul 90%
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Uang Jalan'
Then sistem menampilkan laman 'Rekapitulasi Uang Jalan' dengan komponen:
  - Section "Loading Percentage" yang terdiri dari:
    - Grafik Progress Bar
    - Label Keterangan "90% dari 100% data ditampilkan (900 dari 1000 baris)"
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Sopir" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
    - Filter dropdown and search "Lokasi Asal" default: semua
    - Filter dropdown and search "Lokasi Tujuan" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA SOPIR" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "JENIS KENDARAAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "UANG JALAN" dengan fitur sort
  - Baris "Total" untuk "UANG JALAN"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R25.02 — mengakses laman Rekapitulasi Uang Jalan, data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
  And data sudah muncul semua
  And sekarang tanggal 13 Oktober
When saya klik sub sub menu 'Rekapitulasi Uang Jalan'
Then sistem menampilkan laman 'Rekapitulasi Uang Jalan' dengan komponen:
  - Section "Filter" yang terdiri dari:
    - Filter date "Tanggal" default: bulan kalender berjalan (1-13 Oktober)
    - Filter dropdown and search "Nama Sopir" default: semua
    - Filter dropdown and search "Jenis Kendaraan" default: semua
    - Filter dropdown and search "Lokasi Asal" default: semua
    - Filter dropdown and search "Lokasi Tujuan" default: semua
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA SOPIR" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "JENIS KENDARAAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "UANG JALAN" dengan fitur sort
  - Baris "Total" untuk "UANG JALAN"
  - Tombol "Export Report"
  - Pagination, samakan dengan existing
```

### AC-R25.03 — melihat data SPK berstatus done pada tabel Rekapitulasi Penjualan

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Uang Jalan'
Then sistem hanya menampilkan data SPK yang sudah berstatus done
```

### AC-R25.04 — melihat tanggal SPK

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Uang Jalan'
Then sistem menampilkan kolom 'Tanggal' dengan value 'Tanggal SPK'
```

### AC-R25.05 — melihat data yang masih kosong

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik sub sub menu 'Rekapitulasi Uang Jalan'
Then sistem menampilkan nilai "-" untuk semua baris mulai dari "HARSAT" hingga "TOTAL"
```

> Note: BA sheet appears to copy this scenario from the four purchase/sale reports. `Rekapitulasi Uang Jalan` has no HARSAT/DPP/PPN/TOTAL columns (see AC-R25.01/AC-R25.02, `textual-design-superadmin.md`, `api-specs/08-reporting.md`); its only numeric column is `UANG JALAN`, sourced from `travel_allowance_amount`. Carried verbatim pending BA clarification.

## US-R26 — Filter data di laman Rekapitulasi Uang jalan (Superadmin)

### AC-R26.01 — Menyaring data berdasarkan satu Nama Sopir

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya pilih "AYUB" di dropdown Nama Sopir
Then sistem menampilkan tabel yang hanya menampilkan transaksi dengan sopir "AYUB" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA SOPIR" tidak ditampilkan di tabel
```

### AC-R26.02 — Menyaring data berdasarkan beberapa Nama Sopir

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When Saya pilih "AYUB" dan "BABAN" di dropdown
Then sistem menampilkan tabel yang hanya menampilkan baris transaksi dengan sopir "AYUB" dan "BABAN"
  And kolom "NAMA SOPIR" tetap ditampilkan di tabel
```

### AC-R26.03 — Mengubah rentang Tanggal kustom yang valid

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
When Saya pilih "01/10/26 - 10/10/26" pada filter "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL dari 01/10/26 sampai 10/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R26.04 — Menyaring berurutan hingga semua filter terisi satu nilai

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
When Saya mengatur filter:
  - "01/10/26 - 10/10/26" di date picker "Tanggal"
  - "AYUB" di dropdown "Nama Sopir"
  - "DT TRONTON" di dropdown "Jenis Kendaraan"
  - "TBM" di dropdown "Lokasi Asal"
  - "PBI A" di dropdown "Lokasi Tujuan"
Then sistem menampilkan tabel yang hanya menampilkan baris yang memenuhi seluruh filter
  And kolom "NAMA SOPIR", "ASAL", "TUJUAN" tidak ditampilkan
  And kolom "JENIS KENDARAAN" tetap ditampilkan meski hanya satu
```

### AC-R26.05 — Baris TOTAL dihitung ulang berdasarkan data hasil filter

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Sopir" bernilai "BEBERAPA / SEMUA SOPIR"
  And baris "TOTAL" menjumlahkan kolom "TOTAL" dari seluruh baris yang tampil
When saya memilih "AYUB" di "Nama Sopir"
Then sistem menampilkan baris "TOTAL" untuk kolom "TOTAL" hanya berdasarkan baris "AYUB"
```

## US-R27 — Validasi rentang tanggal di laman Rekapitulasi Uang jalan (Superadmin)

### AC-R27.01 — mengakses filter Date Picker

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And berada di laman 'Rekapitulasi Uang Jalan'
When saya klik kolom 'Filter Tanggal'
Then sistem menampilkan fitur "Date Picker" dengan ketentuan:
  - hanya enabled pada tanggal 62 hari terakhir (12 Agustus - 13 Oktober 2026)
  - tombol bulan sebelumnya '<'
  - keterangan bulan 'Oktober 2026'
  - tombol bulan selanjutnya '>'
  - kalender bulan Oktober 2026
```

### AC-R27.02 — tidak bisa memilih tanggal yang sudah lebih dari dua bulan

```gherkin
Given saya adalah superadmin
  And saat ini tanggal 13 Oktober
  And saya berada di "Date Picker"
When saya mengarahkan kursor ke tanggal 31 Juli 2026
Then sistem melarang klik pada tanggal tersebut
```

### AC-R27.03 — Rentang Tanggal tepat 62 hari (batas maksimum) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
When Saya pilih "12/08/26" - "13/10/26" (rentang 62 hari) pada date picker "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL dari 12/08/26 sampai 13/10/26 (termasuk kedua tanggal tersebut)
```

### AC-R27.04 — Rentang Tanggal 1 hari (tanggal awal sama dengan tanggal akhir) diterima

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
When Saya pilih "12/10/26 - 12/10/26" pada date picker "Tanggal"
Then sistem menampilkan tabel yang hanya menampilkan baris dengan TANGGAL 12/10/26
```

### AC-R27.05 — Tanggal akhir lebih awal dari tanggal awal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
When Saya pilih pada date picker "Tanggal":
  - tanggal awal "10/10/26"
  - tanggal akhir "05/10/26"
Then sistem menampilkan pesan "Tanggal akhir tidak boleh lebih awal dari tanggal awal"
```

### AC-R27.06 — Rentang Tanggal tanpa data transaksi

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And pada tanggal 7 Oktober tidak ada transaksi
When Saya pilih "07/10/26" pada date picker "Tanggal"
Then sistem menampilkan teks "Data tidak ditemukan"
```

## US-R28 — Filter bertingkat (cascading) di laman Rekapitulasi Uang jalan (Superadmin)

### AC-R28.01 — Mengubah Tanggal mereset filter Nama Sopir, Lokasi Asal, Lokasi Tujuan, dan Jenis Kendaraan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Sopir" bernilai "AYUB (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "STOCKPILE A (SATU)"
When Saya mengisi pada filter "Tanggal":
  - tanggal awal "01/10/26"
  - tanggal akhir "05/10/26"
Then sistem menampilkan laman "Rekapitulasi Uang Jalan" dengan komponen:
  - Filter "Tanggal" bernilai "01/10/26 - 05/10/26"
  - Filter "Nama Sopir", "Lokasi Asal", "Lokasi Tujuan", dan "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh data pada rentang "01/10/26 - 05/10/26"
```

### AC-R28.02 — Mengubah Nama Sopir mereset filter Lokasi Asal, Lokasi Tujuan, dan Jenis Kendaraan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Sopir" bernilai "AYUB (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "STOCKPILE A (SATU)"
When Saya mengganti pilihan dari "AYUB" ke "CHARLIE" pada dropdown "Nama Sopir"
Then sistem menampilkan laman "Rekapitulasi Uang Jalan" dengan komponen:
  - Filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  - Filter "Nama Sopir" bernilai "CHARLIE (SATU)"
  - Filter "Lokasi Asal", "Lokasi Tujuan", dan "Jenis Kendaraan" kembali bernilai default
  - tabel menampilkan seluruh baris sopir "CHARLIE" pada rentang "01/09/26 - 30/09/26"
```

### AC-R28.03 — Mengubah Lokasi Asal mereset filter Lokasi Tujuan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Sopir" bernilai "CHARLIE (SATU)"
  And filter "Lokasi Asal" bernilai "BMI (SATU)"
  And filter "Lokasi Tujuan" bernilai "STOCKPILE A (SATU)"
  And filter "Jenis Kendaraan" bernilai "DT TRONTON (SATU)"
When Saya mengganti pilihan dari "BMI" ke "TBM" pada dropdown "Lokasi Asal"
Then sistem menampilkan laman "Rekapitulasi Uang Jalan" dengan komponen:
  - filter "Tanggal", "Nama Sopir", dan "Jenis Kendaraan" tetap bernilai "01/09/26 - 30/09/26", "CHARLIE (SATU)", dan "DT TRONTON (SATU)"
  - Filter "Lokasi Asal" bernilai "TBM (SATU)"
  - filter "Lokasi Tujuan" kembali bernilai "BEBERAPA / SEMUA TUJUAN"
  - tabel hanya menampilkan baris dengan sopir "CHARLIE", asal "TBM", dan kendaraan berjenis "DT TRONTON"
```

### AC-R28.04 — Lokasi Asal tidak dapat dipilih sebelum Nama Sopir dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Sopir" bernilai "BEBERAPA / SEMUA SOPIR" dan belum ada sopir yang dipilih
When Saya mengarahkan kursor ke dropdown "Lokasi Asal"
Then sistem menampilkan dropdown "Lokasi Asal" yang nonaktif
```

### AC-R28.05 — Lokasi Tujuan tidak dapat dipilih sebelum Lokasi Asal dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Sopir" bernilai "AYUB (SATU)"
  And filter "Lokasi Asal" bernilai "BEBERAPA / SEMUA ASAL" dan belum ada asal yang dipilih
When Saya mengarahkan kursor ke dropdown "Lokasi Tujuan"
Then sistem menampilkan dropdown "Lokasi Tujuan" yang nonaktif
```

### AC-R28.06 — [MRTM] Urutan pemilihan filter mengikuti aturan cascading (Tanggal, Nama Sopir, Lokasi Asal, Lokasi Tujuan)

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And kondisi filter "Tanggal", "Nama Sopir", dan "Lokasi Asal" sesuai baris MRTM yang diuji
When Saya mengoperasikan filter pada kolom "Filter yang Dioperasikan" sesuai "Urutan Pemilihan Filter" di baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan isian dalam MRTM Urutan Filter
```

### AC-R28.07 — Jenis Kendaraan tidak dapat dipilih sebelum Nama Sopir dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "01/09/26 - 30/09/26"
  And filter "Nama Sopir" bernilai "BEBERAPA / SEMUA SOPIR" dan belum ada sopir yang dipilih
When Saya mengarahkan kursor ke dropdown "Jenis Kendaraan"
Then sistem menampilkan dropdown "Jenis Kendaraan" yang nonaktif
```

## US-R29 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Uang jalan (Superadmin)

### AC-R29.01 — [MRTM] Kolom tabel yang disembunyikan berdasarkan jumlah nilai pada filter Nama Sopir, Jenis Kendaraan, Lokasi Asal, dan Lokasi Tujuan

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And tabel menampilkan data transaksi pada rentang "01/09/26 - 30/09/26"
When Saya memilih nilai pada filter "Nama Sopir", "Jenis Kendaraan", "Lokasi Asal", dan "Lokasi Tujuan" sesuai kombinasi pada baris MRTM yang diuji
Then sistem menampilkan hasil sesuai dengan isian dalam "MRTM Kolom Tabel"
```

## US-R30 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Uang jalan (Superadmin)

### AC-R30.01 — Membuka dropdown Nama Sopir setelah lebih dari satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And saya sudah memilih "BABAN" di Nama Sopir
  And saya sudah memilih "UDIN" di Nama Sopir
When Saya mengklik dropdown "Nama Sopir"
Then sistem menampilkan dropdown "Nama Sopir" yang berisi:
  - search bar nama sopir
  - opsi "Semua Sopir"
  - "BABAN" dengan tombol silang
  - "UDIN" dengan tombol silang
  - nama-nama sopir lainnya yang ada di "Data Sopir"
```

### AC-R30.02 — Membatalkan salah satu opsi Nama Sopir yang sudah dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And saya sudah memilih "BABAN"
  And saya sudah memilih "UDIN"
When saya mengklik tombol silang pada opsi "BABAN" di dropdown "Nama Sopir"
Then sistem menampilkan filter "Nama Sopir" bernilai "UDIN"
  And tabel hanya menampilkan baris transaksi dengan sopir "UDIN" pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA SOPIR" kembali tidak ditampilkan di tabel
```

### AC-R30.03 — Membuka dropdown Nama Sopir setelah hanya satu opsi dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Sopir" bernilai "UDIN (SATU)"
When Saya mengklik dropdown "Nama Sopir"
Then sistem menampilkan dropdown "Nama Sopir" yang berisi:
  - search bar nama sopir
  - opsi "Semua Sopir"
  - "UDIN" dengan tombol silang
  - nama-nama sopir lainnya yang ada di "Data Sopir"
```

### AC-R30.04 — Membatalkan satu-satunya opsi Nama Sopir yang dipilih

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
  And filter "Nama Sopir" bernilai "UDIN"
When saya mengklik tombol silang pada opsi "UDIN" di dropdown "Nama Sopir"
Then sistem menampilkan filter "Nama Sopir" bernilai "BEBERAPA / SEMUA SOPIR"
  And tabel menampilkan seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA SOPIR" kembali ditampilkan di tabel
```

### AC-R30.05 — Memilih semua sopir

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When saya memilih opsi "Semua Sopir" di dropdown "Nama Sopir"
Then sistem menampilkan filter "Nama Sopir" bernilai "BEBERAPA / SEMUA SOPIR"
  And tabel menampilkan seluruh data pada rentang "12/08/26 - 12/10/26"
  And kolom "NAMA SOPIR" kembali ditampilkan di tabel
```

### AC-R30.06 — Mendapat hasil pencarian partial match / substring search pada dropdown Lokasi Asal

```gherkin
Given Saya seorang Superadmin
  And saya berada di halaman "Rekapitulasi Uang Jalan"
  And filter "Tanggal" bernilai "12/08/26 - 12/10/26"
When saya mengetik "Selatan Jakarta" pada search bar dropdown "Lokasi Asal"
Then sistem menampilkan seluruh lokasi asal yang mengandung kata "Selatan" dan "Jakarta" dalam nama lokasi asal yang sama
```

## US-R31 — Mengurutkan tabel berdasarkan kolom (Superadmin)

### AC-R31.01 — Mengakses tabel dengan urutan default

```gherkin
Given saya adalah superadmin
  And saya sudah berhasil login
When saya klik laman 'Rekapitulasi Penjualan Material'
  And OR 'Rekapitulasi Pembelian Material'
  And OR 'Rekapitulasi Pembelian Jasa Angkut'
Then sistem secara otomatis mengurutkan tabel berdasarkan nilai kolom "TANGGAL" dari terlama hingga terbaru
```

### AC-R31.02 — Mengurutkan tabel berdasarkan suatu kolom secara ascending

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Penjualan Material'
  And OR 'Rekapitulasi Pembelian Material'
  And OR 'Rekapitulasi Pembelian Jasa Angkut'
When saya klik fitur sort di sebelah kolom 'QTY (TON)'
Then sistem mengurutkan tabel berdasarkan nilai pada kolom 'QTY (TON)' dari kecil ke besar
```

### AC-R31.03 — Mengurutkan tabel berdasarkan suatu kolom secara descending

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Penjualan Material'
  And OR 'Rekapitulasi Pembelian Material'
  And OR 'Rekapitulasi Pembelian Jasa Angkut'
  And saya sudah klik fitur sort di sebelah kolom 'QTY (TON)'
When saya klik fitur sort di sebelah kolom 'QTY (TON)' sekali lagi
Then sistem mengurutkan tabel berdasarkan nilai pada kolom 'QTY (TON)' dari besar ke kecil
```

### AC-R31.04 — ganti sort jadi based by kolom lain

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Penjualan Material'
  And OR 'Rekapitulasi Pembelian Material'
  And OR 'Rekapitulasi Pembelian Jasa Angkut'
  And tabel sedang diurutkan berdasarkan kolom 'QTY (TON)'
When saya klik fitur sort di sebelah kolom 'QTY (M3)'
Then sistem mengurutkan tabel berdasarkan nilai pada kolom 'QTY (M3)' dari kecil ke besar
```

### AC-R31.05 — kembalikan sort ke nilai default

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Penjualan Material'
  And OR 'Rekapitulasi Pembelian Material'
  And OR 'Rekapitulasi Pembelian Jasa Angkut'
  And tabel sedang diurutkan berdasarkan kolom 'QTY (M3)'
When saya klik fitur sort di sebelah kolom 'Tanggal'
Then sistem mengurutkan tabel berdasarkan nilai pada kolom 'Tanggal' dari kecil ke besar
```

## US-R32 — Export ke format xlsx (Superadmin)

### AC-R32.01 — mencoba export laporan ke format Excel, belum semua muncul

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Penjualan Material'
  And OR 'Rekapitulasi Pembelian Material'
  And OR 'Rekapitulasi Pembelian Jasa Angkut'
  And OR "Rekapitulasi Penjualan Jasa Angkut"
  And OR "Rekapitulasi Uang Jalan"
  And data belum semua muncul
When saya arahkan cursor ke tombol "Export Report"
Then sistem menampilkan tombol "Export Report" yang masih tidak dapat diklik
```

### AC-R32.02 — export laporan 'Rekapitulasi Penjualan Material', data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Penjualan Material'
  And data sudah semua muncul
  And sekarang tanggal 26 Oktober 2026 15:00
When saya klik tombol "Export Report"
Then sistem mengunduh file 'Rekapitulasi Penjualan Material 20261026 1500.xlsx' dengan komponen:
  - "PT. BANGUN DJAJA SENTOSA"
  - "REKAPITULASI PENJUALAN MATERIAL"
  - "Tanggal : Semua"
  - "Nama Pelanggan : Semua"
  - "Jenis Kendaraan : Semua"
  - "Nama Material : Semua"
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PELANGGAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
```

### AC-R32.03 — export laporan 'Rekapitulasi Pembelian Material', data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Pembelian Material'
  And data sudah semua muncul
  And sekarang tanggal 26 Oktober 2026 15:00
When saya klik tombol "Export Report"
Then sistem mengunduh file 'Rekapitulasi Pembelian Material 20261026 1500.xlsx' dengan komponen:
  - "PT. BANGUN DJAJA SENTOSA"
  - "REKAPITULASI PEMBELIAN MATERIAL"
  - "Tanggal : Semua"
  - "Nama Pemasok : Semua"
  - "Nama Material : Semua"
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PEMASOK" dengan fitur sort
    - "NO. DO BDS" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
```

### AC-R32.04 — export laporan 'Rekapitulasi Pembelian Jasa Angkut', data sudah semua muncul

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Pembelian Jasa Angkut'
  And data sudah semua muncul
  And sekarang tanggal 26 Oktober 2026 15:00
When saya klik tombol "Export Report"
Then sistem mengunduh file 'Rekapitulasi Pembelian Jasa Angkut 20261026 1500.xlsx' dengan komponen:
  - "PT. BANGUN DJAJA SENTOSA"
  - "REKAPITULASI PEMBELIAN JASA ANGKUT"
  - "Tanggal : Semua"
  - "Nama Pemasok : Semua"
  - "Lokasi Asal : Semua"
  - "Lokasi Tujuan : Semua"
  - "Jenis Kendaraan : Semua"
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PEMASOK" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
```

### AC-R32.05 — export laporan dengan ada kolom yang disort

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Pembelian Jasa Angkut'
  And data sudah semua muncul
  And sekarang tanggal 26 Oktober 2026 15:00
  And saya sort berdasarkan "NOPOL" descending
When saya klik tombol "Export Report"
Then sistem mengunduh file 'Rekapitulasi Pembelian Jasa Angkut 20261026 1500.xlsx' dengan komponen:
  - "PT. BANGUN DJAJA SENTOSA"
  - "REKAPITULASI PEMBELIAN JASA ANGKUT"
  - "Tanggal : Semua"
  - "Nama Pemasok : Semua"
  - "Lokasi Asal : Semua"
  - "Lokasi Tujuan : Semua"
  - "Jenis Kendaraan : Semua"
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PEMASOK" dengan fitur sort
    - "ASAL" dengan fitur sort
    - "TUJUAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  And diurutkan berdasarkan nomor polisi, dari besar ke kecil
```

> Note: BA added the scope note "untuk semua kolom dan laman" to this AC. Meaning unconfirmed; carried verbatim pending clarification.

### AC-R32.06 — export laporan dengan ada filter aktif

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Pembelian Material'
  And data sudah semua muncul
  And sekarang tanggal 26 Oktober 2026 15:00
  And saya sudah filter "Nama Pemasok = PT X"
When saya klik tombol "Export Report"
Then sistem mengunduh file 'Rekapitulasi Pembelian Material 20261026 1500.xlsx' dengan komponen:
  - "PT. BANGUN DJAJA SENTOSA"
  - "REKAPITULASI PEMBELIAN MATERIAL"
  - "Tanggal : Semua"
  - "Nama Pemasok : PT X"
  - "Nama Material : Semua"
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NO. DO BDS" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
```

> Note: BA added the scope note "untuk semua kolom, filter, dan laman" to this AC. Meaning unconfirmed; carried verbatim pending clarification.

### AC-R32.07 — export laporan dengan pagination

```gherkin
Given saya adalah superadmin
  And berada di laman 'Rekapitulasi Penjualan Material'
  And data sudah semua muncul
  And sekarang tanggal 26 Oktober 2026 15:00
  And lebih dari 1 halaman
When saya klik tombol "Export Report"
Then sistem mengunduh file 'Rekapitulasi Penjualan Material 20261026 1500.xlsx' dengan komponen:
  - "PT. BANGUN DJAJA SENTOSA"
  - "REKAPITULASI PENJUALAN MATERIAL"
  - "Tanggal : Semua"
  - "Nama Pelanggan : Semua"
  - "Jenis Kendaraan : Semua"
  - "Nama Material : Semua"
  - Tabel Reporting yang terdiri dari:
    - "NO"
    - "TANGGAL" dengan fitur sort
    - "NAMA PELANGGAN" dengan fitur sort
    - "NO. S/J BDS" dengan fitur sort
    - "NOPOL" dengan fitur sort
    - "NAMA MATERIAL" dengan fitur sort
    - "QTY (TON)" dengan fitur sort
    - "QTY (M3)" dengan fitur sort
    - "HARSAT" dengan fitur sort
    - "DPP" dengan fitur sort
    - "PPN" dengan fitur sort
    - "TOTAL" dengan fitur sort
  - Baris "Total" untuk "QTY (TON)", "QTY (M3)", "DPP", "PPN", dan "TOTAL"
  - semua halaman disatukan menjadi 1 sheets
```
