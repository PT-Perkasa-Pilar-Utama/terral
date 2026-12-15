# Acceptance Criteria — Sprint 1

Source of truth for Sprint 1 acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.

## User Stories in Scope

- **US-01** Membuat SPK Baru — Fieldman 1
- **US-02** Mengisi Data di Field Auto Complete — Fieldman 1
- **US-03** Mengisi Uang Jalan Otomatis — Fieldman 1
- **US-04** Mencetak SPK dan Voucher Uang Jalan — Fieldman 1
- **US-13** Sub-menu SPK per-Status — Fieldman 1, Fieldman 2, Super Admin
- **US-15** Login Akun — Fieldman 1, Fieldman 2, Super Admin
- **US-16** Logout Akun — Fieldman 1, Fieldman 2, Super Admin

---

## US-01 — Membuat SPK Baru (Fieldman 1)

### AC-01.01 — Mengakses halaman Buat SPK (+)

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya klik tombol "Buat SPK (+)"
Then Sistem mengarahkan ke halaman "Buat SPK (+)" yang berisi form dengan kolom:
  - Tanggal Order
  - Jenis Order, ("Trucking & Material", "Trucking Only")
  - Nama Pelanggan
  - Lokasi Asal
  - Lokasi Tujuan
  - Nama Material, menjadi mandatory ketika Jenis Order "Trucking & Material"
  - Jenis Kendaraan, ("External", "Internal")

> Note (#391): Internal / External is now labeled "Kategori Kendaraan"; the vehicle category (Tronton, Fuso, ...) is labeled "Jenis Kendaraan".
  - Nopol Kendaraan
  - Nama Sopir
  - No. Surat Jalan
  - Nomor DO
  - Checkbox "Uang Jalan Dimuka", kolom auto-filled dari lokasi asal dan lokasi tujuan
```

### AC-01.02 — Melihat tombol yang aktif saat pengisian form SPK

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya klik tombol "Buat SPK (+)"
Then Sistem menampilkan empat tombol di halaman "Buat SPK":
  - Batal, (aktif)
  - Simpan, (disable)
  - Kirim, (disable)
  - Cetak, (disable)
```

### AC-01.03 — Melihat tombol Simpan menjadi aktif setelah seluruh field mandatory terisi

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
When Saya mengisi seluruh field mandatory di form pembuatan SPK
Then Tombol "Simpan" berubah dari disable menjadi aktif
```

### AC-01.04 — Melihat notifikasi success setelah berhasil menyimpan SPK

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And form SPK sudah saya isi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): Trucking & Material
    - Nama Pelanggan (auto complete): PBI
    - Lokasi Asal (auto complete): Cianjur
    - Lokasi Tujuan (auto complete): Ciawi
    - Jenis Kendaraan (dropdown): External
    - Nopol Kendaraan (auto complete): B 9898 AKK
    - Nama Sopir (auto complete): Yusuf
    - Nama Material (auto complete): Screening
    - No. Surat Jalan (text field): 2600017
    - No. DO (text field): 260005
    - Uang Jalan Dimuka (tickbox): dicentang
  And semua field sudah terisi tanpa error
When Saya mengklik tombol "Simpan"
Then Notifikasi success "SPK berhasil disimpan. Lanjut Kirim SPK" muncul
  And notifikasi otomatis hilang setelah 3-5 detik
```

### AC-01.05 — Tombol Batal hilang setelah berhasil menyimpan SPK

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And form SPK sudah saya isi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): Trucking & Material
    - Nama Pelanggan (auto complete): PBI
    - Lokasi Asal (auto complete): Cianjur
    - Lokasi Tujuan (auto complete): Ciawi
    - Jenis Kendaraan (dropdown): External
    - Nopol Kendaraan (auto complete): B 9898 AKK
    - Nama Sopir (auto complete): Yusuf
    - Nama Material (auto complete): Screening
    - No. Surat Jalan (text field): 2600017
    - No. DO (text field): 260005
    - Uang Jalan Dimuka (tickbox): dicentang
  And semua field sudah terisi tanpa error
