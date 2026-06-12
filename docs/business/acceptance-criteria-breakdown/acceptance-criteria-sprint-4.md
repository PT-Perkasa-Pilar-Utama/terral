# Acceptance Criteria — Sprint 4

Source of truth for Sprint 4 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

## User Stories in Scope

- **US-17** User Management — Super Admin
- **US-18** Master Data Pelanggan — Super Admin
- **US-19** Master Data Barang dan Jasa — Super Admin
- **US-20** Master Data Lokasi — Super Admin
- **US-21** Master Data Uang Jalan — Super Admin
- **US-22** Master Data Pemasok — Super Admin
- **US-23** Master Data Kendaraan — Super Admin
- **US-24** Master Data Supir — Super Admin
- **US-25** Master Data Kategori — Super Admin

## US-17 — User Management (Super Admin)

### AC-17.01 — Mengakses menu Manajemen User

```gherkin
Given Saya seorang Super Admin
  And saya sudah login ke dalam sistem
When Saya klik menu "Manajemen User"
Then Halaman "Manajemen User" ditampilkan dengan isi:
  - tabel yang berisi daftar pengguna aplikasi
  - tombol "Tambah User"
  And tabel berisi daftar pengguna aplikasi dengan kolom:
  - Nama
  - Username
  - Password
  - Role
  - Action, berisi tombol action ("Edit User", "Hapus User")
```

### AC-17.02 — Melihat modal Tambah User

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen User"
When Saya klik tombol "Tambah User"
Then Modal "Tambah User" ditampilkan berisi form input user baru dengan field dan dropdown:
  - field "Nama"
  - field "Username"
  - field "Password"
  - field "Role", memiliki pilihan ("Fieldman 1", "Fieldman 2", "Super Admin")
```

### AC-17.03 — Menambahkan pengguna baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah User"
When Saya mengisi:
  - field "Nama" dengan "Andi Hidayat"
  - field "Username" dengan "Andi12"
  - field "Password" dengan "Andi123!"
  - field "Role" dengan "Fieldman 1"
  And saya klik "Simpan"
Then Modal tertutup kembali
  And sistem menampilkan notifikasi sukes dengan teks "User baru berhasil ditambahkan"
```

### AC-17.04 — Menambahkan pengguna baru dengan username yang sudah pernah ditambahkan sebelumnya

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah User"
  And pengguna dengan username "Andi12" sudah pernah ditambahkan ke dalam sistem
When Saya mengisi:
  - field "Nama" dengan "Andi Budiman"
  - field "Username" dengan "Andi12"
  - field "Password" dengan "Andi321!"
  - field "Role" dengan "Fieldman 1"
  And saya klik "Simpan"
Then Sistem menampilkan notifikasi gagal dengan teks "Username sudah dipakai"
  And field "Username" ter-highlight
```

### AC-17.05 — Melihat modal Edit User

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen User"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu user
When Saya klik tombol "Edit User"
Then Modal "Edit User" ditampilkan dengan setiap kolom sama dengan yang terdapat di modal "Tambah User"
  And setiap kolom berisi data user yang sudah diinputkan
```

### AC-17.06 — Mengubah data pengguna

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit User"
When Saya mengubah isi field "Nama" dengan "Budi"
  And saya klik "Simpan"
Then Modal tertutup kembali
  And sistem menampilkan notifikasi sukses dengan teks "Data user berhasil diubah"
```

### AC-17.07 — Melihat modal konfirmasi penghapusan data pengguna

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Manajemen User"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu user
When Saya klik tombol "Hapus User"
Then Modal konfirmasi penghapusan pengguna ditampilkan  "Apa Anda yakin ingin menghapus [username] ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-17.08 — Menghapus pengguna dari sistem

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan pengguna
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup kembali
  And sistem menampilkan notifikasi sukses dengan teks "User berhasil dihapus"
```

