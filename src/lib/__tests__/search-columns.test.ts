import { describe, it, expect } from "bun:test";
import { ilike } from "drizzle-orm";
import { PgDialect, pgTable, text } from "drizzle-orm/pg-core";
import {
  extractSearchParams,
  buildScopedTokenSearch,
  canonicalizeSearchColumns,
} from "../search-columns";

const pgDialect = new PgDialect();
const testTable = pgTable("test_items", {
  code: text("code").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
});

describe("search-columns utilities", () => {
  describe("extractSearchParams", () => {
    it("extracts single and repeated query params", () => {
      const params = new URLSearchParams("q=abc&searchColumns=code&searchColumns=name&page=2");
      expect(extractSearchParams(params, ["searchColumns"])).toEqual({
        q: "abc",
        searchColumns: ["code", "name"],
        page: "2",
      });
    });

    it("normalizes comma-separated and deduplicated arrayKeys", () => {
      const params = new URLSearchParams("searchColumns=code, name, code");
      expect(extractSearchParams(params, ["searchColumns"])).toEqual({
        searchColumns: ["code", "name"],
      });
    });

    it("omits empty arrayKeys values so schema receives undefined", () => {
      const params = new URLSearchParams("q=abc&searchColumns= , ");
      expect(extractSearchParams(params, ["searchColumns"])).toEqual({
        q: "abc",
      });
    });
  });

  describe("buildScopedTokenSearch", () => {
    const columnMap = {
      code: (t: string) => ilike(testTable.code, `%${t}%`),
      name: (t: string) => ilike(testTable.name, `%${t}%`),
      category: (t: string) => ilike(testTable.category, `%${t}%`),
    };
    const defaultColumns = ["code", "name", "category"] as const;

    it("returns undefined for empty or whitespace-only queries", () => {
      expect(buildScopedTokenSearch("", columnMap, defaultColumns)).toBeUndefined();
      expect(buildScopedTokenSearch("   ", columnMap, defaultColumns, ["code"])).toBeUndefined();
    });

    it("defaults to all columns when selectedColumns is absent or empty", () => {
      const cond = buildScopedTokenSearch("batu split", columnMap, defaultColumns);
      expect(cond).toBeDefined();
      if (!cond) throw new Error("Expected SQL condition");
      const compiled = pgDialect.sqlToQuery(cond);
      expect(compiled.sql).toContain('"test_items"."code" ilike');
      expect(compiled.sql).toContain('"test_items"."name" ilike');
      expect(compiled.sql).toContain('"test_items"."category" ilike');
      expect(compiled.params).toEqual([
        "%batu%",
        "%batu%",
        "%batu%",
        "%split%",
        "%split%",
        "%split%",
      ]);
    });

    it("narrows predicate strictly to selected columns", () => {
      const cond = buildScopedTokenSearch("scr", columnMap, defaultColumns, ["code"]);
      expect(cond).toBeDefined();
      if (!cond) throw new Error("Expected SQL condition");
      const compiled = pgDialect.sqlToQuery(cond);
      expect(compiled.sql).toContain('"test_items"."code" ilike');
      expect(compiled.sql).not.toContain('"test_items"."name"');
      expect(compiled.sql).not.toContain('"test_items"."category"');
      expect(compiled.params).toEqual(["%scr%"]);
    });
  });

  describe("canonicalizeSearchColumns", () => {
    it("returns empty string for empty or undefined input", () => {
      expect(canonicalizeSearchColumns(undefined)).toBe("");
      expect(canonicalizeSearchColumns([])).toBe("");
    });

    it("sorts and deduplicates column keys", () => {
      expect(canonicalizeSearchColumns(["name", "code"])).toBe("code,name");
      expect(canonicalizeSearchColumns(["code", "name", "code"])).toBe("code,name");
    });
  });
});
