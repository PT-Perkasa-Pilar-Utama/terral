# Acceptance Criteria — Index

This file is an index. The full Given/When/Then bodies live in the per-sprint files under
[`acceptance-criteria-breakdown/`](acceptance-criteria-breakdown/). Each entry below lists
`AC-ID — Scenario` with the user story id; click through to the sprint file for the full scenario.

Format: every AC body uses Gherkin (Given / When / Then) inside a code fence, grouped under its user story.

## Sprints at a Glance

| Sprint   | User Stories                                                         | AC Count |
| :------- | :------------------------------------------------------------------- | :------- |
| Sprint 1 | US-01, US-02, US-03, US-04, US-13, US-15, US-16                      | 57       |
| Sprint 2 | US-06, US-07, US-08, US-09, US-14                                    | 40       |
| Sprint 3 | US-05, US-10, US-12, US-17, US-18, US-19, US-26                      | 81       |
| Sprint 4 | US-11, US-20, US-21, US-22, US-23, US-24, US-25, US-27, US-28, US-29 | 144      |

## Sprint 1

**Goal:** Fieldman 1 logs in, creates an SPK, prints the SPK and "Voucher Uang Jalan", and sees it on the Ongoing list. All roles can log in.

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-1.md)

### US-01 — Membuat SPK Baru (Fieldman 1)

- AC-01.01 — Mengakses halaman Buat SPK (+)
- AC-01.02 — Melihat tombol yang aktif saat pengisian form SPK
- AC-01.03 — Melihat tombol Simpan menjadi aktif setelah seluruh field mandatory terisi
- AC-01.04 — Melihat notifikasi success setelah berhasil menyimpan SPK
- AC-01.05 — Tombol Batal hilang setelah berhasil menyimpan SPK
- AC-01.06 — Melihat tombol Kirim menjadi aktif setelah berhasil menyimpan SPK
- AC-01.07 — Mengirim SPK ke server
- AC-01.08 — Melihat tombol Cetak menjadi aktif setelah berhasil mengirim SPK
- AC-01.09 — Melihat tombol Kembali/back muncul setelah berhasil mengirim SPK
- AC-01.10 — Melihat tombol kembali/back tetap disable sebelum mencetak SPK
- AC-01.11 — SPK muncul di halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing
- AC-01.12 — Melihat hasil generate nomor SPK dengan format YYMMDD-XXXX
- AC-01.13 — Melihat field Tanggal Order menunjukkan tanggal saat pengguna membuat SPK
- AC-01.14 — SPK muncul dengan field Created Date terisi dengan tanggal pembuatan SPK
- AC-01.15 — SPK yang baru dibuat dan belum diedit memiliki field Updated Date yang belum terisi
- AC-01.16 — Field Material dan No. DO bersifat opsional saat pilih Jenis Order Trucking Only
- AC-01.17 — Field Material dan No. DO bersifat mandatory saat pilih Jenis Order Trucking & Material
- AC-01.18 — Melihat validasi error untuk No. Surat Jalan yang sudah pernah digunakan
- AC-01.19 — Melihat validasi error No. DO yang sudah pernah digunakan
- AC-01.20 — Melihat validasi error Surat Jalan dan No. DO yang sudah pernah digunakan

### US-02 — Mengisi Data di Field Auto Complete (Fieldman 1)

- AC-02.01 — Filter list pelanggan di field Nama Pelanggan berdasarkan kata kunci
- AC-02.02 — Memilih pelanggan dari hasil filter
- AC-02.03 — Filter list lokasi di field Lokasi Asal dan Lokasi Tujuan berdasarkan kata kunci
- AC-02.04 — Memilih lokasi dari hasil filter
- AC-02.05 — Filter list nama sopir di field Nama Sopir berdasarkan kata kunci
- AC-02.06 — Memilih sopir dari hasil filter
- AC-02.07 — Filter pencarian bersifat case insensitive untuk setiap field auto complete
- AC-02.08 — Hasil pencarian kosong jika data tidak ditemukan
- AC-02.09 — Menghapus input untuk melihat semua data kembali

### US-03 — Mengisi Uang Jalan Otomatis (Fieldman 1)