When Saya mengklik tombol "Simpan"
Then Tombol batal menghilang setelah sistem berhasil menyimpan SPK
```

### AC-01.06 — Melihat tombol Kirim menjadi aktif setelah berhasil menyimpan SPK

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And form SPK sudah saya isi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): Trucking & Material
    - Nama Pelanggan (auto complete): PBI
    - Lokasi Asal (auto complete): Cianjur
    - Lokasi Tujuan (auto complete): Ciawi
    - Jenis Kendaraan (dropdown): External
    - Nopol Kendaraan (auto complete): B 9898 AKK
    - Nama Sopir (auto complete): Yusuf
    - Nama Material (auto complete): Screening
    - No. Surat Jalan (text field): 2600017
    - No. DO (text field): 260005
    - Uang Jalan Dimuka (tickbox): dicentang
  And semua field sudah terisi tanpa error
When Saya mengklik tombol "Simpan"
Then Tombol Kirim menjadi enabled (aktif)
```

### AC-01.07 — Mengirim SPK ke server

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Buat SPK"
  And saya sudah klik tombol "Simpan"
  And tombol "Kirim" sudah menjadi aktif
When Saya klik tombol "Kirim"
Then Notifikasi success "SPK berhasil dikirim" muncul
  And notifikasi otomatis hilang setelah 3-5 detik
```

### AC-01.08 — Melihat tombol Cetak menjadi aktif setelah berhasil mengirim SPK

> Note: Superseded by FE-CR-23 — Kirim now auto-downloads the SPK/Voucher PDFs and
> redirects to the Ongoing list, so the user no longer stays on this page to see
> "Cetak" become active. Printing is available from the Ongoing list's Reprint
> action instead.

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Buat SPK"
  And saya sudah klik tombol "Simpan"
  And tombol "Kirim" sudah menjadi aktif
When Saya klik tombol "Kirim"
Then Tombol "Cetak" menjadi aktif (bisa untuk diklik)
```

### AC-01.09 — Melihat tombol Kembali/back muncul setelah berhasil mengirim SPK

> Note: Superseded by FE-CR-23 — Kirim now auto-downloads the SPK/Voucher PDFs and
> redirects to the Ongoing list, so the "Kembali/Back" button on this page no
> longer applies.

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Buat SPK"
  And saya sudah klik tombol "Simpan"
  And tombol "Kirim" sudah menjadi aktif
When Saya klik tombol "Kirim"
Then Tombol "Kembali/Back" muncul setelah saya mengirim SPK
```

### AC-01.10 — Melihat tombol kembali/back tetap disable sebelum mencetak SPK

> Note: Superseded by FE-CR-23 — Kirim now auto-downloads the SPK/Voucher PDFs and
> redirects to the Ongoing list, so this disable-until-print behavior no longer
> applies on this page.

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Buat SPK"
  And saya sudah klik tombol "Simpan"
  And tombol "Kirim" sudah menjadi aktif
When Saya klik tombol "Kirim"
Then Tombol "Kembali/Back" tetap disable (tidak bisa diklik) sebelum saya mencetak SPK
```

### AC-01.11 — SPK muncul di halaman Surat Perintah Kerja (SPK) yang berstatus Ongoing

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan
  And saya berhasil mencetak SPK
  And tombol "Kembali/Back" sudah menjadi aktif
When Saya klik tombol "Kembali/Back"
Then SPK yang baru dibuat muncul di daftar SPK pada halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
```

### AC-01.12 — Melihat hasil generate nomor SPK dengan format YYMMDD-XXXX

```gherkin
Given Saya seorang Fieldman1
  And saya sudah berhasil membuat SPK
  And tanggal hari ini adalah 10 Januari 2026
