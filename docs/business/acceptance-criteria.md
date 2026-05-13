# Acceptance Criteria — Index

This file is an index. The full Given/When/Then bodies live in the per-sprint files under [`acceptance-criteria-breakdown/`](acceptance-criteria-breakdown/). Each entry below lists `AC-ID — Scenario` with the user story id; click through to the sprint file for the full scenario.

Format: every AC body uses Gherkin (Given / When / Then) inside a code fence, grouped under its user story.

## Sprints at a Glance

| Sprint | Focus                               | User Stories                                    | AC Count | File                                                                                             |
| ------ | ----------------------------------- | ----------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| 1      | Create SPK + Login + List shells    | US-01, US-02, US-03, US-04, US-13, US-15, US-16 | 55       | [acceptance-criteria-sprint-1.md](acceptance-criteria-breakdown/acceptance-criteria-sprint-1.md) |
| 2      | Selesai + Proses SPK + Audit        | US-06, US-07, US-08, US-09, US-14               | 33       | [acceptance-criteria-sprint-2.md](acceptance-criteria-breakdown/acceptance-criteria-sprint-2.md) |
| 3      | Edit SPK + Detail SPK + UJ Tambahan | US-05, US-10, US-11, US-12                      | 34       | [acceptance-criteria-sprint-3.md](acceptance-criteria-breakdown/acceptance-criteria-sprint-3.md) |
| 4      | Master Data (CRUD)                  | US-17, US-18, US-19, US-20, US-21, US-22, US-23 | (TBD)    | [acceptance-criteria-sprint-4.md](acceptance-criteria-breakdown/acceptance-criteria-sprint-4.md) |

## Sprint 1 — Create SPK + Login + List shells

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-1.md)

### US-01 Membuat SPK Baru (Fieldman 1)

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
- AC-01.14 — Melihat field Tanggal Order menunjukkan tanggal saat pengguna membuat SPK
- AC-01.15 — SPK muncul dengan field Created Date terisi dengan tanggal pembuatan SPK
- AC-01.16 — SPK yang baru dibuat dan belum diedit memiliki field Updated Date yang belum terisi
- AC-01.17 — Field Material dan No. DO bersifat opsional saat pilih Jenis Order Trucking Only
- AC-01.18 — Field Material dan No. DO bersifat mandatory saat pilih Jenis Order Trucking & Material
- AC-01.19 — Melihat validasi error untuk No. Surat Jalan yang sudah pernah digunakan
- AC-01.20 — Melihat validasi error No. DO yang sudah pernah digunakan
- AC-01.21 — Melihat validasi error Surat Jalan dan No. DO yang sudah pernah digunakan

> Note: AC-01.13 is not present in the source; numbering skips from .12 to .14.

### US-02 Mengisi Data di Field Auto Complete (Fieldman 1)

- AC-02.01 — Filter list pelanggan di field Nama Pelanggan berdasarkan kata kunci
- AC-02.03 — Memilih pelanggan dari hasil filter
- AC-02.04 — Filter list lokasi di field Lokasi Asal dan Lokasi Tujuan berdasarkan kata kunci
- AC-02.05 — Memilih lokasi dari hasil filter
- AC-02.06 — Filter list nama sopir di field Nama Sopir berdasarkan kata kunci
- AC-02.07 — Memilih sopir dari hasil filter
- AC-02.08 — Filter pencarian bersifat case insensitive untuk setiap field auto complete
- AC-02.09 — Hasil pencarian kosong jika data tidak ditemukan
- AC-02.10 — Menghapus input untuk melihat semua data kembali

> Note: AC-02.02 is not present in the source; numbering jumps from .01 to .03.

### US-03 Mengisi Uang Jalan Otomatis (Fieldman 1)

- AC-03.01 — Auto-fill di field uang jalan dari database relasi lokasi
- AC-03.02 — Field uang jalan menjadi read-only setelah auto-fill
- AC-03.03 — Nilai uang jalan update otomatis jika lokasi diubah
- AC-03.04 — SPK tersimpan tanpa uang jalan jika checkbox Uang Jalan Dimuka tidak dicentang
- AC-03.05 — Tidak ada voucher uang jalan yang dicetak jika uang jalan tidak diisi
- AC-03.06 — Melihat tombol aktif yang bisa diakses di kolom Action setelah membuat SPK dengan tanpa Uang Jalan Dimuka

### US-04 Mencetak SPK dan Voucher Uang Jalan (Fieldman 1)