- AC-03.01 — Auto-fill di field uang jalan dari database relasi lokasi
- AC-03.02 — Field uang jalan menjadi read-only setelah auto-fill
- AC-03.03 — Nilai uang jalan update otomatis jika lokasi diubah
- AC-03.04 — SPK tersimpan tanpa uang jalan jika checkbox Uang Jalan Dimuka tidak dicentang
- AC-03.05 — Tidak ada voucher uang jalan yang dicetak jika uang jalan tidak diisi
- AC-03.06 — Melihat tombol aktif yang bisa diakses di kolom Action setelah membuat SPK dengan tanpa Uang Jalan Dimuka

### US-04 — Mencetak SPK dan Voucher Uang Jalan (Fieldman 1)

- AC-04.01 — Mencetak 2 lembar dokumen SPK
- AC-04.02 — Mencetak 1 lembar Voucher Uang Jalan
- AC-04.03 — Melihat format Voucher Uang Jalan yang akan dicetak
- AC-04.04 — Melihat format SPK yang akan dicetak
- AC-04.05 — Tombol Cetak disabled sebelum SPK disimpan dan dikirim

### US-13 — Sub-menu SPK per-Status (Fieldman 1, Fieldman 2, Super Admin)

- AC-13.01 — Melihat SPK dengan status Ongoing
- AC-13.02 — Melihat SPK dengan status Ready to Process
- AC-13.03 — Melihat SPK dengan status Done
- AC-13.04 — Melihat daftar SPK dari setiap status
- AC-13.05 — Melihat kolom action di SPK yang berstatus Ongoing untuk Fieldman 1
- AC-13.06 — Melihat kolom action di SPK yang berstatus Ongoing untuk Fieldman 2
- AC-13.07 — Melihat kolom action di SPK yang berstatus Ongoing untuk Super Admin
- AC-13.08 — Melihat kolom action di SPK yang berstatus Ready To Process untuk Fieldman 1
- AC-13.09 — Melihat kolom action di SPK yang berstatus Ready To Process untuk Fieldman 2
- AC-13.10 — Melihat kolom action di SPK yang berstatus Ready To Process untuk Super Admin
- AC-13.11 — Melihat kolom action di SPK yang berstatus Done untuk Fieldman 1
- AC-13.12 — Melihat kolom action di SPK yang berstatus Done untuk Fieldman 2
- AC-13.13 — Melihat kolom action di SPK yang berstatus Done untuk Super Admin

### US-15 — Login Akun (Fieldman 1, Fieldman 2, Super Admin)

- AC-15.01 — Login Akun Berhasil
- AC-15.02 — Melihat notifikasi success login
- AC-15.03 — Login Akun Gagal karena salah memasukkan username dan/atau password

### US-16 — Logout Akun (Fieldman 1, Fieldman 2, Super Admin)

- AC-16.01 — Logout Akun

## Sprint 2

**Goal:** Fieldman 2 moves work orders Ongoing → Ready to Process, completes the three-section "Proses SPK" flow, and submits to Done. Super Admin queries the Audit Trail and exports to Excel.

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-2.md)

### US-06 — Menyelesaikan SPK (Status Ready) (Fieldman 2)

- AC-06.01 — Status SPK berubah dari Ongoing ke Ready To Process
- AC-06.02 — Supir menjadi Available setelah SPK berubah ke status Ready To Process
- AC-06.03 — Kendaraan menjadi Available setelah SPK berubah ke status Ready To Process
- AC-06.04 — Tombol Action berubah setelah status Ready To Process

### US-07 — Mengedit SPK saat Proses SPK (Fieldman 2)

- AC-07.01 — Membuka halaman Proses SPK
- AC-07.02 — Semua data SPK ditampilkan di Section I
- AC-07.03 — Mengedit detail SPK
- AC-07.04 — Melihat field dari form SPK yang dapat diedit
- AC-07.05 — Mengaktifikan field yang akan diedit
- AC-07.06 — Tombol dengan icon pensil (edit) berubah menjadi tombol dengan icon checklist (simpan)
- AC-07.07 — Menyimpan hasil pengeditan dari field yang saya edit
- AC-07.08 — Kembali ke halaman "Proses SPK" setelah menyimpan dan mengirim hasil pengeditan detail SPK I
- AC-07.09 — Menyimpan hasil pengeditan detail SPK secara keseluruhan
- AC-07.10 — Menyelesaikan pemeriksaan data SPK di Section I

### US-08 — Memproses SPK (Input Detail SPK 2) (Fieldman 2)

