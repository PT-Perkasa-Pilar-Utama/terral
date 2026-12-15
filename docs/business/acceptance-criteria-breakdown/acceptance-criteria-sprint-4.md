# Acceptance Criteria — Sprint 4

Source of truth for Sprint 4 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

## User Stories in Scope

- **US-11** Melihat Detail SPK — Fieldman 1, Fieldman 2, Super Admin
- **US-20** Master Data Lokasi — Super Admin
- **US-21** Master Data Uang Jalan — Super Admin
- **US-22** Master Data Pemasok — Super Admin
- **US-23** Master Data Kendaraan — Super Admin
- **US-24** Master Data Supir — Super Admin
- **US-25** Master Data Kategori — Super Admin
- **US-27** Enhancement : Login Akun Sebagai Kasir — Kasir
- **US-28** Melihat Riwayat Pencairan Voucher Uang Jalan — Kasir
- **US-29** Scan Voucher Uang Jalan — Kasir

---

## US-11 — Melihat Detail SPK (Fieldman 1, Fieldman 2, Super Admin)

### AC-11.01 — Melihat halaman Detail SPK yang berstatus Ongoing

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya klik "Detail SPK" di kolom Action dari salah satu SPK
Then Halaman "Detail SPK" ditampilkan dengan 3 accordion list dari setiap section
  And Section I - Detail SPK 1 terbuka dengan menampilkan informasi dari SPK yang sudah tersimpan bersifat read-only:
  - Nomor SPK
  - Tanggal Order
  - Jenis Order
  - Nama Pelanggan
  - Nama Material
  - Lokasi Asal
  - Lokasi Tujuan
  - Jenis Kendaraan
  - Nopol Kendaraan
  - Nama Sopir
  - Nomor Surat Jalan
  - Nomor DO
  - Uang Jalan Dimuka (jika ada Uang Jalan Dimuka)
  - Penambah Uang Jalan Dimuka (jika ada penambahan uang jalan)
  - Total Uang Jalan
```

### AC-11.02 — Melihat halaman Detail SPK yang berstatus Ready To Process

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ready To Process
When Saya klik "Detail SPK" di kolom Action dari salah satu SPK
Then Halaman "Detail SPK" ditampilkan dengan 3 accordion list dari setiap section
  And Section I - Detail SPK 1 terbuka dengan menampilkan informasi dari SPK yang sudah tersimpan bersifat read-only:
  - Nomor SPK
  - Tanggal Order
  - Jenis Order
  - Nama Pelanggan
  - Nama Material
  - Lokasi Asal
  - Lokasi Tujuan
  - Jenis Kendaraan
  - Nopol Kendaraan
  - Nama Sopir
  - Nomor Surat Jalan
  - Nomor DO
  - Uang Jalan Dimuka (jika ada Uang Jalan Dimuka)
  - Penambah Uang Jalan Dimuka (jika ada penambahan uang jalan)
  - Total Uang Jalan
```

### AC-11.03 — Melihat halaman Detail SPK yang berstatus Done

```gherkin
Given Saya seorang Fieldman 2/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ready To Process
When Saya klik "Detail SPK" di kolom Action dari salah satu SPK
Then Halaman "Detail SPK" ditampilkan dengan 3 accordion list dari setiap section
  And seluruh accordion list dari setiap section terbuka dengan menampilkan data SPK yang sudah tersimpan
```

### AC-11.04 — Melihat status voucher uang jalan di halaman detail SPK

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)"
When Saya klik "Detail SPK" di kolom Action
Then Tampil "Status" dari Voucher Uang Jalan di halaman detail SPK dalam bentuk tag/label dengan detail informasi:
  - Terbayar
  - Belum Terbayar
```

### AC-11.05 — Melihat status voucher uang jalan tambahan di halaman detail SPK

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)"
When Saya klik "Detail SPK" di kolom Action
Then Tampil "Status" dari Voucher Uang Jalan Tambahan di halaman detail SPK dalam bentuk tag/label dengan detail informasi:
  - Terbayar
  - Belum Terbayar
```

### AC-11.06 — Melihat informasi riwayat pencairan uang jalan

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di halaman "Detail SPK"
When Saya klik tombol "Riwayat Pencairan"
Then Halaman "Riwayat Pencairan" ditampilkan dengan informasi:
  - Total Voucher, informasi total voucher uang jalan yang dicetak dari satu SPK
  - Total Pencairan, informasi total voucher uang jalan yang dicairkan dari satu SPK
  - Total Uang Jalan, informasi total uang jalan yang dicairkan
  And riwayat pencairan ditampilkan dalam tabel:
    - Jenis Voucher: Voucher UJ / Voucher UJ Tambahan
    - No. Voucher: Nomor unik voucher
    - Tanggal Cetak: Kapan voucher dicetak
    - Tanggal Pencairan: Kapan voucher di-scan/dicairkan
    - Status: Terbayar / Belum Terbayar
    - Diterima Oleh: Nama sopir yang menerima uang
```

## US-20 — Master Data Lokasi (Super Admin)

### AC-20.01 — Mengakses menu Data Lokasi

```gherkin
Given Saya seorang Super Admin
  And saya sudah login sebagai Super Admin
When Saya klik menu "Data Lokasi"
Then Halaman "Data Lokasi" ditampilkan dengan isi:
  - tabel yang berisi daftar lokasi
  - tombol "Tambah Lokasi"
  And tabel yang berisi daftar lokasi terdiri atas kolom:
  - Kode Lokasi
  - Lokasi Asal dan Tujuan
```

### AC-20.02 — Melihat modal Tambah Lokasi Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
When Saya klik tombol "Tambah Lokasi"
Then Modal "Tambah Lokasi Baru" ditampilkan dengan form berisi:
  - field "Kode ID Lokasi"
  - field "Lokasi Asal dan Tujuan"
```

