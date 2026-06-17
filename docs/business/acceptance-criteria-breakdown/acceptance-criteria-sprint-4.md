# Acceptance Criteria — Sprint 4

Source of truth for Sprint 4 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

## User Stories in Scope

- **US-18** Master Data Pelanggan — Super Admin
- **US-19** Master Data Barang dan Jasa — Super Admin
- **US-20** Master Data Lokasi — Super Admin
- **US-21** Master Data Uang Jalan — Super Admin
- **US-22** Master Data Pemasok — Super Admin
- **US-23** Master Data Kendaraan — Super Admin
- **US-24** Master Data Supir — Super Admin
- **US-25** Master Data Kategori — Super Admin

---

## US-18 — Master Data Pelanggan (Super Admin)

### AC-18.01 — Mengakses menu Data Pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya sudah login ke dalam sistem
When Saya klik menu "Data Pelanggan"
Then Halaman "Data Pelanggan" ditampilkan dengan isi:
  - tabel yang berisi daftar pelanggan
  - tombol "Tambah Pelanggan"
  And tabel berisi daftar pelanggan terdiri atas kolom:
  - Kode ID Pelanggan
  - Nama Pelanggan
  - Kategori Pelanggan
  - Inisial Pelanggan
  - Action, berisi tombol action ("Edit User", "Hapus User")
```

### AC-18.02 — Melihat modal Tambah Pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
When Saya klik tombol "Tambah Pelanggan"
Then Modal "Tambah Pelanggan Baru" ditampilkan berisi form input pelanggan baru dengan :
  - field "Nama Pelanggan"
  - dropdown "Kategori Pelanggan", dengan pilihan ("Perusahaan", "Perseorangan")
  - field "Inisial Pelanggan"
```

### AC-18.03 — Menambahkan data pelanggan baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PBI Jaya"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  - field "Inisial Pelanggan" dengan "PBJ"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Pelanggan baru berhasil ditambahkan"
```

### AC-18.04 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
When Saya klik tombol "Download Template"
Then File "Template Data Pelanggan.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-18.05 — Melihat windows file explorer terbuka untuk upload file data pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
When Saya klik tombol "Import Data Pelanggan"
Then Windows file explorer terbuka untuk saya dapat memilih file yang akan diupload
```

### AC-18.06 — Menambahkan data pelanggan baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Pelanggan"
When Saya pilih file "Data Pelanggan.xlsx" dengan ukuran file "1 MB"
Then Sistem menampilkan notifikasi "Pelanggan baru berhasil ditambahkan"
  And data pelanggan yang terdapat pada file "Data Pelanggan.xlsx" tersimpan dan ditampilkan di tabel daftar pelanggan
```

### AC-18.07 — Upload file data pelanggan dengan format file selain excel

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Pelanggan"
When Saya pilih file "Data Pelanggan.pdf" dengan ukuran file "1 MB"
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel"
```

### AC-18.08 — Upload file data pelanggan dengan ukuran file lebih besar daru

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Pelanggan"
When Saya pilih file "Data Pelanggan.xlsx" dengan ukuran file "6 MB"
Then Sistem menampilkan notifikasi gagal "File Maksimal memiliki ukuran 5 MB"
```

### AC-18.09 — Melihat kolom Kode ID Pelanggan terisi secara otomatis ketika berhasil menambahkan pelanggan baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PBI Jaya"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  And saya klik tombol "Simpan"
Then Kolom "Kode ID Pelanggan" di tabel terisi dengan sistem auto-generated, memiliki format "CUSTXXXX"
  And format "CUSTXXXX" bersifat auto-increment
```

### AC-18.10 — Menambahkan data pelanggan baru dengan nama pelanggan yang pernah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
  And pelanggan "PBI Jaya" sudah pernah ditambahkan ke dalam sistem
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PBI Jaya"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal dengan teks "Pelanggan sudah pernah ditambahkan"
  And field "Nama Pelanggan" ter-highlight
```

### AC-18.11 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Pelanggan"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Pelanggan.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-18.12 — Melihat modal Edit Pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu pelanggan
When Saya klik tombol "Edit Pelanggan"
Then Modal "Edit Pelanggan" ditampilkan dengan setiap kolom sudah terisi data pelanggan yang sudah diinputkan
```

