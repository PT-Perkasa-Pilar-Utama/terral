# Acceptance Criteria — Sprint 2

Source of truth for Sprint 2 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

## User Stories in Scope

- **US-06** Menyelesaikan SPK (Status Ready) — Fieldman 2
- **US-07** Mengedit SPK saat Proses SPK — Fieldman 2
- **US-08** Memproses SPK (Input Detail SPK 2) — Fieldman 2
- **US-09** Upload Lampiran SPK — Fieldman 2
- **US-14** Melihat Riwayat Perubahan Data SPK — Super Admin

---

## US-06 — Menyelesaikan SPK (Status Ready) (Fieldman 2)

### AC-06.01 — Status SPK berubah dari Ongoing ke Ready To Process

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And terdapat SPK dengan No. SPK "260110-0017"
  And tombol "Selesai" (button) aktif pada kolom Action
When Saya mengklik tombol "Selesai" di kolom Action pada row SPK
Then SPK berpindah dari halaman "Surat Perintah Kerja (SPK)" berstatus Ongoing ke halaman "Surat Perintah Kerja (SPK)" berstatus Ready To Process
```

### AC-06.02 — Supir menjadi Available setelah SPK berubah ke status Ready To Process

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And terdapat SPK dengan No. SPK "260110-0017"
  And supir yang bertugas di SPK tersebut "Yusuf"
When Saya mengklik tombol "Selesai" di kolom Action pada row SPK
Then Supir dengan nama "Yusuf" yang sebelumnya di-assign ke SPK "260110-0017" kembali tersedia di list field "Nama Sopir"
  And "Yusuf" dapat dipilih kembali pada pembuatan SPK baru oleh Fieldman 1
```

### AC-06.03 — Kendaraan menjadi Available setelah SPK berubah ke status Ready To Process

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And terdapat SPK dengan No. SPK "260110-0017"
  And kendaraan yang dipakai di SPK tersebut memiliki nopol "B 9898 AKK"
When Saya mengklik tombol "Selesai" di kolom Action pada row SPK
Then Kendaraan dengan nopol "B 9898 AKK" yang sebelumnya dipakai untuk SPK "260110-0017" kembali tersedia di list field "Nopol Kendaraan"
  And kendaraan dengan nopol "B 9898 AKK" dapat dipilih kembali pada pembuatan SPK baru oleh Fieldman 1
```

### AC-06.04 — Tombol Action berubah setelah status Ready To Process

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus "Ready To Process"
When Saya melihat kolom "Action" pada row SPK tersebut
Then Seluruh baris di kolom Action kini hanya memiliki tombol "Proses SPK"
```

## US-07 — Mengedit SPK saat Proses SPK (Fieldman 2)

### AC-07.01 — Membuka halaman Proses SPK

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ready To Process
When Saya mengklik tombol "Proses SPK" pada salah satu row SPK
Then Halaman "Proses SPK" ditampilkan dengan isi 3 accordion list:
  - "Section I - Detail SPK 1"
  - "Section II - Detail SPK 2"
  - "Section III - Lampiran SPK"
  And Section I - Detail SPK 1 ditampilkan aktif secara default
```

### AC-07.02 — Semua data SPK ditampilkan di Section I

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ready To Process
When Saya mengklik tombol "Proses SPK" pada salah satu row SPK
Then Semua data SPK ditampilkan (No SPK, Pelanggan, Lokasi, Material, dll)
  And tombol "Section I Checked" tersedia untuk lanjut ke Section berikutnya
  And terdapat tombol "Edit SPK" untuk mengedit detail SPK
```

### AC-07.03 — Mengedit detail SPK

```gherkin
Given Saya seorang Fieldman2
  And saya berada di halaman "Proses SPK" Section I
When Saya mengklik tombol "Edit SPK"
Then Halaman "Edit SPK" terbuka dengan menampilkan semua data SPK yang telah tersimpan
```

