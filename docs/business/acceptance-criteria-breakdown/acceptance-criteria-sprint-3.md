# Acceptance Criteria — Sprint 3

Source of truth for Sprint 3 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

## User Stories in Scope

- **US-05** Menambah Uang Jalan — Super Admin
- **US-10** Mengedit SPK — Fieldman 1, Fieldman 2, Super Admin
- **US-11** Melihat Detail SPK — Fieldman 1, Fieldman 2, Super Admin
- **US-12** Mencetak Voucher Uang Jalan Tambahan — Fieldman 1, Super Admin
- **US-17** User Management — Super Admin
- **US-18** Master Data Pelanggan — Super Admin
- **US-19** Master Data Barang dan Jasa — Super Admin
- **US-26** Enhancement : Format SPK dan Voucher Uang Jalan — Fieldman 1

---

## US-05 — Menambah Uang Jalan (Super Admin)

### AC-05.01 — Melihat tombol Penambah UJ muncul di kolom Action ketika Uang Jalan dari SPK yang dibuat sudah dicairkan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And status uang jalan dari SPK sudah "Terbayar"
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Sistem menampilkan tombol:
  - Detail SPK
  - Edit SPK
  - Penambah UJ
  - Reprint SPK
  - Reprint Voucher UJ
```

### AC-05.02 — Mengkases halaman edit untuk menambahkan Uang Jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And tombol "Penambah UJ" aktif pada kolom Action
When Saya mengklik "Penambah UJ"
Then Sistem menampilkan halaman "Uang Jalan Tambahan" yang berisi form dengan setiap field yang sama seperti saat pembuatan form SPK
  And terdapat field baru "Uang Jalan Tambahan" yang bisa diisi oleh saya
```

### AC-05.03 — Menambah uang jalan dari SPK dengan uang jalan yang sudah dicairkan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Uang Jalan Tambahan"
When Saya mengisi form "Uang Jalan Tambahan" dengan value "100.000"
  And saya mengklik tombol "Simpan"
Then Notifikasi success muncul dengan teks "Uang Jalan Tambahan berhasil disimpan"
```

### AC-05.04 — Redirect ke halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing setelah berhasil menambah uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Uang Jalan Tambahan"
  And saya sudah menyimpan uang jalan tambahan
When Saya klik tombol "Kirim"
Then Sistem kembali ke halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing
```

### AC-05.05 — Melihat notifikasi success setelah berhasil mengirim data penambahan uang jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Uang Jalan Tambahan"
  And saya sudah menyimpan uang jalan tambahan
When Saya klik tombol "Kirim"
Then Notifikasi success muncul dengan teks "Uang Jalan Tambahan berhasil dikirim"
```

### AC-05.06 — Tombol Print Voucher UJ Tambahan muncul di kolom Action

```gherkin
Given Saya seorang Super Admin
  And Uang Jalan Tambahan sudah berhasil ditambahkan
When Saya melihat kolom Action pada row SPK tersebut
Then Tombol "Print Voucher UJ Tambahan" muncul di kolom Action
```

### AC-05.07 — Total uang jalan terakumulasi

```gherkin
Given Saya seorang Super Admin
  And SPK memiliki Uang Jalan Dimuka = Rp 500.000
  And Uang Jalan Tambahan = Rp 100.000 baru ditambahkan
When Saya klik "Detail SPK" di kolom Action
Then Informasi dari field "Total Uang Jalan" terisi dengan value "Rp 600.000" (500.000 + 100.000)
  And penambahan tercatat di Edit History dengan timestamp dan nama user
```

## US-10 — Mengedit SPK (Fieldman 1, Fieldman 2, Super Admin)

### AC-10.01 — Membuka form Edit SPK

```gherkin
Given Saya seorang Fieldman1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Edit SPK" dari kolom Action pada row SPK
Then Halaman "Edit SPK" terbuka menampilkan form yang berisi semua data SPK yang sudah tersimpan
```

### AC-10.02 — Fieldman1 mengedit field SPK yang diizinkan

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Edit SPK" dari kolom Action pada row SPK
Then Field yang BISA diedit oleh saya :
    - Tanggal Order (datepicker): Ya
    - Nama Pelanggan (auto complete): Ya
    - Nama Material (auto complete): Ya
    - Lokasi Asal (auto complete): Ya
    - Lokasi Tujuan (auto complete): Ya
    - Jenis Kendaraan (dropdown): Ya
    - Nopol Kendaraan (auto complete): Ya
    - Nama Sopir (auto complete): Ya
    - No. Surat Jalan (text field): Ya
    - No. DO (text field): Ya
    - Jenis Order (dropdown): TIDAK (Super Admin Only)
    - Uang Jalan Dimuka (checkbox toggle): Ya
    - Uang Jalan Dimuka (nominal currency, read-only): TIDAK (Super Admin Only)
```

