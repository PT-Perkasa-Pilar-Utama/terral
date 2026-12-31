# 04. Documents (Print, QR, Redeem)

## GET /documents/work-orders/:id

Return the print-ready HTML for an SPK. Used by the `/print/work-orders/[id]` page which triggers `window.print()`.

- Access: All authenticated roles

Response 200: `text/html` containing the SPK print layout required by AC-04.01, AC-04.04, and AC-26.03.

**Print format (AC-26.03) — A5 Landscape (210 × 148 mm):**

> UAT note: The original Sprint 3 AC specifies portrait. The requested print
> correction uses A5 landscape (210 × 148 mm) for the operational printer.

| Field            | Notes                                        |
| ---------------- | -------------------------------------------- |
| Nama Perusahaan  | PT Bangun Djaja Sentosa (static)             |
| No. SPK          | `work_order_number` or `display_number`      |
| Tanggal Order    | DD-MM-YYYY                                   |
| Jenis Order      |                                              |
| Pelanggan        | `inisial` (abbreviated name) of the customer |
| Material         |                                              |
| Lokasi Asal      |                                              |
| Lokasi Tujuan    |                                              |
| Jenis Kendaraan  |                                              |
| Nopol Kendaraan  |                                              |
| Nama Sopir       |                                              |
| No. Surat Jalan  |                                              |
| Nomor DO         |                                              |
| Total Uang Jalan | Section "Rincian Uang Jalan" — total only    |
| Dicetak oleh     | Fieldman 1 `name` and `username`             |

No signature column. No duplicate copy.

## GET /documents/vouchers/:id

Return the primary voucher print HTML. The SVG QR is inline in the HTML.

- Access: `fieldman_1`, `super_admin`
- Path param: `id` is the voucher id.

Response 200: `text/html` with the voucher layout required by AC-04.03 and AC-26.01.

**Print format (AC-26.01) — A5 Landscape:**

```
VOUCHER UANG JALAN
Nama Sopir    : Dadan Mukthar
No. Kend.     : B 9898 AKK
Tujuan        : Cimanggis
Nilai         : Rp. 550,000.-
Tanggal Cetak : 03-06-2026

[ QR Code ]

SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN
UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL

JANGAN SAMPAI HILANG
```

`Tanggal Cetak` is the server-side timestamp of the print request (DD-MM-YYYY). Amount formatted as `Rp. X,XXX.-`.

The print endpoint always renders the most recently issued QR for the voucher row, regardless of status. A redeemed voucher still renders for historical viewing inside Detail SPK and Riwayat Pencairan. The `"Reprint Voucher UJ"` action menu item is hidden in the UI when the voucher is `redeemed` (AC-13.05, AC-13.07).

Per AC-26.02: reprint from the action column opens a new print-preview tab with the same QR. The QR is NOT regenerated on simple reprint. QR Code will only be refreshed when QR-relevant fields change (Nominal Uang Jalan, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan).

Errors:

| Code        | HTTP | Condition              |
| ----------- | ---- | ---------------------- |
| `NOT_FOUND` | 404  | Voucher does not exist |

## GET /documents/additional-vouchers/:id

> **Status: SCAFFOLD.** Returns a hardcoded mock; the contract below is the target.

Same layout and behavior as the primary voucher endpoint but for `type = 'additional'` (AC-12.02).

- Access: `fieldman_1`, `super_admin`
- Path param: `id` is the additional voucher id.

## POST /documents/vouchers/:id/reprint

> **Status: SCAFFOLD.** Returns a hardcoded mock; the contract below is the target.

Issue a reprint request for the primary voucher. **Per AC-26.02, the QR code does NOT change on simple reprint.** The voucher row remains `active` with the same `qr_token`. Only increments `reprint_count` and logs the action.

> **Note:** QR code regeneration when QR-relevant fields change (Nominal Uang Jalan, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan) is handled separately — see `docs/technical-specs/05-module-definitions.md` for the integration point.

- Access: `fieldman_1`, `super_admin`
- Path param: `id` is the voucher id.

Response 200:

```json
{
  "success": true,
  "data": {
    "voucher_id": "uuid",
    "status": "active",
    "reprint_count": 1,
    "print_url": "/print/vouchers/<voucher_id>"
  }
}
```