### AC-18.13 — Mengubah data pelanggan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Pelanggan"
When Saya mengubah isi field "Nama Pelanggan" dari "PBI Jaya" menjadi "PBI Djaya"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data Pelanggan berhasil diperbaharui"
```

### AC-18.14 — Melihat modal konfirmasi penghapusan data pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu pelanggan
When Saya klik tombol "Hapus Pelanggan"
Then Modal konfirmasi penghapusan pelanggan ditampilkan "Apa Anda yakin ingin menghapus data pelanggan ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-18.15 — Menghapus data pelanggan dari sistem

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pelanggan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Pelanggan berhasil dihapus"
```

### AC-18.16 — Membatalkan penghapusan data pelanggan dari sistem

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pelanggan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Pelanggan" tanpa ada perubahan pada tabel daftar pelanggan
```

### AC-18.17 — Export tabel data Pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
When Saya klik tombol "Export Data Pelanggan"
Then Tabel daftar pelanggan terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

## US-19 — Master Data Barang dan Jasa (Super Admin)

### AC-19.01 — Mengakses halaman menu Data Barang dan Jasa

```gherkin
Given Saya seorang Super Admin
  And saya sudah login ke dalam sistem
When Saya klik menu "Data Barang dan Jasa"
Then Halaman "Data Barang dan Jasa" ditampilkan dengan isi:
  - tabel yang berisi daftar barang dan jasa
  - tombol "Tambah Barang dan Jasa"
  And tabel daftar material terdiri atas kolom:
  - Kode ID Barang
  - Nama Barang dan Jasa
  - Kategori Barang Jasa
```

### AC-19.02 — Melihat modal Tambah Barang Jasa Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
When Saya klik tombol "Tambah Barang dan Jasa"
Then Modal "Tambah Material Baru" ditampilkan berisi form input material baru dengan :
  - field "Kode ID Barang"
  - field "Nama Barang dan Jasa"
  - dropdown "Kategori Barang Jasa"
```

### AC-19.03 — Melihat list dari dropdown Kategori Barang Jasa

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Barang Jasa Baru"
When Saya membuka dropdown "Kategori Barang Jasa"
Then Dropdown "Kategori Barang Jasa" berisi list kategori:
  - Material Batu
  - Material Pasir
  - Material Campuran
  - Jasa Angkut (Trucking Only)
```

### AC-19.04 — Menambahkan barang dan jasa baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Barang Jasa Baru"
When Saya mengisi:
  - field "Kode ID Barang" dengan "BMI-001"
  - field "Nama Barang dan Jasa" dengan "Abu Batu 0-5 MM EX BMI"
  - dropdown "Kategori Barang Jasa" dengan "Material Batu"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Barang dan Jasa baru berhasil ditambahkan"
```

### AC-19.05 — Menambahkan barang dan jasa baru dengan Kode ID Barang yang sudah ditambahkan sebelumnya

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Barang Jasa Baru"
When Saya mengisi:
  - field "Kode ID Barang" dengan "BMI-001"
  - field "Nama Barang dan Jasa" dengan "Batu 0-5 MM EX BMI"
  - dropdown "Kategori Barang Jasa" dengan "Material Batu"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Kode ID Barang sudah tersimpan"
```

### AC-19.06 — Kode ID Barang bersifat case insensitive

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Barang Jasa Baru"
When Saya mengisi:
  - field "Kode ID Barang" dengan "Bmi-001"
  - field "Nama Barang dan Jasa" dengan "Abu Batu 0-5 MM EX BMI"
  - dropdown "Kategori Barang Jasa" dengan "Material Batu"
  And saya klik tombol "Simpan"
Then Kode ID Barang yang diinputkan bersifat case insensitive, sehingga kode ID barang "Bmi-001" akan sama dengan "BMI-001"
```

### AC-19.07 — Kode ID Barang secara otomatis tersimpan dengan huruf kapital

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Barang Jasa Baru"
When Saya mengisi:
  - field "Kode ID Barang" dengan "Bmi"
  - field "Nama Barang dan Jasa" dengan "Abu Batu 0-5 MM EX BMI"
  - dropdown "Kategori Barang Jasa" dengan "Material Batu"
  And saya klik tombol "Simpan"
