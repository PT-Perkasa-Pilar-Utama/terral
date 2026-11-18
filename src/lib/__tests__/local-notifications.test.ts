import { describe, it, expect, beforeEach, afterAll } from "bun:test";

function installLocalStorage(): Storage {
  const store = new Map<string, string>();
  const storage: Storage = {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
  };
  (globalThis as unknown as { window: { localStorage: Storage } }).window = {
    localStorage: storage,
  };
  return storage;
}

const storage = installLocalStorage();
const {
  readNotifications,
  saveNotifications,
  clearAllNotificationsFor,
  notificationKey,
  MAX_STORED_NOTIFICATIONS,
} = await import("@/lib/local-notifications");
import type { AppNotification } from "@/lib/local-notifications";

function make(id: string, overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id,
    title: "Import gagal",
    body: "2 baris tidak valid",
    type: "import_error",
    createdAt: "2026-11-17T10:00:00.000Z",
    isRead: false,
    ...overrides,
  };
}

beforeEach(() => storage.clear());

afterAll(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
});

describe("notificationKey", () => {
  it("composes terral:notifications:<user_id>", () => {
    expect(notificationKey("u-1")).toBe("terral:notifications:u-1");
  });
});

describe("saveNotifications / readNotifications", () => {
  it("round-trips notifications including details", () => {
    const items = [make("n-1", { details: [{ row: 2, field: "name", message: "Wajib diisi" }] })];
    saveNotifications("u-1", items);
    expect(readNotifications("u-1")).toEqual(items);
  });

  it("returns [] when nothing is stored", () => {
    expect(readNotifications("u-1")).toEqual([]);
  });

  it("returns [] on corrupt JSON", () => {
    storage.setItem(notificationKey("u-1"), "{not valid");
    expect(readNotifications("u-1")).toEqual([]);
  });

  it("returns [] when the stored value is not an array", () => {
    storage.setItem(notificationKey("u-1"), JSON.stringify({ a: 1 }));
    expect(readNotifications("u-1")).toEqual([]);
  });

  it("drops malformed entries and keeps valid ones", () => {
    storage.setItem(
      notificationKey("u-1"),
      JSON.stringify([make("ok"), { id: 1 }, make("bad-type", { type: "nope" as never })]),
    );
    expect(readNotifications("u-1").map((n) => n.id)).toEqual(["ok"]);
  });

  it("keeps only the newest MAX_STORED_NOTIFICATIONS entries", () => {
    const items = Array.from({ length: MAX_STORED_NOTIFICATIONS + 10 }, (_, i) => make(`n-${i}`));
    saveNotifications("u-1", items);
    const stored = readNotifications("u-1");
    expect(stored.length).toBe(MAX_STORED_NOTIFICATIONS);
    expect(stored[0]?.id).toBe("n-0");
  });
});

describe("clearAllNotificationsFor", () => {
  it("removes only the given user's notifications", () => {
    saveNotifications("u-1", [make("a")]);
    saveNotifications("u-2", [make("b")]);
    storage.setItem("unrelated:key", "x");

    clearAllNotificationsFor("u-1");

    expect(readNotifications("u-1")).toEqual([]);
    expect(readNotifications("u-2").length).toBe(1);
    expect(storage.getItem("unrelated:key")).toBe("x");
  });
});
