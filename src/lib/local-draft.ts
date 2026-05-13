// localStorage draft helpers for the "Simpan" / "Kirim" two-button pattern.
//
// Source of truth: docs/technical-specs/05-module-definitions.md §5.8 and
// docs/technical-specs/07-security.md §7.9.
//
// Key format: terral:draft:<feature>:<scope>:<user_id>
//   - Always includes the user id so a shared workstation does not leak
//     drafts between Fieldmans.
//   - The server NEVER trusts the draft content. Validation on "Kirim" runs
//     as if the client freshly typed everything.
//   - Sensitive values (cleartext passwords, tokens) MUST NOT be saved here.

import { DRAFT_KEY_PREFIX } from "@terral/shared";

// Read the draft at `key`, or return null when nothing is stored or the value
// is corrupt JSON. Never throws.
export function readDraft<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

// Serialize `value` to `key`. No-op on the server.
export function saveDraft<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled. We accept the loss silently — the
    // "Simpan" toast already fired before we got here, and the user can still
    // proceed by hitting "Kirim".
  }
}

export function clearDraft(key: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
}

// Remove every `terral:draft:*` key that belongs to `userId`. Called on logout
// per technical-specs §7.9.
export function clearAllDraftsFor(userId: string): void {
  if (typeof window === "undefined") return;
  const storage = window.localStorage;
  const toRemove: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key === null) continue;
    if (key.startsWith(DRAFT_KEY_PREFIX) && key.endsWith(`:${userId}`)) {
      toRemove.push(key);
    }
  }
  for (const key of toRemove) storage.removeItem(key);
}

// Helper that composes the canonical key format.
export function draftKey(parts: { feature: string; scope: string; userId: string }): string {
  return `${DRAFT_KEY_PREFIX}${parts.feature}:${parts.scope}:${parts.userId}`;
}