When Saya melihat nomor SPK yang tergenerate di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
Then Nomor SPK mengikuti format "YYMMDD-XXXX"
  And contoh: "260110-0017" dimana:
  - "26" = tahun 2026
  - "01" = bulan Januari
  - "10" = tanggal 10
  - "0017" = nomor urut SPK (auto-increment)
```

### AC-01.13 — Melihat field Tanggal Order menunjukkan tanggal saat pengguna membuat SPK

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Surat Perintah Kerja (SPK)"
When saya mengklik tombol "Buat SPK (+)"
Then Field "Tanggal Order" ditampilkan dengan default tanggal saya membuat SPK
  And field "Tanggal Order" tetap bersifat editable
```

### AC-01.14 — SPK muncul dengan field Created Date terisi dengan tanggal pembuatan SPK

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan
When Saya membuka halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
Then SPK yang baru dibuat muncul di daftar SPK dengan field "Created Date" terisi dengan tanggal pembuatan SPK
```

### AC-01.15 — SPK yang baru dibuat dan belum diedit memiliki field Updated Date yang belum terisi

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan
When Saya membuka halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
Then SPK yang baru dibuat memiliki field "Updated Date" yang masih belum terisi
```

### AC-01.16 — Field Material dan No. DO bersifat opsional saat pilih Jenis Order Trucking Only

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK (+)"
  And form SPK masih kosong
  And field "Nama Material" dan "No. DO" dalam keadaan aktif
When Saya memilih value "Trucking Only" di dropdown "Jenis Order"
Then Field "Nama Material" dan "No. DO" otomatis menjadi bersifat opsional
  And saya dapat menyimpan SPK tanpa mengisi kedua field tersebut
```

### AC-01.17 — Field Material dan No. DO bersifat mandatory saat pilih Jenis Order Trucking & Material

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK (+)"
  And field "Nama Material" dan "No. DO" masih bersifat opsional
When Saya mengubah value dropdown "Jenis Order" ke "Trucking & Material"
Then Field "Nama Material" dan "No. DO" menjadi bersifat mandatory
  And kedua field wajib diisi sebelum dapat menyimpan SPK
```

### AC-01.18 — Melihat validasi error untuk No. Surat Jalan yang sudah pernah digunakan

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK (+)"
  And form SPK sudah diisi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): Trucking & Material
    - Nama Pelanggan (auto complete): PBI
    - Lokasi Asal (auto complete): Cianjur
    - Lokasi Tujuan (auto complete): Ciawi
    - Jenis Kendaraan (dropdown): External
    - Nopol Kendaraan (auto complete): B 9898 AKK
    - Nama Sopir (auto complete): Yusuf
    - Nama Material (auto complete): Screening
    - No. Surat Jalan (text field): (akan diisi)
    - No. DO (text field): 260005
  And No. Surat Jalan "2600017" sudah pernah dipakai sebelumnya
When Saya mengisi field "No. Surat Jalan" (text field) dengan value "2600017"
  And saya mengklik tombol "Simpan"
Then Notifikasi error muncul dengan teks "No. Surat Jalan sudah terpakai"
  And field "No. Surat Jalan" border berwarna merah
```

### AC-01.19 — Melihat validasi error No. DO yang sudah pernah digunakan

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK (+)"
  And form SPK sudah diisi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): Trucking & Material
    - Nama Pelanggan (auto complete): PBI
    - Lokasi Asal (auto complete): Cianjur
    - Lokasi Tujuan (auto complete): Ciawi
    - Jenis Kendaraan (dropdown): External
    - Nopol Kendaraan (auto complete): B 9898 AKK
    - Nama Sopir (auto complete): Yusuf
    - Nama Material (auto complete): Screening
    - No. Surat Jalan (text field): 2600018
    - No. DO (text field): (akan diisi)
  And No. DO "260005" sudah pernah dipakai sebelumnya
When Saya mengisi field "No. DO" (text field) dengan value "260005"
  And saya mengklik tombol "Simpan"
Then Notifikasi error muncul dengan teks "No. DO sudah terpakai"
  And field "No. DO" border berwarna merah
```