### AC-07.04 — Melihat field dari form SPK yang dapat diedit

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section I
When Saya mengklik tombol "Edit SPK"
Then Field yang bisa diedit oleh saya:
    - No. SPK (text (read-only)): TIDAK (Terkunci Permanent)
    - Tanggal Order (datepicker): Ya
    - Nama Pelanggan (auto complete): Ya
    - Jenis Order (dropdown (read-only)): TIDAK (Super Admin Only)
    - Nama Material (auto complete): Ya
    - Lokasi Asal (auto complete): Ya
    - Lokasi Tujuan (auto complete): Ya
    - Jenis Kendaraan (dropdown): Ya
    - Nopol Kendaraan (auto complete): Ya
    - Nama Sopir (auto complete (read-only)): TIDAK (Super Admin Only)
    - No. Surat Jalan (text field (read-only)): TIDAK (Super Admin Only)
    - No. DO (text field (read only)): TIDAK (Super Admin Only)
    - Uang Jalan Dimuka (currency (read-only)): TIDAK (Super Admin Only)
```

### AC-07.05 — Mengaktifikan field yang akan diedit

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Edit SPK"
  And seluruh field masih disabled
  And saya akan mengedit field "Jenis Kendaraan"
When Saya klik tombol dengan icon pensil (edit) di field "Jenis Kendaraan"
Then Field dropdown "Jenis Kendaraan" menjadi aktif
  And field "Jenis Kendaraan" dapat diedit oleh saya
```

### AC-07.06 — Tombol dengan icon pensil (edit) berubah menjadi tombol dengan icon checklist (simpan)

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Edit SPK"
  And seluruh field masih disabled
  And saya akan mengedit field "Jenis Kendaraan"
When Saya klik tombol dengan icon pensil (edit) di field "Jenis Kendaraan"
Then Tombol dengan icon pensil (edit) berubah menjadi tombol dengan icon checklist (simpan)
```

### AC-07.07 — Menyimpan hasil pengeditan dari field yang saya edit

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah mengedit field "Jenis Kendaraan" dari "Internal" menjadi "External"
When Saya klik tombol dengan icon checklist (simpan) di field "Jenis Kendaraan"
Then Field "Jenis Kendaraan" kembali menjadi disabled dengan menampilkan value terbaru "External"
```

### AC-07.08 — Kembali ke halaman "Proses SPK" setelah menyimpan dan mengirim hasil pengeditan detail SPK I

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah menyimpan perubahan SPK di halaman "Edit SPK"
When saya mengklik tombol "Kirim"
Then Sistem kembali menampilkan halaman "Proses SPK" setelah berhasil menyimpan perubahan data detail SPK I ke database
```

### AC-07.09 — Menyimpan hasil pengeditan detail SPK secara keseluruhan

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah selesai mengedit detail SPK di halaman "Edit SPK"
When Saya mengklik tombol "Simpan"
Then Notifikasi success muncul dengan teks "Perubahan SPK berhasil disimpan"
```

### AC-07.10 — Menyelesaikan pemeriksaan data SPK di Section I

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah memeriksa data SPK section I di halaman "Proses SPK"
When Saya mengklik tombol "Section I Checked"
Then Accordion list dari "Section I - Detail SPK 1" tertutup
  And accordion list "Section II - Detail SPK 2" terbuka
```

## US-08 — Memproses SPK (Input Detail SPK 2) (Fieldman 2)

### AC-08.01 — Melihat isi form di dalam accordion list dari Section II - Detail SPK 2

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah memeriksa data SPK section I di halaman "Proses SPK"
When Saya mengklik tombol "Section I Checked"
Then Sistem menampilkan form di dalam Section II - Detail SPK 2 yang berisi:
  - field "Tanggal Selesai", datepicker
  - Unit Satuan Angkut
  And unit satuan angkut memiliki kolom "Tonase (Ton)" dan "Kubikasi (M3)" yang masing masing memiliki baris:
  - Density
  - Volume Loading
  - Volume Unloading
  - Selisih Volume
```

### AC-08.02 — Mengisi Detail SPK di section II dengan data volume

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section II - Detail SPK 2
  And form Section 2 masih kosong
When Saya mengisi form Section 2:
    - Tanggal Selesai: 2024-01-11
    - Unit Satuan Angkut | Ton | M3
    - Density | 1.4 | 1
    - Volume Loading | 35 | 25
    - Volume Unloading | 38 | 27.14
    - Selisih Volume: 3.00
  And saya mengklik tombol "Simpan"
