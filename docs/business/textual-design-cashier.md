# Textual Design Cashier

---

## Login Page (Cashier)

### Account Login as Cashier

**Pre-condition:** Cashier opens the Terral application in a browser (desktop or mobile).

The displayed login page is **identical** to the login page for other roles (Fieldman 1, Fieldman 2, Super Admin).

---

### Post-Login Redirect (Cashier)

**Main difference from other roles:** After a successful login, the Cashier is **not** directed to the Work Order Management (SPK) page. The Cashier is redirected directly to the **`"Pencairan Uang Jalan"`** page.

**Desktop:**

- Redirect to the `"Pencairan Uang Jalan"` page which displays **two sections on one page**:
  1. Scan Voucher Uang Jalan Section
  2. `"Riwayat Pencairan"` Section

**Mobile:**

- Redirect to the `"Pencairan Uang Jalan"` page which displays **only the Scan Voucher section**
- `"Riwayat Pencairan"` is on a **separate page**, accessed via a navigation button

---

### Routing Structure

Following the Next.js App Router pattern that already exists in the codebase (`src/app/(app)/...`):

| Route                         | Desktop                                     | Mobile                     |
| ----------------------------- | ------------------------------------------- | -------------------------- |
| `/voucher-redemption`         | Split layout: Scan (left) + History (right) | Scan Voucher page only     |
| `/voucher-redemption/history` | Redirect to `/voucher-redemption`           | `"Riwayat Pencairan"` page |

**Consumed API Endpoints:**

| Page                 | API Endpoint                                | Method | Function                          |
| -------------------- | ------------------------------------------- | ------ | --------------------------------- |
| Scan Voucher         | `/api/v1/documents/vouchers/scan?t=<token>` | GET    | Lookup voucher info from QR       |
| Scan Voucher (Bayar) | `/api/v1/documents/vouchers/:id/redeem`     | POST   | Redeem voucher (requires auth)    |
| Riwayat Pencairan    | `/api/v1/documents/voucher-redemptions`     | GET    | History list + totals (paginated) |

---

## Pencairan Uang Jalan — Main Page (Desktop)

**Pre-condition:** Cashier successfully logs in and is redirected to the `"Pencairan Uang Jalan"` page.

This page consists of **two main sections** displayed side-by-side (split layout).

Voucher scanning is done **via a web browser** using the device camera (Mobile Phone, Laptop, or Tablet). It does not require a native app — the system uses the browser camera API and requires an HTTPS connection.

---

### Topbar