### AC-01.20 — Melihat validasi error Surat Jalan dan No. DO yang sudah pernah digunakan

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK (+)"
  And form SPK sudah diisi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): Trucking & Material
    - Nama Pelanggan (auto complete): PBI
    - Lokasi Asal (auto complete): Cianjur
    - Lokasi Tujuan (auto complete): Ciawi
    - Jenis Kendaraan (dropdown): External
    - Nopol Kendaraan (auto complete): B 9898 AKK
    - Nama Sopir (auto complete): Yusuf
    - Nama Material (auto complete): Screening
    - No. Surat Jalan (text field): 2600018
    - No. DO (text field): (akan diisi)
  And No. Surat Jalan "2600017" dan No. DO "260005" sudah pernah dipakai sebelumnya
When Saya mengisi field:
  - "Surat Jalan" dengan value "2600017"
  - "No. DO" (text field) dengan value "260005"
  And saya mengklik tombol "Simpan"
Then Notifikasi error muncul dengan teks "No. Surat Jalan dan No. DO sudah terpakai"
  And field "No. Surat Jalan" dan "No. DO" memiliki border merah
```

## US-02 — Mengisi Data di Field Auto Complete (Fieldman 1)

### AC-02.01 — Filter list pelanggan di field Nama Pelanggan berdasarkan kata kunci

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And terdapat 100 data pelanggan di master database
When Saya mengetik kata kunci "PB" di field "Nama Pelanggan"
Then List pelanggan yang memiliki unsur "PB" ditampilkan, contoh hasil: "PBI", "TPBI", "PB Jaya"
  And list ter-filter secara real-time saat mengetik
```

### AC-02.02 — Memilih pelanggan dari hasil filter

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And hasil filter di field "Nama Pelanggan" sudah menampilkan list pelanggan
When Saya mengklik salah satu item "PBI" dari list hasil filter
Then Field "Nama Pelanggan" terisi dengan value "PBI"
  And list dropdown tertutup
```

### AC-02.03 — Filter list lokasi di field Lokasi Asal dan Lokasi Tujuan berdasarkan kata kunci

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And terdapat banyak data lokasi di database
When Saya mengetik kata kunci "Cia" di field "Lokasi Asal"
Then List lokasi yang mengandung unsur "Cia" ditampilkan, contoh hasil: "Cianjur", "Ciawi", "Ciangsana"
  And list ter-filter secara real-time saat mengetik
```

### AC-02.04 — Memilih lokasi dari hasil filter

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And hasil filter "Lokasi Asal" sudah menampilkan list lokasi
When Saya mengklik item "Cianjur" dari list hasil filter
Then Field "Lokasi Asal" terisi dengan value "Cianjur"
  And list dropdown tertutup
```

### AC-02.05 — Filter list nama sopir di field Nama Sopir berdasarkan kata kunci

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And terdapat data sopir di database
When Saya mengetik kata kunci "Yus" di field "Nama Sopir"
Then List sopir yang namanya mengandung "Yus" ditampilkan, contoh hasil: "Yusuf", "Yusri", "Yusran"
  And list ter-filter secara real-time saat mengetik
```

### AC-02.06 — Memilih sopir dari hasil filter

```gherkin
Given Saya seorang Fieldman1
  And hasil filter "Nama Sopir" sudah menampilkan list sopir
When Saya mengklik item "Yusuf" dari list hasil filter
Then Field "Nama Sopir" terisi dengan value "Yusuf"
  And list dropdown tertutup
```

### AC-02.07 — Filter pencarian bersifat case insensitive untuk setiap field auto complete

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
When Saya mengetik kata kunci "pb" (huruf kecil semua) di field "Nama Pelanggan"
Then List pelanggan yang mengandung "pb" tetap ditampilkan
  And filter tidak case sensitive (pb = PB = Pb = pB)
