# User Stories

Format per entry: `### US-XX — <Title>` then `Persona`, `Action`, `Business value`.

---

### US-01 — Membuat SPK Baru

- **Persona:** Fieldman 1
- **Action:** membuat SPK baru dengan mengisi form SPK
- **Business value:** Proses pengiriman dimulai dengan dokumentasi lengkap
- **Sprint:** Sprint 1

### US-02 — Mengisi Data di Field Auto Complete

- **Persona:** Fieldman 1
- **Action:** Mencari data master dengan mengetik kata kunci
- **Business value:** Pencarian data lebih cepat dan akurat
- **Sprint:** Sprint 1

### US-03 — Mengisi Uang Jalan Otomatis

- **Persona:** Fieldman 1
- **Action:** Mendapatkan nilai uang jalan otomatis berdasarkan relasi lokasi
- **Business value:** Uang jalan konsisten sesuai database
- **Sprint:** Sprint 1

### US-04 — Mencetak SPK dan Voucher Uang Jalan

- **Persona:** Fieldman 1
- **Action:** Mencetak dokumen SPK dan voucher uang jalan setelah simpan
- **Business value:** Dokumentasi fisik tersedia untuk supir
- **Sprint:** Sprint 1

### US-05 — Menambah Uang Jalan

- **Persona:** Super Admin
- **Action:** Mengubah uang jalan jika ada perubahan rute
- **Business value:** Perubahan biaya terdokumentasi dengan approval
- **Sprint:** Sprint 3

### US-06 — Menyelesaikan SPK (Status Ready)

- **Persona:** Fieldman 2
- **Action:** Mengubah status SPK dari Ongoing ke Ready To Process
- **Business value:** Supir dan kendaraan kembali available
- **Sprint:** Sprint 2

### US-07 — Mengedit SPK saat Proses SPK

- **Persona:** Fieldman 2
- **Action:** Mengubah data SPK yang sudah disimpan saat sedang memproses SPK
- **Business value:** Data SPK yang tidak sesuai bisa diperbaharui
- **Sprint:** Sprint 2

### US-08 — Memproses SPK (Input Detail SPK 2)

- **Persona:** Fieldman 2
- **Action:** Mengisi Detail SPK 2 dengan data volume dan tanggal selesai
- **Business value:** Data pengiriman lengkap untuk finance
- **Sprint:** Sprint 2

### US-09 — Upload Lampiran SPK

- **Persona:** Fieldman 2
- **Action:** Mengupload dokumen pendukung SPK
- **Business value:** Bukti fisik tersimpan dalam sistem
- **Sprint:** Sprint 2

### US-10 — Mengedit SPK

- **Persona:** Fieldman 1, Fieldman 2, Super Admin
- **Action:** Mengedit data SPK sesuai permission role
- **Business value:** Data dapat dikoreksi dengan audit trail
- **Sprint:** Sprint 3

### US-11 — Melihat Detail SPK

- **Persona:** Fieldman 1, Fieldman 2, Super Admin
- **Action:** Melihat detail informasi dari SPK yang sudah dibuat dan disimpan di masing-masing status proses
- **Business value:** Mengetahui informasi SPK yang sudah dibuat
- **Sprint:** Sprint 4

### US-12 — Mencetak Voucher Uang Jalan Tambahan

- **Persona:** Fieldman 1, Super Admin
- **Action:** Mencetak voucher uang jalan tambahan yang sudah dibuat oleh super admin
- **Business value:** dokumentasi fisik berupa voucher uang jalan tambahan dapat tersedia untuk supir yang bertugas
- **Sprint:** Sprint 3

### US-13 — Sub-menu SPK per-Status

- **Persona:** Fieldman 1, Fieldman 2, Super Admin
- **Action:** Melihat proses SPK berdasarkan masing-masing status SPK
- **Business value:** proses SPK dapat dilihat dari masing-masing status, tidak tercampur dengan status yang lain
- **Sprint:** Sprint 1

