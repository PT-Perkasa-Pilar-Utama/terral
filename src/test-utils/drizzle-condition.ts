/**
 * Test helper to walk Drizzle query conditions (where clauses) in mocks
 * and determine if a specific column is referenced.
 */
export function hasColumnInChunks(cond: unknown, columnName: string): boolean {
  if (!cond || typeof cond !== "object") return false;
  const visited = new Set();
  function walk(current: unknown): boolean {
    if (!current || typeof current !== "object") return false;
    if (visited.has(current)) return false;
    visited.add(current);
    const obj = current as Record<string, unknown>;
    if (obj.name === columnName) return true;
    const chunks = obj.queryChunks;
    if (Array.isArray(chunks)) {
      for (const chunk of chunks) {
        if (typeof chunk === "object" && walk(chunk)) return true;
        if (typeof chunk === "string" && chunk.includes(columnName)) return true;
      }
    }
    if (obj.left && walk(obj.left)) return true;
    if (obj.right && walk(obj.right)) return true;
    return false;
  }
  return walk(cond);
}