- AC-04.01 — Mencetak 2 lembar dokumen SPK
- AC-04.02 — Mencetak 1 lembar Voucher Uang Jalan
- AC-04.03 — Melihat format Voucher Uang Jalan yang akan dicetak
- AC-04.04 — Melihat format SPK yang akan dicetak
- AC-04.05 — Tombol Cetak disabled sebelum SPK disimpan dan dikirim

### US-13 Sub-menu SPK per-Status (Fieldman 1, Fieldman 2, Super Admin)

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

### US-15 Login Akun (Fieldman 1, Fieldman 2, Super Admin)

- AC-15.01 — Login Akun Berhasil
- AC-15.02 — Melihat notifikasi success login
- AC-15.03 — Login Akun Gagal karena salah memasukkan username dan/atau password

> Note: source had three rows all labeled AC-15.01; renumbered to AC-15.01, AC-15.02, AC-15.03 so each scenario has a unique id.

### US-16 Logout Akun (Fieldman 1, Fieldman 2, Super Admin)

- AC-16.01 — Logout Akun

---

## Sprint 2 — Selesai + Proses SPK + Audit

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-2.md)

### US-06 Menyelesaikan SPK (Status Ready) (Fieldman 2)

- AC-06.01 — Status SPK berubah dari Ongoing ke Ready To Process
- AC-06.02 — Supir menjadi Available setelah SPK berubah ke status Ready To Process
- AC-06.03 — Kendaraan menjadi Available setelah SPK berubah ke status Ready To Process
- AC-06.04 — Tombol Action berubah setelah status Ready To Process

### US-07 Mengedit SPK saat Proses SPK (Fieldman 2)

- AC-07.01 — Membuka halaman Proses SPK
- AC-07.02 — Semua data SPK ditampilkan di Section I
- AC-07.03 — Mengedit detail SPK
- AC-07.04 — Melihat field dari form SPK yang dapat diedit
- AC-07.05 — Mengaktifikan field yang akan diedit
- AC-07.06 — Tombol pensil berubah menjadi tombol checklist
- AC-07.07 — Menyimpan hasil pengeditan dari field yang saya edit
- AC-07.08 — Menyimpan hasil pengeditan detail SPK secara keseluruhan
- AC-07.09 — Kembali ke halaman Proses SPK setelah menyimpan dan mengirim hasil pengeditan detail SPK I
- AC-07.10 — Menyelesaikan pemeriksaan data SPK di Section I

### US-08 Memproses SPK (Input Detail SPK 2) (Fieldman 2)

- AC-08.01 — Melihat isi form di dalam accordion list dari Section II - Detail SPK 2
- AC-08.02 — Mengisi Detail SPK di section II dengan data volume
- AC-08.03 — Melihat hasil kalkulasi otomatis Volume Loading di kolom Kubikasi (M3)
- AC-08.04 — Melihat hasil kalkulasi otomatis Volume Unloading di kolom Kubikasi M3 dan Selisih
- AC-08.05 — Melihat hasil kalkulasi Volume Loading dan Volume Unloading di baris Selisih Volume
- AC-08.06 — Section 3 terbuka setelah Section 2 selesai

### US-09 Upload Lampiran SPK (Fieldman 2)

- AC-09.01 — Upload lampiran untuk setiap kategori
- AC-09.02 — Kategori Lain-Lain dapat menampung multiple files
- AC-09.03 — Tombol Simpan aktif setelah upload lengkap
- AC-09.04 — Melihat notifikasi success setelah berhasil menyimpan lampiran SPK
- AC-09.05 — Tombol Kirim aktif setelah berhasil menyimpan lampiran SPK
- AC-09.06 — Redirect ke halaman SPK Done setelah berhasil memproses SPK
- AC-09.07 — Melihat notifikasi success setelah submit SPK
- AC-09.08 — SPK berpindah ke halaman SPK berstatus Done
- AC-09.09 — Nomor SPK ditambah prefix sesuai jenis order

### US-14 Melihat Riwayat Perubahan Data SPK (Fieldman 1, Fieldman 2, Super Admin)

- AC-14.01 — Mengakses halaman menu Edit History
- AC-14.02 — Filter tampilan daftar Edit History berdasarkan Record ID
- AC-14.03 — Filter tampilan daftar Edit History berdasarkan Date Range
- AC-14.04 — Export tabel detail perubahan SPK ke dalam format file Excel

---

## Sprint 3 — Edit SPK + Detail SPK + UJ Tambahan

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-3.md)

### US-05 Menambah Uang Jalan (Super Admin)