### US-14 — Melihat Riwayat Perubahan Data SPK

- **Persona:** Super Admin
- **Action:** Melihat perubahan data yang dilakukan dalam proses SPK yang berkaitan dengan masing-masiing role
- **Business value:** Dapat melacak pengguna yang melakukan perubahan data di dalam proses SPK
- **Sprint:** Sprint 2

### US-15 — Login Akun

- **Persona:** Fieldman 1, Fieldman 2, Super Admin
- **Action:** Memasukkan akun terdaftar ke sistem untuk bisa mengakses sistem
- **Business value:** Melindungi data pribadi pengguna dan memastikan akses sistem hanya dilakukan oleh pihak berwenang.
- **Sprint:** Sprint 1

### US-16 — Logout Akun

- **Persona:** Fieldman 1, Fieldman 2, Super Admin
- **Action:** Keluar dari sistem yang sedang digunakan
- **Business value:** Menjamin keamanan sesi pengguna dan mencegah penyalahgunaan akun pada perangkat yang digunakan.
- **Sprint:** Sprint 1

### US-17 — User Management

- **Persona:** Super Admin
- **Action:** Mengelola data pengguna, hak akses, dan role (menambah, mengubah, menonaktifkan pengguna)
- **Business value:** Mengontrol hak akses dan menjaga keamanan sistem
- **Sprint:** Sprint 3

### US-18 — Master Data Pelanggan

- **Persona:** Super Admin
- **Action:** Menambah, mengubah, dan melihat daftar pelanggan (konsumen/perusahaan)
- **Business value:** Memastikan data pelanggan terpusat dan standar
- **Sprint:** Sprint 3

### US-19 — Master Data Barang dan Jasa

- **Persona:** Super Admin
- **Action:** Mengelola daftar layanan atau barang yang dapat ditangani
- **Business value:** Mempermudah pencatatan layanan pada pembuatan SPK
- **Sprint:** Sprint 3

### US-20 — Master Data Lokasi

- **Persona:** Super Admin
- **Action:** Menambah, mengubah, dan mengelola titik lokasi asal dan tujuan pengiriman
- **Business value:** Menjaga konsistensi data rute dan mempermudah pengisian SPK
- **Sprint:** Sprint 4

### US-21 — Master Data Uang Jalan

- **Persona:** Super Admin
- **Action:** Mengelola tarif uang jalan berdasarkan rute (lokasi asal, tujuan) dan jenis kendaraan
- **Business value:** Mengotomatisasi penentuan biaya uang jalan pada pembuatan SPK secara akurat
- **Sprint:** Sprint 4

### US-22 — Master Data Pemasok

- **Persona:** Super Admin
- **Action:** Mengelola data supplier atau pemasok armada eksternal
- **Business value:** Memudahkan identifikasi armada sewaan atau eksternal
- **Sprint:** Sprint 4

### US-23 — Master Data Kendaraan

- **Persona:** Super Admin
- **Action:** Menambah, mengubah, dan melihat data armada kendaraan (nopol, kapasitas, status kepemilikan)
- **Business value:** Memonitor ketersediaan armada dan utilitas aset perusahaan
- **Sprint:** Sprint 4

### US-24 — Master Data Supir

- **Persona:** Super Admin
- **Action:** Mengelola data identitas supir yang bertugas mengemudikan kendaraan
- **Business value:** Menjamin kejelasan personil yang bertanggung jawab di setiap pengiriman
- **Sprint:** Sprint 4

### US-25 — Master Data Kategori

- **Persona:** Super Admin
- **Action:** Menambah dan mengelola kategori umum seperti kategori kendaraan dan kategori pemasok
- **Business value:** Memberikan fleksibilitas pengelompokan master data tanpa perlu mengubah struktur aplikasi
- **Sprint:** Sprint 4

### US-26 — Enhancement : Format SPK dan Voucher Uang Jalan

