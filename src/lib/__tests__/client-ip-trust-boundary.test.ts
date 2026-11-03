import { describe, it, expect } from "bun:test";

// The rate limiter and the audit log read the first X-Forwarded-For hop
// (ipFromRequest). That hop is trustworthy only while Nginx overwrites the header
// with the socket peer and the app port is reachable through Nginx alone. These
// checks guard both deploy settings, because the app-level suites cannot see them.
const DEPLOY_DIR = new URL("../../../deploy/", import.meta.url);
const APP_ENVIRONMENTS: string[] = ["dev", "test", "prod"];

describe("client IP trust boundary", () => {
  it("makes Nginx overwrite X-Forwarded-For with the socket peer", async () => {
    const conf = await Bun.file(new URL("nginx-app.conf", DEPLOY_DIR)).text();

    expect(conf).toContain("proxy_set_header X-Forwarded-For $remote_addr;");
    expect(conf).not.toContain("$proxy_add_x_forwarded_for");
  });

  it.each(APP_ENVIRONMENTS)("publishes the %s app port on loopback only", async (env) => {
    const compose = await Bun.file(new URL(`${env}/docker-compose.app.yml`, DEPLOY_DIR)).text();

    expect(compose).toContain('"127.0.0.1:3000:3000"');
    expect(compose).not.toContain('"3000:3000"');
  });
});
