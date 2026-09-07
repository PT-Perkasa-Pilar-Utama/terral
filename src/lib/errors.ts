// Domain errors. Service code throws these; lib/http maps them to the response
// envelope. Never throw raw `Error` from a service.
//
// All `code` values are documented in docs/api-specs/01-conventions.md
// §Standard Error Codes.

export type ErrorDetails = ReadonlyArray<{ field: string; message: string }>;

export class DomainError extends Error {
  public readonly _isDomainError: true = true;
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ErrorDetails;

  public constructor(code: string, message: string, status: number, details?: ErrorDetails) {
    super(message);
    this.code = code;
    this.status = status;
    if (details !== undefined) this.details = details;
    this.name = new.target.name;
  }
}

export class ValidationError extends DomainError {
  public constructor(message = "Data tidak valid", details?: ErrorDetails) {
    super("VALIDATION_ERROR", message, 400, details);
  }
}

export class UnauthorizedError extends DomainError {
  public constructor(message = "Username atau Password Anda Salah") {
    super("UNAUTHORIZED", message, 401);
  }
}

export class SessionRevokedError extends DomainError {
  public constructor(
    message = "Sesi Anda telah berakhir karena akun telah login di perangkat lain",
  ) {
    super("SESSION_REVOKED", message, 401);
  }
}

export class ForbiddenError extends DomainError {
  public constructor(message = "Anda tidak memiliki akses untuk tindakan ini") {
    super("FORBIDDEN", message, 403);
  }
}

export class NotFoundError extends DomainError {
  public constructor(message = "Data tidak ditemukan") {
    super("NOT_FOUND", message, 404);
  }
}

export class ConflictError extends DomainError {
  public constructor(code: string, message: string) {
    super(code, message, 409);
  }
}

export class InvalidTransitionError extends DomainError {
  public constructor(message = "Transisi status tidak diizinkan") {
    super("INVALID_TRANSITION", message, 422);
  }
}

export class UnprocessableEntityError extends DomainError {
  public constructor(code: string, message: string) {
    super(code, message, 422);
  }
}

export class UnsupportedMediaTypeError extends DomainError {
  public constructor(message = "Tipe file tidak didukung") {
    super("UNSUPPORTED_TYPE", message, 415);
  }
}

export class FileTooLargeError extends DomainError {
  public constructor(message = "Ukuran file melebihi batas") {
    super("FILE_TOO_LARGE", message, 413);
  }
}

export class RateLimitedError extends DomainError {
  public constructor(message = "Terlalu banyak permintaan") {
    super("RATE_LIMITED", message, 429);
  }
}

export class InternalError extends DomainError {
  public constructor(message = "Terjadi kesalahan pada server") {
    super("INTERNAL_ERROR", message, 500);
  }
}

export function isDomainError(err: unknown): err is DomainError {
  if (err instanceof DomainError) {
    return true;
  }
  if (err !== null && typeof err === "object" && "_isDomainError" in err) {
    return err._isDomainError === true;
  }
  return false;
}
