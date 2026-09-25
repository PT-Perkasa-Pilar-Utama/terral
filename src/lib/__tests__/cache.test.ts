import { describe, it, expect, beforeEach, mock } from "bun:test";
import { CACHE_RELATIONSHIP_MAP, normalizeCacheEntity, invalidateCascadeCache } from "../cache";

const mockSend = mock((_cmd: string, _args: unknown[]) => Promise.resolve());
mock.module("../redis", () => ({
  redis: {
    send: mockSend,
    get: mock(() => Promise.resolve(null)),
    set: mock(() => Promise.resolve("OK")),
  },
}));

describe("normalizeCacheEntity", () => {
  it("normalizes plural entity names", () => {
    expect(normalizeCacheEntity("categories")).toBe("categories");
    expect(normalizeCacheEntity("suppliers")).toBe("suppliers");
    expect(normalizeCacheEntity("locations")).toBe("locations");
    expect(normalizeCacheEntity("vehicles")).toBe("vehicles");
  });

  it("normalizes singular aliases to plural", () => {
    expect(normalizeCacheEntity("category")).toBe("categories");
    expect(normalizeCacheEntity("supplier")).toBe("suppliers");
    expect(normalizeCacheEntity("location")).toBe("locations");
    expect(normalizeCacheEntity("driver")).toBe("drivers");
    expect(normalizeCacheEntity("material")).toBe("materials");
    expect(normalizeCacheEntity("vehicle")).toBe("vehicles");
    expect(normalizeCacheEntity("travel-allowance-rate")).toBe("travel-allowance-rates");
    expect(normalizeCacheEntity("customer")).toBe("customers");
  });

  it("strips leading mdcache: and trailing :*", () => {
    expect(normalizeCacheEntity("mdcache:categories:*")).toBe("categories");
    expect(normalizeCacheEntity("mdcache:supplier:*")).toBe("suppliers");
    expect(normalizeCacheEntity("  mdcache:vehicle:*  ")).toBe("vehicles");
  });

  it("falls back to unknown normalized string", () => {
    expect(normalizeCacheEntity("custom-entity")).toBe("custom-entity");
  });
});

describe("CACHE_RELATIONSHIP_MAP", () => {
  it("defines cascade invalidation for categories across all 6 dependent tables", () => {
    expect(CACHE_RELATIONSHIP_MAP["categories"]).toEqual([
      "mdcache:categories:*",
      "mdcache:customers:*",
      "mdcache:materials:*",
      "mdcache:suppliers:*",
      "mdcache:vehicles:*",
      "mdcache:travel-allowance-rates:*",
    ]);
  });

  it("defines cascade invalidation for suppliers to include vehicles", () => {
    expect(CACHE_RELATIONSHIP_MAP["suppliers"]).toEqual([
      "mdcache:suppliers:*",
      "mdcache:vehicles:*",
    ]);
  });

  it("defines cascade invalidation for locations to include travel-allowance-rates", () => {
    expect(CACHE_RELATIONSHIP_MAP["locations"]).toEqual([
      "mdcache:locations:*",
      "mdcache:travel-allowance-rates:*",
    ]);
  });

  it("defines self invalidation for leaf entities", () => {
    expect(CACHE_RELATIONSHIP_MAP["customers"]).toEqual(["mdcache:customers:*"]);
    expect(CACHE_RELATIONSHIP_MAP["materials"]).toEqual(["mdcache:materials:*"]);
    expect(CACHE_RELATIONSHIP_MAP["vehicles"]).toEqual(["mdcache:vehicles:*"]);
    expect(CACHE_RELATIONSHIP_MAP["drivers"]).toEqual(["mdcache:drivers:*"]);
    expect(CACHE_RELATIONSHIP_MAP["travel-allowance-rates"]).toEqual([
      "mdcache:travel-allowance-rates:*",
    ]);
  });
});

describe("invalidateCascadeCache", () => {
  beforeEach(() => {
    mockSend.mockClear();
  });

  it("triggers cascade invalidations for category mutations", async () => {
    await invalidateCascadeCache("categories");
    expect(mockSend).toHaveBeenCalledTimes(6);
  });

  it("handles singular alias 'category' and triggers 6 invalidations", async () => {
    await invalidateCascadeCache("category");
    expect(mockSend).toHaveBeenCalledTimes(6);
  });

  it("triggers cascade invalidations for supplier mutations", async () => {
    await invalidateCascadeCache("suppliers");
    expect(mockSend).toHaveBeenCalledTimes(2);
  });

  it("triggers cascade invalidations for location mutations", async () => {
    await invalidateCascadeCache("locations");
    expect(mockSend).toHaveBeenCalledTimes(2);
  });

  it("handles unknown entities by falling back to mdcache:<entity>:*", async () => {
    await invalidateCascadeCache("custom-entity");
    expect(mockSend).toHaveBeenCalledTimes(1);
  });

  it("fails silently when Redis operation throws", async () => {
    mockSend.mockImplementationOnce(() => Promise.reject(new Error("Redis connection down")));
    await expect(invalidateCascadeCache("vehicles")).resolves.toBeUndefined();
  });
});