Then Kode ID Barang dari "Abu Batu 0-5 MM EX BMI" akan tersimpan sebagai "BMI"
```

### AC-19.08 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
When Saya klik tombol "Download Template"
Then File "Template Barang dan Jasa.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-19.09 — Melihat windows file explorer terbuka untuk upload file data barang dan jasa

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
When Saya klik tombol "Import Barang dan Jasa"
Then Windows file explorer terbuka untuk saya dapat memilih file yang akan diupload
```

### AC-19.10 — Menambahkan data barang dan jasa baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Barang dan Jasa"
When Saya pilih file "Barang dan Jasa.xlsx" dengan ukuran file "1 MB"
Then Sistem menampilkan notifikasi "Barang dan Jasa baru berhasil ditambahkan"
  And data pelanggan yang terdapat pada file "Barang dan Jasa.xlsx" tersimpan dan ditampilkan di tabel daftar barang dan jasa
```

### AC-19.11 — Upload file data barang dan jasa dengan format file selain excel

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Barang dan Jasa"
When Saya pilih file "Barang dan Jasa.pdf" dengan ukuran file "1 MB"
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel"
```

### AC-19.12 — Upload file data barang dan jasa dengan ukuran file lebih besar dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Barang dan Jasa"
When Saya pilih file "Barang dan Jasa.xlsx" dengan ukuran file "6 MB"
Then Sistem menampilkan notifikasi gagal "File Maksimal memiliki ukuran 5 MB"
```

### AC-19.13 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Barang dan Jasa"
When Saya pilih file "Barang dan Jasa.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-19.14 — Melihat modal Edit Barang Jasa

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu user
When Saya klik tombol "Edit Barang Jasa"
Then Modal "Edit Barang Jasa" ditampilkan dengan setiap kolom berisi data material yang sudah diinputkan
```

### AC-19.15 — Mengubah data barang dan jasa yang sudah tersimpan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Barang Jasa"
When Saya mengubah isi field "Nama Barang dan Jasa" menjadi "Batu Abu 0-5 MM EX BMI"
  And saya klik "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Barang dan Jasa berhasil diperbaharui"
```

### AC-19.16 — Melihat modal konfirmasi penghapusan data

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu user
When Saya klik tombol "Hapus Barang Jasa"
Then Modal konfirmasi penghapusan data material ditampilkan berisi teks "Apa Anda yakin ingin menghapus ini?" dengan pilihan "Iya, Hapus" dan "Batal"
```

### AC-19.17 — Menghapus data barang dan jasa

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Barang dan Jasa berhasil dihapus"
```

### AC-19.18 — Batal menghapus data barang dan jasa

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data barang dan jasa
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Barang dan Jasa" tanpa adanya perubahan dari daftar barang dan jasa
```

### AC-19.19 — Export tabel data Barang dan Jasa

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
When Saya klik tombol "Export Data Barang dan Jasa"
Then Tabel daftar barang dan jasa terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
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

### AC-20.04 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
When Saya klik tombol "Download Template"
Then File "Template Data Lokasi.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-20.05 — Melihat windows file explorer untuk upload file data lokasi baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
When Saya klik tombol "Import Data Lokasi"
Then Windows file explorer terbuka untuk saya dapat memilih file yang akan diupload
```

### AC-20.06 — Menambahkan data lokasi baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Lokasi Baru.xlsx" yang memiliki ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Lokasi baru berhasil ditambahkan" di halaman "Data Lokasi"
  And data lokasi yang terdapat pada file "Data Lokasi Baru.xlsx" tersimpan dan ditampilkan di tabel daftar lokasi
```

### AC-20.07 — Upload file data lokasi baru dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Lokasi Baru.docx" yang memiliki ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Lokasi"
```

### AC-20.08 — Upload file data lokasi baru dengan ukuran file lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Lokasi Baru.xlsx" yang memiliki ukuran file "10 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB" di halaman "Data Lokasi"
```

### AC-20.09 — Validasi jika data yang diupload duplikat dengan data yang tersimpan di database

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
  And file yang diupload memiliki 5 data yang diupload
When Saya pilih file "Data Lokasi Baru.xlsx" yang memiliki ukuran file "1 MB" untuk diupload
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-20.10 — Menambahkan lokasi baru dengan nama lokasi yang sudah pernah ditambahkan sebelumnya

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