### AC-17.09 — Membatalkan penghapusan pengguna dari sistem

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan pengguna
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Manajemen User" tanpa ada perubahan pada tabel daftar pengguna
```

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
  - field "Prefix ID Lokasi Pelanggan"
```

### AC-18.03 — Menambahkan data pelanggan baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PBI Jaya"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  - field "Prefix ID Lokasi Pelanggan" dengan "PBI"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Pelanggan baru berhasil ditambahkan"
```

### AC-18.04 — Melihat kolom Kode ID Pelanggan terisi secara otomatis ketika berhasil menambahkan pelanggan baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PBI Jaya"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  - field "Prefix ID Lokasi Pelanggan" dengan "PBI"
  And saya klik tombol "Simpan"
Then Kolom "Kode ID Pelanggan" di tabel terisi dengan sistem auto-generated, memiliki format "CUSTXXXX"
  And format "CUSTXXXX" bersifat auto-increment
```

### AC-18.05 — Menambahkan data pelanggan baru dengan nama pelanggan yang pernah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
  And pelanggan "PBI Jaya" sudah pernah ditambahkan ke dalam sistem
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PBI Jaya"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  - field "Prefix ID Lokasi Pelanggan" dengan "PBJ"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal dengan teks "Pelanggan sudah pernah ditambahkan"
  And field "Nama Pelanggan" ter-highlight
```

### AC-18.06 — Menambahkan data pelanggan baru dengan Prefix ID Lokasi Pelanggan yang sudah dipakai

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
  And pelanggan "PBI Jaya" sudah memakai prefix ID lokasi "PBI"
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PT Perkasa Bangun Industri"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  - field "Prefix ID Lokasi Pelanggan" dengan "PBI"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal dengan teks "Prefix ID sudah dipakai oleh Pelanggan lain"
  And field "Prefix ID Lokasi Pelanggan" ter-highlight
```

### AC-18.07 — Prefix ID Lokasi Pelanggan bersifat case insensitive

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
  And pelanggan "PBI Jaya" sudah memakai prefix ID lokasi "PBI"
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PT Perkasa Bangun Industri"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  - field "Prefix ID Lokasi Pelanggan" dengan "pbi"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal dengan teks "Prefix ID sudah dipakai oleh Pelanggan lain"
  And field "Prefix ID Lokasi Pelanggan" ter-highlight
```

### AC-18.08 — Prefix ID Lokasi Pelanggan secara otomatis tersimpan dengan huruf kapital

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pelanggan Baru"
When Saya mengisi:
  - field "Nama Pelanggan" dengan "PBI Jaya"
  - dropdown "Kategori Pelanggan" dengan "Perusahaan"
  - field "Prefix ID Lokasi Pelanggan" dengan "pbi"
  And saya klik tombol "Simpan"
Then Prefix ID Lokasi Pelanggan dari "PBI Jaya" akan tersimpan sebagai "PBI"
```

### AC-18.09 — Melihat modal Edit Pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu pelanggan
When Saya klik tombol "Edit Pelanggan"
Then Modal "Edit Pelanggan" ditampilkan dengan setiap kolom sudah terisi data pelanggan yang sudah diinputkan
```

### AC-18.10 — Mengubah data pelanggan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Pelanggan"
When Saya mengubah isi field "Nama Pelanggan" dari "PBI Jaya" menjadi "PBI Djaya"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data Pelanggan berhasil diperbaharui"
```

### AC-18.11 — Melihat modal konfirmasi penghapusan data pelanggan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pelanggan"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu pelanggan
When Saya klik tombol "Hapus Pelanggan"
Then Modal konfirmasi penghapusan pelanggan ditampilkan "Apa Anda yakin ingin menghapus data pelanggan ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-18.12 — Menghapus data pelanggan dari sistem

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pelanggan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Pelanggan berhasil dihapus"
```

### AC-18.13 — Membatalkan penghapusan data pelanggan dari sistem

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pelanggan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Pelanggan" tanpa ada perubahan pada tabel daftar pelanggan
```

