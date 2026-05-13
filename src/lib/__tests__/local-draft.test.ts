import { describe, it, expect, beforeEach, afterAll } from "bun:test";

// jsdom-style localStorage shim so the helper, which guards on
// `typeof window === "undefined"`, sees a real-ish storage in the test runner.
type StorageDouble = Storage;

function installLocalStorage(): StorageDouble {
  const store = new Map<string, string>();
  const storage: Storage = {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    getItem(key: string): string | null {
      return store.has(key) ? (store.get(key) ?? null) : null;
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
const { readDraft, saveDraft, clearDraft, clearAllDraftsFor, draftKey } =
  await import("@/lib/local-draft");

// Concrete draft shapes used by the test cases. These mimic the kinds of
// objects that the Create-SPK / Edit-SPK / Proses-SPK forms persist.
type CreateDraft = { customerId: string };
type EditDraft = { a: number };
type EditDraft2 = { b: number };
type EditDraft3 = { c: number };
type SmallDraft = { x: number };

beforeEach(() => storage.clear());

afterAll(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
});

describe("draftKey", () => {
  it("composes terral:draft:<feature>:<scope>:<user_id>", () => {
    expect(draftKey({ feature: "work-orders", scope: "create", userId: "u-1" })).toBe(
      "terral:draft:work-orders:create:u-1",
    );
  });
});

describe("saveDraft / readDraft", () => {
  it("round-trips an object", () => {
    const value: CreateDraft = { customerId: "c-1" };
    saveDraft<CreateDraft>("terral:draft:work-orders:create:u-1", value);
    expect(readDraft<CreateDraft>("terral:draft:work-orders:create:u-1")).toEqual(value);
  });

  it("returns null when nothing is stored", () => {
    expect(readDraft<CreateDraft>("terral:draft:nonexistent")).toBeNull();
  });

  it("returns null when the stored value is corrupt JSON", () => {
    storage.setItem("terral:draft:work-orders:create:u-1", "{not valid");
    expect(readDraft<CreateDraft>("terral:draft:work-orders:create:u-1")).toBeNull();
  });
});

describe("clearDraft", () => {
  it("removes a single draft", () => {
    saveDraft<SmallDraft>("terral:draft:work-orders:create:u-1", { x: 1 });
    clearDraft("terral:draft:work-orders:create:u-1");
    expect(readDraft<SmallDraft>("terral:draft:work-orders:create:u-1")).toBeNull();
  });
});

describe("clearAllDraftsFor", () => {
  it("removes every terral:draft:* key ending in :<userId>", () => {
    saveDraft<EditDraft>("terral:draft:work-orders:create:u-1", { a: 1 });
    saveDraft<EditDraft2>("terral:draft:work-orders:edit:wo-99:u-1", { b: 2 });
    saveDraft<EditDraft3>("terral:draft:work-orders:create:u-2", { c: 3 });
    storage.setItem("unrelated:key", "x");

    clearAllDraftsFor("u-1");

    expect(readDraft<EditDraft>("terral:draft:work-orders:create:u-1")).toBeNull();
    expect(readDraft<EditDraft2>("terral:draft:work-orders:edit:wo-99:u-1")).toBeNull();
    expect(readDraft<EditDraft3>("terral:draft:work-orders:create:u-2")).toEqual({ c: 3 });
    expect(storage.getItem("unrelated:key")).toBe("x");
  });
});
