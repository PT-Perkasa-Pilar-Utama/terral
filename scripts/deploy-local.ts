#!/usr/bin/env bun
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const REPO_ROOT = resolve(import.meta.dirname, "..");
const SEMVER_PATTERN = /^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
const ENVIRONMENTS = ["dev", "test", "prod"];
const SLIM_INCLUDE_PATH =
  "/app/.next,/app/dist/db,/app/src/db/migrations,/app/public,/app/node_modules";

type DeployMode =
  | { type: "environment"; environment: string; version: string }
  | { type: "release"; version: string };

type Options = {
  environment?: string;
  release?: string;
  dryRun: boolean;
  skipSlim: boolean;
  allowDirty: boolean;
  allowDuplicate: boolean;
};

function parseArgs(args: string[]): Options {
  const options: Options = {
    dryRun: false,
    skipSlim: false,
    allowDirty: false,
    allowDuplicate: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--env") {
      options.environment = requireValue(args, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--release") {
      options.release = requireValue(args, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }
    if (arg === "--skip-slim") {
      options.skipSlim = true;
      continue;
    }
    if (arg === "--allow-dirty") {
      options.allowDirty = true;
      continue;
    }
    if (arg === "--allow-duplicate") {
      options.allowDuplicate = true;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      printUsage();
      process.exit(0);
    }
    fail(`Unknown argument: ${arg}`);
  }

  return options;
}

function requireValue(args: string[], index: number, flag: string): string {
  const value = args[index + 1];
  if (value === undefined || value.startsWith("--")) {
    fail(`${flag} requires a value.`);
  }
  return value;
}

async function readPackageVersion(): Promise<string> {
  const packagePath = `${REPO_ROOT}/package.json`;
  const packageJson: unknown = await Bun.file(packagePath).json();
  if (!isPackageJson(packageJson)) {
    fail("package.json does not contain a string version.");
  }
  return packageJson.version;
}

function isPackageJson(value: unknown): value is { version: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    typeof value.version === "string"
  );
}

async function resolveMode(options: Options): Promise<DeployMode> {
  if (options.environment !== undefined && options.release !== undefined) {
    fail("Use either --env or --release, not both.");
  }
  if (options.environment === undefined && options.release === undefined) {
    fail("Use --env dev|test|prod or --release <semver>.");
  }
  if (options.environment !== undefined) {
    if (!ENVIRONMENTS.includes(options.environment)) {
      fail(`Unknown environment '${options.environment}'. Use dev, test, or prod.`);
    }
    const version = await readPackageVersion();
    validateSemver(version, "package.json version");
    return { type: "environment", environment: options.environment, version };
  }

  const release = options.release;
  if (release === undefined) {
    fail("Missing release version.");
  }
  validateSemver(release, "release version");
  return { type: "release", version: release };
}

function validateSemver(version: string, label: string): void {
  if (!SEMVER_PATTERN.test(version)) {
    fail(
      `${label} '${version}' is not valid semver (expected MAJOR.MINOR.PATCH[-prerelease][+build]).`,
    );
  }
}

function resolveRepo(): string {
  const envRepo = Bun.env.GHCR_REPO;
  if (envRepo !== undefined && envRepo.trim() !== "") {
    return normalizeRepo(envRepo);
  }

  const origin = commandOutput(["git", "config", "--get", "remote.origin.url"]);
  if (origin === null) {
    fail("Could not read remote.origin.url. Set GHCR_REPO=owner/repo.");
  }

  const repo = parseGitRemote(origin);
  if (repo === null) {
    fail(`Could not parse remote.origin.url '${origin}'. Set GHCR_REPO=owner/repo.`);
  }
  return normalizeRepo(repo);
}

function parseGitRemote(remote: string): string | null {
  const trimmed = remote.trim();
  const httpsPrefix = "https://github.com/";
  const sshPrefix = "git@github.com:";

  if (trimmed.startsWith(httpsPrefix)) {
    return stripGitSuffix(trimmed.slice(httpsPrefix.length));
  }
  if (trimmed.startsWith(sshPrefix)) {
    return stripGitSuffix(trimmed.slice(sshPrefix.length));
  }
  return null;
}

function stripGitSuffix(repo: string): string {
  return repo.endsWith(".git") ? repo.slice(0, -4) : repo;
}

