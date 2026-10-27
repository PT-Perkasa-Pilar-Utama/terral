const SAFE_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "db"]);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// Two layers: NODE_ENV catches a misconfigured container, the host allow-list
// catches a developer pointing DATABASE_URL at a shared database by accident.
export function assertSafeTarget(databaseUrl: string, allowRemote: boolean): void {
  if (Bun.env.NODE_ENV === "production") {
    fail("Reporting QA seed refuses to run when NODE_ENV=production.");
  }
  let host: string;
  try {
    host = new URL(databaseUrl).hostname;
  } catch {
    return fail("DATABASE_URL is not a valid URL.");
  }
  if (!SAFE_HOSTS.has(host) && !allowRemote) {
    fail(
      `Reporting QA seed refuses to touch host "${host}". Use a local database, or pass --allow-remote if this is a disposable QA database.`,
    );
  }
}
