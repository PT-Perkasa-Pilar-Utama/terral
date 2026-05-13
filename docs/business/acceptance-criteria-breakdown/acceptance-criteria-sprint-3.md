# Acceptance Criteria — Sprint 3

Source of truth for Sprint 3 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

## User Stories in Scope

- **US-05** Menambah Uang Jalan — Super Admin
- **US-10** Mengedit SPK — Fieldman 1, Fieldman 2, Super Admin
- **US-11** Melihat Detail SPK — Fieldman 1, Fieldman 2, Super Admin
- **US-12** Mencetak Voucher Uang Jalan Tambahan — Fieldman 1, Super Admin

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

### AC-05.02 — Mengakses halaman edit untuk menambahkan Uang Jalan

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And tombol "Penambah UJ" (button) aktif pada kolom Action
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

---

## US-10 — Mengedit SPK (Fieldman 1, Fieldman 2, Super Admin)

### AC-10.01 — Membuka form Edit SPK

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Edit SPK" dari kolom Action pada row SPK
Then Halaman "Edit SPK" terbuka menampilkan form yang berisi semua data SPK yang sudah tersimpan
```

### AC-10.02 — Fieldman 1 mengedit field SPK yang diizinkan

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Edit SPK" dari kolom Action pada row SPK
Then Field yang BISA diedit oleh saya:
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
  - Uang Jalan Dimuka (currency read-only): TIDAK (Super Admin Only)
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
  And accordion list dari Section II dan Section III terbuka menampilkan isi data detail SPK 2 dan Lampiran SPK yang sudah tersimpan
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
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya sudah mengedit field
When Saya klik tombol dengan icon checklist (simpan) di field yang sudah saya edit
Then Field kembali menjadi disabled dengan menampilkan value terbaru yang saya isikan
```

### AC-10.12 — Menyimpan perubahan data secara keseluruhan

```gherkin
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di form Edit SPK
  And perubahan sudah dilakukan pada satu atau beberapa field
  And tombol "Simpan" sudah berubah dari disabled menjadi enabled (aktif)
When Saya mengklik tombol "Simpan"
Then Notifikasi success muncul dengan teks "Perubahan SPK berhasil disimpan"
```

### AC-10.13 — Tombol Kirim aktif setelah berhasil menyimpan perubahan SPK

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di form Edit SPK
  And perubahan sudah dilakukan pada satu atau beberapa field
  And tombol "Simpan" sudah berubah dari disabled menjadi enabled (aktif)
When Saya mengklik tombol "Simpan"
Then Tombol "Kirim" berubah dari disabled menjadi enabled (aktif)
```

### AC-10.14 — Mengirimkan perubahan data setelah berhasil menyimpan data

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di form Edit SPK
  And saya sudah berhasil menyimpan perubahan SPK
When Saya mengklik tombol "Kirim"
Then Notifikasi success muncul dengan teks "Perubahan SPK berhasil dikirim"
```

### AC-10.15 — Redirect ke halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing ataupun Done setelah berhasil mengirim perubahan SPK di masing-masing status

```gherkin
Given Saya seorang Fieldman 1/Super Admin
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

---

## US-11 — Melihat Detail SPK (Fieldman 1, Fieldman 2, Super Admin)

### AC-11.01 — Melihat halaman Detail SPK yang berstatus Ongoing

```gherkin
Given Saya seorang Fieldman 2/Super Admin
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
Given Saya seorang Fieldman 1/Fieldman 2/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
When Saya klik "Detail SPK" di kolom Action dari salah satu SPK
Then Halaman "Detail SPK" ditampilkan dengan 3 accordion list dari setiap section
  And seluruh accordion list dari setiap section terbuka dengan menampilkan data SPK yang sudah tersimpan
```

> Note: source AC-11.03 GIVEN says "Ready To Process" but the scenario title and THEN ("seluruh accordion list terbuka") match Done-status behavior. Treat as a source typo; scope is Done.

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
  - Total Voucher: total voucher uang jalan yang dicetak dari satu SPK
  - Total Pencairan: total voucher uang jalan yang dicairkan dari satu SPK
  - Total Uang Jalan: total uang jalan yang dicairkan
  And riwayat pencairan ditampilkan dalam tabel:
  - Jenis Voucher: Voucher UJ / Voucher UJ Tambahan
  - No. Voucher: Nomor unik voucher
  - Tanggal Cetak: Kapan voucher dicetak
  - Tanggal Pencairan: Kapan voucher di-scan/dicairkan
  - Status: Terbayar / Belum Terbayar
  - Diterima Oleh: Nama sopir yang menerima uang
```

---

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
  - Nama Sopir (label): contoh "Dadan Mukthar"
  - No. Kend. (label): contoh "B 9898 AKK"
  - Tujuan (label): contoh "Cimanggis"
  - Nilai (currency label): contoh "Rp. 100,000.-" (nilai tambahan saja)
  - QR Code (QR code image): Link berbeda dari voucher uang jalan
```

### AC-12.03 — Pencetakan Voucher Uang Jalan Tambahan tercatat di riwayat pencairan

```gherkin
Given Saya seorang Fieldman 1/Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya mengklik tombol "Print Voucher UJ Tambahan" di kolom Action dari salah satu SPK
Then Riwayat voucher UJ tambahan yang dicetak tercatat di halaman "Riwayat Pencairan" dengan status:
  - Terbayar (jika sudah dicairkan)
  - Belum Terbayar (jika belum dicairkan)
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
