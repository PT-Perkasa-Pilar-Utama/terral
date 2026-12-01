import { ValidationError } from "@/lib/errors";

export type SequencePrefix = "CUST" | "SUPP";

/**
 * Extracts the 4-digit numeric sequence from a CUSTxxxx or SUPPxxxx code.
 */
export function parseSequenceCodeNumber(code: string, prefix: SequencePrefix): number | null {
  const match = prefix === "CUST" ? code.match(/^CUST(\d{4})$/i) : code.match(/^SUPP(\d{4})$/i);
  if (!match || !match[1]) {
    return null;
  }
  return parseInt(match[1], 10);
}

/**
 * Validates that a manual gap-filling Code ID is strictly > 0 and < current roller nextNumber.
 */
export async function validateGapFillingCode(params: {
  inputCode: string;
  prefix: SequencePrefix;
  getNextCode: () => Promise<string>;
}): Promise<string> {
  const upperCode = params.inputCode.trim().toUpperCase();
  const inputNumber = parseSequenceCodeNumber(upperCode, params.prefix);

  if (inputNumber === null || inputNumber <= 0) {
    throw new ValidationError("Kode ID tidak valid");
  }

  const nextCode = await params.getNextCode();
  const nextNumber = parseSequenceCodeNumber(nextCode, params.prefix) ?? 1;

  if (inputNumber >= nextNumber) {
    throw new ValidationError(
      "Kode ID manual hanya boleh digunakan untuk mengisi nomor yang kosong di bawah urutan saat ini",
    );
  }

  return upperCode;
}

/**
 * Checks whether an unknown error (including DrizzleQueryError -> Bun.SQL PostgresError causes)
 * represents a PostgreSQL unique constraint violation (SQLSTATE 23505) on the given constraint name.
 */
export function isUniqueConstraintViolation(err: unknown, constraintName: string): boolean {
  let current: unknown = err;
  for (let depth = 0; depth < 4 && current !== null && typeof current === "object"; depth += 1) {
    const code = "code" in current && typeof current.code === "string" ? current.code : undefined;
    const errno =
      "errno" in current && typeof current.errno === "string" ? current.errno : undefined;
    const constraint =
      "constraint" in current && typeof current.constraint === "string"
        ? current.constraint
        : undefined;
    const message =
      "message" in current && typeof current.message === "string" ? current.message : "";

    const isUniqueSqlState = errno === "23505" || code === "23505";
    const matchesConstraint =
      constraint === constraintName ||
      (constraint === undefined && message.includes(constraintName));

    if (isUniqueSqlState && matchesConstraint) {
      return true;
    }

    current = "cause" in current ? current.cause : null;
  }
  return false;
}
