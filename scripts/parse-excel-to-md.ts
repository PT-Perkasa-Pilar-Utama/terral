/**
 * Parse Doc_BA_BDS Fieldman Process_3.xlsx into business documentation markdown.
 *
 * Outputs:
 *   docs/business/user-story.md
 *   docs/business/acceptance-criteria.md
 *   docs/business/acceptance-criteria-breakdown/acceptance-criteria-sprint-{1..4}.md
 *   docs/business/product-overview.md
 *
 * Usage: bun run scripts/parse-excel-to-md.ts
 */

import * as XLSX from "xlsx";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";

const EXCEL_PATH = "docs/business/Doc_BA_BDS Fieldman Process_3.xlsx";
const OUT_DIR = "docs/business";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserStory {
  id: string;
  title: string;
  persona: string;
  action: string;
  businessValue: string;
  sprint: string;
}

interface AcceptanceCriteria {
  id: string;
  usId: string;
  scenario: string;
  given: string;
  when: string;
  then: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function str(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") {
    // Excel serial date → YYYY-MM-DD
    const d = XLSX.SSF.parse_date_code(v);
    if (d) {
      const y = d.y;
      const m = String(d.m).padStart(2, "0");
      const day = String(d.d).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
    return String(v);
  }
  return String(v).trim();
}

/**
 * Convert a raw Gherkin cell value (multi-line, AND-separated) into properly
 * indented Gherkin lines with keyword prefix.
 *
 * Each cell contains:
 *   - Lines split by \n
 *   - "AND " prefix on continuation conditions (case-insensitive)
 *   - Inline markdown tables (| Field | Type | Value |) converted to bullets
 *
 * Returns lines WITHOUT the leading keyword (Given/When/Then) — caller prepends.
 */
function parseGherkinCell(raw: string, keyword: "Given" | "When" | "Then"): string[] {
  if (!raw) return [`${keyword} —`];

  const rawLines = raw.split("\n").map((l) => l.trim());
  const result: string[] = [];
  let isFirst = true;
  let inTable = false;
  let tableHeaders: string[] = [];

  for (const line of rawLines) {
    if (!line) continue;

    // Detect AND prefix (case-insensitive)
    const andMatch = /^AND\s+/i.exec(line);
    const content = andMatch ? line.slice(andMatch[0].length) : line;

    // Detect table row (| ... |)
    if (content.startsWith("|") && content.includes("|", 1)) {
      const cells = content
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);

      if (!inTable) {
        // First table row = header — skip it, record columns
        inTable = true;
        tableHeaders = cells;
        continue;
      }

      // Data row → bullet
      if (tableHeaders.length === 3 && cells.length === 3) {
        result.push(`    - ${cells[0]} (${cells[1]}): ${cells[2]}`);
      } else if (tableHeaders.length === 2 && cells.length === 2) {
        result.push(`    - ${cells[0]}: ${cells[1]}`);
      } else {
        result.push(`    - ${cells.join(" | ")}`);
      }
      continue;
    }

    // Non-table line resets table context
    inTable = false;
    tableHeaders = [];

    if (isFirst) {
      // First non-empty line always gets the keyword, strip accidental AND prefix
      result.push(`${keyword} ${content}`);
      isFirst = false;
      continue;
    }

    if (andMatch) {
      // Explicit AND → Gherkin And condition
      result.push(`  And ${content}`);
    } else if (content.startsWith("- ")) {
      // Bare bullet → indented continuation (list under previous statement)
      result.push(`  ${content}`);
    } else {
      // Plain continuation text — treat as And
      result.push(`  And ${content}`);
    }
  }

  return result.length ? result : [`${keyword} —`];
}

function formatGherkin(given: string, when: string, then: string): string {
  const lines: string[] = [
    "```gherkin",
    ...parseGherkinCell(given, "Given"),
    ...parseGherkinCell(when, "When"),
    ...parseGherkinCell(then, "Then"),
    "```",
  ];
  return lines.join("\n");
}

// ─── Readers ─────────────────────────────────────────────────────────────────

function readUserStories(wb: XLSX.WorkBook): UserStory[] {
  const ws = wb.Sheets["User Story"];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" }) as unknown[][];

  return rows
    .slice(1) // skip header row
    .filter((r) => str(r[0]).startsWith("US-"))
    .map((r) => ({
      id: str(r[0]),
      title: str(r[1]),
      persona: str(r[2]),
      action: str(r[3]),
      businessValue: str(r[4]),
      sprint: str(r[5]),
    }));
}