Then Data tersimpan di Section 2
```

### AC-08.03 — Melihat hasil kalkulasi otomatis Volume Loading di kolom Kubikasi (M3)

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section II - Detail SPK 2
When Saya mengisi "Volume Loading" di kolom "Tonase (Ton)" dengan "35"
Then Volume Loading di kolom Kubikasi (M3) otomatis terisi dengan value "25" (35/1.4)
  And Volume Loading di kolom Kubikasi (M3) bersifat read-only (tidak bisa diedit)
```

### AC-08.04 — Melihat hasil kalkulasi otomatis Volume Unloading di kolom Kubikasi M3

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section II - Detail SPK 2
When Saya mengisi "Volume Unloading" di kolom "Tonase (Ton)" dengan "38"
Then Volume Unloading di kolom Kubikasi (M3) otomatis terisi dengan value "27.14" (38/1.4)
  And Volume Unloading di kolom Kubikasi (M3) bersifat read-only (tidak bisa diedit)
```

### AC-08.05 — Melihat hasil kalkulasi Volume Loading dan Volume Unloading di baris Selisih Volume

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section II - Detail SPK 2
  And saya sudah mengisi "Volume Loading"
When Saya mengisi "Volume Unloading" di kolom "Tonase (Ton)" dengan "38"
Then Selisih Volume secara otomatis ditampilkan dari hasil perhitungan Volume Unloading - Volume Loading di masing-masing kolom ("Tonase (Ton)", "Kubikasi (M3)")
```

### AC-08.06 — Mengisi baris Density dengan bilangan 0

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section II - Detail SPK 2
  And form Section 2 masih kosong
When Saya mengisi baris Density di kolom Tonase (Ton) dengan angka "0"
Then Sistem menampilkan notifikasi error "Masukkan bilangan lebih besar dari 0"
```

### AC-08.07 — Section 3 terbuka setelah Section 2 selesai

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah mengisi data di Section II
When Saya mengklik tombol "Simpan"
Then Section III - Lampiran SPK terbuka dan aktif berisi beberapa kategori field upload file:
  - Surat Jalan Perusahaan
  - Surat Jalan Asal (Quarry)
  - Surat Penjualan Asal (Quarry)
  - Surat Penerimaan Tujuan (Pelanggan)
  - Lain-Lain
  And masing-masing field upload file memiliki keterangan "No File Uploaded"
```

## US-09 — Upload Lampiran SPK (Fieldman 2)

### AC-09.01 — Melihat windows file explorer terbuka untuk upload file lampiran

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section III - Lampiran SPK
When Saya klik "Select File" di field upload file untuk "Surat Jalan Perusahaan"
Then Windows file explorer dari device yang saya gunakan terbuka
```

### AC-09.02 — Upload lampiran untuk setiap kategori

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah klik "Select File" di field upload file untuk "Surat Jalan Perusahaan"
When Saya klik file "Surat Jalan Perusahaan.pdf" yang memiliki ukuran "3 Mb"
Then File terupload untuk field upload file dari "Surat Jalan Perusahaan"
  And keterangan "No File Uploaded" berubah menjadi nama file yang di-upload "Surat Jalan Perusahaan.pdf"
```

### AC-09.03 — Tombol Select File berubah menjadi Change File ketika berhasil upload file lampiran SPK

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah klik "Select File" di field upload file untuk "Surat Jalan Perusahaan"
When Saya klik file "Surat Jalan Perusahaan.pdf" yang memiliki ukuran "3 Mb"
Then Tombol "Select File" di field upload file "Surat Jalan Perusahaan" berubah menjadi "Change File"
```

### AC-09.04 — Beberapa kategori tidak dapat menampung multiple files

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah klik "Select File" di field upload file untuk "Surat Jalan Perusahaan"
When Saya klik file "Surat Jalan Perusahaan.pdf" yang memiliki ukuran "3 Mb"
Then Tombol "Select File" di field upload file "Surat Jalan Perusahaan" berubah menjadi "Change File"
  And saya hanya bisa mengganti file, bukan menambahkan file baru di kategori:
  - Surat Jalan Perusahaan
  - Surat Jalan Asal (Quarry)
  - Surat Penjualan Asal (Quarry)
  - Surat Penerimaan Tujuan (Pelanggan)
```

