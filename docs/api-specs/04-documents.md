# 04. Documents (Print, QR, Redeem)

## GET /documents/work-orders/:id

Return the print-ready HTML for an SPK. Used by the `/print/work-orders/[id]` page which triggers `window.print()`.

- Access: All authenticated roles

Response 200: `text/html` containing the SPK print layout required by AC-04.01, AC-04.04, and AC-26.03.

**Print format (AC-26.03) — A5 Portrait:**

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

## POST /documents/vouchers/:id/redeem

Redemption callback triggered when a client scans the QR. Embedded URL:

```
https://<host>/api/v1/documents/vouchers/<voucher_id>/redeem?t=<qr_token>
```

- Access: Public
- Query param: `t` is the QR token.

Response 200: HTML confirmation page in Bahasa Indonesia: `"Voucher berhasil dicairkan. Mohon periksa bukti di aplikasi."`.

Server behavior:

1. Load the voucher. If `status = 'redeemed'`, return `409 ALREADY_REDEEMED` as an HTML error page.
2. If `status = 'invalidated'` (a fresher QR has been issued via reprint), return `409 QR_INVALIDATED`.
3. Verify `t` matches the stored `qr_token` (HMAC compare). On mismatch, return `409 QR_INVALIDATED`.
4. Set `status = 'redeemed'`, `redeemed_at = now()`.
5. Insert `voucher_redemptions` with `qr_token_used = t`, `source_ip = req.ip`, `redeemed_by = null`.
6. Audit log entry with `action = redeem_voucher`.

Errors (as HTML pages for this public endpoint; JSON for the API variant if ever needed):

| Code               | HTTP | Condition                                |
| ------------------ | ---- | ---------------------------------------- |
| `QR_INVALIDATED`   | 409  | Stale token (reprinted) or signature bad |
| `ALREADY_REDEEMED` | 409  | Voucher already redeemed                 |
| `NOT_FOUND`        | 404  | Voucher id not found                     |