- AC-08.01 — Melihat isi form di dalam accordion list dari Section II - Detail SPK 2
- AC-08.02 — Mengisi Detail SPK di section II dengan data volume
- AC-08.03 — Melihat hasil kalkulasi otomatis Volume Loading di kolom Kubikasi (M3)
- AC-08.04 — Melihat hasil kalkulasi otomatis Volume Unloading di kolom Kubikasi M3
- AC-08.05 — Melihat hasil kalkulasi Volume Loading dan Volume Unloading di baris Selisih Volume
- AC-08.06 — Mengisi baris Density dengan bilangan 0
- AC-08.07 — Section 3 terbuka setelah Section 2 selesai

### US-09 — Upload Lampiran SPK (Fieldman 2)

- AC-09.01 — Melihat windows file explorer terbuka untuk upload file lampiran
- AC-09.02 — Upload lampiran untuk setiap kategori
- AC-09.03 — Tombol Select File berubah menjadi Change File ketika berhasil upload file lampiran SPK
- AC-09.04 — Beberapa kategori tidak dapat menampung multiple files
- AC-09.05 — Kategori Lain-Lain dapat menampung multiple files
- AC-09.06 — Upload lampiran SPK dengan format file selain pdf
- AC-09.07 — Upload file lampiran SPK dengan ukuran file melebihi 5 MB
- AC-09.08 — Mengganti file yang sudah diupload dengan file lain
- AC-09.09 — Tombol Simpan aktif setelah upload lengkap
- AC-09.10 — Melihat notifikasi success setelah berhasil menyimpan lampiran SPK
- AC-09.11 — Tombol Kirim aktif setelah berhasil menyimpan lampiran SPK
- AC-09.12 — Redirect ke halaman Surat Perintah Kerja (SPK) yang berstatus Done setelah berhasil memproses SPK
- AC-09.13 — Melihat notifikasi success setelah submit SPK
- AC-09.14 — SPK berpindah ke halaman Surat Perintah Kerja (SPK) yang berstatus Done
- AC-09.15 — Nomor SPK ditambah prefix sesuai jenis order

### US-14 — Melihat Riwayat Perubahan Data SPK (Super Admin)

- AC-14.01 — Mengakses halaman menu Edit History
- AC-14.02 — Filter tampilan daftar Edit History berdasarkan Record ID
- AC-14.03 — Filter tampilan daftar Edit History berdasarkan Date Range
- AC-14.04 — Export tabel detail perubahan SPK ke dalam format file Excel

## Sprint 3

**Goal:** Super Admin adds "Uang Jalan Tambahan" on redeemed work orders. "Detail SPK" and "Riwayat Pencairan" are complete. "Edit SPK" covers every role-and-status combination.

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-3.md)

### US-05 — Menambah Uang Jalan (Super Admin)

- AC-05.01 — Melihat tombol Penambah UJ muncul di kolom Action ketika Uang Jalan dari SPK yang dibuat sudah dicairkan
- AC-05.02 — Mengkases halaman edit untuk menambahkan Uang Jalan
- AC-05.03 — Menambah uang jalan dari SPK dengan uang jalan yang sudah dicairkan
- AC-05.04 — Redirect ke halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing setelah berhasil menambah uang jalan
- AC-05.05 — Melihat notifikasi success setelah berhasil mengirim data penambahan uang jalan
- AC-05.06 — Tombol Print Voucher UJ Tambahan muncul di kolom Action
- AC-05.07 — Total uang jalan terakumulasi

### US-10 — Mengedit SPK (Fieldman 1, Fieldman 2, Super Admin)

- AC-10.01 — Membuka form Edit SPK
- AC-10.02 — Fieldman1 mengedit field SPK yang diizinkan
- AC-10.03 — Super Admin dapat mengedit seluruh field SPK yang berstatus Ongoing
- AC-10.04 — Membuka halaman Edit SPK yang berstatus Done
- AC-10.05 — Super Admin dapat edit semua field pada Section I - Detail SPK 1 untuk SPK berstatus Done
- AC-10.06 — Super Admin tidak dapat mengedit field "Uang Jalan Dimuka" jika status sudah Terbayar
- AC-10.07 — Fieldman 2 dapat mengedit SPK di Section II dan Section III
- AC-10.08 — Keterangan status voucher uang jalan SPK di halaman Edit SPK
- AC-10.09 — Mengaktifkan field yang akan diedit
- AC-10.10 — Tombol dengan icon pensil (edit) berubah menjadi tombol dengan icon checklist (simpan)
- AC-10.11 — Menyimpan perubahan data dari field yang diedit
- AC-10.12 — Menyimpan perubahan data secara keseluruhan
- AC-10.13 — Tombol Kirim aktif setelah berhasil menyimpan perubahan SPK
- AC-10.14 — Mengirimkan perubahan data setelah berhasil menyimpan data
- AC-10.15 — Redirect ke halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing ataupun Done setelah berhasil mengirim perubahan SPK di masing-masing status
- AC-10.16 — Perubahan tercatat di Edit History