### AC-09.05 — Kategori Lain-Lain dapat menampung multiple files

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section III - Lampiran SPK
  And saya sudah mengupload file di kategori "Lain-Lain"
When Saya mengupload file kembali ke kategori "Lain-Lain"
Then Kategori "Lain-Lain" dapat menampung multiple files
```

### AC-09.06 — Upload lampiran SPK dengan format file selain pdf

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah klik "Select File" di field upload file untuk "Surat Jalan Asal (Quarry)"
When Saya klik file "Surat Jalan Asal.docx" yang memiliki ukuran "1 Mb"
Then Sistem menampilkan notifikasi gagal "File harus memiliki format PDF"
```

### AC-09.07 — Upload file lampiran SPK dengan ukuran file melebihi 5 MB

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah klik "Select File" di field upload file untuk "Surat Jalan Asal (Quarry)"
When Saya klik file "Surat Jalan Asal.pdf" yang memiliki ukuran "6 Mb"
Then Sistem menampilkan notifikasi gagal "File Maksimal memiliki ukuran 5 MB"
```

### AC-09.08 — Mengganti file yang sudah diupload dengan file lain

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section III - Lampiran SPK
  And saya sudah mengupload file di kategori "Surat Jalan Perusahaan"
When Saya klik "Change File"
Then Windows file explorer dari device yang saya gunakan terbuka untuk saya dapat memilih file berbeda
```

### AC-09.09 — Tombol Simpan aktif setelah upload lengkap

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Proses SPK" Section III - Lampiran SPK
When Saya mengupload file di setiap kategori yang bersifat mandatory:
  - Surat Jalan Perusahaan
  - Surat Jalan Asal (Quarry)
  - Surat Penjualan Asal (Quarry)
  - Surat Penerimaan Tujuan (Pelanggan)
Then Tombol "Simpan" yang awalnya disabled menjadi enabled (aktif)
```

### AC-09.10 — Melihat notifikasi success setelah berhasil menyimpan lampiran SPK

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah mengupload file di setiap kategori yang bersifat mandatory
When Saya klik tombol "Simpan"
Then Notifikasi success muncul dengan teks "Lampiran SPK berhasil disimpan"
```

### AC-09.11 — Tombol Kirim aktif setelah berhasil menyimpan lampiran SPK

```gherkin
Given Saya seorang Fieldman 2
  And saya sudah mengupload file di setiap kategori yang bersifat mandatory
When Saya klik tombol "Simpan"
Then Tombol "Kirim" yang awalnya disabled menjadi enabled (aktif)
```

### AC-09.12 — Redirect ke halaman Surat Perintah Kerja (SPK) yang berstatus Done setelah berhasil memproses SPK

```gherkin
Given Saya seorang Fieldman 2
  And semua Section sudah diisi dengan data berikut:
    - Section I - Detail SPK 1 (Complete): Data SPK dari Fieldman1
    - Section II - Detail SPK 2 (Complete): Tanggal Selesai, Unit Satuan, Density, Volume Loading/Unloading
    - Section III - Lampiran SPK (Complete): Semua file lampiran wajib sudah diupload
  And tombol "Kirim" sudah enabled (aktif)
When Saya mengklik tombol "Kirim"
Then Sistem kembali ke halaman "Surat Perintah Kerja (SPK)" yang berstatus Done dengan menampilkan SPK yang berhasil diproses di daftar SPK
```

### AC-09.13 — Melihat notifikasi success setelah submit SPK

```gherkin
Given Saya seorang Fieldman 2
  And semua Section sudah diisi dengan data berikut:
    - Section I - Detail SPK 1 (Complete): Data SPK dari Fieldman1
    - Section II - Detail SPK 2 (Complete): Tanggal Selesai, Unit Satuan, Density, Volume Loading/Unloading
    - Section III - Lampiran SPK (Complete): Semua file lampiran wajib sudah diupload
  And tombol "Kirim" sudah enabled (aktif)
When Saya mengklik tombol "Kirim"
Then Notifikasi success muncul dengan teks "SPK berhasil diproses" di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
```