### AC-20.03 — Menambahkan lokasi baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
When Saya mengisi:
  - field "Kode ID Lokasi" dengan "ADMX-PL01"
  - field "Lokasi Asal dan Tujuan" dengan "PLANT ADHIMIX BEKASI TIMUR"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi baru berhasil ditambahkan"
```

### AC-20.04 — Data tersimpan dengan huruf kapital

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
When Saya mengisi:
  - field "Kode ID Lokasi" dengan "admx-PL01"
  - field "Lokasi Asal dan Tujuan" dengan "PLANT Adhimix Bekasi Timur"
  And saya klik tombol "Simpan"
Then Data "Kode ID Lokasi" dan "Lokasi Asal dan Tujuan" akan tersimpan dengan huruf kapital
```

### AC-20.05 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
When Saya klik tombol "Download Template"
Then File "Template Data Lokasi.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-20.06 — Melihat windows file explorer untuk upload file data lokasi baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
When Saya klik tombol "Import Data Lokasi"
Then Windows file explorer terbuka untuk saya dapat memilih file yang akan diupload
```

### AC-20.07 — Menambahkan data lokasi baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Lokasi Baru.xlsx" yang memiliki ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Lokasi baru berhasil ditambahkan" di halaman "Data Lokasi"
  And data lokasi yang terdapat pada file "Data Lokasi Baru.xlsx" tersimpan dan ditampilkan di tabel daftar lokasi
```

### AC-20.08 — Upload file data lokasi baru dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Lokasi Baru.docx" yang memiliki ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Lokasi"
```

### AC-20.09 — Upload file data lokasi baru dengan ukuran file lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Lokasi Baru.xlsx" yang memiliki ukuran file "10 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB" di halaman "Data Lokasi"
```

### AC-20.10 — Validasi jika data yang diupload duplikat dengan data yang tersimpan di database

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
  And file yang diupload memiliki 5 data yang diupload
When Saya pilih file "Data Lokasi Baru.xlsx" yang memiliki ukuran file "1 MB" untuk diupload
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-20.11 — Menambahkan lokasi baru dengan nama lokasi yang sudah pernah ditambahkan sebelumnya

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
  And terdapat lokasi "Plant Adhimix Bekasi Timur" dengan kode lokasi "ADMX-PL01" tersimpan di database
When Saya mengisi:
  - field "Kode ID Lokasi" dengan "ADMX-PL02"
  - field "Lokasi Asal dan Tujuan" dengan "PLANT ADHIMIX BEKASI TIMUR"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Lokasi sudah pernah ditambahkan"
```

### AC-20.12 — Menambahkan lokasi baru dengan Kode ID Lokasi yang sudah pernah ditambahkan sebelumnya

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
  And terdapat lokasi "Plant Adhimix Bekasi Timur" dengan kode lokasi "ADMX-PL01" tersimpan di database
When Saya mengisi:
  - field "Kode ID Lokasi" dengan "ADMX-PL01"
  - field "Lokasi Asal dan Tujuan" dengan "PLANT ADHIMIX BOGOR"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Lokasi sudah pernah ditambahkan"
```

### AC-20.13 — Melihat modal Edit Lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
  And saya sudah klik titik tiga (...) di kolom Action dari lokasi "Plant Adhimix Bekasi Timur"
When Saya klik tombol "Edit Lokasi"
Then Modal "Edit Lokasi" ditampilkan dengan isi setiap kolom sudah terisi dengan data dari lokasi "Plant Adhimix Bekasi Timur"
```

### AC-20.14 — Mengubah data lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Lokasi"
When Saya mengubah isi field "Lokasi Asal dan Tujuan" dari "Plant Adhimix Bekasi Timur" menjadi "Plant Adhimix Bekasi Barat"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi berhasil diperbaharui"
```

### AC-20.15 — Melihat modal konfirmasi penghapusan lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
  And saya sudah klik titik tiga (..) di kolom Action dari lokasi "Plant Adhimix Bekasi Barat"
When Saya klik tombol "Hapus Lokasi"
Then Modal konfirmasi penghapusan lokasi ditampilkan "Apa Anda yakin ingin menghapus lokasi ini?" dengan pilihan "Iya, Hapus" dan "Tidak"
```

### AC-20.16 — Menghapus lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan lokasi
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi berhasil dihapus"
```

### AC-20.17 — Membatalkan penghapusan lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan lokasi
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Lokasi" dengan tidak adanya perubahan pada daftar lokasi yang ditampilkan
```

### AC-20.18 — Export tabel data Lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
When Saya klik tombol "Export Data Lokasi"
Then Tabel daftar lokasi terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

### AC-20.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Lokasi Baru.xlsx" dengan isi kosong
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. File Import Kosong atau Tidak Valid"
```

## US-21 — Master Data Uang Jalan (Super Admin)

### AC-21.01 — Mengakses menu Daftar Uang Jalan

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And saya sudah login sebagai Super Admin
When Saya klik menu "Daftar Uang Jalan"
Then Halaman "Data Uang Jalan" ditampilkan dengan isi:
  - tabel daftar uang jalan
  - tombol "Tambah Uang Jalan"
  And tabel daftar uang jalan memiliki kolom:
  - Lokasi Asal
  - Lokasi Tujuan
  - Kategori Kendaraan
  - Uang Jalan
  - Action
```

### AC-21.02 — Melihat modal Tambah Uang Jalan

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Tambah Uang Jalan"
Then Modal "Tambah Uang Jalan" ditampilkan dengan form berisi:
  - Field Autocomplete "Lokasi Asal"
  - Field Autocomplete "Lokasi Tujuan"
  - dropdown "Kategori Kendaraan"
  - field "Uang Jalan"
```

