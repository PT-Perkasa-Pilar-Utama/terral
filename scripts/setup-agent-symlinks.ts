#!/usr/bin/env bun
/**
 * Ensures `.agents/` and `.opencode/` are symlinks to `.claude/` so every AI
 * agent (Claude Code, OpenCode, generic AGENTS.md consumers) reads the same
 * skills and settings.
 *
 * Idempotent. Safe to run on every machine. Works on macOS, Linux, and
 * Windows (with Developer Mode or admin shell — see message at the bottom).
 *
 *   bun run scripts/setup-agent-symlinks.ts
 *
 * Add this to your `package.json` as `setup:agents` and call it from
 * `postinstall` if you want fully automatic setup on `bun install`.
 */
import { existsSync, lstatSync, readlinkSync, symlinkSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { platform } from "node:os";

const REPO_ROOT = resolve(import.meta.dirname, "..");
const TARGET = ".claude";
const LINKS = [".agents", ".opencode"] as const;

function isSymlinkPointingAt(path: string, expected: string): boolean {
  try {
    const stat = lstatSync(path);
    if (!stat.isSymbolicLink()) return false;
    return readlinkSync(path) === expected;
  } catch {
    return false;
  }
}

function ensureSymlink(linkName: string): "created" | "ok" | "replaced" | "skipped" {
  const linkPath = join(REPO_ROOT, linkName);
  const targetPath = join(REPO_ROOT, TARGET);

  if (!existsSync(targetPath)) {
    console.error(`  ✗ ${linkName}: target ${TARGET}/ does not exist; aborting`);
    return "skipped";
  }

  if (isSymlinkPointingAt(linkPath, TARGET)) return "ok";

  if (existsSync(linkPath) || lstatExists(linkPath)) {
    const stat = lstatSync(linkPath);
    if (stat.isDirectory() && !stat.isSymbolicLink()) {
      console.error(
        `  ✗ ${linkName}: a real directory exists here. Refusing to delete. ` +
          `Move or remove it manually, then re-run.`,
      );
      return "skipped";
    }
    rmSync(linkPath, { force: true });
    createLink(linkPath);
    return "replaced";
  }

  createLink(linkPath);
  return "created";
}

function lstatExists(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

function createLink(linkPath: string): void {
  // Use a relative target so the repo is portable.
  // Windows: type "junction" works without elevated permissions for directories.
  const type = platform() === "win32" ? "junction" : "dir";
  symlinkSync(TARGET, linkPath, type);
}

console.log(`Ensuring agent-folder symlinks point at ${TARGET}/`);
let anyFailure = false;
for (const link of LINKS) {
  const result = ensureSymlink(link);
  let icon: string;
  if (result === "ok") {
    icon = "·";
  } else if (result === "skipped") {
    icon = "✗";
  } else {
    icon = "✓";
  }
  console.log(`  ${icon} ${link} → ${TARGET}  [${result}]`);
  if (result === "skipped") anyFailure = true;
}

if (anyFailure) {
  console.error(
    `\nOne or more links could not be set up. On Windows, either:` +
      `\n  1. Enable Developer Mode (Settings → Privacy & security → For developers), or` +
      `\n  2. Run this script from an elevated shell.` +
      `\nOn macOS/Linux this should always succeed.`,
  );
  process.exit(1);
}

console.log("\nDone. .agents/ and .opencode/ now mirror .claude/.");