### AC-20.11 — Menambahkan lokasi baru dengan Kode ID Lokasi yang sudah pernah ditambahkan sebelumnya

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

### AC-20.12 — Melihat modal Edit Lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
  And saya sudah klik titik tiga (...) di kolom Action dari lokasi "Plant Adhimix Bekasi Timur"
When Saya klik tombol "Edit Lokasi"
Then Modal "Edit Lokasi" ditampilkan dengan isi setiap kolom sudah terisi dengan data dari lokasi "Plant Adhimix Bekasi Timur"
```

### AC-20.13 — Mengubah data lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Lokasi"
When Saya mengubah isi field "Lokasi Asal dan Tujuan" dari "Plant Adhimix Bekasi Timur" menjadi "Plant Adhimix Bekasi Barat"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi berhasil diperbaharui"
```

### AC-20.14 — Melihat modal konfirmasi penghapusan lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
  And saya sudah klik titik tiga (..) di kolom Action dari lokasi "Plant Adhimix Bekasi Barat"
When Saya klik tombol "Hapus Lokasi"
Then Modal konfirmasi penghapusan lokasi ditampilkan "Apa Anda yakin ingin menghapus lokasi ini?" dengan pilihan "Iya, Hapus" dan "Tidak"
```

### AC-20.15 — Menghapus lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan lokasi
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi berhasil dihapus"
```

### AC-20.16 — Membatalkan penghapusan lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan lokasi
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Lokasi" dengan tidak adanya perubahan pada daftar lokasi yang ditampilkan
```

### AC-20.17 — Export tabel data Lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
When Saya klik tombol "Export Data Lokasi"
Then Tabel daftar lokasi terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```

## US-21 — Master Data Uang Jalan (Super Admin)

### AC-21.01 — Mengakses menu Daftar Uang Jalan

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

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Tambah Uang Jalan"
Then Modal "Tambah Uang Jalan" ditampilkan dengan form berisi:
  - dropdown "Lokasi Asal"
  - dropdown "Lokasi Tujuan"
  - dropdown "Kategori Kendaraan"
  - field "Uang Jalan"
```

### AC-21.03 — Menambahkan aturan uang jalan baru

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

### AC-21.04 — Menambahkan aturan uang jalan baru dengan memasukkan lokasi asal, lokasi tujuan dan kategori kendaraan yang sama persis dengan yang sudah ditambahkan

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

### AC-21.05 — Download file template uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Download Template"
Then File "Template Uang Jalan.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-21.06 — Melihat windows explorer untuk dapat upload file uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Import File Uang Jalan"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-21.07 — Menambahkan aturan uang jalan baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Aturan Uang Jalan.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Aturan Uang Jalan baru berhasil ditambahkan""
  And daftar uang jalan yang terdapat pada file "Aturan Uang Jalan.xlsx" tersimpan dan ditampilkan di tabel daftar uang jalan
```

### AC-21.08 — Upload file aturan uang jalan baru dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Aturan Uang Jalan.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Daftar Uang Jalan"
```

### AC-21.09 — Upload file aturan uang jalan baru dengan ukuran file lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Aturan Uang Jalan.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-21.10 — Validasi duplikasi data dari file yang diupload dengan data yang tersimpan di database

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Uang Jalan.xlsx" yang memiliki ukuran file "1 MB" untuk diupload
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-21.11 — Melihat modal Edit Uang Jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
  And saya sudah klik titik tiga (...) di kolom Action dari baris lokasi asal "Q Bukit Mutiara Indonesia", lokasi tujuan "Plant PBI Jatiasih" dan Kategori Kendaraan "DT Gearbox"
When Saya klik tombol "Edit Uang Jalan"
Then Modal "Edit Uang Jalan" ditampilkan dengan setiap kolom sudah terisi data uang jalan yang sudah diinputkan
```

### AC-21.12 — Mengubah aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Uang Jalan" sudah ditampilkan
When Saya mengubah isi field "Uang Jalan" dari "700000" menjadi "750000"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Uang Jalan berhasil diperbaharui"
```

### AC-21.13 — Melihat modal konfirmasi penghapusan uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
  And saya sudah klik titik tiga (...) di kolom Action dari baris lokasi asal "Q Bukit Mutiara Indonesia", lokasi tujuan "Plant PBI Jatiasih" dan Kategori Kendaraan "DT Gearbox"
When Saya klik tombol "Hapus Uang Jalan"
Then Modal konfirmasi penghapusan uang jalan ditampilkan "Apa Anda yakin ingin menghapus aturan uang jalan ini?" dengan tombol pilihan "Iya, Hapus" dan "Batal"
```