```

### AC-02.08 — Hasil pencarian kosong jika data tidak ditemukan

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And sedang menggunakan salah satu field auto complete, misalnya "Lokasi Asal"
When Saya mengetik kata kunci "XYZ123" (data tidak ada di database)
Then Teks "Data tidak ditemukan" ditampilkan
  And list hasil pencarian kosong
```

### AC-02.09 — Menghapus input untuk melihat semua data kembali

```gherkin
Given Saya seorang Fieldman1
  And hasil pencarian kosong dengan teks "Data tidak ditemukan"
When Saya menghapus semua teks di field pencarian
Then List dropdown kembali tertutup
```

## US-03 — Mengisi Uang Jalan Otomatis (Fieldman 1)

### AC-03.01 — Auto-fill di field uang jalan dari database relasi lokasi

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And "Lokasi Asal" = "Cianjur"
  And "Lokasi Tujuan" = "Ciawi"
  And checkbox "Uang Jalan Dimuka" belum dicentang
When Saya mencentang checkbox "Uang Jalan Dimuka"
Then Field "Uang Jalan Dimuka" (currency) terisi otomatis dari database relasi lokasi
  And nilai sesuai jarak Cianjur-Ciawi (misal: Rp 500.000)
```

### AC-03.02 — Field uang jalan menjadi read-only setelah auto-fill

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And tickbox "Uang Jalan Dimuka" sudah dicentang
  And field "Uang Jalan Dimuka" sudah terisi otomatis
When Saya mencoba mengklik field "Uang Jalan Dimuka"
Then Field "Uang Jalan Dimuka" bersifat read-only bagi saya
```

### AC-03.03 — Nilai uang jalan update otomatis jika lokasi diubah

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And tickbox "Uang Jalan Dimuka" sudah dicentang
  And field "Uang Jalan Dimuka" = Rp 500.000 (relasi Cianjur-Ciawi)
When Saya mengubah "Lokasi Tujuan" dari "Ciawi" ke "Cibinong"
Then Field "Uang Jalan Dimuka" otomatis ter-update
  And nilai berubah sesuai relasi Cianjur-Cibinong di database
```

### AC-03.04 — SPK tersimpan tanpa uang jalan jika checkbox Uang Jalan Dimuka tidak dicentang

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And checkbox "Uang Jalan Dimuka" tidak dicentang
  And form SPK sudah diisi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): Trucking & Material
    - Nama Pelanggan (auto complete): PBI
    - Lokasi Asal (auto complete): Cianjur
    - Lokasi Tujuan (auto complete): Ciawi
    - Jenis Kendaraan (dropdown): External
    - Nopol Kendaraan (auto complete): B 9898 AKK
    - Nama Sopir (auto complete): Yusuf
    - Nama Material (auto complete): Screening
    - No. Surat Jalan (text field): 2600019
    - No. DO (text field): 260006
    - Uang Jalan Dimuka (checkbox): TIDAK dicentang
When Saya mengklik tombol "Simpan" (button)
Then SPK berhasil tersimpan
  And field "Uang Jalan Dimuka" bernilai 0
```

### AC-03.05 — Tidak ada voucher uang jalan yang dicetak jika uang jalan tidak diisi

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan tanpa Uang Jalan Dimuka
When Saya mengklik tombol "Cetak"
Then Sistem hanya mencetak 2 lembar SPK
```

### AC-03.06 — Melihat tombol aktif yang bisa diakses di kolom Action setelah membuat SPK dengan tanpa Uang Jalan Dimuka

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
  And SPK baru saja berhasil disimpan
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Sistem menampilkan beberapa tombol action yang bisa saya akses:
  - Edit SPK
  - Reprint SPK
```

## US-04 — Mencetak SPK dan Voucher Uang Jalan (Fieldman 1)