### AC-21.03 — Menambahkan aturan uang jalan baru

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Uang Jalan"
When Saya mengisi:
  - dropdown "Lokasi Asal" dengan "Q Bukit Mutiara Indonesia"
  - dropdown "Lokasi Tujuan" dengan "Plant PBI Jatiasih"
  - dropdown "Kategori Kendaraan" dengan "DTT GEARBOX"
  - field "Uang Jalan" dengan "700000"
  And saya klik "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Uang Jalan berhasil ditambahkan"
```

### AC-21.04 — Data tersimpan dengan huruf kapital

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Uang Jalan"
When Saya mengisi:
  - dropdown "Lokasi Asal" dengan "Q Bukit Mutiara Indonesia"
  - dropdown "Lokasi Tujuan" dengan "Plant PBI Jatiasih"
  - dropdown "Kategori Kendaraan" dengan "DTT GEARBOX"
  - field "Uang Jalan" dengan "700000"
  And saya klik "Simpan"
Then Data yang diinputkan akan tersimpan dengan huruf kapital
```

### AC-21.05 — Menambahkan aturan uang jalan baru dengan memasukkan lokasi asal, lokasi tujuan dan kategori kendaraan yang sama persis dengan yang sudah ditambahkan

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Uang Jalan"
When Saya mengisi:
  - dropdown "Lokasi Asal" dengan "Q Bukit Mutiara Indonesia"
  - dropdown "Lokasi Tujuan" dengan "Plant PBI Jatiasih"
  - dropdown "Kategori Kendaraan" dengan "DT GEARBOX"
  - field "Uang Jalan" dengan "600000"
  And saya klik "Simpan"
Then Sistem menampilkan notifikasi gagal dengan teks "Aturan Uang Jalan sudah tersimpan"
```

### AC-21.06 — Download file template uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Download Template"
Then File "Template Uang Jalan.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-21.07 — Melihat windows explorer untuk dapat upload file uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Import File Uang Jalan"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-21.08 — Menambahkan aturan uang jalan baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Aturan Uang Jalan.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Aturan Uang Jalan baru berhasil ditambahkan""
  And daftar uang jalan yang terdapat pada file "Aturan Uang Jalan.xlsx" tersimpan dan ditampilkan di tabel daftar uang jalan
```

### AC-21.09 — Upload file aturan uang jalan baru dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Aturan Uang Jalan.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Daftar Uang Jalan"
```

### AC-21.10 — Upload file aturan uang jalan baru dengan ukuran file lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Aturan Uang Jalan.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-21.11 — Validasi duplikasi data dari file yang diupload dengan data yang tersimpan di database

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Uang Jalan.xlsx" yang memiliki ukuran file "1 MB" untuk diupload
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-21.12 — Melihat modal Edit Uang Jalan

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
  And saya sudah klik titik tiga (...) di kolom Action dari baris lokasi asal "Q Bukit Mutiara Indonesia", lokasi tujuan "Plant PBI Jatiasih" dan Kategori Kendaraan "DT Gearbox"
When Saya klik tombol "Edit Uang Jalan"
Then Modal "Edit Uang Jalan" ditampilkan dengan setiap kolom sudah terisi data uang jalan yang sudah diinputkan
```

### AC-21.13 — Mengubah aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Uang Jalan" sudah ditampilkan
When Saya mengubah isi field "Uang Jalan" dari "700000" menjadi "750000"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Uang Jalan berhasil diperbaharui"
```

### AC-21.14 — Melihat modal konfirmasi penghapusan uang jalan

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
  And saya sudah klik titik tiga (...) di kolom Action dari baris lokasi asal "Q Bukit Mutiara Indonesia", lokasi tujuan "Plant PBI Jatiasih" dan Kategori Kendaraan "DT Gearbox"
When Saya klik tombol "Hapus Uang Jalan"
Then Modal konfirmasi penghapusan uang jalan ditampilkan "Apa Anda yakin ingin menghapus aturan uang jalan ini?" dengan tombol pilihan "Iya, Hapus" dan "Batal"
```

### AC-21.15 — Menghapus aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan uang jalan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Aturan Uang Jalan berhasil dihapus"
```

### AC-21.16 — Membatalkan penghapusan aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan uang jalan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Daftar Uang Jalan" tanpa adanya perubahan di tabel daftar uang jalan
```

### AC-21.17 — Export tabel Uang Jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Export Uang Jalan"
Then Tabel daftar lokasi terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

### AC-21.18 — Gagal upload file template karena file kosong dan/atau tidak sesuai

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Aturan Uang Jalan.xlsx" dengan isi kosong
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. File Import Kosong atau Tidak Valid"
```

### AC-21.19 — Menginputkan lokasi asal dan lokasi tujuan dengan nama lokasi yang sama

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Uang Jalan"
When Saya mengisi:
  - dropdown "Lokasi Asal" dengan "Plant PBI Jatiasih"
  - dropdown "Lokasi Tujuan" dengan "Plant PBI Jatiasih"
  - dropdown "Kategori Kendaraan" dengan "DTT GEARBOX"
  - field "Uang Jalan" dengan "700000"
  And saya klik "Simpan"
Then Sistem menampilkan notifikasi gagal "Lokasi Asal dan Lokasi Tujuan harus berbeda"
  And field "Lokasi Asal" dan "Lokasi Tujuan" ter-highlight
```

## US-22 — Master Data Pemasok (Super Admin)

### AC-22.01 — Mengakses menu Data Pemasok

