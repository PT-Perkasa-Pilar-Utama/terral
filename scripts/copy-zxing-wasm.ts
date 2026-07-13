// scripts/copy-zxing-wasm.ts
//
// Copies the ZXing reader WASM binary from zxing-wasm (a transitive
// dependency of @yudiel/react-qr-scanner via barcode-detector) into
// public/wasm/, so the scanner can self-host it instead of fetching from
// the library's default jsDelivr CDN reference (see scanner-section.tsx).
//
// None of @yudiel/react-qr-scanner, barcode-detector, or zxing-wasm have a
// top-level node_modules symlink in this project's Bun install — each only
// exists inside the previous package's own nested node_modules (Bun's
// isolated store layout). So resolution has to walk the same three hops
// Node's require chain actually takes at runtime:
//   root -> @yudiel/react-qr-scanner -> barcode-detector -> zxing-wasm

import { mkdir, copyFile } from "node:fs/promises";
import { dirname } from "node:path";

const OUTPUT_DIR = "public/wasm";
const OUTPUT_FILE = `${OUTPUT_DIR}/zxing_reader.wasm`;

async function main(): Promise<void> {
    const scannerPkgJson = Bun.resolveSync("@yudiel/react-qr-scanner/package.json", process.cwd());
    const scannerDir = dirname(scannerPkgJson);

    const barcodeDetectorPkgJson = Bun.resolveSync("barcode-detector/package.json", scannerDir);
    const barcodeDetectorDir = dirname(barcodeDetectorPkgJson);

    const sourcePath = Bun.resolveSync("zxing-wasm/reader/zxing_reader.wasm", barcodeDetectorDir);

    await mkdir(dirname(OUTPUT_FILE), { recursive: true });
    await copyFile(sourcePath, OUTPUT_FILE);

    console.log(`[copy-zxing-wasm] ${sourcePath} -> ${OUTPUT_FILE}`);
}

try {
    await main();
} catch (error: unknown) {
    console.error("[copy-zxing-wasm] failed:", error);
    process.exit(1);
}