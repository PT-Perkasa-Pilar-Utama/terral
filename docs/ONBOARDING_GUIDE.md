# Onboarding Guide

## Terral: Logistic Mine App

**Version:** 1.1.0  
**Date:** 2026-05-13  
**Author:** Tech Lead  
**Status:** Active

> For new developers joining Terral. Read this before writing any code.

---

## 1. Project Context

Terral is an internal logistics app for PT Bangun Djaya Sentosa. It manages Surat Perintah Kerja (SPK) from creation by Fieldman 1, through Fieldman 2's `"Proses SPK"` flow, to a `done` state with printed vouchers and an audit trail. A fourth role, Cashier, redeems `"Uang Jalan"` vouchers by scanning their QR codes and reviews the `"Riwayat Pencairan"`.

Stack: Next.js 16 (App Router) + Bun + TypeScript (strict) + Drizzle + PostgreSQL + Redis + AWS S3.

Read order:

1. [GLOSSARY.md](GLOSSARY.md).
2. [docs/business/](business/) (user stories, sprint breakdown, acceptance criteria, textual design).
3. [technical-specs/\_index.md](technical-specs/_index.md).
4. [CODING_STANDARD.md](CODING_STANDARD.md).
5. [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md) to find your assigned cards.

## 2. Prerequisites

| Tool           | Install                                      |
| -------------- | -------------------------------------------- |
| Bun            | `curl -fsSL https://bun.sh/install \| bash`  |
| Docker Desktop | https://www.docker.com/get-started           |
| Git            | Already on macOS; `apt install git` on Linux |
| VS Code        | https://code.visualstudio.com                |

Windows: use WSL 2. `wsl --install` in PowerShell as Admin. Enable WSL integration in Docker Desktop. Install the VS Code `Remote - WSL` extension. Always clone inside `~/` in WSL, never under `/mnt/c/`.

Recommended VS Code extensions:

- `ms-vscode.vscode-typescript-next`
- `bradlc.vscode-tailwindcss`
- `ms-azuretools.vscode-docker`

`.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

## 3. Local Development Setup

The only environment you run on your laptop.

### Option A: Automated

```bash
git clone git@github.com:PT-Perkasa-Pilar-Utama/terral.git
cd terral
bash scripts/setup-dev.sh
```

The script installs dependencies, copies `.env` from `.env.example`, generates JWT keys, starts Postgres and Redis in Docker, runs migrations, and seeds dev data.

### Option B: Manual

```bash
git clone git@github.com:PT-Perkasa-Pilar-Utama/terral.git
cd terral
bun install
cp .env.example .env
bun run scripts/generate-jwt-keys.ts >> .env
docker compose up db redis -d
docker compose ps                     # wait for healthy
bun run db:migrate
bun run db:seed
```

### Start the App

```bash
bun run dev          # http://localhost:3000 (UI + /api/v1)
```

Log in with `Admin1 / Admin123!`.

### Run the Tests

```bash
bun run test
```

All tests must pass before any commit.

## 4. Codebase Walkthrough

Opening `src/`:

| Directory     | What lives here                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| `app/`        | Next.js App Router. UI pages under route groups; API routes under `api/v1/<service>/`.                        |
| `modules/`    | Backend modules. Each has three module-root files + one folder per endpoint (handler, service, schema, test). |
| `features/`   | Frontend features (MVP pattern).                                                                              |
| `components/` | Shared UI primitives.                                                                                         |
| `hooks/`      | Shared React hooks.                                                                                           |
| `lib/`        | Config, errors, http, jwt, qr, s3, work-order-number, api-client, local-draft.                                |
| `middleware/` | Auth, RBAC, rate limit, audit log helpers.                                                                    |
| `db/`         | Drizzle schema, migrations, client, seeds.                                                                    |

Trace a backend request:

```
app/api/v1/<path>/route.ts
  -> modules/<service>/<service>.route.ts
    -> modules/<service>/<endpoint>/<endpoint>.handler.ts
      -> modules/<service>/<endpoint>/<endpoint>.service.ts
        -> modules/<service>/<service>.repository.ts
          -> db/client.ts