```gherkin
Given Saya seorang Super Admin
  And saya sudah login sebagai Super Admin
When Saya klik menu "Data Pemasok"
Then Halaman "Data Pemasok" ditampilkan dengan isi:
  - tabel yang berisi daftar kendaraan
  - tombol "Tambah Pemasok"
  And tabel daftar supplier berisi kolom:
  - Kode ID Pemasok
  - Nama Pemasok
  - Kategori Pemasok
  - Inisial Pemasok
```

### AC-22.02 — Melihat modal Tambah Pemasok Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Tambah Pemasok"
Then Modal "Tambah Pemasok Baru" ditampilkan dengan form berisi:
  - field "Nama Pemasok"
  - dropdown "Kategori Pemasok", berisi pilihan ("Perusahaan", "Perseorangan")
  - field "Inisial Pemasok"
```

### AC-22.03 — Menambahkan pemasok baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pemasok Baru"
When Saya mengisi:
  - field "Nama Pemasok"dengan "PT Tarabatuh Manunggal"
  - dropdown "Kategori Pemasok" dengan "Perusahaan"
  - field "Inisial Pemasok" dengan "TBM"
  And saya klik "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Pemasok baru berhasil ditambahkan"
```

### AC-22.04 — Data tersimpan dengan huruf kapital

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pemasok Baru"
When Saya mengisi:
  - field "Nama Pemasok"dengan "PT Tarabatuh Manunggal"
  - dropdown "Kategori Pemasok" dengan "Perusahaan"
  - field "Inisial Pemasok" dengan "TBM"
  And saya klik "Simpan"
Then Data yang diinputkan akan tersimpan dengan huruf kapital
```

### AC-22.05 — Melihat Kode ID Pemasok sudah auto-generated

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pemasok Baru"
When Saya mengisi:
  - field "Nama Pemasok"dengan "PT Tarabatuh Manunggal"
  - dropdown "Kategori Pemasok" dengan "Perusahaan"
  And saya klik tombol "Simpan"
Then Kode ID Pemasok dapat terlihat dengan format "SUPPXXXX"
```

### AC-22.06 — Menambahkan pemasok baru dengan nama pemasok yang sudah ditambahkan sebelumnya

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pemasok Baru"
When Saya mengisi:
  - field "Nama Pemasok"dengan "PT Tarabatuh Manunggal"
  - dropdown "Kategori Pemasok" dengan "Perorangan"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Nama Pemasok sudah tersimpan"
  And field "Nama Pemasok" ter-highlight
```

### AC-22.07 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Download Template"
Then File "Template Pemasok.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-22.08 — Melihat windows file explorer untuk upload file data pemasok baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Import Data Pemasok"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-22.09 — Menambahkan pemasok baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "File Data Pemasok.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Data Pemasok baru berhasil ditambahkan""
  And daftar pemasok yang terdapat pada file "File Data Pemasok.xlsx" tersimpan dan ditampilkan di tabel daftar pemasok
```

### AC-22.10 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Pemasok.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Pemasok"
```

### AC-22.11 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Pemasok.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-22.12 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Pelanggan"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Pelanggan.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-22.13 — Melihat modal Edit Pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
  And saya sudah klik titik tiga (...) di kolom Action dari pemasok "PT Tarabatuh Manunggal"
When Saya klik "Edit Pemasok"
Then Modal "Edit Pemasok" ditampilkan dengan setiap kolom sudah terisi dengan data dari pemasok "PT Tarabatuh Manunggal" saat input pemasok baru
```

### AC-22.14 — Mengubah data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Pemasok"
When Saya mengubah isi field "Nama Pemasok" dengan "PT Tarabatuhh Tunggal"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data pemasok berhasil diperbaharui"
```

### AC-22.15 — Melihat modal konfirmasi penghapusan data pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
  And saya sudah klik titik tiga (...) di kolom Action dari pemasok "PT Tarabatuh Manunggal"
When Saya klik "Hapus Pemasok"
Then Modal konfirmasi penghapusan data pemasok ditampilkan "Apa Anda yakin ingin menghapus data pemasok ini?" dengan tombol pilihan "Iya, Hapus" dan "Tidak"
```

### AC-22.16 — Menghapus data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pemasok
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data pemasok berhasil dihapus"
```

### AC-22.17 — Membatalkan penghapusan data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pemasok
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Pemasok" tanpa adanya perubahan di tabel daftar pemasok
```

### AC-22.18 — Export tabel daftar pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Export Data Pemasok"
Then Tabel daftar pemasok terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

### AC-22.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Pemasok baru.xlsx" dengan isi kosong
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. File Import Kosong atau Tidak Valid"
```

### AC-22.20 — Menambahkan pemasok baru dengan Insial Pemasok yang sama

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pemasok Baru"
  And inisial pemasok "TBM" sudah tersimpan untuk nama pemasok "PT Tarabatuh Manunggal"
When Saya mengisi:
  - field "Nama Pemasok" dengan "PT Tunggal Bulan Mandiri"
  - dropdown "Kategori Pemasok" dengan "Perusahaan"
  - field "Inisial Pemasok" dengan "TBM"
  And saya klik "Simpan"
Then Sistem menampilkan notifikasi gagal "Inisial Pemasok sudah tersimpan"
  And field "Inisial Pemasok" ter-highlight
```

## US-23 — Master Data Kendaraan (Super Admin)

### AC-23.01 — Mengakses menu Data Kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya sudah login sebagai Super Admin
When Saya klik menu "Data Kendaraan"
Then Halaman "Data Kendaraan" ditampilkan dengan isi:
  - tabel yang berisi daftar kendaraan
  - tombol "Tambah Kendaraan"
  And tabel yang berisi daftar lokasi terdiri atas kolom:
  - Nopol Kendaraan
  - P (CM)
  - L (CM)
  - T (CM)
  - Volume (M3)
  - Kategori Kendaraan
  - Jenis Kendaraan
  - Nama Pemasok Kendaraan
  - Actions
