import { describe, it, expect } from "bun:test";
import {
  applyHeaders,
  jsonOk,
  jsonError,
  jsonFromDomainError,
  jsonFromUnknown,
  ipFromRequest,
  requestIdFromRequest,
} from "@/lib/http";
import { NotFoundError, ConflictError, RateLimitedError, ValidationError } from "@/lib/errors";

describe("jsonOk", () => {
  it("wraps data in the success envelope and defaults to 200", async () => {
    const res = jsonOk({ id: "abc" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ success: true, data: { id: "abc" } });
  });

  it("attaches pagination meta when provided", async () => {
    const res = jsonOk([{ id: "a" }], 200, { page: 2, limit: 20, total: 84 });
    const body = await res.json();
    expect(body).toEqual({
      success: true,
      data: [{ id: "a" }],
      meta: { page: 2, limit: 20, total: 84 },
    });
  });

  it("respects an explicit status code", async () => {
    const res = jsonOk({ id: "abc" }, 201);
    expect(res.status).toBe(201);
  });
});

describe("jsonError", () => {
  it("wraps error in the failure envelope", async () => {
    const res = jsonError("VALIDATION_ERROR", "Data tidak valid", 400, [
      { field: "delivery_note_number", message: "Required" },
    ]);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Data tidak valid",
        details: [{ field: "delivery_note_number", message: "Required" }],
      },
    });
  });

  it("omits details when not provided", async () => {
    const res = jsonError("NOT_FOUND", "Data tidak ditemukan", 404);
    const body = await res.json();
    expect(body).toEqual({
      success: false,
      error: { code: "NOT_FOUND", message: "Data tidak ditemukan" },
    });
  });
});

describe("jsonFromDomainError", () => {
  it("maps NotFoundError to a 404 envelope", async () => {
    const res = jsonFromDomainError(new NotFoundError());
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("maps ConflictError to a 409 envelope with its custom code", async () => {
    const res = jsonFromDomainError(
      new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai"),
    );
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error.code).toBe("DUPLICATE_DELIVERY_NOTE_NUMBER");
    expect(body.error.message).toBe("No. Surat Jalan sudah terpakai");
  });

  it("preserves validation details", async () => {
    const res = jsonFromDomainError(
      new ValidationError("Data tidak valid", [
        { field: "delivery_note_number", message: "Required" },
      ]),
    );
    const body = await res.json();
    expect(body.error.details).toEqual([{ field: "delivery_note_number", message: "Required" }]);
  });

  it("maps RateLimitedError to a 429 with the quota headers", async () => {
    const res = jsonFromDomainError(
      new RateLimitedError("Terlalu banyak percobaan login. Coba lagi nanti.", {
        limit: 10,
        retryAfterSeconds: 900,
      }),
    );
    expect(res.status).toBe(429);
    expect(res.headers.get("X-RateLimit-Limit")).toBe("10");
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("0");
    expect(res.headers.get("Retry-After")).toBe("900");
    const body = await res.json();
    expect(body.error.code).toBe("RATE_LIMITED");
  });

  it("omits the quota headers when the RateLimitedError carries no quota", () => {
    const res = jsonFromDomainError(new RateLimitedError());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeNull();
  });
});

describe("applyHeaders", () => {
  it("copies every header onto the response", () => {
    const res = jsonOk({ id: "abc" });

    applyHeaders(res, { "X-RateLimit-Limit": "10", "X-RateLimit-Remaining": "9" });

    expect(res.headers.get("X-RateLimit-Limit")).toBe("10");
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("9");
  });
});

describe("jsonFromUnknown", () => {
  it("maps a domain error directly", async () => {
    const res = jsonFromUnknown(new NotFoundError());
    expect(res.status).toBe(404);
  });

  it("converts an unknown thrown value to a 500 INTERNAL_ERROR", async () => {
    const res = jsonFromUnknown(new Error("boom"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("INTERNAL_ERROR");
  });
});

describe("ipFromRequest", () => {
  it("reads the first hop of X-Forwarded-For", () => {
    const req = new Request("https://example.test", {
      headers: { "x-forwarded-for": "203.0.113.42, 10.0.0.1, 10.0.0.2" },
    });
    expect(ipFromRequest(req)).toBe("203.0.113.42");
  });

  it("falls back to X-Real-IP when X-Forwarded-For is missing", () => {
    const req = new Request("https://example.test", {
      headers: { "x-real-ip": "203.0.113.99" },
    });
    expect(ipFromRequest(req)).toBe("203.0.113.99");
  });

  it("returns an empty string when no header is present", () => {
    const req = new Request("https://example.test");
    expect(ipFromRequest(req)).toBe("");
  });
});

describe("requestIdFromRequest", () => {
  it("reads x-request-id", () => {
    const req = new Request("https://example.test", {
      headers: { "x-request-id": "req-123" },
    });
    expect(requestIdFromRequest(req)).toBe("req-123");
  });

  it("returns an empty string when absent", () => {
    const req = new Request("https://example.test");
    expect(requestIdFromRequest(req)).toBe("");
  });
});
