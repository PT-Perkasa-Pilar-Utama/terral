# 04. Documents (Print, QR, Redeem)

## GET /documents/work-orders/:id

Return the print-ready HTML for an SPK. Used by the `/print/work-orders/[id]` page which triggers `window.print()`.

- Access: All authenticated roles

Response 200: `text/html` containing the two-copy SPK layout required by AC-04.01 and AC-04.04.

## GET /documents/vouchers/:id

Return the primary voucher print HTML. The SVG QR is inline in the HTML.

- Access: `fieldman_1`, `super_admin`
- Path param: `id` is the voucher id.

Response 200: `text/html` with the voucher layout required by AC-04.03:

```
VOUCHER UANG JALAN
Nama Sopir : Yusuf
No. Kend.  : B 9898 AKK
Tujuan     : Cianjur
Nilai      : Rp 500.000

[ QR Code ]

SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN
UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL

JANGAN SAMPAI HILANG
```

The print endpoint always renders the most recently issued QR for the voucher row, regardless of status. A redeemed voucher still renders for historical viewing inside Detail SPK and Riwayat Pencairan. The `"Reprint Voucher UJ"` action menu item is hidden in the UI when the voucher is `redeemed` (AC-13.05, AC-13.07).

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

> **Status: SCAFFOLD.** Returns a hardcoded mock; the contract and transaction below are the target.

Issue a fresh QR for the primary voucher. Invalidates the current token and issues a new active row (instruction.md item 5: reprint generates a completely different QR and invalidates the previous).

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
2. Mark the current row `status = invalidated`, set `invalidated_at = now()`. The old QR token will fail at the redeem endpoint with `QR_INVALIDATED`.
3. Insert a new `vouchers` row for the same `(work_order_id, type)` with `status = active`, fresh `qr_token = v1.<base64url(HMAC(QR_HMAC_SECRET, voucher_id + nonce))>`, `reprint_count = prev + 1`.
4. Write an audit log entry (`action = reprint_voucher`) capturing the superseded voucher id.

Errors:

| Code                     | HTTP | Condition                                                         |
| ------------------------ | ---- | ----------------------------------------------------------------- |
| `VOUCHER_NOT_REDEEMABLE` | 409  | Voucher row is not `active` (already `redeemed` or `invalidated`) |
| `NOT_FOUND`              | 404  | Voucher does not exist                                            |

## POST /documents/additional-vouchers/:id/reprint

> **Status: SCAFFOLD.** Returns a hardcoded mock; the contract below is the target.

Issue a fresh QR for the additional voucher. Same semantics as the primary voucher reprint (AC-13.05 and AC-13.07 imply reprintability of `"Voucher UJ Tambahan"` while it is still active).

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
