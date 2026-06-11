import { describe, it, expect, beforeEach, afterEach, afterAll } from "bun:test";

const originalEnv = { ...Bun.env };

Bun.env.APP_ENV = "dev";
Bun.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
Bun.env.REDIS_URL = "redis://localhost:6379/0";
// JWT keys intentionally not set here: this suite only exercises S3 config, and
// the test preload already provides a valid keypair. Setting an invalid value
// poisoned the process-global config cache for unrelated JWT tests by load order.
Bun.env.JWT_ACCESS_EXPIRY = "60m";
Bun.env.JWT_REFRESH_EXPIRY = "7d";
Bun.env.QR_HMAC_SECRET = "x".repeat(32);
Bun.env.S3_BUCKET = "terral-test";
Bun.env.S3_BUCKET_PREFIX = "dev/";
Bun.env.S3_REGION = "ap-southeast-1";
Bun.env.S3_ACCESS_KEY = "AKIAxxxxx";
Bun.env.S3_SECRET_KEY = "secret";

import type { S3Client } from "bun";
import { putObject, deleteObject, presignedGetUrl, __setS3ClientForTests, s3Key } from "../s3";

afterAll(() => {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

describe("s3Key", () => {
  it("prefixes key correctly", () => {
    expect(s3Key("foo/bar.pdf")).toBe("dev/foo/bar.pdf");
    expect(s3Key("/foo/bar.pdf")).toBe("dev/foo/bar.pdf");
  });
});

describe("S3 helpers", () => {
  let mockWriteCalled = false;
  let mockWriteBody: unknown = null;
  let mockWriteOptions: unknown = null;
  let mockDeleteCalled = false;
  let mockPresignCalled = false;
  let mockPresignOptions: unknown = null;

  beforeEach(() => {
    mockWriteCalled = false;
    mockWriteBody = null;
    mockWriteOptions = null;
    mockDeleteCalled = false;
    mockPresignCalled = false;
    mockPresignOptions = null;

    const fakeClient = {
      file: (key: string) => {
        return {
          write: async (body: unknown, options?: unknown) => {
            mockWriteCalled = true;
            mockWriteBody = body;
            mockWriteOptions = options;
          },
          delete: async () => {
            mockDeleteCalled = true;
          },
          presign: (options?: unknown) => {
            mockPresignCalled = true;
            mockPresignOptions = options;
            return `https://s3.mock/presigned/${key}`;
          },
        };
      },
    } as unknown as S3Client;

    __setS3ClientForTests(fakeClient);
  });

  afterEach(() => {
    __setS3ClientForTests(null);
  });

  it("putObject writes body and content type", async () => {
    const input = {
      key: "test-key.txt",
      body: "hello world",
      contentType: "text/plain",
    };
    await putObject(input);
    expect(mockWriteCalled).toBe(true);
    expect(mockWriteBody).toBe("hello world");
    expect(mockWriteOptions).toEqual({ type: "text/plain" });
  });

  it("deleteObject calls delete", async () => {
    await deleteObject("test-key.txt");
    expect(mockDeleteCalled).toBe(true);
  });

  it("presignedGetUrl calls presign with GET and 5m TTL", () => {
    const url = presignedGetUrl("test-key.txt");
    expect(mockPresignCalled).toBe(true);
    expect(mockPresignOptions).toEqual({
      expiresIn: 300,
      method: "GET",
    });
    expect(url).toContain("test-key.txt");
  });
});