### US-12 — Mencetak Voucher Uang Jalan Tambahan (Fieldman 1, Super Admin)

- AC-12.01 — Melihat tombol Print Voucher UJ Tambahan muncul di kolom Action dari SPK
- AC-12.02 — Mencetak voucher uang jalan tambahan
- AC-12.03 — Pencetakan Voucher Uang Jalan Tambahan tercatat di riwayat pencairan
- AC-12.04 — Voucher Uang Jalan Tambahan memiliki QR Code yang berbeda dan terpisah dari Voucher Uang Jalan
- AC-12.05 — Voucher Uang Jalan Tambahan dan Voucher Uang Jalan dicairkan secara terpisah

### US-17 — User Management (Super Admin)

- AC-17.01 — Mengakses menu Manajemen User
- AC-17.02 — Melihat modal Tambah User
- AC-17.03 — Menambahkan pengguna baru
- AC-17.04 — Menambahkan pengguna baru dengan username yang sudah pernah ditambahkan sebelumnya
- AC-17.05 — Melihat modal Edit User
- AC-17.06 — Mengubah data pengguna
- AC-17.07 — Melihat modal konfirmasi penghapusan data pengguna
- AC-17.08 — Menghapus pengguna dari sistem
- AC-17.09 — Membatalkan penghapusan pengguna dari sistem
- AC-17.10 — Menghapus pengguna ketika pengguna masih mengakses aplikasi
- AC-17.11 — Pengguna otomatis keluar dari aplikasi ketika akun berhasil dihapus oleh Super Admin

### US-18 — Master Data Pelanggan (Super Admin)

- AC-18.01 — Mengakses menu Data Pelanggan
- AC-18.02 — Melihat modal Tambah Pelanggan
- AC-18.03 — Menambahkan data pelanggan baru
- AC-18.04 — Download file template
- AC-18.05 — Melihat windows file explorer terbuka untuk upload file data pelanggan
- AC-18.06 — Menambahkan data pelanggan baru dengan import file
- AC-18.07 — Upload file data pelanggan dengan format file selain excel
- AC-18.08 — Upload file data pelanggan dengan ukuran file lebih besar daru
- AC-18.09 — Melihat kolom Kode ID Pelanggan terisi secara otomatis ketika berhasil menambahkan pelanggan baru
- AC-18.10 — Menambahkan data pelanggan baru dengan nama pelanggan yang pernah ditambahkan
- AC-18.11 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database
- AC-18.12 — Melihat modal Edit Pelanggan
- AC-18.13 — Mengubah data pelanggan
- AC-18.14 — Melihat modal konfirmasi penghapusan data pelanggan
- AC-18.15 — Menghapus data pelanggan dari sistem
- AC-18.16 — Membatalkan penghapusan data pelanggan dari sistem
- AC-18.17 — Export tabel data Pelanggan
- AC-18.18 — Melihat isi dari kolom Nama Pelanggan dan Inisial terisi informasi dengan huruf kapital

### US-19 — Master Data Barang dan Jasa (Super Admin)

