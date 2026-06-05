import { putObject, presignedGetUrl } from "@/lib/s3";
import { UnsupportedMediaTypeError, FileTooLargeError, ValidationError } from "@/lib/errors";
import { config } from "@/lib/config";
import type { StorageUploadResponse } from "./upload.schema";

function sniffMimeType(buffer: Uint8Array): string | null {
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return "application/pdf";
  }
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function extensionFromMime(mime: string): string {
  switch (mime) {
    case "application/pdf":
      return "pdf";
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "bin";
  }
}

export type StorageUploadInput = {
  fileBuffer: ArrayBuffer;
  path: string;
  scope: string;
};

export async function uploadService(
  input: StorageUploadInput,
): Promise<StorageUploadResponse["data"]> {
  const { fileBuffer, path, scope } = input;

  if (!fileBuffer || !path || !scope) {
    throw new ValidationError("Data tidak valid");
  }

  // 1. Validate file size
  const maxBytes = config.MAX_ATTACHMENT_SIZE_MB * 1024 * 1024;
  if (fileBuffer.byteLength > maxBytes) {
    throw new FileTooLargeError(
      `File Maksimal memiliki ukuran ${config.MAX_ATTACHMENT_SIZE_MB} MB`,
    );
  }

  // 2. Validate MIME type
  const uint8 = new Uint8Array(fileBuffer);
  const mime = sniffMimeType(uint8);
  if (!mime) {
    throw new UnsupportedMediaTypeError("File harus memiliki format PDF");
  }

  // 3. Generate SHA-1 of the file content
  const hasher = new Bun.CryptoHasher("sha1");
  hasher.update(uint8);
  const sha1 = hasher.digest("hex");
  const ext = extensionFromMime(mime);

  // Normalize logical path
  const cleanPath = path.replace(/^\//, "");
  const normalizedPath = cleanPath.endsWith("/") ? cleanPath : `${cleanPath}/`;
  const bucketRelativeKey = `${normalizedPath}${sha1}.${ext}`;

  // 4. Upload via S3 putObject
  await putObject({
    key: bucketRelativeKey,
    body: uint8,
    contentType: mime,
  });

  // 5. Presign GET URL
  const downloadUrl = presignedGetUrl(bucketRelativeKey);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  return {
    key: bucketRelativeKey,
    mime_type: mime,
    size_bytes: fileBuffer.byteLength,
    download_url: downloadUrl,
    expires_at: expiresAt,
  };
}