---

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
  - field "Kode ID Barang" dengan "BMI"
  - field "Nama Barang dan Jasa" dengan "Abu Batu 0-5 MM EX BMI"
  - dropdown "Kategori Barang Jasa" dengan "Material Batu"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Barang dan Jasa baru berhasil ditambahkan"
```

### AC-19.05 — Kode ID Barang auto-generated setelah berhasil menambahkan barang dan jasa baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Barang Jasa Baru"
When Saya mengisi:
  - field "Kode ID Barang" dengan "BMI"
  - field "Nama Barang dan Jasa" dengan "Abu Batu 0-5 MM EX BMI"
  - dropdown "Kategori Barang Jasa" dengan "Material Batu"
  And saya klik tombol "Simpan"
Then Kode ID Barang dihasilkan dengan format "[Prefix yang ditambahkan]-XXX"
  And "XXX" merupakan auto-increment berdasarkan prefix yang ditambahkan, misal user menambah BMI, sistem akan menyesuaikan auto-increment dari BMI
```

### AC-19.06 — Kode ID Barang bersifat case insensitive

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Barang Jasa Baru"
When Saya mengisi:
  - field "Kode ID Barang" dengan "Bmi"
  - field "Nama Barang dan Jasa" dengan "Abu Batu 0-5 MM EX BMI"
  - dropdown "Kategori Barang Jasa" dengan "Material Batu"
  And saya klik tombol "Simpan"
Then Kode ID Barang dihasilkan dengan format "[Prefix yang ditambahkan]-XXX"
  And "XXX" merupakan auto-increment berdasarkan prefix yang ditambahkan, misal user menambah BMI, sistem akan menyesuaikan auto-increment dari BMI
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

### AC-19.08 — Melihat modal Edit Barang Jasa

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu user
When Saya klik tombol "Edit Barang Jasa"
Then Modal "Edit Barang Jasa" ditampilkan dengan setiap kolom berisi data material yang sudah diinputkan
```

### AC-19.09 — Mengubah data barang dan jasa yang sudah tersimpan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Barang Jasa"
When Saya mengubah isi field "Nama Barang dan Jasa" menjadi "Batu Abu 0-5 MM EX BMI"
  And saya klik "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Barang dan Jasa berhasil diperbaharui"
```

### AC-19.10 — Melihat modal konfirmasi penghapusan data

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Barang dan Jasa"
  And saya sudah klik titik tiga (...) dari kolom action di salah satu user
When Saya klik tombol "Hapus Barang Jasa"
Then Modal konfirmasi penghapusan data material ditampilkan berisi teks "Apa Anda yakin ingin menghapus ini?" dengan pilihan "Iya, Hapus" dan "Batal"
```

### AC-19.11 — Menghapus data barang dan jasa

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Barang dan Jasa berhasil dihapus"
```

### AC-19.12 — Batal menghapus data barang dan jasa

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data barang dan jasa
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Barang dan Jasa" tanpa adanya perubahan dari daftar barang dan jasa
```

---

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
  - dropdown "Perusahaan", berisi daftar pelanggan yang tersimpan
  - dropdown "Jenis Lokasi", berisi pilihan ("Plant", "Stockpile", "TB", "QR")
  - field "Lokasi Asal dan Tujuan"
  - toggle switch "Hanya Lokasi Asal"
```

### AC-20.03 — Menambahkan lokasi baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
When Saya mengisi:
  - dropdown "Perusahaan" dengan "PT Adhimix RMC Indonesia"
  - dropdown "Jenis Lokasi" dengan "Plant"
  - field "Lokasi Asal dan Tujuan" dengan "Plant Adhimix Cibubur"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi baru berhasil ditambahkan"