### AC-10.03 — Super Admin dapat mengedit seluruh field SPK yang berstatus Ongoing

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Edit SPK" dari kolom Action pada row SPK
Then Seluruh field yang ada di dalam form "Edit SPK" dapat diedit oleh saya
```

### AC-10.04 — Membuka halaman Edit SPK yang berstatus Done

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
When Saya mengklik tombol "Edit SPK" dari kolom Action pada SPK berstatus "Done"
Then Halaman "Proses SPK" dengan seluruh accordion list dari setiap section terbuka dengan menampilkan data SPK yang sudah tersimpan
  And tombol "Edit SPK" hanya muncul di Section I - Detail SPK 1
```

### AC-10.05 — Super Admin dapat edit semua field pada Section I - Detail SPK 1 untuk SPK berstatus Done

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
When Saya mengklik tombol "Edit SPK" di Section I - Detail SPK 1
Then Super Admin BISA mengedit field termasuk:
  - Tanggal Order
  - Nama Pelanggan
  - Jenis Order
  - Nama Material
  - Lokasi Asal/Tujuan
  - Jenis Kendaraan
  - Nopol Kendaraan
  - Nama Sopir
  - No. Surat Jalan
  - No. DO
```

### AC-10.06 — Super Admin tidak dapat mengedit field "Uang Jalan Dimuka" jika status sudah Terbayar

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And saya sudah mengklik "Action" di salah satu SPK
When Saya mengklik "Edit SPK"
Then Halaman Edit SPK terbuka dengan field "Uang Jalan Dimuka" menjadi read-only (tidak bisa diedit)
```

### AC-10.07 — Fieldman 2 dapat mengedit SPK di Section II dan Section III

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
  And saya sudah mengklik "Action" di salah satu SPK
When Saya mengklik "Edit SPK"
Then Halaman "Edit SPK" ditampilkan dengan 3 accordion list
  And acoordion list dari Section II dan Section III terbuka menampilkan isi data detail SPK 2 dan Lampiran SPK yang sudah tersimpan
  And terdapat tombol icon pensil (edit) di setiap field dari masing-masing section
```

### AC-10.08 — Keterangan status voucher uang jalan SPK di halaman Edit SPK

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And saya sudah mengklik "Action" di salah satu SPK
When Saya mengklik "Edit SPK"
Then Halaman Edit SPK terbuka dengan menampilkan keterangan status:
  - Terbayar
  - Belum Terbayar
```

### AC-10.09 — Mengaktifkan field yang akan diedit

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di halaman "Edit SPK"
  And seluruh field masih disabled
When Saya klik tombol dengan icon pensil (edit) di field yang akan diedit
Then Field menjadi aktif
  And field dapat diedit oleh saya
```

### AC-10.10 — Tombol dengan icon pensil (edit) berubah menjadi tombol dengan icon checklist (simpan)

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di halaman "Edit SPK"
  And seluruh field masih disabled
When Saya klik tombol dengan icon pensil (edit) di field yang akan diedit
Then Tombol dengan icon pensil (edit) berubah menjadi tombol dengan icon checklist (simpan)
```

### AC-10.11 — Menyimpan perubahan data dari field yang diedit

```gherkin
Given Saya seorang Fieldman 1/ Fieldman 2/Super Admin
  And saya sudah mengedit field
When Saya klik tombol dengan icon checklist (simpan) di field yang sudah saya edit
Then Field kembali menjadi disabled dengan menampilkan value terbaru yang saya isikan
```

### AC-10.12 — Menyimpan perubahan data secara keseluruhan

```gherkin
Given Saya seorang Fieldman1/Fieldman 2/Super Admin
  And saya berada di form Edit SPK
  And perubahan sudah dilakukan pada satu atau beberapa field
  And tombol "Simpan" sudah berubah dari disabled menjadi enabled (aktif)
When Saya mengklik tombol "Simpan"
Then Notifikasi success muncul dengan teks "Perubahan SPK berhasil disimpan"
```

### AC-10.13 — Tombol Kirim aktif setelah berhasil menyimpan perubahan SPK

```gherkin
Given Saya seorang Fieldman1/Super Admin
  And saya berada di form Edit SPK
  And perubahan sudah dilakukan pada satu atau beberapa field
  And tombol "Simpan" sudah berubah dari disabled menjadi enabled (aktif)
When Saya mengklik tombol "Simpan"
Then Tombol "Kirim" berubah dari disabled menjadi enabled (aktif)
```

### AC-10.14 — Mengirimkan perubahan data setelah berhasil menyimpan data

```gherkin
Given Saya seorang Fieldman1/Super Admin
  And saya berada di form Edit SPK
  And saya sudah berhasil menyimpan perubahan SPK
When Saya mengklik tombol "Kirim"
Then Notifikasi success muncul dengan teks "Perubahan SPK berhasil dikirim"
```

### AC-10.15 — Redirect ke halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing ataupun Done setelah berhasil mengirim perubahan SPK di masing-masing status

```gherkin
Given Saya seorang Fieldman1/Super Admin
  And saya berada di form Edit SPK
  And saya sudah berhasil menyimpan perubahan SPK
When Saya mengklik tombol "Kirim"
Then Sistem kembali ke halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing ataupun Done
```

### AC-10.16 — Perubahan tercatat di Edit History