- Left: PERKASA logo with tagline "Innovation Towards Intelligence"
- Right: avatar button (Cashier's name initials, colored circle) with dropdown chevron

  **Note:** The Cashier has a navigation sidebar like other roles. The `"Pencairan Uang Jalan"` page/menu is the only page accessible by the Cashier.

---

### Section 1 — Scan Voucher Uang Jalan

**Layout:** Left panel.

**Contents:**

1. **Camera Area** — the camera viewport that is immediately active and connected to the device in use. Displays a live feed from the camera for QR Code scanning.

   **Camera initial state (AC-29.15 & AC-29.16):**
   - **First time access** → Native device system prompts for camera permission. If granted, camera becomes active and ready to use.

   **Camera error states:**
   - **User denies camera permission** → display message: **"Izinkan akses kamera untuk melakukan scan voucher"** with a retry button
   - **Device has no camera** → display notification: **"Kamera tidak terdeteksi"**

2. **Voucher Information Area** — the information panel below the camera. Conditions:

   **Before scan (empty):**
   - The detailed information area is empty
   - The `"Bayar"` button is present but **disabled/inactive**

   **After successful scan (valid voucher, not yet redeemed):**
   - The camera reads the QR Code → system performs an **API lookup** (GET) → voucher data is displayed automatically (auto fetch)
   - Success notification appears: **"VOUCHER UANG JALAN BERHASIL DI SCAN"**
   - The information area is populated with voucher data:
     - Nama Sopir
     - Nomor Kendaraan
     - Lokasi Tujuan
     - Tanggal Cetak
     - Total Uang Jalan
   - The **`"Bayar"`** button becomes **active (blue/green)**
   - The **`"Kembali"`** button is available to cancel

   **After scanning an already redeemed voucher:**
   - Failure pop-up notification: **"VOUCHER UANG JALAN SUDAH DICAIRKAN"**
   - The information area still displays the voucher data (read-only)
   - The `"Bayar"` button remains **disabled**

   **After scanning an invalid QR Code / not a BDS voucher:**
   - Failure pop-up notification: **"VOUCHER UANG JALAN TIDAK DITEMUKAN"**
   - The information area remains empty

   **After scanning an invalidated voucher (reprinted):**
   - Failure pop-up notification: **"VOUCHER UANG JALAN TIDAK DITEMUKAN"**
   - The information area remains empty

3. **Action Buttons:**
   - **`"Bayar"`** — primary button, disabled by default. Active after scanning a valid voucher that has not been redeemed.
   - **`"Kembali"`** — secondary/outlined button, appears after a successful scan. Click to cancel and return the information area to an empty state.

---

### Bayar Flow

After the voucher data is displayed (lookup stage), the Cashier clicks **`"Bayar"`** to redeem it. The system performs an **API redeem** (POST) which requires Cashier authentication. The system logs the **name of the Cashier who performed the redemption** (`redeemedBy`) and returns a JSON response.

> **Note:** Voucher redemption is tracked in the **`"Riwayat Pencairan"` table** (Section 2), **not** in the SPK Audit Trail. This is a separate log specifically for Uang Jalan redemption.

**On Bayar — success:**

- Success notification: **"VOUCHER UANG JALAN BERHASIL DICAIRKAN"**
- The Voucher Information Area is refreshed to be **empty again** (ready for the next scan)
- A new redemption entry is recorded in the `"Riwayat Pencairan"` table (section 2) with the `"Dicairkan Oleh"` column filled with the logged-in Cashier's name — the table updates in **real-time**
- The voucher status on the associated SPK Detail page changes from **`"Belum Terbayar"`** to **`"Terbayar"`**

---

### Consecutive Scans

After successfully redeeming one voucher, the Cashier can immediately scan another voucher without reloading the page. The voucher information in the information area will be refreshed every time a new scan is performed.

---

### Section 2 — Riwayat Pencairan

**Layout:** Right panel.

The `"Riwayat Pencairan"` table displays **data from all Cashier users** (not just the currently logged-in Cashier). The table updates in **real-time** every time a voucher is successfully redeemed.

**Header section:**

- **Total Pencairan** — total number of Uang Jalan vouchers that have been redeemed
- **Total Uang Jalan** — total nominal amount of Uang Jalan redeemed (in Rupiah format)

**Filter & Pagination:**

- **Search input** — placeholder "Search here", text-based search
- **Pagination** — server-side pagination to handle large datasets

---

### Riwayat Pencairan Table

**Columns:** Jenis Voucher | No. Voucher | Tanggal Cetak | Tanggal Pencairan | Diterima Oleh | Dicairkan Oleh

**Column descriptions:**

| Column            | Description                                        | Example                          |
| ----------------- | -------------------------------------------------- | -------------------------------- |
| Jenis Voucher     | The type of voucher redeemed                       | Voucher UJ / Voucher UJ Tambahan |
| No. Voucher       | The unique voucher number                          | VCH-260110-0001                  |
| Tanggal Cetak     | Date and time the voucher was printed              | 10-01-2026 - 08:30               |
| Tanggal Pencairan | Date and time the voucher was scanned and redeemed | 10-01-2026 - 14:15               |
| Diterima Oleh     | Name of the driver who received the money          | Yusuf                            |
| Dicairkan Oleh    | Name of the user (Cashier) who scanned the voucher | Ahmad                            |

**Example rows:**

| Jenis Voucher       | No. Voucher     | Tanggal Cetak      | Tanggal Pencairan  | Diterima Oleh | Dicairkan Oleh |
| ------------------- | --------------- | ------------------ | ------------------ | ------------- | -------------- |
| Voucher UJ          | VCH-260110-0001 | 10-01-2026 - 08:30 | 10-01-2026 - 14:15 | Yusuf         | Ahmad          |
| Voucher UJ Tambahan | VCH-260110-0002 | 10-01-2026 - 09:00 | 10-01-2026 - 14:20 | Yusuf         | Budi           |
| Voucher UJ          | VCH-260109-0003 | 09-01-2026 - 10:15 | 09-01-2026 - 16:00 | Asep Suraep   | Rani           |

The table is sorted by **Tanggal Pencairan** from newest to oldest (descending).

---

## Pencairan Uang Jalan — Mobile View

**Pre-condition:** Cashier logs in via browser on a mobile device.

In the mobile view, the `"Pencairan Uang Jalan"` page is divided into **two separate pages** (instead of two sections on one page like the desktop version):

---

### Page 1 — Scan Voucher (default landing page)

**Layout:** Full-width, single column.

**Contents:**

1. Camera Area — live feed of the device camera, full-width
2. Voucher Information Area — below the camera, displays voucher data after a scan
3. `"Bayar"` Button — full-width button, disabled by default
4. `"Kembali"` Button — appears after a successful scan
5. Navigation button/link to **`"Riwayat Pencairan"`** — directs to page 2

All scan behaviors, notifications, and actions are identical to the desktop version.

---

### Page 2 — Riwayat Pencairan (separate page)

**Pre-condition:** Cashier clicks the `"Riwayat Pencairan"` button from the Scan Voucher page.

**Layout:** Full-width, single column.

**Contents:**

- Header summary: Total Pencairan Voucher + Total Uang Jalan
- Back icon button — navigates back to the Scan page
- Search input + pagination — identical to the desktop version
- `"Riwayat Pencairan"` table — format and columns are identical to the desktop version, with horizontal scroll if needed on small screens

---

## Notifications and Error States — Summary

### Success Notifications

| Trigger                   | Notification Text                       | Type     |
| ------------------------- | --------------------------------------- | -------- |
| Login successful          | _(direct redirect, no toast)_           | Redirect |
| Scan valid voucher        | "VOUCHER UANG JALAN BERHASIL DI SCAN"   | Banner   |
| Redeem voucher successful | "VOUCHER UANG JALAN BERHASIL DICAIRKAN" | Banner   |

### Failure Notifications

| Trigger                                        | Notification Text                    | Type  |
| ---------------------------------------------- | ------------------------------------ | ----- |
| Scan an already redeemed voucher               | "VOUCHER UANG JALAN SUDAH DICAIRKAN" | Toast |
| Scan an invalidated voucher (reprinted)        | "VOUCHER UANG JALAN TIDAK DITEMUKAN" | Toast |
| Scan a QR Code that is not a BDS voucher       | "VOUCHER UANG JALAN TIDAK DITEMUKAN" | Toast |
| Scan voucher via a tool outside the BDS system | _(QR Code cannot be read)_           | —     |

---

## QR Code Security

The Uang Jalan voucher QR Code **can only be read by the BDS scan system (Terral)**. If a voucher is scanned using a scanner tool or app outside the BDS system:

- The QR Code will not display any useful information
- The voucher will retain its `"Belum Terbayar"` status in the system
- No status change will occur

---

## Role Access Restrictions

> **Note:** The Cashier role **only** has access to the **`"Pencairan Uang Jalan"`** page. The Cashier does not have access to:
>
> - Work Order Management (SPK) Menu
> - Audit Trail
> - User Management
> - All Master Data pages
>
> The Cashier has a navigation sidebar. After login, the Cashier is directly redirected to the `"Pencairan Uang Jalan"` page which is the only operational page for this role.

---

## Cross-Reference: Voucher Redemption Impact on Other Roles

The **`"Riwayat Pencairan"`** page as a standalone page is **only available for the Cashier role**. Other roles (Fieldman 1, Fieldman 2, Super Admin) view voucher statuses through the existing SPK Detail page.

When a Cashier successfully redeems a Uang Jalan voucher:

1. **SPK Detail Page (all roles)** — The voucher status changes from `"Belum Terbayar"` to `"Terbayar"`
2. **`"Riwayat Pencairan"` Page in SPK Detail (all roles)** — A new redemption entry appears in the existing history table in the SPK Detail (not the Cashier's `"Riwayat Pencairan"` page)
3. **Action Column in Ongoing SPK (Super Admin)** — The `"Penambah UJ"` button appears after the Uang Jalan voucher is redeemed