function readAcceptanceCriteria(wb: XLSX.WorkBook): AcceptanceCriteria[] {
  const ws = wb.Sheets["Acceptance Criteria"];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" }) as unknown[][];

  return rows
    .slice(1)
    .filter((r) => str(r[0]).startsWith("AC-"))
    .map((r) => ({
      id: str(r[0]),
      usId: str(r[1]),
      scenario: str(r[2]),
      given: str(r[3]),
      when: str(r[4]),
      then: str(r[5]),
    }));
}

function readProductOverview(wb: XLSX.WorkBook): Record<string, string> {
  const ws = wb.Sheets["Product Overview"];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" }) as unknown[][];

  const out: Record<string, string> = {};
  for (const row of rows) {
    const key = str(row[0]);
    const val = str(row[1]);
    if (key && val && key !== "Field") out[key] = val;
  }
  return out;
}

// ─── Generators ──────────────────────────────────────────────────────────────

function generateProductOverview(wb: XLSX.WorkBook): string {
  const info = readProductOverview(wb);
  const lines: string[] = ["# Product Overview", ""];

  const identification = [
    "Product ID",
    "Product Name",
    "Client Name",
    "BA Name",
    "Start Date",
    "Target Completion",
  ];

  lines.push("## Product Identification", "");
  for (const key of identification) {
    if (info[key]) lines.push(`- **${key}:** ${info[key]}`);
  }
  lines.push("");

  return lines.join("\n");
}

function generateUserStories(stories: UserStory[]): string {
  const lines: string[] = [
    "# User Stories",
    "",
    "Format per entry: `### US-XX — <Title>` then `Persona`, `Action`, `Business value`.",
    "",
    "---",
    "",
  ];

  for (const us of stories) {
    lines.push(`### ${us.id} — ${us.title}`, "");
    lines.push(`- **Persona:** ${us.persona || "—"}`);
    lines.push(`- **Action:** ${us.action || "—"}`);
    lines.push(`- **Business value:** ${us.businessValue || "—"}`);
    lines.push(`- **Sprint:** ${us.sprint || "—"}`);
    lines.push("");
  }

  return lines.join("\n");
}

