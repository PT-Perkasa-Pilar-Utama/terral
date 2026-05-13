// S3 helpers via `Bun.s3`. One shared bucket; environments separated by the
// `S3_BUCKET_PREFIX` key prefix (dev/, test/, prod/).
//
// Uploads always flow through the backend; downloads use a presigned GET URL
// with a 5-minute TTL (docs/technical-specs/04-tech-stack.md §4.4).

import { S3Client } from "bun";
import { config } from "./config";

const PRESIGNED_DOWNLOAD_TTL_SECONDS = 5 * 60;

let cachedClient: S3Client | null = null;

function getClient(): S3Client {
  if (cachedClient !== null) return cachedClient;
  cachedClient = new S3Client({
    accessKeyId: config.S3_ACCESS_KEY,
    secretAccessKey: config.S3_SECRET_KEY,
    region: config.S3_REGION,
    bucket: config.S3_BUCKET,
  });
  return cachedClient;
}

// Compose the env-prefixed object key. Callers pass the bucket-relative key
// (e.g. "work-orders/260110-0017/surat_jalan_v1.pdf") and this returns
// "<env>/work-orders/260110-0017/surat_jalan_v1.pdf".
export function s3Key(bucketRelativeKey: string): string {
  // S3_BUCKET_PREFIX is validated to end with `/` in config.ts.
  return `${config.S3_BUCKET_PREFIX}${bucketRelativeKey.replace(/^\//, "")}`;
}

export type PutObjectInput = {
  key: string;
  body: ArrayBuffer | Uint8Array | Blob | string;
  contentType: string;
};

export async function putObject(input: PutObjectInput): Promise<void> {
  const client = getClient();
  await client.file(s3Key(input.key)).write(input.body, { type: input.contentType });
}

export async function deleteObject(key: string): Promise<void> {
  const client = getClient();
  await client.file(s3Key(key)).delete();
}

export function presignedGetUrl(key: string): string {
  const client = getClient();
  return client.file(s3Key(key)).presign({
    expiresIn: PRESIGNED_DOWNLOAD_TTL_SECONDS,
    method: "GET",
  });
}

// Test-only escape hatch so storage tests can install a fake client without
// touching `Bun.s3` defaults.
export function __setS3ClientForTests(client: S3Client | null): void {
  cachedClient = client;
}