- AC-19.01 — Mengakses halaman menu Data Barang dan Jasa
- AC-19.02 — Melihat modal Tambah Barang Jasa Baru
- AC-19.03 — Melihat list dari dropdown Kategori Barang Jasa
- AC-19.04 — Menambahkan barang dan jasa baru
- AC-19.05 — Menambahkan barang dan jasa baru dengan Kode ID Barang yang sudah ditambahkan sebelumnya
- AC-19.06 — Kode ID Barang bersifat case insensitive
- AC-19.07 — Kode ID Barang secara otomatis tersimpan dengan huruf kapital
- AC-19.08 — Download file template
- AC-19.09 — Melihat windows file explorer terbuka untuk upload file data barang dan jasa
- AC-19.10 — Menambahkan data barang dan jasa baru dengan import file
- AC-19.11 — Upload file data barang dan jasa dengan format file selain excel
- AC-19.12 — Upload file data barang dan jasa dengan ukuran file lebih besar dari 5 MB
- AC-19.13 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database
- AC-19.14 — Melihat modal Edit Barang Jasa
- AC-19.15 — Mengubah data barang dan jasa yang sudah tersimpan
- AC-19.16 — Melihat modal konfirmasi penghapusan data
- AC-19.17 — Menghapus data barang dan jasa
- AC-19.18 — Batal menghapus data barang dan jasa
- AC-19.19 — Export tabel data Barang dan Jasa
- AC-19.20 — Informasi yang dimasukkan secara otomatis tersimpan dengan huruf kapital
- AC-19.21 — Menambahkan barang dan jasa baru dengan Nama Barang dan Jasa yang sudah ditambahkan sebelumnya

### US-26 — Enhancement : Format SPK dan Voucher Uang Jalan (Fieldman 1)

- AC-26.01 — Melihat format Voucher Uang Jalan yang akan dicetak
- AC-26.02 — Mencetak kembali voucher uang jalan
- AC-26.03 — Melihat format SPK yang akan dicetak

## Sprint 4

**Goal:** Super Admin manages every master-data entity end-to-end.

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-4.md)

### US-11 — Melihat Detail SPK (Fieldman 1, Fieldman 2, Super Admin)

- AC-11.01 — Melihat halaman Detail SPK yang berstatus Ongoing
- AC-11.02 — Melihat halaman Detail SPK yang berstatus Ready To Process
- AC-11.03 — Melihat halaman Detail SPK yang berstatus Done
- AC-11.04 — Melihat status voucher uang jalan di halaman detail SPK
- AC-11.05 — Melihat status voucher uang jalan tambahan di halaman detail SPK
- AC-11.06 — Melihat informasi riwayat pencairan uang jalan

### US-20 — Master Data Lokasi (Super Admin)

- AC-20.01 — Mengakses menu Data Lokasi
- AC-20.02 — Melihat modal Tambah Lokasi Baru
- AC-20.03 — Menambahkan lokasi baru
- AC-20.04 — Data tersimpan dengan huruf kapital
- AC-20.05 — Download file template
- AC-20.06 — Melihat windows file explorer untuk upload file data lokasi baru
- AC-20.07 — Menambahkan data lokasi baru dengan import file
- AC-20.08 — Upload file data lokasi baru dengan format file selain Excel
- AC-20.09 — Upload file data lokasi baru dengan ukuran file lebih dari 5 MB
- AC-20.10 — Validasi jika data yang diupload duplikat dengan data yang tersimpan di database
- AC-20.11 — Menambahkan lokasi baru dengan nama lokasi yang sudah pernah ditambahkan sebelumnya
- AC-20.12 — Menambahkan lokasi baru dengan Kode ID Lokasi yang sudah pernah ditambahkan sebelumnya
- AC-20.13 — Melihat modal Edit Lokasi
- AC-20.14 — Mengubah data lokasi
- AC-20.15 — Melihat modal konfirmasi penghapusan lokasi
- AC-20.16 — Menghapus lokasi
- AC-20.17 — Membatalkan penghapusan lokasi
- AC-20.18 — Export tabel data Lokasi
- AC-20.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai

### US-21 — Master Data Uang Jalan (Super Admin)

- AC-21.01 — Mengakses menu Daftar Uang Jalan
- AC-21.02 — Melihat modal Tambah Uang Jalan
- AC-21.03 — Menambahkan aturan uang jalan baru
- AC-21.04 — Data tersimpan dengan huruf kapital
- AC-21.05 — Menambahkan aturan uang jalan baru dengan memasukkan lokasi asal, lokasi tujuan dan kategori kendaraan yang sama persis dengan yang sudah ditambahkan
- AC-21.06 — Download file template uang jalan
- AC-21.07 — Melihat windows explorer untuk dapat upload file uang jalan
- AC-21.08 — Menambahkan aturan uang jalan baru dengan import file
- AC-21.09 — Upload file aturan uang jalan baru dengan format file selain Excel
- AC-21.10 — Upload file aturan uang jalan baru dengan ukuran file lebih dari 5 MB
- AC-21.11 — Validasi duplikasi data dari file yang diupload dengan data yang tersimpan di database
- AC-21.12 — Melihat modal Edit Uang Jalan
- AC-21.13 — Mengubah aturan uang jalan
- AC-21.14 — Melihat modal konfirmasi penghapusan uang jalan
- AC-21.15 — Menghapus aturan uang jalan
- AC-21.16 — Membatalkan penghapusan aturan uang jalan
- AC-21.17 — Export tabel Uang Jalan
- AC-21.18 — Gagal upload file template karena file kosong dan/atau tidak sesuai
- AC-21.19 — Menginputkan lokasi asal dan lokasi tujuan dengan nama lokasi yang sama