```

### AC-23.02 — Melihat modal Tambah Kendaraan Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
When Saya klik tombol "Tambah Kendaraan"
Then Modal "Tambah Kendaraan Baru" ditampilkan dengan form berisi:
  - field "Nopol Kendaraan"
  - field "P (CM)"
  - field "L (CM)"
  - field "T (CM)"
  - field "Volume (M3)"
  - dropdown "Kategori Kendaraan"
  - dropdown "Jenis Kendaraan", ("Internal", "External")
  - dropdown "Nama Pemasok Kendaraan"
```

### AC-23.03 — Melihat isi list dropdown Kategori Kendaraan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kendaraan Baru"
When Saya membuka dropdown "Kategori Kendaraan"
Then Dropdown "Kategori Kendaraan" ditampilkan dengan isi:
  - DTT BU
  - DTT CDD
  - DTT GENJO
  - DTT GEARBOX
  - DTT ENGKEL
```

### AC-23.04 — Menambah kendaraan baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kendaraan Baru"
When Saya mengisi:
  - field "Nopol Kendaraan" dengan "B 9898 AKK"
  - field "P (CM)" dengan "640"
  - field "L (CM)" dengan "235"
  - field "T (CM)" dengan "170"
  - field "Volume (M3)" dengan "25,56"
  - dropdown "Kategori Kendaraan" dengan "DTT BU"
  - dropdown "Jenis Kendaraan" dengan "External"
  - dropdown "Nama Pemasok Kendaraan" dengan "BPK Yudi Iskandar"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Kendaraan baru berhasil ditambahkan"
```

### AC-23.05 — Data tersimpan dengan huruf kapital

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kendaraan Baru"
When Saya mengisi:
  - field "Nopol Kendaraan" dengan "B 9898 AKK"
  - field "P (CM)" dengan "640"
  - field "L (CM)" dengan "235"
  - field "T (CM)" dengan "170"
  - field "Volume (M3)" dengan "25,56"
  - dropdown "Kategori Kendaraan" dengan "DTT BU"
  - dropdown "Jenis Kendaraan" dengan "External"
  - dropdown "Nama Pemasok Kendaraan" dengan "BPK Yudi Iskandar"
  And saya klik tombol "Simpan"
Then Data yang diinputkan akan tersimpan dengan huruf kapital
```

### AC-23.06 — Dropdown Nama Pemasok Kendaraan menjadi disable ketika jenis kendaraan yang dipilih adalah kendaraan internal

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kendaraan Baru"
When Saya pilih "Internal" dari dropdown "Jenis Kendaraan"
Then Dropdown "Nama Pemasok Kendaraan" menjadi disable (tidak bisa dipilih)
```

### AC-23.07 — Menambah kendaraan baru dengan Nopol Kendaraan yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kendaraan Baru"
  And kendaraan dengan nopol "B 9898 AKK" sudah pernah ditambahkan
When Saya mengisi:
  - field "Nopol Kendaraan" dengan "B 9898 AKK"
  - field "P (CM)" dengan "641"
  - field "L (CM)" dengan "236"
  - field "T (CM)" dengan "171"
  - field "Volume (M3)" dengan "25,56"
  - dropdown "Kategori Kendaraan" dengan "DTT BU"
  - dropdown "Jenis Kendaraan" dengan "External"
  - dropdown "Nama Pemasok Kendaraan" dengan "BPK Yudi Iskandar"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Nopol Kendaraan sudah tersimpan"
  And field "Nopol Kendaraan" ter-highlight
```

### AC-23.08 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
When Saya klik tombol "Download Template"
Then File "Template Kendaraan.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-23.09 — Melihat windows file explorer untuk upload file data kendaraan baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
When Saya klik tombol "Import Data Kendaraan"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-23.10 — Menambahkan kendaraan baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "File Data Kendaraan.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Data Kendaraan baru berhasil ditambahkan""
  And daftar kendaraan yang terdapat pada file "File Data Kendaraan.xlsx" tersimpan dan ditampilkan di tabel daftar kendaraan
```

### AC-23.11 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Kendaraan.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Kendaraan"
```

### AC-23.12 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Kendaraan.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-23.13 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Kendaraan"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Kendaraan.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-23.14 — Melihat modal Edit Data Kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
  And saya sudah klik titik tiga (...) di kolom Action dari kendaraan dengan plat nomor "B 9898 AKK"
When Saya klik tombol "Edit Kendaraan"
Then Modal "Edit Data Kendaraan" ditampilkan dengan setiap kolom dalam form sudah terisi dengan data yang diinputkan
```

### AC-23.15 — Mengubah data kendaraan yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Data Kendaraan"
When Saya mengubah pilihan dropdown "Kategori Kendaraan" dari "DTT BU" menjadi "DTT CDD"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data Kendaraan berhasil diperbaharui"
```

### AC-23.16 — Melihat modal penghapusan data kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
  And saya sudah klik titik tiga (...) di kolom Action
When Saya klik tombol "Hapus Kendaraan"
Then Modal konfirmasi penghapusan data kendaraan ditampilkan "Apa Anda yakin ingin menghapus kendaraan [plat nomor kendaraan]?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-23.17 — Menghapusa data kendaraan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kendaraan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Kendaraan berhasil dihapus"
```

### AC-23.18 — Membatalkan penghapusan data kendaraan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kendaraan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Kendaraan" tanpa adanya perubahan pada tabel daftar kendaraan
```

### AC-23.19 — Export tabel daftar kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
When Saya klik tombol "Export Data Kendaraan"
Then Tabel daftar kendaraan terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

### AC-23.20 — Gagal upload file template karena file kosong dan/atau tidak sesuai

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Kendaraan Baru.xlsx" dengan isi kosong
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. File Import Kosong atau Tidak Valid"
```