### AC-09.14 — SPK berpindah ke halaman Surat Perintah Kerja (SPK) yang berstatus Done

```gherkin
Given Saya seorang Fieldman 2
  And semua Section sudah diisi dengan data berikut:
    - Section I - Detail SPK 1 (Complete): Data SPK dari Fieldman1
    - Section II - Detail SPK 2 (Complete): Tanggal Selesai, Unit Satuan, Density, Volume Loading/Unloading
    - Section III - Lampiran SPK (Complete): Semua file lampiran wajib sudah diupload
  And tombol "Kirim" sudah enabled (aktif)
When Saya mengklik tombol "Kirim"
Then SPK berpindah dari halaman "Surat Perintah Kerja (SPK)" berstatus Ready To Process ke halaman "Surat Perintah Kerja (SPK)" berstatus Done
```

### AC-09.15 — Nomor SPK ditambah prefix sesuai jenis order

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Fieldman 2
  And semua Section sudah diisi dengan data berikut:
    - Section I - Detail SPK 1 (Complete): Data SPK dari Fieldman1
    - Section II - Detail SPK 2 (Complete): Tanggal Selesai, Unit Satuan, Density, Volume Loading/Unloading
    - Section III - Lampiran SPK (Complete): Semua file lampiran wajib sudah diupload
  And tombol "Kirim" sudah enabled (aktif)
When Saya mengklik tombol "Kirim"
Then Nomor SPK ditampilkan di daftar SPK pada halaman "Surat Perintah Kerja (SPK)" yang berstatus Done dengan tambahan prefix:
  - "TM.INT.260110-0017" ("Jenis Order:Trucking & Material", "Jenis Kendaraan: Internal"), atau
  - "TM.EXT.260110-0017" ("Jenis Order:Trucking & Material", "Jenis Kendaraan: External"), atau
  - "TO.INT.260110-0017" ("Jenis Order:Trucking Only", "Jenis Kendaraan: Internal"), atau
  - "TO.EXT.260110-0017" ("Jenis Order:Trucking Only", "Jenis Kendaraan: External")
```

## US-14 — Melihat Riwayat Perubahan Data SPK (Super Admin)

### AC-14.01 — Mengakses halaman menu Edit History

```gherkin
Given Saya seorang Super Admin
  And saya sudah login sebagai SuperAdmin
When Saya membuka menu "Riwayat Perubahan Data"
Then Halaman menu "Riwayat Perubahan Data" terbuka yang menampilkan:
  - Filter Record ID
  - Filter Date Range
  - Tabel Edit History
  And tabel edit historyl berisi:
    - Record ID: Nomor SPK yang diubah
    - User: Pengguna yang melakukan perubahan
    - Field Changed: Kolom yang diubah
    - Old Value: Value awal dari kolom yang diubah
    - New Value: Value dari kolom setelah diubah
    - Timeline: Tanggal perubahan yang dilakukan user
```

### AC-14.02 — Filter tampilan daftar Edit History berdasarkan Record ID

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Edit History"
When Saya klik filter "Record ID"
  And saya memilih SPK "TM.INT.260110-0017" dari list isi dropdown dari filter "Record ID"
Then Sistem menampilkan hasil filter dengan daftar riwayat perubahan data dari SPK "TM.INT.260110-0017"
```

### AC-14.03 — Filter tampilan daftar Edit History berdasarkan Date Range

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Edit History"
When Saya klik filter "Date Range"
  And saya memilih tanggal "01/01/2026" dan "30/03/2026"
Then Sistem menampilkan hasil filter dengan daftar riwayat perubahan data dari tanggal 1 Januari 2026 sampai 30 Maret 2026
```

### AC-14.04 — Export tabel detail perubahan SPK ke dalam format file Excel

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal detail perubahan SPK
When Saya mengklik tombol "Export Excel"
Then Tabel detail perubahan SPK terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```