### US-22 — Master Data Pemasok (Super Admin)

- AC-22.01 — Mengakses menu Data Pemasok
- AC-22.02 — Melihat modal Tambah Pemasok Baru
- AC-22.03 — Menambahkan pemasok baru
- AC-22.04 — Data tersimpan dengan huruf kapital
- AC-22.05 — Melihat Kode ID Pemasok sudah auto-generated
- AC-22.06 — Menambahkan pemasok baru dengan nama pemasok yang sudah ditambahkan sebelumnya
- AC-22.07 — Download file template
- AC-22.08 — Melihat windows file explorer untuk upload file data pemasok baru
- AC-22.09 — Menambahkan pemasok baru dengan import file
- AC-22.10 — Upload file dengan format file selain Excel
- AC-22.11 — Upload file dengan ukuran lebih dari 5 MB
- AC-22.12 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database
- AC-22.13 — Melihat modal Edit Pemasok
- AC-22.14 — Mengubah data pemasok
- AC-22.15 — Melihat modal konfirmasi penghapusan data pemasok
- AC-22.16 — Menghapus data pemasok
- AC-22.17 — Membatalkan penghapusan data pemasok
- AC-22.18 — Export tabel daftar pemasok
- AC-22.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai
- AC-22.20 — Menambahkan pemasok baru dengan Insial Pemasok yang sama

### US-23 — Master Data Kendaraan (Super Admin)

- AC-23.01 — Mengakses menu Data Kendaraan
- AC-23.02 — Melihat modal Tambah Kendaraan Baru
- AC-23.03 — Melihat isi list dropdown Kategori Kendaraan
- AC-23.04 — Menambah kendaraan baru
- AC-23.05 — Data tersimpan dengan huruf kapital
- AC-23.06 — Dropdown Nama Pemasok Kendaraan menjadi disable ketika jenis kendaraan yang dipilih adalah kendaraan internal
- AC-23.07 — Menambah kendaraan baru dengan Nopol Kendaraan yang sudah ditambahkan
- AC-23.08 — Download file template
- AC-23.09 — Melihat windows file explorer untuk upload file data kendaraan baru
- AC-23.10 — Menambahkan kendaraan baru dengan import file
- AC-23.11 — Upload file dengan format file selain Excel
- AC-23.12 — Upload file dengan ukuran lebih dari 5 MB
- AC-23.13 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database
- AC-23.14 — Melihat modal Edit Data Kendaraan
- AC-23.15 — Mengubah data kendaraan yang sudah ditambahkan
- AC-23.16 — Melihat modal penghapusan data kendaraan
- AC-23.17 — Menghapusa data kendaraan
- AC-23.18 — Membatalkan penghapusan data kendaraan
- AC-23.19 — Export tabel daftar kendaraan
- AC-23.20 — Gagal upload file template karena file kosong dan/atau tidak sesuai

### US-24 — Master Data Supir (Super Admin)

- AC-24.01 — Mengakses menu Data Sopir
- AC-24.02 — Melihat modal Tambah Sopir Baru
- AC-24.03 — Menambahkan data sopir baru
- AC-24.04 — Data tersimpan dengan huruf kapital
- AC-24.05 — Menambahkan data sopir baru dengan nama sopir yang sama
- AC-24.06 — Menambahkan data sopir baru dengan Kode ID Sopir yang sama dan Nama Sopir yang berbeda
- AC-24.07 — Download file template
- AC-24.08 — Melihat windows file explorer untuk upload file data sopir baru
- AC-24.09 — Menambahkan sopir baru dengan import file
- AC-24.10 — Upload file dengan format file selain Excel
- AC-24.11 — Upload file dengan ukuran lebih dari 5 MB
- AC-24.12 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database
- AC-24.13 — Melihat modal Edit Data Sopir
- AC-24.14 — Mengubah data sopir
- AC-24.15 — Melihat modal konfirmasi penghapusan data supir yang sudah ditambahkan
- AC-24.16 — Menghapus data sopir yang dipilih
- AC-24.17 — Membatalkan penghapusan data sopir
- AC-24.18 — Export tabel daftar sopir
- AC-24.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai

### US-25 — Master Data Kategori (Super Admin)

- AC-25.01 — Mengakses menu Manajemen Kategori
- AC-25.02 — Melihat modal Tambah Kategori Baru
- AC-25.03 — Melihat daftar dropdown Pilih Kategori
- AC-25.04 — Menambahkan kategori baru
- AC-25.05 — Data tersimpan dengan huruf kapital
- AC-25.06 — Menambahkan nama kategori baru yang sama di jenis kategori
- AC-25.07 — Download file template
- AC-25.08 — Melihat windows file explorer untuk upload file kategori baru
- AC-25.09 — Menambahkan kategori baru dengan import file
- AC-25.10 — Upload file dengan format file selain Excel
- AC-25.11 — Upload file dengan ukuran lebih dari 5 MB
- AC-25.12 — Melihat validasi dari sistem ketika file yang diupload memiliki data yang sama dengan data yang ada di database
- AC-25.13 — Melihat modal Edit Kategori
- AC-25.14 — Mengubah data kategori
- AC-25.15 — Melihat modal konfirmasi penghapusan kategori yang sudah ditambahkan
- AC-25.16 — Menghapus data kategori yang dipilih
- AC-25.17 — Membatalkan penghapusan kategori
- AC-25.18 — Export tabel daftar kategori
- AC-25.19 — Gagal upload file template karena file kosong dan/atau tidak sesuai

### US-27 — Enhancement : Login Akun Sebagai Kasir (Kasir)

- AC-27.01 — Login sukses sebagai Kasir
- AC-27.02 — Login sukses sebagai Kasir dalam tampilan mobile

### US-28 — Melihat Riwayat Pencairan Voucher Uang Jalan (Kasir)

- AC-28.01 — Mengakses halaman Pencairan Uang Jalan
- AC-28.02 — Melihat section scan voucher uang jalan
- AC-28.03 — Melihat format tabel riwayat pencairan
- AC-28.04 — Mengakses halaman Riwayat Pencairan sebagai Kasir dalam tampilan mobile

### US-29 — Scan Voucher Uang Jalan (Kasir)

- AC-29.01 — Mengakses Scan voucher uang jalan
- AC-29.02 — Melakukan scan voucher uang jalan
- AC-29.03 — Melihat notifikasi sukses ketika sistem berhasil membaca QR Code voucher uang jalan
- AC-29.04 — Menyetujui pencairan voucher uang jalan
- AC-29.05 — Melihat notifikasi sukses melakukan pencairan uang jalan
- AC-29.06 — Voucher Uang Jalan yang berhasil dicairkan akan masuk ke riwayat pencairan untuk seluruh role
- AC-29.07 — Perubahan status di halaman Detail SPK dari voucher uang jalan yang sudah berhasil dicairkan
- AC-29.08 — Informasi voucher uang jalan diperbaharui setiap scan voucher uang jalan
- AC-29.09 — Melihat notifikasi gagal ketika melakukan scan kembali voucher Uang Jalan yang sudah pernah dicairkan
- AC-29.10 — Melihat informasi voucher uang jalan dari voucher yang sudah dicairkan
- AC-29.11 — Membatalkan pencairan voucher uang jalan
- AC-29.12 — Gagal mencairkan voucher uang jalan yang sudah tidak berlaku karena voucher uang jalan sudah diperbaharui
- AC-29.13 — Scan sembarang QR Code di luar dari QR Code voucher uang jalan
- AC-29.14 — Melakukan scan voucher uang jalan dengan alat atau sistem di luar dari milik BDS
- AC-29.15 — Melihat konfirmasi perizinan kamera ketika pertama kali mengakses sistem
- AC-29.16 — Memberikan akses izin kamera
- AC-29.17 — Melihat notifikasi ketika device yang digunakan tidak memiliki kamera