## US-24 — Master Data Supir (Super Admin)

### AC-24.01 — Mengakses menu Data Sopir

```gherkin
Given Saya seorang Super Admin
  And saya sudah login sebagai Super Admin
When Saya klik menu "Data Sopir"
Then Halaman menu "Data Supir" ditampilkan dengan isi:
  - tabel daftar supir
  - tombol "Tambah Supir"
  And tabel daftar supir memiliki kolom:
  - Kode ID Sopir
  - Nama Sopir
```

### AC-24.02 — Melihat modal Tambah Sopir Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
When Saya klik tombol "Tambah Sopir"
Then Modal "Tambah Sopir Baru" ditampilkan dengan form berisi :
  - field "Kode ID Sopir"
  - field "Nama Sopir"
```

### AC-24.03 — Menambahkan data sopir baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi:
  - field "Kode ID Sopir" dengan "9001"
  - field "Nama Sopir" dengan "Yusuf"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Sopir baru berhasil ditambahkan"
```

### AC-24.04 — Data tersimpan dengan huruf kapital

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi:
  - field "Kode ID Sopir" dengan "9001"
  - field "Nama Sopir" dengan "Yusuf"
  And saya klik tombol "Simpan"
Then Data yang diinputkan akan tersimpan dengan huruf kapital
```

### AC-24.05 — Menambahkan data sopir baru dengan nama sopir yang sama

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi field "Nama Sopir" dengan "Yusuf"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Data sopir sudah tersimpan"
```

### AC-24.06 — Menambahkan data sopir baru dengan Kode ID Sopir yang sama dan Nama Sopir yang berbeda

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi field "Kode ID Sopir" dengan "9001"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Data sopir sudah tersimpan"
```

### AC-24.07 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
When Saya klik tombol "Download Template"
Then File "Template Sopir.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-24.08 — Melihat windows file explorer untuk upload file data sopir baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
When Saya klik tombol "Import Data Sopir"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-24.09 — Menambahkan sopir baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "File Data Sopir.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Data Sopir baru berhasil ditambahkan"
  And daftar sopir  yang terdapat pada file "File Data Sopir.xlsx" tersimpan dan ditampilkan di tabel daftar sopir
```

### AC-24.10 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Sopir.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Sopir"
```

### AC-24.11 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Sopir.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-24.12 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Sopir"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Sopir.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-24.13 — Melihat modal Edit Data Sopir

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
  And saya sudah klik titik tiga (...) di kolom Action dari supir dengan nama "Yusuf"
When Saya klik tombol "Edit Sopir"
Then Modal "Edit Data Supir" ditampilkan dengan setiap field sudah terisi dengan data sopir yang diinputkan saat menambahkan data
```

### AC-24.14 — Mengubah data sopir

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Data Supir"
When Saya mengubah isi field "Nama Sopir" dari "Yusuf" menjadi "Yusril"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Data sopir berhasil diperbaharui"
```

### AC-24.15 — Melihat modal konfirmasi penghapusan data supir yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
  And saya sudah klik titik tiga (...) di kolom Action dari supir dengan nama "Yusuf"
When Saya klik tombol "Hapus Sopir"
Then Modal konfirmasi penghapusan data supir ditampilkan "Apa Anda yakin ingin menghapus data sopir ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-24.16 — Menghapus data sopir yang dipilih

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data supir
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Data sopir berhasil dihapus"
```

### AC-24.17 — Membatalkan penghapusan data sopir

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data supir
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Sopir" dengan tidak adanya perubahan dari daftar data sopir
```

### AC-24.18 — Export tabel daftar sopir

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
When Saya klik tombol "Export Data Sopir"
Then Tabel daftar sopir terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

### AC-24.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Sopir Baru.xlsx" dengan isi kosong
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. File Import Kosong atau Tidak Valid"
```

## US-25 — Master Data Kategori (Super Admin)

### AC-25.01 — Mengakses menu Manajemen Kategori

```gherkin
Given Saya seorang Super Admin
  And saya sudah login sebagai Super Admin
When Saya klik menu "Manajemen Kategori"
Then Halaman menu "Manajemen Kategori" ditampilkan dengan isi:
  - tabel daftar kategori
  - tombol "Tambah Kategori"
  And tabel daftar supir memiliki kolom:
  - Jenis Kategori
  - Nama Kategori
  - Action
  And di kolom Action memiliki tombol "Edit" dan "Hapus"
```

### AC-25.02 — Melihat modal Tambah Kategori Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Tambah Kategori"
Then Modal "Tambah Kategori Baru" ditampilkan dengan form berisi :
  - dropdown "Pilih Jenis Kategori"
  - field "Nama Kategori"
```

### AC-25.03 — Melihat daftar dropdown Pilih Kategori

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kategori Baru"
When Saya membuka dropdown "Pilih Jenis Kategori"
Then Dropdown "Pilih Jenis Kategori" berisi daftar kategori umum dari masing-masing master data:
  - Pemasok
  - Pelanggan
  - Barang dan Jasa
  - Kendaraan
  - Unit Jual dan Beli
```

### AC-25.04 — Menambahkan kategori baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kategori Baru"
When Saya mengisi:
  - dropdown "Pilih Jenis Kategori" dengan "Pelanggan"
  - field "Nama Kategori" dengan "Gabungan"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Kategori baru berhasil ditambahkan"
```

### AC-25.05 — Data tersimpan dengan huruf kapital

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kategori Baru"
When Saya mengisi:
  - dropdown "Pilih Jenis Kategori" dengan "Pelanggan"
  - field "Nama Kategori" dengan "Gabungan"
  And saya klik tombol "Simpan"
Then Data yang diinputkan akan tersimpan dengan huruf kapital
```