### AC-04.01 — Mencetak 2 lembar dokumen SPK

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan
  And notifikasi success sudah muncul
  And tombol "Cetak" sudah aktif (enabled)
When Saya mengklik tombol "Cetak"
Then 2 (dua) lembar dokumen SPK dicetak
  And dokumen SPK berisi semua data yang diinput
```

### AC-04.02 — Mencetak 1 lembar Voucher Uang Jalan

```gherkin
Given Saya seorang Fieldman1
  And SPK baru saja berhasil disimpan
  And notifikasi success sudah muncul
  And tombol "Cetak" sudah aktif (enabled)
When Saya mengklik tombol "Cetak"
Then 1 (satu) lembar Voucher Uang Jalan dicetak
  And Voucher berisi nominal Uang Jalan Dimuka
```

### AC-04.03 — Melihat format Voucher Uang Jalan yang akan dicetak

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

### AC-04.04 — Melihat format SPK yang akan dicetak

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
  And SPK memiliki ukuran dalam kertas A5
```

### AC-04.05 — Tombol Cetak disabled sebelum SPK disimpan dan dikirim

```gherkin
Given Saya seorang Fieldman1
  And saya berada di halaman "Buat SPK"
  And form SPK sedang diisi dengan data berikut:
    - Tanggal Order (date picker): 10/01/2026
    - Jenis Order (dropdown): sudah diisi
    - Nama Pelanggan (auto complete): sudah diisi
    - Lokasi Asal (auto complete): sudah diisi
    - No. Surat Jalan (text field): belum diisi
    - No. DO (text field): belum diisi
  And beberapa field wajib masih kosong (form belum lengkap)
When Saya melihat tombol "Cetak" (button)
Then Tombol "Cetak" dalam keadaan disabled (tidak dapat diklik)
```

## US-13 — Sub-menu SPK per-Status (Fieldman 1, Fieldman 2, Super Admin)

### AC-13.01 — Melihat SPK dengan status Ongoing

```gherkin
Given Saya seorang Fieldman1/Fieldman 2/Super Admin
  And saya sudah login ke dalam sistem
When Saya membuka sub-menu "Ongoing"
Then Seluruh SPK dengan status "Ongoing" ditampilkan di halaman sub-menu "Ongoing"
```

### AC-13.02 — Melihat SPK dengan status Ready to Process

```gherkin
Given Saya seorang Fieldman1/Fieldman 2/Super Admin
  And saya sudah login ke dalam sistem
When Saya membuka sub-menu "Ready to Process"
Then Seluruh SPK dengan status "Ongoing" ditampilkan di halaman sub-menu "Ready to Process"
```

### AC-13.03 — Melihat SPK dengan status Done

```gherkin
Given Saya seorang Fieldman1/Fieldman 2/Super Admin
  And saya sudah login ke dalam sistem
When Saya membuka sub-menu "Done"
Then Seluruh SPK dengan status "Ongoing" ditampilkan di halaman sub-menu "Done"
```

### AC-13.04 — Melihat daftar SPK dari setiap status

```gherkin
Given Saya seorang Fieldman1/Fieldman 2/Super Admin
  And saya sudah login ke dalam sistem
When Saya melihat daftar SPK di dalam sebuah tabel
Then Daftar SPK ditampilkan dalam tabel yang memiliki kolom:
  - No. SPK
  - No. Surat Jalan
  - Nama Pelanggan
  - Jenis Order
  - Tanggal Order
  - Nopol
  - Created Date
  - Updated Date
  - Action
```

### AC-13.05 — Melihat kolom action di SPK yang berstatus Ongoing untuk Fieldman 1

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Kolom action berisi tombol :
  - Edit SPK
  - Reprint SPK
  - Reprint Voucher UJ, muncul ketika SPK dibuat dengan Uang Jalan Dimuka
  - Print Voucher UJ Tambahan, muncul ketika super admin sudah menambah UJ