- **Persona:** Fieldman 1
- **Action:** Memperbarui tampilan dan format cetak dokumen SPK dan voucher
- **Business value:** Memberikan layout cetakan yang lebih profesional, mudah dibaca, dan standar
- **Sprint:** Sprint 3

### US-27 — Enhancement : Login Akun Sebagai Kasir

- **Persona:** Kasir
- **Action:** Memasukkan akun role Kasir ke dalam sistem untuk mengakses halaman khusus pencairan
- **Business value:** Memisahkan hak akses operasional dari finansial
- **Sprint:** Sprint 4

### US-28 — Melihat Riwayat Pencairan Voucher Uang Jalan

- **Persona:** Kasir
- **Action:** Melihat daftar lengkap voucher yang sudah dicairkan beserta status dan riwayat waktunya
- **Business value:** Memberikan transparansi dan data rekap pengeluaran kas harian untuk audit
- **Sprint:** Sprint 4

### US-29 — Scan Voucher Uang Jalan

- **Persona:** Kasir
- **Action:** Memindai QR Code pada voucher fisik untuk melakukan verifikasi dan mencairkan dana
- **Business value:** Mencegah pencairan ganda (double-claim) dan mempercepat proses layanan kasir
- **Sprint:** Sprint 4

### US-R00 — Mengakses laman Data Kendaraan terbaru

- **Persona:** Superadmin
- **Action:** mengunjungi laman yang menampilkan data terkait kendaraan
- **Business value:** operasional bisnis dapat terpantau dengan jelas karena adanya master kendaraan tertulis yang sistematis
- **Sprint:** Sprint 5

### US-R01 — Mengakses laman Rekapitulasi Pembelian jasa angkut

- **Persona:** Superadmin
- **Action:** mengunjungi laman yang menampilkan data terkait pembelian jasa angkut
- **Business value:** operasional bisnis dapat terpantau dengan jelas karena adanya rekam jejak pembelian jasa angkut tertulis yang sistematis
- **Sprint:** Sprint 5

### US-R02 — Filter data di laman Rekapitulasi Pembelian jasa angkut

- **Persona:** Superadmin
- **Action:** menyaring data pada tabel laporan pembelian jasa angkut berdasarkan kriteria tertentu (misalnya rentang tanggal atau pemasok)
- **Business value:** data pembelian jasa angkut yang relevan dapat ditemukan dengan cepat dan tepat, tanpa harus menelusuri seluruh catatan transaksi secara manual
- **Sprint:** Sprint 5

### US-R03 — Validasi rentang tanggal di laman Rekapitulasi Pembelian jasa angkut

- **Persona:** Superadmin
- **Action:** memilih periode tanggal laporan yang ingin dilihat, dan mendapat peringatan jika periode yang dipilih tidak sesuai
- **Business value:** periode laporan pembelian jasa angkut yang dipilih selalu sesuai dan kesalahan pemilihan tanggal dapat segera diketahui, sehingga data yang ditampilkan dapat dipercaya
- **Sprint:** Sprint 5

### US-R04 — Filter bertingkat (cascading) di laman Rekapitulasi Pembelian jasa angkut

- **Persona:** Superadmin
- **Action:** mempersempit data laporan secara bertahap berdasarkan tanggal, pemasok, lokasi asal, dan lokasi tujuan, di mana setiap pilihan baru menyesuaikan dengan pilihan sebelumnya
- **Business value:** kombinasi pilihan yang dipakai selalu masuk akal, sehingga pencarian data pembelian jasa angkut lebih terarah
- **Sprint:** Sprint 5

### US-R05 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Pembelian jasa angkut

- **Persona:** Superadmin
- **Action:** melihat tabel laporan yang tidak menampilkan kolom pemasok, asal, dan tujuan ketika data yang disaring hanya mencakup satu pemasok, satu asal, atau satu tujuan
- **Business value:** tabel laporan lebih ringkas dan mudah dibaca karena tidak menampilkan informasi yang berulang
- **Sprint:** Sprint 5

