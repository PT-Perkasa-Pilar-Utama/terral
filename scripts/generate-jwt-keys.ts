#!/usr/bin/env bun
/**
 * Generate an RS256 keypair for the JWT signing identity. Prints two
 * base64-encoded PEM blocks ready to paste into `.env`:
 *
 *   JWT_PRIVATE_KEY=<base64 PEM>
 *   JWT_PUBLIC_KEY=<base64 PEM>
 *
 * Usage:
 *   bun run generate-jwt-keys
 *   bun run generate-jwt-keys >> .env       # append directly
 *
 * Regenerating keys invalidates every outstanding access token immediately
 * (see docs/technical-specs/07-security.md §7.8).
 */
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";

const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
const pkcs8 = await exportPKCS8(privateKey);
const spki = await exportSPKI(publicKey);

const enc = (s: string): string => Buffer.from(s, "utf8").toString("base64");

console.log(`JWT_PRIVATE_KEY=${enc(pkcs8)}`);
console.log(`JWT_PUBLIC_KEY=${enc(spki)}`);
