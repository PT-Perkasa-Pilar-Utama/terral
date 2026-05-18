// QR token helpers. The voucher QR redirects the scanner's phone to
//   /api/v1/documents/vouchers/<id>/redeem?t=<qr_token>
// where `<qr_token>` is `v1.<base64url(HMAC-SHA256(QR_HMAC_SECRET, payload))>`.
//
// Complies with BE-S1-07 and AC-04.02 security specifications.
//
// The version prefix is reserved so we can rotate the HMAC scheme without
// invalidating already-printed vouchers. v1 is the only valid prefix today.
//
// Reprint invalidates the prior token by inserting a new vouchers row and
// flipping the old row to `status = invalidated` (instruction.md item 5).

import { config } from "./config";

const VERSION = "v1" as const;
const ENCODER = new TextEncoder();

async function importHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    ENCODER.encode(config.QR_HMAC_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return globalThis.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export type QrPayload = {
  voucherId: string;
  nonce: string;
};

function payloadString(payload: QrPayload): string {
  return `${payload.voucherId}|${payload.nonce}`;
}

export async function signQrToken(payload: QrPayload): Promise<string> {
  const key = await importHmacKey();
  const signature = await crypto.subtle.sign("HMAC", key, ENCODER.encode(payloadString(payload)));
  return `${VERSION}.${payload.voucherId}.${payload.nonce}.${base64UrlEncode(signature)}`;
}

// Verify the QR token. Returns the parsed payload on success, null on any
// mismatch. Never throws — callers translate null into 409 QR_INVALIDATED.
export async function verifyQrToken(token: string): Promise<QrPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [version, voucherId, nonce, signature] = parts;
  if (
    version !== VERSION ||
    voucherId === undefined ||
    nonce === undefined ||
    signature === undefined
  ) {
    return null;
  }
  const expected = await signQrToken({ voucherId, nonce });
  return constantTimeEqual(expected, token) ? { voucherId, nonce } : null;
}

// Generate a high-entropy nonce. Used both as the inner randomness of the QR
// token and as a per-reprint marker that supersedes the prior token.
export function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return globalThis.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