```

### AC-20.04 — Menambahkan lokasi baru hanya untuk lokasi asal

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
When Saya mengisi:
  - dropdown "Perusahaan" dengan "PT Bukit Mutiara Indonesia"
  - dropdown "Jenis Lokasi" dengan "QR"
  - field "Lokasi Asal dan Tujuan" dengan "Q Bukit Mutiara Indonesia"
  And saya mengaktifkan toggle switch "Hanya Lokasi Asal"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi baru berhasil ditambahkan"
```

### AC-20.05 — Lokasi baru yang ditambahkan hanya untuk lokasi asal tidak dapat dipilih sebagai lokasi tujuan saat pembuatan SPK

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
When Saya mengisi:
  - dropdown "Perusahaan" dengan "PT Bukit Mutiara Indonesia"
  - dropdown "Jenis Lokasi" dengan "QR"
  - field "Lokasi Asal dan Tujuan" dengan "Q Bukit Mutiara Indonesia"
  And saya mengaktifkan toggle switch "Hanya Lokasi Asal"
  And saya klik tombol "Simpan"
Then Lokasi "Q Bukit Mutiara Indonesia" hanya akan ditampilkan di field "Lokasi Asal" saat Fieldman 1 membuat SPK
```

### AC-20.06 — Melihat kode lokasi hasil auto-generated

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
  And saya sudah mengisi seluruh field dari form "Tambah Lokasi Baru"
When Saya klik tombol "Simpan"
Then Kode Lokasi dihasilkan dengan format "[Prefix ID Lokasi Pelanggan]-[Jenis Lokasi]XX"
  And prefix dari jenis lokasi yang dipilih:
  - Plant = "PL"
  - Stockpile = "SP"
  - QR = "QR"
  - TB = "TB"
```

### AC-20.07 — Menambahkan lokasi baru dengan data yang sudah pernah ditambahkan sebelumnya

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Lokasi Baru"
  And terdapat lokasi "Plant Adhimix Cibubur" tersimpan di database
When Saya mengisi:
  - dropdown "Perusahaan" dengan "PT Adhimix RMC Indonesia"
  - dropdown "Jenis Lokasi" dengan "Plant"
  - field "Lokasi Asal dan Tujuan" dengan "Plant Adhimix Cibubur"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Lokasi sudah pernah ditambahkan"
```

### AC-20.08 — Melihat modal Edit Lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
  And saya sudah klik titik tiga (...) di kolom Action dari lokasi "Plant Adhimix Cibubur"
When Saya klik tombol "Edit Lokasi"
Then Modal "Edit Lokasi" ditampilkan dengan isi setiap kolom sudah terisi dengan data dari lokasi "Plant Adhimix Cibubur"
```

### AC-20.09 — Mengubah data lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Lokasi"
When Saya mengubah isi field "Lokasi Asal dan Tujuan" dari "Plant Adhimix Cibubur" menjadi "Plant Adhimix Cikampek"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi berhasil diperbaharui"
```

### AC-20.10 — Melihat modal konfirmasi penghapusan lokasi

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Lokasi"
  And saya sudah klik titik tiga (..) di kolom Action dari lokasi dengan kode "CKMP"
When Saya klik tombol "Hapus Lokasi"
Then Modal konfirmasi penghapusan lokasi ditampilkan "Apa Anda yakin ingin menghapus lokasi ini?" dengan pilihan "Iya, Hapus" dan "Tidak"
```

### AC-20.11 — Menghapus lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan lokasi
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Lokasi berhasil dihapus"
```

### AC-20.12 — Membatalkan penghapusan lokasi

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan lokasi
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Lokasi" dengan tidak adanya perubahan pada daftar lokasi yang ditampilkan
```

---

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
  - dropdown "Kategori Kendaraan" dengan "DT GEARBOX"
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

### AC-21.05 — Melihat modal Edit Uang Jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
  And saya sudah klik titik tiga (...) di kolom Action dari baris lokasi asal "Q Bukit Mutiara Indonesia", lokasi tujuan "Plant PBI Jatiasih" dan Kategori Kendaraan "DT Gearbox"