### US-R06 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Pembelian jasa angkut

- **Persona:** Superadmin
- **Action:** mengubah pilihan filter dengan mudah, misalnya menghapus salah satu pilihan, memilih semua, atau mencari pilihan dengan mengetik sebagian nama
- **Business value:** pilihan filter dapat diubah dan dicari dengan cepat tanpa harus mengulang pengaturan dari awal
- **Sprint:** Sprint 5

### US-R07 — Mengakses laman Rekapitulasi Pembelian material

- **Persona:** Superadmin
- **Action:** mengunjungi laman yang menampilkan data terkait pembelian material
- **Business value:** operasional bisnis dapat terpantau dengan jelas karena adanya rekam jejak pembelian material tertulis yang sistematis
- **Sprint:** Sprint 5

### US-R08 — Filter data di laman Rekapitulasi Pembelian Material

- **Persona:** Superadmin
- **Action:** menyaring data pada tabel laporan pembelian material berdasarkan kriteria tertentu (misalnya rentang tanggal, pemasok, atau jenis material)
- **Business value:** data pembelian material yang relevan dapat ditemukan dengan cepat dan tepat, sehingga analisis pengadaan material lebih efisien
- **Sprint:** Sprint 5

### US-R09 — Validasi rentang tanggal di laman Rekapitulasi Pembelian material

- **Persona:** Superadmin
- **Action:** memilih periode tanggal laporan yang ingin dilihat, dan mendapat peringatan jika periode yang dipilih tidak sesuai
- **Business value:** periode laporan pembelian material yang dipilih selalu sesuai dan kesalahan pemilihan tanggal dapat segera diketahui, sehingga data yang ditampilkan dapat dipercaya
- **Sprint:** Sprint 5

### US-R10 — Filter bertingkat (cascading) di laman Rekapitulasi Pembelian material

- **Persona:** Superadmin
- **Action:** mempersempit data laporan secara bertahap berdasarkan tanggal, pemasok, dan material, di mana setiap pilihan baru menyesuaikan dengan pilihan sebelumnya
- **Business value:** kombinasi pilihan yang dipakai selalu masuk akal, sehingga pencarian data pembelian material lebih terarah
- **Sprint:** Sprint 5

### US-R11 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Pembelian material

- **Persona:** Superadmin
- **Action:** melihat tabel laporan yang tidak menampilkan kolom pemasok dan material ketika data yang disaring hanya mencakup satu pemasok atau satu material
- **Business value:** tabel laporan lebih ringkas dan mudah dibaca karena tidak menampilkan informasi yang berulang
- **Sprint:** Sprint 5

### US-R12 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Pembelian material

- **Persona:** Superadmin
- **Action:** mengubah pilihan filter dengan mudah, misalnya menghapus salah satu pilihan, memilih semua, atau mencari pilihan dengan mengetik sebagian nama
- **Business value:** pilihan filter dapat diubah dan dicari dengan cepat tanpa harus mengulang pengaturan dari awal
- **Sprint:** Sprint 5

### US-R13 — Mengakses laman Rekapitulasi Penjualan material

- **Persona:** Superadmin
- **Action:** mengunjungi laman yang menampilkan data terkait penjualan material
- **Business value:** operasional bisnis dapat terpantau dengan jelas karena adanya rekam jejak penjualan material tertulis yang sistematis
- **Sprint:** Sprint 5

### US-R14 — Filter data di laman Rekapitulasi Penjualan material

- **Persona:** Superadmin
- **Action:** menyaring data pada tabel laporan penjualan material berdasarkan kriteria tertentu (misalnya rentang tanggal, pelanggan, jenis kendaraan, atau material)
- **Business value:** data penjualan material yang relevan dapat ditemukan dengan cepat dan tepat, sehingga analisis lebih efisien
- **Sprint:** Sprint 5

### US-R15 — Validasi rentang tanggal di laman Rekapitulasi Penjualan material