- AC-05.01 — Melihat tombol Penambah UJ muncul di kolom Action ketika Uang Jalan dari SPK sudah dicairkan
- AC-05.02 — Mengakses halaman edit untuk menambahkan Uang Jalan
- AC-05.03 — Menambah uang jalan dari SPK dengan uang jalan yang sudah dicairkan
- AC-05.04 — Redirect ke halaman SPK Ongoing setelah berhasil menambah uang jalan
- AC-05.05 — Melihat notifikasi success setelah berhasil mengirim data penambahan uang jalan
- AC-05.06 — Tombol Print Voucher UJ Tambahan muncul di kolom Action
- AC-05.07 — Total uang jalan terakumulasi

### US-10 Mengedit SPK (Fieldman 1, Fieldman 2, Super Admin)

- AC-10.01 — Membuka form Edit SPK
- AC-10.02 — Fieldman 1 mengedit field SPK yang diizinkan
- AC-10.03 — Super Admin dapat mengedit seluruh field SPK yang berstatus Ongoing
- AC-10.04 — Membuka halaman Edit SPK yang berstatus Done
- AC-10.05 — Super Admin dapat edit semua field pada Section I untuk SPK berstatus Done
- AC-10.06 — Super Admin tidak dapat mengedit field "Uang Jalan Dimuka" jika status sudah Terbayar
- AC-10.07 — Fieldman 2 dapat mengedit SPK di Section II dan Section III
- AC-10.08 — Keterangan status voucher uang jalan SPK di halaman Edit SPK
- AC-10.09 — Mengaktifkan field yang akan diedit
- AC-10.10 — Tombol pensil berubah menjadi tombol checklist
- AC-10.11 — Menyimpan perubahan data dari field yang diedit
- AC-10.12 — Menyimpan perubahan data secara keseluruhan
- AC-10.13 — Tombol Kirim aktif setelah berhasil menyimpan perubahan SPK
- AC-10.14 — Mengirimkan perubahan data setelah berhasil menyimpan data
- AC-10.15 — Redirect ke halaman SPK Ongoing/Done setelah berhasil mengirim perubahan SPK
- AC-10.16 — Perubahan tercatat di Edit History

### US-11 Melihat Detail SPK (Fieldman 1, Fieldman 2, Super Admin)

- AC-11.01 — Melihat halaman Detail SPK yang berstatus Ongoing
- AC-11.02 — Melihat halaman Detail SPK yang berstatus Ready To Process
- AC-11.03 — Melihat halaman Detail SPK yang berstatus Done
- AC-11.04 — Melihat status voucher uang jalan di halaman detail SPK
- AC-11.05 — Melihat status voucher uang jalan tambahan di halaman detail SPK
- AC-11.06 — Melihat informasi riwayat pencairan uang jalan

### US-12 Mencetak Voucher Uang Jalan Tambahan (Fieldman 1, Super Admin)

- AC-12.01 — Melihat tombol Print Voucher UJ Tambahan muncul di kolom Action dari SPK
- AC-12.02 — Mencetak voucher uang jalan tambahan
- AC-12.03 — Pencetakan Voucher Uang Jalan Tambahan tercatat di riwayat pencairan
- AC-12.04 — Voucher Uang Jalan Tambahan memiliki QR Code yang berbeda dan terpisah dari Voucher Uang Jalan
- AC-12.05 — Voucher Uang Jalan Tambahan dan Voucher Uang Jalan dicairkan secara terpisah

---

## Sprint 4 — Master Data

[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-sprint-4.md)

Detailed ACs for US-17 through US-23 have not yet been authored by the product owner. Sprint 4 task cards are scoped against the user-story titles and the API spec at [`../api-specs/07-master-data.md`](../api-specs/07-master-data.md).

- US-17 User Management (Super Admin)
- US-18 Master Data Pelanggan (Super Admin)
- US-19 Master Data Material (Super Admin)
- US-20 Master Data Lokasi (Super Admin)
- US-21 Master Data Uang Jalan (Super Admin)
- US-22 Master Data Kendaraan (Super Admin)
- US-23 Master Data Driver (Super Admin)

---

## Format Conventions

- **AC-ID** is `AC-<US-number>.<sequence>` and is stable across sprint files. Other docs (TASK_BREAKDOWN.md, api-specs, technical-specs) reference these ids verbatim.
- **Bodies** use Gherkin (`Given … When … Then …` with `And` continuations) inside a ` ```gherkin ` fence.
- **Per-user-story heading**: `## US-XX — <Title> (<Persona>)` appears once per user story in the sprint file. AC entries follow as `### AC-XX.YY — <Scenario>`.
- **UI labels** (Bahasa Indonesia) are quoted; all field names follow the GLOSSARY mapping to English schema columns.