Server behavior (single transaction):

1. Reject with `409 VOUCHER_NOT_REDEEMABLE` when current status is not `active` (already redeemed cannot be reprinted; the menu item is hidden in this state).
2. Verify the voucher type is `primary` (return `404 NOT_FOUND` for `additional` type).
3. Increment `reprint_count` on the existing voucher row.
4. Write an audit log entry (`action = reprint_voucher`) with `beforeState: { reprint_count: old }` and `afterState: { reprint_count: new }`.
5. Return the same `voucher_id` and `print_url` (QR token unchanged).

Errors:

| Code                     | HTTP | Condition                                                         |
| ------------------------ | ---- | ----------------------------------------------------------------- |
| `VOUCHER_NOT_REDEEMABLE` | 409  | Voucher row is not `active` (already `redeemed` or `invalidated`) |
| `NOT_FOUND`              | 404  | Voucher does not exist                                            |

## POST /documents/additional-vouchers/:id/reprint

> **Status: SCAFFOLD.** Returns a hardcoded mock; the contract below is the target.

Issue a reprint request for the additional voucher. **Same semantics as primary voucher: QR does NOT change on simple reprint.** Only increments `reprint_count` and logs the action.

- Access: `fieldman_1`, `super_admin`
- Path param: `id` is the additional voucher id.

Response and behavior identical to `POST /documents/vouchers/:id/reprint` but targeting `type = additional`.

Errors:

| Code                     | HTTP | Condition                                                                    |
| ------------------------ | ---- | ---------------------------------------------------------------------------- |
| `VOUCHER_NOT_REDEEMABLE` | 409  | Additional voucher row is not `active` (already `redeemed` or `invalidated`) |
| `NOT_FOUND`              | 404  | Additional voucher does not exist                                            |

## GET /documents/vouchers/scan

Resolve a scanned QR token to the `"Informasi Voucher"` payload the Kasir sees before confirming redemption (AC-29.02). The QR embeds this URL; the Kasir's in-app scanner opens it:

```
https://<host>/api/v1/documents/vouchers/scan?t=<qr_token>
```

- Access: `cashier`
- Query param: `t` is the QR token (HMAC-signed).

Response 200:

```json
{
  "success": true,
  "data": {
    "voucher_id": "uuid",
    "type": "primary",
    "status": "active",
    "driver_name": "Dadan Mukthar",
    "vehicle_plate_number": "B 9898 AKK",
    "origin_location_name": "Bogor",
    "destination_location_name": "Cimanggis",
    "printed_at": "2026-06-03T09:15:00+07:00",
    "amount": 550000
  }
}
```

`printed_at` is `"Tanggal Cetak"`, `amount` is `"Total Uang Jalan"`. This is step one of a two-step flow: scanning only reads the voucher and returns its info; the Kasir then presses `"Bayar"` (`POST .../redeem`) to actually redeem. It does NOT change voucher state. On a successful read the client shows the notification `"VOUCHER UANG JALAN BERHASIL DI SCAN"` (AC-29.03).

An already-`redeemed` voucher still resolves `200` here (not an error) with `status = "redeemed"`, so the client can render the `"Informasi Voucher"` with a disabled `"Bayar"` button (AC-29.10) and the fail pop-up `"VOUCHER UANG JALAN SUDAH DICAIRKAN"` (AC-29.09). Only a still-`active` voucher enables `"Bayar"`.

Errors:

| Code        | HTTP | Condition                                                                                                                                           |
| ----------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NOT_FOUND` | 404  | Token not found, `invalidated` (stale after QR refresh, AC-29.12), or not a voucher QR (AC-29.13). UI copy: `"VOUCHER UANG JALAN TIDAK DITEMUKAN"`. |

## POST /documents/vouchers/:id/redeem

Redeem a voucher. Triggered by the Kasir pressing `"Bayar"` on a scanned voucher in-app (US-29, AC-29.04). Records the redeeming Kasir and flips the linked SPK's voucher status to `"Terbayar"` (AC-29.05, AC-29.07). Pressing `"Kembali"` instead cancels without a call and clears the `"Informasi Voucher"` (AC-29.11).

```
POST /api/v1/documents/vouchers/<voucher_id>/redeem?t=<qr_token>
```

- Access: `cashier`
- Path param: `id` is the voucher id resolved by the scan lookup.
- Query param: `t` is the QR token.

Response 200:

```json
{
  "success": true,
  "data": { "voucher_id": "uuid", "status": "redeemed", "redeemed_at": "2026-06-03T10:00:00+07:00" }
}
```

Success toast copy (AC-29.05): `"VOUCHER UANG JALAN BERHASIL DICAIRKAN"`. After success the `"Informasi Voucher"` area is cleared back to empty (AC-29.04).

Server behavior (single transaction):

1. Load the voucher. If `status = 'redeemed'`, return `409 ALREADY_REDEEMED` (AC-29.09). UI copy: `"VOUCHER UANG JALAN SUDAH DICAIRKAN"`.
2. If `status = 'invalidated'` (a fresher QR was issued via a QR-relevant field change), return `409 QR_INVALIDATED` (AC-29.12). UI copy: `"VOUCHER UANG JALAN TIDAK DITEMUKAN"`.
3. Verify `t` matches the stored `qr_token` (HMAC compare). On mismatch, return `409 QR_INVALIDATED`.
4. Set `status = 'redeemed'`, `redeemed_at = now()`.
5. Insert `voucher_redemptions` with `qr_token_used = t`, `source_ip = req.ip`, `redeemed_by = <cashier user id>`.
6. Audit log entry with `action = redeem_voucher`.

The redemption becomes visible in every role's `"Riwayat Pencairan"` — the Kasir global list (`GET /documents/voucher-redemptions`) and the per-SPK panel in `GET /work-orders/:id` (AC-29.06) — and the Detail SPK voucher pill changes `"Belum Terbayar" -> "Terbayar"` (AC-29.07).

Errors:

| Code               | HTTP | Condition                                                    | UI copy                                |
| ------------------ | ---- | ------------------------------------------------------------ | -------------------------------------- |
| `ALREADY_REDEEMED` | 409  | Voucher already redeemed (AC-29.09)                          | `"VOUCHER UANG JALAN SUDAH DICAIRKAN"` |
| `QR_INVALIDATED`   | 409  | Stale token (QR refreshed) or signature mismatch (AC-29.12)  | `"VOUCHER UANG JALAN TIDAK DITEMUKAN"` |
| `NOT_FOUND`        | 404  | Voucher id / token not found, or not a voucher QR (AC-29.13) | `"VOUCHER UANG JALAN TIDAK DITEMUKAN"` |

## GET /documents/voucher-redemptions

Global `"Riwayat Pencairan"` for the Kasir: all voucher redemptions across every SPK, with roll-up totals (US-28, AC-28.01, AC-28.03). Feeds the `"Riwayat Pencairan"` section of the Kasir's post-login `"Pencairan Uang Jalan"` landing page.

- Access: `cashier`
- Query params (all optional): `q` (voucher number / driver search), `date_from`, `date_to`, standard pagination.

Response 200:

```json
{
  "success": true,
  "data": {
    "totals": {
      "total_redemptions_count": 128,
      "total_redeemed_amount": 64000000
    },
    "items": [
      {
        "id": "uuid",
        "work_order_id": "uuid",
        "type": "primary",
        "voucher_number": "V-260110-0017",
        "issued_at": "2026-01-10T09:15:00+07:00",
        "status": "redeemed",
        "redeemed_at": "2026-01-10T10:00:00+07:00",
        "received_by_name": "Dadan Mukthar",
        "redeemed_by_name": "Kasir A"
      }
    ]
  }
}
```

`totals.total_redemptions_count` is `"Total Pencairan Voucher"` and `totals.total_redeemed_amount` is `"Total Uang Jalan"` (AC-28.01). Table columns map exactly as in the per-SPK panel documented in [03-work-orders.md](03-work-orders.md) `GET /work-orders/:id`, including `"Diterima Oleh"` (`received_by_name`) and `"Dicairkan Oleh"` (`redeemed_by_name`) (AC-28.03).