```

Trace a frontend interaction:

```
features/<feature>/<feature>.view.tsx
  -> features/<feature>/<feature>.presenter.ts
    -> features/<feature>/<feature>.api.ts
      -> /api/v1/...
```

## 5. Development Workflow

- Your cards are pre-assigned in [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md). Do not pick from a backlog.
- The Tech Lead scaffolds every API endpoint in Sprint 0 with a hardcoded mock response. You replace the scaffold with real logic on the backend, or integrate against it on the frontend.
- Branch per card: `git checkout -b feature/<task-id>-description` off `dev`.
- Write the failing test first (backend).
- Build in order: `request.schema -> schema -> repository -> service -> handler -> route`.
- Run `bun run type-check && bun run test && bun run lint && bun run fmt && bun run build`.
- Commit with Conventional Commits and the task id.
- Open a PR against `dev`. Tech Lead is the sole reviewer.

See [DEVELOPMENT_SCENARIO_GUIDE.md](DEVELOPMENT_SCENARIO_GUIDE.md) for a full walkthrough.

## 6. Key Concepts to Understand

| Concept                                      | Where to read                                                                                                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| SPK status machine                           | [technical-specs/05-module-definitions.md §5.4](technical-specs/05-module-definitions.md)                                                |
| Voucher state machine                        | [technical-specs/05-module-definitions.md §5.5](technical-specs/05-module-definitions.md)                                                |
| `"Simpan"` to localStorage, `"Kirim"` to API | [technical-specs/05-module-definitions.md §5.6](technical-specs/05-module-definitions.md) + [CODING_STANDARD.md §11](CODING_STANDARD.md) |
| Work order number daily reset                | [technical-specs/05-module-definitions.md §5.8.1](technical-specs/05-module-definitions.md)                                              |
| Display number prefix on Done                | [technical-specs/05-module-definitions.md §5.8.2](technical-specs/05-module-definitions.md)                                              |
| Travel allowance auto-fill and recompute     | [technical-specs/05-module-definitions.md §5.8.3](technical-specs/05-module-definitions.md)                                              |
| Volume conversion ton <-> m3                 | [technical-specs/05-module-definitions.md §5.8.4](technical-specs/05-module-definitions.md)                                              |
| Audit log discipline                         | [technical-specs/05-module-definitions.md §5.8.7](technical-specs/05-module-definitions.md)                                              |
| Edit permission matrix                       | [technical-specs/06-data-model.md §6.5](technical-specs/06-data-model.md)                                                                |
| RBAC middleware                              | [technical-specs/09-authentication.md §9.4](technical-specs/09-authentication.md)                                                        |
| API conventions                              | [api-specs/01-conventions.md](api-specs/01-conventions.md)                                                                               |

## 7. Domains (Reference)

| Environment | URL                                      |
| ----------- | ---------------------------------------- |
| Dev         | `https://dev.terral.devoutsys.com`       |
| Test        | `https://test.terral.devoutsys.com`      |
| Prod        | TBD (assigned before production cutover) |

You have no direct access to these machines. Your work runs locally; Tech Lead performs deployments.

## 8. Where to Get Help

1. The docs. They contain the answer.
2. [TROUBLESHOOTING_GUIDE.md](TROUBLESHOOTING_GUIDE.md) for known failure modes.
3. The Tech Lead (chat or async). Ping with file path and line number.
4. Peer developer.

Anti-patterns on Day 1:

- Installing `dotenv`, `axios`, `jest`, `vitest`, `zustand`, `redux`, or `prisma`.
- Committing `.env` or `*.pem` files.
- Adding `// TODO` without the deferred-FK format.
- Skipping tests.