### AC-21.14 — Menghapus aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan uang jalan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Aturan Uang Jalan berhasil dihapus"
```

### AC-21.15 — Membatalkan penghapusan aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan uang jalan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Daftar Uang Jalan" tanpa adanya perubahan di tabel daftar uang jalan
```

### AC-21.16 — Export tabel Uang Jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
When Saya klik tombol "Export Uang Jalan"
Then Tabel daftar lokasi terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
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

### AC-22.04 — Melihat Kode ID Pemasok sudah auto-generated

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pemasok Baru"
When Saya mengisi:
  - field "Nama Pemasok"dengan "PT Tarabatuh Manunggal"
  - dropdown "Kategori Pemasok" dengan "Perusahaan"
  And saya klik tombol "Simpan"
Then Kode ID Pemasok dapat terlihat dengan format "SUPPXXXX"
```

### AC-22.05 — Menambahkan pemasok baru dengan nama pemasok yang sudah ditambahkan sebelumnya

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

### AC-22.06 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Download Template"
Then File "Template Pemasok.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-22.07 — Melihat windows file explorer untuk upload file data pemasok baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Import Data Pemasok"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-22.08 — Menambahkan pemasok baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "File Data Pemasok.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Data Pemasok baru berhasil ditambahkan""
  And daftar pemasok yang terdapat pada file "File Data Pemasok.xlsx" tersimpan dan ditampilkan di tabel daftar pemasok
```

### AC-22.09 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Pemasok.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Pemasok"
```

### AC-22.10 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Pemasok.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-22.11 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Pelanggan"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Pelanggan.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-22.12 — Melihat modal Edit Pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
  And saya sudah klik titik tiga (...) di kolom Action dari pemasok "PT Tarabatuh Manunggal"
When Saya klik "Edit Pemasok"
Then Modal "Edit Pemasok" ditampilkan dengan setiap kolom sudah terisi dengan data dari pemasok "PT Tarabatuh Manunggal" saat input pemasok baru
```

### AC-22.13 — Mengubah data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Pemasok"
When Saya mengubah isi field "Nama Pemasok" dengan "PT Tarabatuhh Tunggal"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data pemasok berhasil diperbaharui"
```

### AC-22.14 — Melihat modal konfirmasi penghapusan data pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
  And saya sudah klik titik tiga (...) di kolom Action dari pemasok "PT Tarabatuh Manunggal"
When Saya klik "Hapus Pemasok"
Then Modal konfirmasi penghapusan data pemasok ditampilkan "Apa Anda yakin ingin menghapus data pemasok ini?" dengan tombol pilihan "Iya, Hapus" dan "Tidak"
```

### AC-22.15 — Menghapus data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pemasok
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data pemasok berhasil dihapus"
```

### AC-22.16 — Membatalkan penghapusan data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pemasok
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Pemasok" tanpa adanya perubahan di tabel daftar pemasok
```

### AC-22.17 — Export tabel daftar pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Export Data Pemasok"
Then Tabel daftar pemasok terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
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

### AC-23.05 — Dropdown Nama Pemasok Kendaraan menjadi disable ketika jenis kendaraan yang dipilih adalah kendaraan internal

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Kendaraan Baru"
When Saya pilih "Internal" dari dropdown "Jenis Kendaraan"
Then Dropdown "Nama Pemasok Kendaraan" menjadi disable (tidak bisa dipilih)
```

### AC-23.06 — Menambah kendaraan baru dengan Nopol Kendaraan yang sudah ditambahkan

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

### AC-23.07 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
When Saya klik tombol "Download Template"
Then File "Template Kendaraan.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-23.08 — Melihat windows file explorer untuk upload file data kendaraan baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
When Saya klik tombol "Import Data Kendaraan"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-23.09 — Menambahkan kendaraan baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "File Data Kendaraan.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Data Kendaraan baru berhasil ditambahkan""
  And daftar kendaraan yang terdapat pada file "File Data Kendaraan.xlsx" tersimpan dan ditampilkan di tabel daftar kendaraan
```