- **Persona:** Superadmin
- **Action:** memilih periode tanggal laporan yang ingin dilihat, dan mendapat peringatan jika periode yang dipilih tidak sesuai
- **Business value:** periode laporan penjualan material yang dipilih selalu sesuai dan kesalahan pemilihan tanggal dapat segera diketahui, sehingga data yang ditampilkan dapat dipercaya
- **Sprint:** Sprint 5

### US-R16 — Filter bertingkat (cascading) di laman Rekapitulasi Penjualan material

- **Persona:** Superadmin
- **Action:** mempersempit data laporan secara bertahap berdasarkan tanggal, pelanggan, jenis kendaraan, dan material, di mana setiap pilihan baru menyesuaikan dengan pilihan sebelumnya
- **Business value:** kombinasi pilihan yang dipakai selalu masuk akal, sehingga pencarian data penjualan material lebih terarah
- **Sprint:** Sprint 5

### US-R17 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Penjualan material

- **Persona:** Superadmin
- **Action:** melihat tabel laporan yang kolomnya menyesuaikan dengan pilihan pelanggan, jenis kendaraan, dan material yang sedang aktif
- **Business value:** tabel laporan lebih ringkas dan mudah dibaca karena tidak menampilkan informasi yang berulang
- **Sprint:** Sprint 5

### US-R18 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Penjualan material

- **Persona:** Superadmin
- **Action:** mengubah pilihan filter dengan mudah, misalnya menghapus salah satu pilihan, memilih semua, atau mencari pilihan dengan mengetik sebagian nama
- **Business value:** pilihan filter dapat diubah dan dicari dengan cepat tanpa harus mengulang pengaturan dari awal
- **Sprint:** Sprint 5

### US-R19 — Mengakses laman Rekapitulasi Penjualan jasa angkut

- **Persona:** Superadmin
- **Action:** mengunjungi laman yang menampilkan data terkait Penjualan jasa angkut
- **Business value:** operasional bisnis dapat terpantau dengan jelas karena adanya rekam jejak Penjualan jasa angkut tertulis yang sistematis
- **Sprint:** Sprint 5

### US-R20 — Filter data di laman Rekapitulasi Penjualan jasa angkut

- **Persona:** Superadmin
- **Action:** menyaring data pada tabel laporan Penjualan jasa angkut berdasarkan kriteria tertentu (misalnya rentang tanggal atau pemasok)
- **Business value:** data Penjualan jasa angkut yang relevan dapat ditemukan dengan cepat dan tepat, tanpa harus menelusuri seluruh catatan transaksi secara manual
- **Sprint:** Sprint 5

### US-R21 — Validasi rentang tanggal di laman Rekapitulasi Penjualan jasa angkut

- **Persona:** Superadmin
- **Action:** memilih periode tanggal laporan yang ingin dilihat, dan mendapat peringatan jika periode yang dipilih tidak sesuai
- **Business value:** periode laporan Penjualan jasa angkut yang dipilih selalu sesuai dan kesalahan pemilihan tanggal dapat segera diketahui, sehingga data yang ditampilkan dapat dipercaya
- **Sprint:** Sprint 5

### US-R22 — Filter bertingkat (cascading) di laman Rekapitulasi Penjualan jasa angkut

- **Persona:** Superadmin
- **Action:** mempersempit data laporan secara bertahap berdasarkan tanggal, pemasok, lokasi asal, dan lokasi tujuan, di mana setiap pilihan baru menyesuaikan dengan pilihan sebelumnya
- **Business value:** kombinasi pilihan yang dipakai selalu masuk akal, sehingga pencarian data Penjualan jasa angkut lebih terarah
- **Sprint:** Sprint 5

### US-R23 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Penjualan jasa angkut

- **Persona:** Superadmin
- **Action:** melihat tabel laporan yang tidak menampilkan kolom pemasok, asal, dan tujuan ketika data yang disaring hanya mencakup satu pemasok, satu asal, atau satu tujuan
- **Business value:** tabel laporan lebih ringkas dan mudah dibaca karena tidak menampilkan informasi yang berulang
- **Sprint:** Sprint 5