function generateACIndex(stories: UserStory[], criteria: AcceptanceCriteria[]): string {
  // Group ACs by US
  const byUs = new Map<string, AcceptanceCriteria[]>();
  for (const ac of criteria) {
    const list = byUs.get(ac.usId) ?? [];
    list.push(ac);
    byUs.set(ac.usId, list);
  }

  // Group US by sprint
  const bySprint = new Map<string, UserStory[]>();
  for (const us of stories) {
    const sprint = us.sprint || "Unassigned";
    const list = bySprint.get(sprint) ?? [];
    list.push(us);
    bySprint.set(sprint, list);
  }

  const lines: string[] = [
    "# Acceptance Criteria — Index",
    "",
    "This file is an index. The full Given/When/Then bodies live in the per-sprint files under",
    "[`acceptance-criteria-breakdown/`](acceptance-criteria-breakdown/). Each entry below lists",
    "`AC-ID — Scenario` with the user story id; click through to the sprint file for the full scenario.",
    "",
    "Format: every AC body uses Gherkin (Given / When / Then) inside a code fence, grouped under its user story.",
    "",
    "## Sprints at a Glance",
    "",
    "| Sprint | User Stories | AC Count |",
    "| :----- | :----------- | :------- |",
  ];

  const sprintGoals: Record<string, string> = {
    "Sprint 1":
      'Fieldman 1 logs in, creates an SPK, prints the SPK and "Voucher Uang Jalan", and sees it on the Ongoing list. All roles can log in.',
    "Sprint 2":
      'Fieldman 2 moves work orders Ongoing → Ready to Process, completes the three-section "Proses SPK" flow, and submits to Done. Super Admin queries the Audit Trail and exports to Excel.',
    "Sprint 3":
      'Super Admin adds "Uang Jalan Tambahan" on redeemed work orders. "Detail SPK" and "Riwayat Pencairan" are complete. "Edit SPK" covers every role-and-status combination.',
    "Sprint 4": "Super Admin manages every master-data entity end-to-end.",
  };

  const sprintOrder = ["Sprint 1", "Sprint 2", "Sprint 3", "Sprint 4"];
  for (const sprint of sprintOrder) {
    const sprintStories = bySprint.get(sprint) ?? [];
    const usIds = sprintStories.map((us) => us.id).join(", ");
    const acCount = sprintStories.reduce((n, us) => n + (byUs.get(us.id)?.length ?? 0), 0);
    lines.push(`| ${sprint} | ${usIds} | ${acCount} |`);
  }
  lines.push("");

  for (const sprint of sprintOrder) {
    const sprintStories = bySprint.get(sprint) ?? [];
    if (!sprintStories.length) continue;

    lines.push(`## ${sprint}`, "");
    if (sprintGoals[sprint]) lines.push(`**Goal:** ${sprintGoals[sprint]}`, "");
    lines.push(
      `[Full bodies →](acceptance-criteria-breakdown/acceptance-criteria-${sprint.toLowerCase().replace(" ", "-")}.md)`,
      "",
    );

    for (const us of sprintStories) {
      lines.push(`### ${us.id} — ${us.title} (${us.persona})`, "");
      const acs = byUs.get(us.id) ?? [];
      for (const ac of acs) {
        lines.push(`- ${ac.id} — ${ac.scenario}`);
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

function generateSprintFile(
  sprint: string,
  stories: UserStory[],
  criteria: AcceptanceCriteria[],
): string {
  const sprintNum = sprint.replace("Sprint ", "");
  const byUs = new Map<string, AcceptanceCriteria[]>();
  for (const ac of criteria) {
    const list = byUs.get(ac.usId) ?? [];
    list.push(ac);
    byUs.set(ac.usId, list);
  }

  const lines: string[] = [
    `# Acceptance Criteria — ${sprint}`,
    "",
    `Source of truth for ${sprint} acceptance criteria. See [../acceptance-criteria.md](../acceptance-criteria.md) for the cross-sprint index.`,
    "",
    "## User Stories in Scope",
    "",
  ];

  for (const us of stories) {
    lines.push(`- **${us.id}** ${us.title} — ${us.persona}`);
  }
  lines.push("", "---", "");

  for (const us of stories) {
    lines.push(`## ${us.id} — ${us.title} (${us.persona})`, "");
    const acs = byUs.get(us.id) ?? [];
    for (const ac of acs) {
      lines.push(`### ${ac.id} — ${ac.scenario}`, "");
      lines.push(formatGherkin(ac.given, ac.when, ac.then));
      lines.push("");
    }
  }

  return lines.join("\n");
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const wb = XLSX.readFile(EXCEL_PATH);
const stories = readUserStories(wb);
const criteria = readAcceptanceCriteria(wb);

// Sprint → user stories mapping
const sprintMap = new Map<string, UserStory[]>();
for (const us of stories) {
  const sprint = us.sprint || "Unassigned";
  const list = sprintMap.get(sprint) ?? [];
  list.push(us);
  sprintMap.set(sprint, list);
}

const breakdownDir = join(OUT_DIR, "acceptance-criteria-breakdown");
mkdirSync(breakdownDir, { recursive: true });

// Product Overview
writeFileSync(join(OUT_DIR, "product-overview.md"), generateProductOverview(wb));
console.log("✓ product-overview.md");

// User Stories
writeFileSync(join(OUT_DIR, "user-story.md"), generateUserStories(stories));
console.log("✓ user-story.md");

// AC index
writeFileSync(join(OUT_DIR, "acceptance-criteria.md"), generateACIndex(stories, criteria));
console.log("✓ acceptance-criteria.md");

// Per-sprint files
for (const sprint of ["Sprint 1", "Sprint 2", "Sprint 3", "Sprint 4"]) {
  const sprintStories = sprintMap.get(sprint) ?? [];
  const filename = `acceptance-criteria-${sprint.toLowerCase().replace(" ", "-")}.md`;
  writeFileSync(join(breakdownDir, filename), generateSprintFile(sprint, sprintStories, criteria));
  console.log(`✓ acceptance-criteria-breakdown/${filename}`);
}

console.log(
  `\nDone. Parsed ${stories.length} user stories, ${criteria.length} acceptance criteria.`,
);