### AC-23.10 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Kendaraan.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Kendaraan"
```

### AC-23.11 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Kendaraan.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-23.12 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Kendaraan"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Kendaraan.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-23.13 — Melihat modal Edit Data Kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
  And saya sudah klik titik tiga (...) di kolom Action dari kendaraan dengan plat nomor "B 9898 AKK"
When Saya klik tombol "Edit Kendaraan"
Then Modal "Edit Data Kendaraan" ditampilkan dengan setiap kolom dalam form sudah terisi dengan data yang diinputkan
```

### AC-23.14 — Mengubah data kendaraan yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Data Kendaraan"
When Saya mengubah pilihan dropdown "Kategori Kendaraan" dari "DTT BU" menjadi "DTT CDD"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data Kendaraan berhasil diperbaharui"
```

### AC-23.15 — Melihat modal penghapusan data kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
  And saya sudah klik titik tiga (...) di kolom Action
When Saya klik tombol "Hapus Kendaraan"
Then Modal konfirmasi penghapusan data kendaraan ditampilkan "Apa Anda yakin ingin menghapus kendaraan [plat nomor kendaraan]?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-23.16 — Menghapusa data kendaraan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kendaraan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Kendaraan berhasil dihapus"
```

### AC-23.17 — Membatalkan penghapusan data kendaraan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kendaraan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Kendaraan" tanpa adanya perubahan pada tabel daftar kendaraan
```

### AC-23.18 — Export tabel daftar kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
When Saya klik tombol "Export Data Kendaraan"
Then Tabel daftar kendaraan terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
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

### AC-24.04 — Menambahkan data sopir baru dengan nama sopir yang sama

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi field "Nama Sopir" dengan "Yusuf"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Data sopir sudah tersimpan"
```

### AC-24.05 — Menambahkan data sopir baru dengan Kode ID Sopir yang sama dan Nama Sopir yang berbeda

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi field "Kode ID Sopir" dengan "9001"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Data sopir sudah tersimpan"
```

### AC-24.06 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
When Saya klik tombol "Download Template"
Then File "Template Sopir.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-24.07 — Melihat windows file explorer untuk upload file data sopir baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
When Saya klik tombol "Import Data Sopir"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-24.08 — Menambahkan sopir baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "File Data Sopir.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Data Sopir baru berhasil ditambahkan"
  And daftar sopir  yang terdapat pada file "File Data Sopir.xlsx" tersimpan dan ditampilkan di tabel daftar sopir
```

### AC-24.09 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Sopir.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Data Sopir"
```

### AC-24.10 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Sopir.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-24.11 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Data Sopir"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Sopir.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-24.12 — Melihat modal Edit Data Sopir

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
  And saya sudah klik titik tiga (...) di kolom Action dari supir dengan nama "Yusuf"
When Saya klik tombol "Edit Sopir"
Then Modal "Edit Data Supir" ditampilkan dengan setiap field sudah terisi dengan data sopir yang diinputkan saat menambahkan data
```

### AC-24.13 — Mengubah data sopir

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Data Supir"
When Saya mengubah isi field "Nama Sopir" dari "Yusuf" menjadi "Yusril"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Data sopir berhasil diperbaharui"
```

### AC-24.14 — Melihat modal konfirmasi penghapusan data supir yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
  And saya sudah klik titik tiga (...) di kolom Action dari supir dengan nama "Yusuf"
When Saya klik tombol "Hapus Sopir"
Then Modal konfirmasi penghapusan data supir ditampilkan "Apa Anda yakin ingin menghapus data sopir ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-24.15 — Menghapus data sopir yang dipilih

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data supir
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Data sopir berhasil dihapus"
```

### AC-24.16 — Membatalkan penghapusan data sopir

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data supir
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Sopir" dengan tidak adanya perubahan dari daftar data sopir
```

### AC-24.17 — Export tabel daftar sopir

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
When Saya klik tombol "Export Data Sopir"
Then Tabel daftar sopir terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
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
  - Kategori Pemasok
  - Kategori Pelanggan
  - Kategori Barang dan Jasa
  - Kategori Kendaraan
  - Kategori Unit Jual dan Beli
  And di tiap kolom kategori terdapat tombol "Edit" dan "Hapus"
```