```

### AC-13.06 — Melihat kolom action di SPK yang berstatus Ongoing untuk Fieldman 2

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Kolom action berisi tombol :
  - Detail SPK
  - Selesai
```

### AC-13.07 — Melihat kolom action di SPK yang berstatus Ongoing untuk Super Admin

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Kolom Action berisi tombol:
  - Detail SPK
  - Edit SPK
  - Reprint SPK
  - Penambah UJ, muncul ketika status SPK sudah terbayar
  - Reprint Voucher UJ, muncul ketika SPK dibuat dengan Uang Jalan Dimuka
  - Print voucher UJ Tambahan, muncul ketika saya sudah membuat UJ Tambahan
```

### AC-13.08 — Melihat kolom action di SPK yang berstatus Ready To Process untuk Fieldman 1

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ready To Process
When Saya melihat kolom action
Then Kolom action berisi tombol "Detail SPK"
```

### AC-13.09 — Melihat kolom action di SPK yang berstatus Ready To Process untuk Fieldman 2

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ready To Process
When Saya melihat kolom action
Then Kolom action berisi tombol "Proses SPK"
```

### AC-13.10 — Melihat kolom action di SPK yang berstatus Ready To Process untuk Super Admin

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ready To Process
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Kolom action berisi tombol:
  - Detail SPK
  - Reprint SPK
```

### AC-13.11 — Melihat kolom action di SPK yang berstatus Done untuk Fieldman 1

```gherkin
Given Saya seorang Fieldman 1
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
When Saya melihat kolom action
Then Kolom action berisi tombol "Detail SPK"
```

### AC-13.12 — Melihat kolom action di SPK yang berstatus Done untuk Fieldman 2

```gherkin
Given Saya seorang Fieldman 2
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Kolom action berisi tombol:
  - Detail SPK
  - Edit SPK
```

### AC-13.13 — Melihat kolom action di SPK yang berstatus Done untuk Super Admin

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman "Surat Perintah Kerja (SPK)" yang berstatus Done
When Saya klik titik tiga (...) dari kolom action di salah satu SPK yang sudah dibuat
Then Kolom action berisi tombol:
  - Detail SPK
  - Edit SPK
```

## US-15 — Login Akun (Fieldman 1, Fieldman 2, Super Admin)

### AC-15.01 — Login Akun Berhasil

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman Login
  And saya memiliki username: "Admin1", password: "Admin123!"
When Saya mengisi:
  - field "Username" dengan "Admin1"
  - field "Password" dengan "Admin123!"
  And saya klik tombol "Login"
Then Sistem mengarahkan masuk ke halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
```

### AC-15.02 — Melihat notifikasi success login

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman Login
  And saya memiliki username: "Admin1", password: "Admin123!"
When Saya mengisi:
  - field "Username" dengan "Admin1"
  - field "Password" dengan "Admin123!"
  And saya klik tombol "Login"
Then Muncul notifikasi success dengan teks "Login Berhasil" di halaman "Surat Perintah Kerja (SPK)" yang berstatus Ongoing
```

### AC-15.03 — Login Akun Gagal karena salah memasukkan username dan/atau password

```gherkin
Given Saya seorang Super Admin
  And saya berada di halaman Login
  And saya memiliki username: "Admin1", password: "Admin123!"
When Saya mengisi:
  - field "Username" dengan "Admin1"
  - field "Password" dengan "Admin456"
  And saya klik tombol "Login"
Then Muncul notifikasi error dengan teks "Username atau Password Anda Salah" di halaman "Login"
  And saya tetap berada di halaman "Login"
```

## US-16 — Logout Akun (Fieldman 1, Fieldman 2, Super Admin)

### AC-16.01 — Logout Akun

```gherkin
Given Saya seorang Super Admin
  And saya sudah login ke dalam sistem
  And saya sudah klik profil saya
When Saya klik tombol "Logout"
Then Saya keluar dari sistem
  And sistem kembali ke halaman "Login"
```