function normalizeRepo(repo: string): string {
  const trimmed = repo.trim().replace(/^ghcr\.io\//, "");
  const parts = trimmed.split("/").filter((part) => part.length > 0);
  if (parts.length !== 2) {
    fail(`Repository must be owner/repo, got '${repo}'.`);
  }
  return `${parts[0]}/${parts[1]}`.toLowerCase();
}

function buildTags(repo: string, mode: DeployMode): string[] {
  const image = `ghcr.io/${repo}`;
  if (mode.type === "environment") {
    return [
      `${image}:${mode.environment}`,
      `${image}:${mode.environment}-${mode.version}`,
      `${image}:${mode.version}`,
    ];
  }

  const versionParts = mode.version.split(".");
  const minor = `${versionParts[0]}.${versionParts[1]}`;
  return [
    `${image}:${mode.version}`,
    `${image}:${minor}`,
    `${image}:prod`,
    `${image}:prod-${mode.version}`,
    `${image}:latest`,
  ];
}

function immutableEnvironmentTag(repo: string, mode: DeployMode): string | null {
  if (mode.type !== "environment") return null;
  return `ghcr.io/${repo}:${mode.environment}-${mode.version}`;
}

function ensureDockerAvailable(options: Options): void {
  runCommand(["docker", "version"], options, { quiet: true });
}

function ensureCleanWorkingTree(options: Options): void {
  if (options.allowDirty) return;
  const output = commandOutput(["git", "status", "--porcelain"]);
  if (output === null) {
    fail("Could not inspect git working tree.");
  }
  if (output.trim() !== "") {
    fail("Working tree is dirty. Commit/stash changes or pass --allow-dirty.");
  }
}

function ensureImmutableTagIsFree(tag: string | null, options: Options): void {
  if (tag === null || options.allowDuplicate) return;
  if (options.dryRun) {
    console.log(`[dry-run] docker manifest inspect ${tag}`);
    return;
  }

  const result = Bun.spawnSync(["docker", "manifest", "inspect", tag], {
    cwd: REPO_ROOT,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (result.exitCode === 0) {
    fail(`${tag} is already published. Bump package.json or pass --allow-duplicate.`);
  }
}

function detectSlimCommand(): string | null {
  for (const command of ["docker-slim", "slim"]) {
    try {
      const result = Bun.spawnSync([command, "--version"], {
        cwd: REPO_ROOT,
        stdout: "pipe",
        stderr: "pipe",
      });
      if (result.exitCode === 0) return command;
    } catch (error) {
      if (!isMissingExecutableError(error)) throw error;
    }
  }
  return null;
}

function isMissingExecutableError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

function buildAndPush(tags: string[], options: Options): void {
  ensureDockerAvailable(options);
  runCommand(["docker", "build", "-t", "terral:fat", "."], options);

  let sourceImage = "terral:fat";
  if (!options.skipSlim) {
    const slimCommand = detectSlimCommand();
    if (slimCommand === null && !options.dryRun) {
      fail("docker-slim/slim is not available. Install it or pass --skip-slim.");
    }
    const executable = slimCommand ?? "docker-slim";
    runCommand([executable, "build", "--target", "terral:fat", "--tag", "terral:slim"], options, {
      env: {
        DOCKER_API_VERSION: "1.41",
        DSLIM_HTTP_PROBE: "false",
        DSLIM_CONTINUE_AFTER: "5",
        DSLIM_INCLUDE_PATH: SLIM_INCLUDE_PATH,
      },
    });
    sourceImage = "terral:slim";
  }

  for (const tag of tags) {
    runCommand(["docker", "tag", sourceImage, tag], options);
    runCommand(["docker", "push", tag], options);
  }
}

function runCommand(
  command: string[],
  options: Options,
  config?: { env?: Record<string, string>; quiet?: boolean },
): void {
  if (options.dryRun) {
    const envPrefix =
      config?.env === undefined
        ? ""
        : `${Object.entries(config.env)
            .map(([key, value]) => `${key}=${value}`)
            .join(" ")} `;
    console.log(`[dry-run] ${envPrefix}${command.join(" ")}`);
    return;
  }

  if (config?.quiet !== true) {
    console.log(`$ ${command.join(" ")}`);
  }
  const result = Bun.spawnSync(command, {
    cwd: REPO_ROOT,
    env: { ...Bun.env, ...config?.env },
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0) {
    fail(`Command failed: ${command.join(" ")}`);
  }
}

function commandOutput(command: string[]): string | null {
  const result = Bun.spawnSync(command, {
    cwd: REPO_ROOT,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (result.exitCode !== 0) return null;
  return new TextDecoder().decode(result.stdout).trim();
}

function printSummary(mode: DeployMode, tags: string[], options: Options): void {
  console.log("\nDeploy summary");
  console.log(`Mode: ${mode.type}`);
  if (mode.type === "environment") {
    console.log(`Environment: ${mode.environment}`);
  }
  console.log(`Version: ${mode.version}`);
  console.log(`Image source: ${options.skipSlim ? "terral:fat" : "terral:slim"}`);
  console.log("Published tags:");
  for (const tag of tags) {
    console.log(`  ${tag}`);
  }
  console.log("Pull examples:");
  console.log(`  docker pull ${tags[0]}`);
  if (tags.length > 1) {
    console.log(`  docker pull ${tags[1]}`);
  }
}

function printUsage(): void {
  console.log(`Usage:
  bun run deploy:local --env dev|test|prod [--dry-run] [--skip-slim] [--allow-dirty]
  bun run deploy:local --release <semver> [--dry-run] [--skip-slim] [--allow-dirty]

Environment variables:
  GHCR_REPO=owner/repo  Override repository detection from git remote.

Authenticate first with:
  docker login ghcr.io`);
}

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

if (!existsSync(`${REPO_ROOT}/Dockerfile`)) {
  fail("Run this script from the Terral repository root.");
}

const options = parseArgs(Bun.argv.slice(2));
const mode = await resolveMode(options);
const repo = resolveRepo();
const tags = buildTags(repo, mode);

ensureCleanWorkingTree(options);
ensureImmutableTagIsFree(immutableEnvironmentTag(repo, mode), options);
buildAndPush(tags, options);
printSummary(mode, tags, options);