### AC-25.02 — Melihat modal Tambah Kategori Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Tambah Kategori"
Then Modal "Tambah Kategori Baru" ditampilkan dengan form berisi :
  - dropdown "Pilih Kategori"
  - field "Nama Kategori"
```

### AC-25.03 — Melihat daftar dropdown Pilih Kategori

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya membuka dropdown "Pilih Kategori"
Then Dropdown "Pilih Kategori" berisi daftar kategori umum dari masing-masing master data:
  - Kategori Pemasok
  - Kategori Pelanggan
  - Kategori Barang dan Jasa
  - Kategori Kendaraan
  - Kategori Unit Jual dan Beli
```

### AC-25.04 — Menambahkan kategori baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi:
  - dropdown "Pilih Kategori" dengan "Kategori Pelanggan"
  - field "Nama Kategori" dengan "Gabungan"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Kategori baru berhasil ditambahkan"
```

### AC-25.05 — Menambahkan nama kategori baru yang sama di kategori umum

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
  And sudah ada nama kategori "Perusahaan" di kategori pelanggan
When Saya mengisi:
  - dropdown "Pilih Kategori" dengan "Kategori Pelanggan"
  - field "Nama Kategori" dengan "Perusahaan"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Kategori sudah tersedia"
```

### AC-25.06 — Download file template

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Download Template"
Then File "Template Kategori.xlsx" secara otomatis terdownload ke device yang sedang saya gunakan
```

### AC-25.07 — Melihat windows file explorer untuk upload file kategori baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Import Kategori Baru"
Then Windows file explorer terbuka untuk saya dapat memilih file untuk diupload
```

### AC-25.08 — Menambahkan kategori baru dengan import file

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Kategori Baru.xlsx" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi sukses "Kategori baru berhasil ditambahkan"
  And daftar kategori yang terdapat pada file "Kategori Baru.xlsx" tersimpan dan ditampilkan di tabel daftar kategori
```

### AC-25.09 — Upload file dengan format file selain Excel

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data Kategori.pdf" dengan ukuran file "1 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File harus memiliki format Excel" di halaman "Manajemen Kategori"
```

### AC-25.10 — Upload file dengan ukuran lebih dari 5 MB

```gherkin
Given Saya seorang Super Admin
  And windows file explorer sudah ditampilkan
When Saya pilih file "Data kategori.xlsx" dengan ukuran file "6 MB" untuk diupload
Then Sistem menampilkan notifikasi gagal "File maksimal memiliki ukuran 5 MB"
```

### AC-25.11 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database

```gherkin
Given Saya seorang Super Admin
  And saya sudah klik tombol "Import Kategori Baru"
  And terdapat 10 data yang bersifat duplikat
When Saya pilih file "Data Kategori.xlsx" dengan ukuran file "1 MB"
Then File gagal di-upload
  And sistem menampilkan notifikasi gagal "File gagal tersimpan. Terdapat [jumlah data] data duplikat. Data duplikat di [baris dan kolom]."
```

### AC-25.12 — Melihat modal Edit Kategori

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Edit" di kolom "Kategori Pelanggan" untuk kategori "Gabungan"
Then Modal "Edit Kategori" ditampilkan dengan setiap field sudah terisi dengan kategori yang diinputkan saat menambahkan data
```

### AC-25.13 — Mengubah data kategori

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Kategori"
When Saya mengubah isi field "Nama Kategori" dari "Gabungan" menjadi "Perseroan"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Kategori berhasil diperbaharui"
```

### AC-25.14 — Melihat modal konfirmasi penghapusan kategori yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Edit" di kolom "Kategori Pelanggan" untuk kategori "Perseroan"
Then Modal konfirmasi penghapusan kategori ditampilkan "Apa Anda yakin ingin menghapus kategori ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-25.15 — Menghapus data kategori yang dipilih

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kategori
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Kategori berhasil dihapus"
```

### AC-25.16 — Membatalkan penghapusan kategori

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan kategori
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Manajemen Kategori" dengan tidak adanya perubahan dari daftar kategori
```

### AC-25.17 — Export tabel daftar kategori

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen Kategori"
When Saya klik tombol "Export Kategori"
Then Tabel daftar kategori terdownload secara otomatis dalam format file Excel ke device yang saya gunakan
```