When Saya klik tombol "Edit Uang Jalan"
Then Modal "Edit Uang Jalan" ditampilkan dengan setiap kolom sudah terisi data uang jalan yang sudah diinputkan
```

### AC-21.06 — Mengubah aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Uang Jalan" sudah ditampilkan
When Saya mengubah isi field "Uang Jalan" dari "700000" menjadi "750000"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Uang Jalan berhasil diperbaharui"
```

### AC-21.07 — Melihat modal konfirmasi penghapusan uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Daftar Uang Jalan"
  And saya sudah klik titik tiga (...) di kolom Action dari baris lokasi asal "Q Bukit Mutiara Indonesia", lokasi tujuan "Plant PBI Jatiasih" dan Kategori Kendaraan "DT Gearbox"
When Saya klik tombol "Hapus Uang Jalan"
Then Modal konfirmasi penghapusan uang jalan ditampilkan "Apa Anda yakin ingin menghapus aturan uang jalan ini?" dengan tombol pilihan "Iya, Hapus" dan "Batal"
```

### AC-21.08 — Menghapus aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan uang jalan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Aturan Uang Jalan berhasil dihapus"
```

### AC-21.09 — Membatalkan penghapusan aturan uang jalan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan uang jalan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Daftar Uang Jalan" tanpa adanya perubahan di tabel daftar uang jalan
```

---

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
```

### AC-22.02 — Melihat modal Tambah Pemasok Baru

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
When Saya klik tombol "Tambah Pemasok"
Then Modal "Tambah Pemasok Baru" ditampilkan dengan form berisi:
  - field "Nama Pemasok"
  - dropdown "Kategori Pemasok", berisi pilihan ("Perusahaan", "Perseorangan")
```

### AC-22.03 — Menambahkan pemasok baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Pemasok Baru"
When Saya mengisi:
  - field "Nama Pemasok"dengan "PT Tarabatuh Manunggal"
  - dropdown "Kategori Pemasok" dengan "Perusahaan"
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

### AC-22.06 — Melihat modal Edit Pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
  And saya sudah klik titik tiga (...) di kolom Action dari pemasok "PT Tarabatuh Manunggal"
When Saya klik "Edit Pemasok"
Then Modal "Edit Pemasok" ditampilkan dengan setiap kolom sudah terisi dengan data dari pemasok "PT Tarabatuh Manunggal" saat input pemasok baru
```

### AC-22.07 — Mengubah data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Pemasok"
When Saya mengubah isi field "Nama Pemasok" dengan "PT Tarabatuhh Tunggal"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data pemasok berhasil diperbaharui"
```

### AC-22.08 — Melihat modal konfirmasi penghapusan data pemasok

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Pemasok"
  And saya sudah klik titik tiga (...) di kolom Action dari pemasok "PT Tarabatuh Manunggal"
When Saya klik "Hapus Pemasok"
Then Modal konfirmasi penghapusan data pemasok ditampilkan "Apa Anda yakin ingin menghapus data pemasok ini?" dengan tombol pilihan "Iya, Hapus" dan "Tidak"
```

### AC-22.09 — Menghapus data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pemasok
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data pemasok berhasil dihapus"
```

### AC-22.10 — Membatalkan penghapusan data pemasok

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data pemasok
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Pemasok" tanpa adanya perubahan di tabel daftar pemasok
```

---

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

### AC-23.07 — Melihat modal Edit Data Kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
  And saya sudah klik titik tiga (...) di kolom Action dari kendaraan dengan plat nomor "B 9898 AKK"
When Saya klik tombol "Edit Kendaraan"
Then Modal "Edit Data Kendaraan" ditampilkan dengan setiap kolom dalam form sudah terisi dengan data yang diinputkan
```

### AC-23.08 — Mengubah data kendaraan yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Data Kendaraan"
When Saya mengubah pilihan dropdown "Kategori Kendaraan" dari "DTT BU" menjadi "DTT CDD"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Data Kendaraan berhasil diperbaharui"
```