```gherkin
Given Saya seorang Super Admin
  And perubahan SPK baru saja berhasil disimpan
When Saya membuka Edit History
Then Setiap perubahan tercatat dengan:
    - Record ID: Nomor SPK yang diubah
    - User: Pengguna yang melakukan perubahan
    - Field Changed: Kolom yang diubah
    - Old Value: Value awal dari kolom yang diubah
    - New Value: Value dari kolom setelah diubah
```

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

## US-12 — Mencetak Voucher Uang Jalan Tambahan (Fieldman 1, Super Admin)

### AC-12.01 — Melihat tombol Print Voucher UJ Tambahan muncul di kolom Action dari SPK

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Kolom action berisi tambahan tombol "Print Voucher UJ Tambahan" yang bisa saya klik
```

### AC-12.02 — Mencetak voucher uang jalan tambahan

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Print Voucher UJ Tambahan" di kolom Action dari salah satu SPK
Then Muncul tab baru untuk Print Preview yang menampilkan dokumen "Voucher UJ Tambahan" yang akan dicetak
  And Voucher Uang Jalan Tambahan dicetak dengan format:
    - Nama Sopir (label): Dadan Mukthar
    - No. Kend. (label): B 9898 AKK
    - Tujuan (label): Cimanggis
    - Nilai (currency label): Rp. 100,000.- (nilai tambahan saja)
    - QR Code (QR code image): Link berbeda dari voucher uang jalan
```

### AC-12.03 — Pencetakan Voucher Uang Jalan Tambahan tercatat di riwayat pencairan

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Print Voucher UJ Tambahan" di kolom Action dari salah satu SPK
Then Riwayat voucher UJ tambahan yang dicetak tercatat di halaman "Riwayat Pencairan" dengan status:
  - Terbayar, jika sudah dicairkan
  - Belum Terbayar, jika belum dicairkan
```

### AC-12.04 — Voucher Uang Jalan Tambahan memiliki QR Code yang berbeda dan terpisah dari Voucher Uang Jalan

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Print Voucher UJ Tambahan" di kolom Action dari salah satu SPK
Then Voucher Uang Jalan Tambahan ditampilkan dengan memiliki QR Code terpisah dari Voucher Uang Jalan
```

### AC-12.05 — Voucher Uang Jalan Tambahan dan Voucher Uang Jalan dicairkan secara terpisah

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And sopir sudah mencairkan voucher uang jalan dan voucher uang jalan tambahan
When Saya membuka "Riwayat Pencairan"
Then Kedua voucher yang sudah dicairkan tercatat di halaman "Riwayat Pencairan"
```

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

## US-26 — Enhancement : Format SPK dan Voucher Uang Jalan (Fieldman 1)

### AC-26.01 — Melihat format Voucher Uang Jalan yang akan dicetak

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan
  And notifikasi success sudah muncul
  And tombol "Cetak" sudah aktif (enabled)
When Saya mengklik tombol "Cetak"
Then Tab baru dengan Print Preview ditampilkan dengan isi dokumen dari voucher Uang Jalan yang akan dicetak, memiliki format:
    - Nama Sopir (label): Dadan Mukthar
    - No. Kend. (label): B 9898 AKK
    - Tujuan (label): Cimanggis
    - Nilai (currency label): Rp. 550,000.-
    - Tanggal Cetak (label): 03-06-2026
    - QR Code (QR code image): Link ke sistem untuk claim/redeem
  And Voucher Uang Jalan ditampilkan untuk ukuran kertas A5 dengan layout Landscape
```

### AC-26.02 — Mencetak kembali voucher uang jalan

```gherkin
Given Saya seorang Fieldman 1
  And saya sudah mencetak Voucher Uang Jalan
  And saya sudah klik tombol di kolom Action
When Saya mengklik "Reprint Voucher UJ"
Then Tab baru dengan Print Preview ditampilkan dengan isi isi dokumen dari voucher Uang Jalan yang akan dicetak memiliki format sesuai template dengan QR Code tidak berubah
  And QR Code akan diperbaharui ketika terdapat perubahan di nominal Uang Jalan
```

### AC-26.03 — Melihat format SPK yang akan dicetak

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan
  And notifikasi success sudah muncul
  And tombol "Cetak" sudah aktif (enabled)
When Saya mengklik tombol "Cetak"
Then Tab baru dengan Print Preview ditampilkan dengan isi dokumen dari SPK yang akan dicetak, memiliki isi:
  - Nama Perusahaan : PT Bangun Djaja Sentosa
  - No. SPK
  - Tanggal Order : DD-MM-YYYY
  - Jenis Order
  - Pelanggan : nama inisial pelanggan
  - Material
  - Lokasi Asal
  - Lokasi Tujuan
  - Jenis Kendaraan
  - Nopol Kendaraan
  - Nama Sopir
  - No. Surat Jalan
  - Nomor DO
  - Section Rincian Uang Jalan : hanya terdapat Total Uang Jalan
  And terdapat informasi nama dan username Fieldman1 yang mencetak SPK
  And tidak ada kolom tanda tangan
  And SPK memiliki ukuran dalam kertas A5 dengan layout potrait
```