### US-R24 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Penjualan jasa angkut

- **Persona:** Superadmin
- **Action:** mengubah pilihan filter dengan mudah, misalnya menghapus salah satu pilihan, memilih semua, atau mencari pilihan dengan mengetik sebagian nama
- **Business value:** pilihan filter dapat diubah dan dicari dengan cepat tanpa harus mengulang pengaturan dari awal
- **Sprint:** Sprint 5

### US-R25 — Mengakses laman Rekapitulasi Uang jalan

- **Persona:** Superadmin
- **Action:** mengunjungi laman yang menampilkan data terkait Uang jalan
- **Business value:** operasional bisnis dapat terpantau dengan jelas karena adanya rekam jejak Uang jalan tertulis yang sistematis
- **Sprint:** Sprint 5

### US-R26 — Filter data di laman Rekapitulasi Uang jalan

- **Persona:** Superadmin
- **Action:** menyaring data pada tabel laporan Uang jalan berdasarkan kriteria tertentu (misalnya rentang tanggal, nama sopir, jenis kendaraan, atau lokasi)
- **Business value:** data Uang jalan yang relevan dapat ditemukan dengan cepat dan tepat, sehingga analisis lebih efisien
- **Sprint:** Sprint 5

### US-R27 — Validasi rentang tanggal di laman Rekapitulasi Uang jalan

- **Persona:** Superadmin
- **Action:** memilih periode tanggal laporan yang ingin dilihat, dan mendapat peringatan jika periode yang dipilih tidak sesuai
- **Business value:** periode laporan Uang jalan yang dipilih selalu sesuai dan kesalahan pemilihan tanggal dapat segera diketahui, sehingga data yang ditampilkan dapat dipercaya
- **Sprint:** Sprint 5

### US-R28 — Filter bertingkat (cascading) di laman Rekapitulasi Uang jalan

- **Persona:** Superadmin
- **Action:** mempersempit data laporan secara bertahap berdasarkan filter, di mana setiap pilihan baru menyesuaikan dengan pilihan sebelumnya
- **Business value:** kombinasi pilihan yang dipakai selalu masuk akal, sehingga pencarian data Uang jalan lebih terarah
- **Sprint:** Sprint 5

### US-R29 — Penyesuaian kolom tabel berdasarkan filter di laman Rekapitulasi Uang jalan

- **Persona:** Superadmin
- **Action:** melihat tabel laporan yang kolomnya menyesuaikan dengan pilihan
- **Business value:** tabel laporan lebih ringkas dan mudah dibaca karena tidak menampilkan informasi yang berulang
- **Sprint:** Sprint 5

### US-R30 — Mengelola pilihan pada dropdown filter di laman Rekapitulasi Uang jalan

- **Persona:** Superadmin
- **Action:** mengubah pilihan filter dengan mudah, misalnya menghapus salah satu pilihan, memilih semua, atau mencari pilihan dengan mengetik sebagian nama
- **Business value:** pilihan filter dapat diubah dan dicari dengan cepat tanpa harus mengulang pengaturan dari awal
- **Sprint:** Sprint 5

### US-R31 — Mengurutkan tabel berdasarkan kolom

- **Persona:** Superadmin
- **Action:** mengurutkan (sort) tabel pada laman reporting berdasarkan kolom tertentu
- **Business value:** saya dapat menemukan data dengan cepat (misalnya melihat kuantitas tertinggi/terendah atau tanggal terbaru/terlama).
- **Sprint:** Sprint 5

### US-R32 — Export ke format xlsx

- **Persona:** Superadmin
- **Action:** mengunduh laporan ke dalam format excel
- **Business value:** informasi terkait laporan dapat disebarluaskan dengan cepat ke berbagai pemangku kepentingan
- **Sprint:** Sprint 5