### AC-23.09 — Melihat modal penghapusan data kendaraan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Kendaraan"
  And saya sudah klik titik tiga (...) di kolom Action
When Saya klik tombol "Hapus Kendaraan"
Then Modal konfirmasi penghapusan data kendaraan ditampilkan "Apa Anda yakin ingin menghapus kendaraan [plat nomor kendaraan]?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-23.10 — Menghapusa data kendaraan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kendaraan
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Kendaraan berhasil dihapus"
```

### AC-23.11 — Membatalkan penghapusan data kendaraan

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data kendaraan
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Kendaraan" tanpa adanya perubahan pada tabel daftar kendaraan
```

---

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
Then Modal "Tambah Sopir Baru" ditampilkan dengan form berisi field "Nama Sopir"
```

### AC-24.03 — Menambahkan data sopir baru

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi field "Nama Sopir" dengan "Yusuf"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses dengan teks "Sopir baru berhasil ditambahkan"
```

### AC-24.04 — Melihat Kode ID Sopir sudah auto-generated

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi field "Nama Sopir" dengan "Yusuf"
  And saya klik tombol "Simpan"
Then Kode ID Sopir memiliki format "9XXX" dengan auto-increment
```

### AC-24.05 — Menambahkan data sopir baru dengan nama sopir yang sama

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Tambah Sopir Baru"
When Saya mengisi field "Nama Sopir" dengan "Yusuf"
  And saya klik tombol "Simpan"
Then Sistem menampilkan notifikasi gagal "Data sopir sudah tersimpan"
```

### AC-24.06 — Melihat modal Edit Data Sopir

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
  And saya sudah klik titik tiga (...) di kolom Action dari supir dengan nama "Yusuf"
When Saya klik tombol "Edit Sopir"
Then Modal "Edit Data Supir" ditampilkan dengan setiap field sudah terisi dengan data sopir yang diinputkan saat menambahkan data
```

### AC-24.07 — Mengubah data sopir

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal "Edit Data Supir"
When Saya mengubah isi field "Nama Sopir" dari "Yusuf" menjadi "Yusril"
  And saya klik tombol "Simpan"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Data sopir berhasil diperbaharui"
```

### AC-24.08 — Melihat modal konfirmasi penghapusan data supir yang sudah ditambahkan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Data Sopir"
  And saya sudah klik titik tiga (...) di kolom Action dari supir dengan nama "Yusuf"
When Saya klik tombol "Hapus Sopir"
Then Modal konfirmasi penghapusan data supir ditampilkan "Apa Anda yakin ingin menghapus data sopir ini?" dengan pilihan tombol "Iya, Hapus" dan "Batal"
```

### AC-24.09 — Menghapus data sopir yang dipilih

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data supir
When Saya klik tombol "Iya, Hapus"
Then Modal tertutup
  And sistem menampilkan notifikasi sukses "Data sopir berhasil dihapus"
```

### AC-24.10 — Membatalkan penghapusan data sopir

```gherkin
Given Saya seorang Super Admin
  And sistem sudah menampilkan modal konfirmasi penghapusan data supir
When Saya klik tombol "Batal"
Then Modal tertutup
  And sistem kembali ke halaman "Data Sopir" dengan tidak adanya perubahan dari daftar data sopir
```

---

## US-25 — Master Data Kategori (Super Admin)

> Note: No acceptance criteria defined for this story in the source document.

> **Status:** Detailed Given/When/Then acceptance criteria for Sprint 4 have not yet been authored by the product owner. The Sprint 4 task cards in [`../../TASK_BREAKDOWN.md`](../../TASK_BREAKDOWN.md) (BE-S4-01..08, FE-S4-01..09) build CRUD flows directly against the user-story titles above and the API spec at [`../../api-specs/07-master-data.md`](../../api-specs/07-master-data.md). When the product owner authors detailed ACs (AC-17._, AC-18._, ..., AC-23.\*), add them here in the same Gherkin format used in Sprints 1-3.