### AC-25.06 — Menambahkan nama kategori baru yang sama di jenis kategori

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kategori Baru"
When Saya mengisi:
  - dropdown "Pilih Jenis Kategori" dengan "Pelanggan"
  - field "Nama Kategori" dengan "Perusahaan"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Kategori sudah tersedia"
```

### AC-25.07 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Download Template"
Then File "Template Kategori.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-25.08 — Melihat windows file explorer untuk upload file kategori baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Import Kategori Baru"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-25.09 — Menambahkan kategori baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Kategori Baru.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Kategori baru berhasil ditambahkan"
  And daftar kategori yang terdapat pada file "Kategori Baru.xlsx" tersimpan dan ditampilkan di tabel daftar kategori
```

### AC-25.10 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Kategori.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Manajemen Kategori"
```

### AC-25.11 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data kategori.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-25.12 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Kategori Baru"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Kategori.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-25.13 — Melihat modal Edit Kategori

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Edit" di kolom "Kategori Pelanggan" untuk kategori "Gabungan"
Then Modal "Edit Kategori" ditampilkan dengan setiap field sudah terisi dengan kategori yang diinputkan saat menambahkan data
```

### AC-25.14 — Mengubah data kategori

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Kategori"
When Saya mengubah isi field "Nama Kategori" dari "Gabungan" menjadi "Perseroan"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Kategori berhasil diperbaharui"
```

### AC-25.15 — Melihat modal konfirmasi penghapusan kategori yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Edit" di kolom "Kategori Pelanggan" untuk kategori "Perseroan"
Then Modal konfirmasi penghapusan kategori ditampilkan "Apa Anda yakin ingin menghapus kategori ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-25.16 — Menghapus data kategori yang dipilih

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kategori
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Kategori berhasil dihapus"
```

### AC-25.17 — Membatalkan penghapusan kategori

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan kategori
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Manajemen Kategori" dengan tidak adanya perubahan dari daftar kategori
```

### AC-25.18 — Export tabel daftar kategori

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Export Kategori"
Then Tabel daftar kategori terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

### AC-25.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Kategori Baru.xlsx" dengan isi kosong
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. File Import Kosong atau Tidak Valid"
```

## US-27 — Enhancement : Login Akun Sebagai Kasir (Kasir)

### AC-27.01 — Login sukses sebagai Kasir

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Sistem mengarahkan masuk ke halaman "Pencairan Uang Jalan" yang berisi halaman scan voucher dan riwayat pencairan dalam satu halaman yang sama
```

### AC-27.02 — Login sukses sebagai Kasir dalam tampilan mobile

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Sistem mengarahkan masuk ke halaman "Pencairan Uang Jalan" yang berisi halaman scan voucher
  And riwayat pencairan berada di halaman terpisah
```

## US-28 — Melihat Riwayat Pencairan Voucher Uang Jalan (Kasir)

### AC-28.01 — Mengakses halaman Pencairan Uang Jalan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Halaman "Pencairan Uang Jalan" ditampilkan dengan terbagi ke dalam dua section informasi terpisah:
  - section scan voucher uang jalan
  - section riwayat pencairan
  And section riwayat pencairan berisi informasi:
  - Total Pencairan Voucher, informasi total voucher uang jalan yang sudah dicairkan
  - Total Uang Jalan, informasi total uang jalan yang dicairkan
  - Tabel yang berisi daftar riwayat pencairan
  - Tombol "Scan Voucher"
```

### AC-28.02 — Melihat section scan voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Section scan voucher uang jalan menampilkan:
  - area kamera yang sudah aktif dan terhubung dengan device yang digunakan
  - area informasi voucher uang jalan yang masih kosong ketika voucher belum di-scan
  - terdapat tombol "Bayar"
```

### AC-28.03 — Melihat format tabel riwayat pencairan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Riwayat pencairan ditampilkan dalam tabel:
    - Jenis Voucher: Voucher UJ / Voucher UJ Tambahan
    - No. Voucher: Nomor unik voucher
    - Tanggal Cetak: Kapan voucher dicetak
    - Tanggal Pencairan: Kapan voucher di-scan/dicairkan
    - Diterima Oleh: Nama sopir yang menerima uang
    - Dicairkan Oleh: Nama user yang melakukan scan voucher uang jalan
```

### AC-28.04 — Mengakses halaman Riwayat Pencairan sebagai Kasir dalam tampilan mobile

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman "Pencairan Uang Jalan"
When Saya klik tombol "Riwayat Pencairan"
Then Halaman "Riwayat Pencairan" ditampilkan dengan informasi yang sama seperti yang tersedia dalam tampilan web desktop
```

## US-29 — Scan Voucher Uang Jalan (Kasir)

### AC-29.01 — Mengakses Scan voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Halaman scan ditampilkan dengan langsung terhubung dengan kamera device yang saya gunakan
```

### AC-29.02 — Melakukan scan voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman untuk scanning voucher uang jalan
  And kamera device yang saya gunakan sudah berfungsi
When Saya scan voucher uang jalan
Then Sistem menampilkan Informasi Voucher yang berisi informasi voucher uang jalan sesuai dengan yang ditampilkan di voucher:
  - Nama Sopir
  - No. Kendaraan
  - Lokasi Tujuan
  - Tanggal Cetak
  - Total Uang Jalan
```

### AC-29.03 — Melihat notifikasi sukses ketika sistem berhasil membaca QR Code voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman untuk scanning voucher uang jalan
  And kamera device yang saya gunakan sudah berfungsi
