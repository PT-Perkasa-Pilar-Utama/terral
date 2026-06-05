import { describe, it, expect, mock, beforeEach } from "bun:test";
import { UnsupportedMediaTypeError, FileTooLargeError } from "@/lib/errors";

const mockPutObject = mock(async () => {});
const mockPresignedGetUrl = mock((key: string) => `https://s3.example.test/${key}`);

mock.module("@/lib/config", () => ({
  config: {
    MAX_ATTACHMENT_SIZE_MB: 10,
    S3_BUCKET: "test-bucket",
    S3_BUCKET_PREFIX: "dev",
    S3_REGION: "us-east-1",
    S3_ACCESS_KEY: "test",
    S3_SECRET_KEY: "test",
  },
}));

mock.module("@/lib/s3", () => ({
  putObject: mockPutObject,
  presignedGetUrl: mockPresignedGetUrl,
  s3Key: (key: string) => `dev/${key}`,
  deleteObject: mock(async () => {}),
  __setS3ClientForTests: () => {},
}));

const { uploadService } = await import("./upload.service");

describe("uploadService execution", () => {
  beforeEach(() => {
    mockPutObject.mockClear();
    mockPresignedGetUrl.mockClear();
  });

  const PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x01, 0x02, 0x03]); // %PDF...

  it("uploads a valid PDF file and returns storage metadata", async () => {
    const result = await uploadService({
      fileBuffer: PDF_BYTES.buffer,
      path: "work-orders/260110-0017",
      scope: "work_orders",
    });

    expect(result.key).toContain("work-orders/260110-0017/");
    expect(result.key.endsWith(".pdf")).toBe(true);
    expect(result.mime_type).toBe("application/pdf");
    expect(result.size_bytes).toBe(PDF_BYTES.length);
    expect(result.download_url).toBe(`https://s3.example.test/${result.key}`);
    expect(mockPutObject).toHaveBeenCalled();
  });

  it("throws UnsupportedMediaTypeError for invalid MIME types", async () => {
    const txtBytes = new Uint8Array([0x68, 0x65, 0x6c, 0x6c, 0x6f]); // hello
    await expect(
      uploadService({
        fileBuffer: txtBytes.buffer,
        path: "work-orders/260110-0017",
        scope: "work_orders",
      }),
    ).rejects.toThrow(UnsupportedMediaTypeError);
  });

  it("throws FileTooLargeError when file exceeds config limit", async () => {
    // Construct a buffer larger than 10MB
    const largeBuffer = new ArrayBuffer(11 * 1024 * 1024);
    await expect(
      uploadService({
        fileBuffer: largeBuffer,
        path: "work-orders/260110-0017",
        scope: "work_orders",
      }),
    ).rejects.toThrow(FileTooLargeError);
  });
});
