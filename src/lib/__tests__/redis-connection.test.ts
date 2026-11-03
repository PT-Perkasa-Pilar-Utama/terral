import { describe, it, expect, mock } from "bun:test";
import { ensureConnected } from "@/lib/redis-connection";

const WAIT_MS = 50;

function fakeClient(connect: () => Promise<void>, connected = false) {
  const client = {
    connected,
    connect: mock(async () => {
      await connect();
      client.connected = true;
    }),
  };
  return client;
}

describe("ensureConnected", () => {
  it("does not connect a client that is already connected", async () => {
    const client = fakeClient(async () => undefined, true);

    await ensureConnected(client, WAIT_MS);

    expect(client.connect).not.toHaveBeenCalled();
  });

  it("connects a disconnected client before resolving", async () => {
    const client = fakeClient(async () => undefined);

    await ensureConnected(client, WAIT_MS);

    expect(client.connect).toHaveBeenCalledTimes(1);
    expect(client.connected).toBe(true);
  });

  it("shares one connect attempt between concurrent callers", async () => {
    const client = fakeClient(() => Bun.sleep(10));

    await Promise.all([
      ensureConnected(client, WAIT_MS),
      ensureConnected(client, WAIT_MS),
      ensureConnected(client, WAIT_MS),
    ]);

    expect(client.connect).toHaveBeenCalledTimes(1);
  });

  it("fails fast when the connect attempt fails", async () => {
    const client = fakeClient(async () => {
      throw new Error("Connection refused");
    });

    await expect(ensureConnected(client, WAIT_MS)).rejects.toThrow("Connection refused");
  });

  it("stops waiting after the wait limit while the attempt keeps running", async () => {
    const client = fakeClient(() => Bun.sleep(WAIT_MS * 4));
    const startedAt = performance.now();

    await expect(ensureConnected(client, WAIT_MS)).rejects.toThrow("Redis connection unavailable");

    expect(performance.now() - startedAt).toBeLessThan(WAIT_MS * 3);
    expect(client.connect).toHaveBeenCalledTimes(1);
  });

  it("fails at once while an attempt that outlived the wait is still running", async () => {
    const client = fakeClient(() => Bun.sleep(WAIT_MS * 6));
    await expect(ensureConnected(client, WAIT_MS)).rejects.toThrow("Redis connection unavailable");
    const startedAt = performance.now();

    await expect(ensureConnected(client, WAIT_MS)).rejects.toThrow("Redis connection unavailable");

    expect(performance.now() - startedAt).toBeLessThan(WAIT_MS / 2);
    expect(client.connect).toHaveBeenCalledTimes(1);
  });

  it("starts a new attempt once the previous one has failed", async () => {
    let fail = true;
    const client = fakeClient(async () => {
      if (fail) throw new Error("Connection refused");
    });

    await expect(ensureConnected(client, WAIT_MS)).rejects.toThrow("Connection refused");
    fail = false;
    await ensureConnected(client, WAIT_MS);

    expect(client.connect).toHaveBeenCalledTimes(2);
    expect(client.connected).toBe(true);
  });
});