When Saya scan voucher uang jalan
Then Sistem menampilkan notifikasi sukses "VOUCHER UANG JALAN BERHASIL DI SCAN"
```

### AC-29.04 — Menyetujui pencairan voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya sudah berhasil scan voucher uang jalan
  And sistem sudah menampilkan informasi voucher
When Saya klik tombol "Bayar"
Then Halaman "Informasi Voucher" diperbaharui menjadi kembali kosong
```

### AC-29.05 — Melihat notifikasi sukses melakukan pencairan uang jalan

```gherkin
Given Saya seorang Kasir
  And saya sudah berhasil scan voucher uang jalan
  And sistem sudah menampilkan informasi voucher
When Saya klik tombol "Bayar"
Then Sistem menampilkan notifikasi sukses "VOUCHER UANG JALAN BERHASIL DICAIRKAN"
```

### AC-29.06 — Voucher Uang Jalan yang berhasil dicairkan akan masuk ke riwayat pencairan untuk seluruh role

```gherkin
Given Saya seorang Kasir
  And saya sudah berhasil scan voucher uang jalan
  And sistem sudah menampilkan informasi voucher
When Saya klik tombol "Bayar"
Then Voucher Uang Jalan yang sudah berhasil di-scan tercatat di halaman "Riwayat Pencairan"
```

### AC-29.07 — Perubahan status di halaman Detail SPK dari voucher uang jalan yang sudah berhasil dicairkan

```gherkin
Given Saya seorang Kasir
  And saya sudah berhasil scan voucher uang jalan
  And sistem sudah menampilkan informasi voucher
When Saya klik tombol "Bayar"
Then Status voucher uang jalan yang berhasil dicairkan berubah dari "Belum Terbayar" menjadi "Terbayar" di halaman Detail SPK yang terhubung dengan voucher uang jalan tersebut
```

### AC-29.08 — Informasi voucher uang jalan diperbaharui setiap scan voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya sudah berhasil scan dan mencairkan voucher uang jalan
  And sistem masih menampilkan informasi voucher yang tadi dicairkan
When Saya scan voucher uang jalan valid yang berbeda
Then Sistem menampilkan informasi voucher uang jalan yang saya scan
```

### AC-29.09 — Melihat notifikasi gagal ketika melakukan scan kembali voucher Uang Jalan yang sudah pernah dicairkan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman untuk scanning voucher uang jalan
  And kamera device yang saya gunakan sudah berfungsi
When Saya scan voucher uang jalan yang sudah saya cairkan sebelumnya
Then Sistem menampilkan pop-up notifikasi gagal dengan keterangan teks "VOUCHER UANG JALAN SUDAH DICAIRKAN"
```

### AC-29.10 — Melihat informasi voucher uang jalan dari voucher yang sudah dicairkan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman untuk scanning voucher uang jalan
  And kamera device yang saya gunakan sudah berfungsi
When Saya scan voucher uang jalan yang sudah saya cairkan sebelumnya
Then Sistem mengarahkan ke halaman "Informasi Voucher" yang berisi informasi voucher uang jalan sesuai dengan yang ditampilkan di voucher:
  - Nama Sopir
  - No. Kendaraan
  - Lokasi Tujuan
  - Tanggal Cetak
  - Total Uang Jalan
  And terdapat tombol "Bayar" (disabled)
```

### AC-29.11 — Membatalkan pencairan voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya sudah berhasil scan voucher uang jalan
  And sistem sudah menampilkan informasi voucher
When Saya klik tombol "Kembali"
Then Halaman "Informasi Voucher" diperbaharui menjadi kembali kosong
```

### AC-29.12 — Gagal mencairkan voucher uang jalan yang sudah tidak berlaku karena voucher uang jalan sudah diperbaharui

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman untuk scanning voucher uang jalan
  And kamera device yang saya gunakan sudah berfungsi
When Saya scan voucher uang jalan yang sudah tidak berlaku
Then Sistem menampilkan pop-up notifikasi gagal dengan keterangan teks "VOUCHER UANG JALAN TIDAK DITEMUKAN"
```

### AC-29.13 — Scan sembarang QR Code di luar dari QR Code voucher uang jalan

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman untuk scanning voucher uang jalan
  And kamera device yang saya gunakan sudah berfungsi
When Saya scan QR Code di luar dari QR Code voucher uang jalan
Then Sistem menampilkan pop-up notifikasi gagal dengan keterangan teks "VOUCHER UANG JALAN TIDAK DITEMUKAN"
```

### AC-29.14 — Melakukan scan voucher uang jalan dengan alat atau sistem di luar dari milik BDS

```gherkin
Given Saya seorang Kasir
  And saya berada di luar sistem scan BDS
  And saya saya sudah membuka alat scan lain di luar dari sistem BDS
When Saya scan voucher uang jalan
Then Voucher uang jalan tidak dapat dibaca di luar dari sistem scan BDS
  And voucher uang jalan yang belum dicairkan tetap memiliki status "Belum Terbayar" di sistem
```

### AC-29.15 — Melihat konfirmasi perizinan kamera ketika pertama kali mengakses sistem

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Sistem device yang saya gunakan menampilkan konfirmasi perizinan kamera
```

### AC-29.16 — Memberikan akses izin kamera

```gherkin
Given Saya seorang Kasir
  And sistem sudah menampilkan konfirmasi perizinan kamera
When Saya klik tombol "Izinkan"
Then Kamera menjadi terhubung dan aktif siap untuk digunakan
```

### AC-29.17 — Melihat notifikasi ketika device yang digunakan tidak memiliki kamera

```gherkin
Given Saya seorang Kasir
  And saya berada di halaman Login
When Saya mengisi:
  - field "Username" dengan "KasirA"
  - field "Password" dengan "Kasir123!!"
  And saya klik tombol "Login"
Then Sistem menampilkan notifikasi "Kamera tidak terdeteksi"
```
