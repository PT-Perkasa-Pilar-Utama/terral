// Cross-cutting constants. Never put per-feature shapes here.

// Response envelope discriminator (docs/api-specs/01-conventions.md).
export const API_SUCCESS = true as const;
export const API_FAILURE = false as const;

// work_order_number is YYMMDD-XXXX (AC-01.12). XXXX resets daily.
export const WORK_ORDER_NUMBER_PATTERN = /^\d{6}-\d{4}$/;

// display_number is <ORDER_TYPE>.<VEHICLE_TYPE>.<work_order_number> (AC-09.09).
// Example: TM.INT.260110-0017.
export const DISPLAY_NUMBER_PATTERN = /^(TM|TO)\.(INT|EXT)\.\d{6}-\d{4}$/;

// localStorage draft key prefix (technical-specs §5.8, §7.9).
export const DRAFT_KEY_PREFIX = "terral:draft:";

// File-upload MIME allowlist (technical-specs §7.6).
export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export type AllowedAttachmentMimeType = (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number];

// Pagination defaults (docs/api-specs/01-conventions.md).
export const PAGINATION_DEFAULT_LIMIT = 20;
export const PAGINATION_MAX_LIMIT = 100;

// Access-token cookie name (docs/api-specs/01-conventions.md §Authentication).
export const ACCESS_COOKIE_NAME = "terral_access";

// Refresh-token cookie name (docs/api-specs/01-conventions.md §Authentication).
export const REFRESH_COOKIE_NAME = "terral_refresh";
