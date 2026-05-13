# 2. System Architecture

## 2.1 High-Level Architecture

Terral is a Next.js monolith. The App Router serves both the UI pages and the `/api/v1` route handlers in one Bun process. Each backend service is a folder under `src/modules/`, so we get a clear per-service boundary without the operational cost of microservices.

```mermaid
graph TB
    subgraph Client["Browser"]
        UI["Next.js React UI"]
    end

    subgraph AppHost["App Machine (per environment)"]
        NGINX["Nginx (system package)\nTLS, reverse proxy"]
        subgraph AppContainer["Docker: Next.js server (Bun)"]
            MW["Middleware (JWT, RBAC, rate limit, audit)"]
            subgraph Modules["src/modules/"]
                AUTH["auth"]
                WO["work-orders"]
                AU["audit"]
                ST["storage"]
                DG["documents"]
                MD["master-data"]
                HL["health"]
            end
        end
    end

    subgraph DbHost["DB Machine (per environment)"]
        NGINX_DB["Nginx stream proxy\nbound to app-machine IP"]
        subgraph DbContainer["Docker"]
            PG[(PostgreSQL 16)]
            RD[(Redis 8)]
        end
    end

    subgraph S3["AWS S3 (shared bucket)"]
        P1["dev/"]
        P2["test/"]
        P3["prod/"]
    end

    UI -->|HTTPS| NGINX
    NGINX -->|proxy to :3000| MW
    MW --> AUTH
    MW --> WO
    MW --> AU
    MW --> ST
    MW --> DG
    MW --> MD
    MW --> HL
    AUTH --> PG
    WO --> PG
    AU --> PG
    MD --> PG
    WO --> RD
    MD --> RD
    ST --> S3
    DG --> ST
    HL --> PG
    HL --> RD
    HL --> S3
    NGINX_DB --> PG
    NGINX_DB --> RD
```

Notes on the diagram:

- The UI is served by the Next.js server; the browser only talks to Nginx over HTTPS.
- Document Generator composes print HTML and delegates object IO to the Storage service. It never talks to the DB directly; it reads work-order data via the Work Order service.
- Health endpoints run a read-only probe against Postgres, Redis, and S3.
- Redis lives on the DB machine alongside Postgres, fronted by the same Nginx stream proxy with a source IP allowlist.
- The S3 bucket is one bucket for all environments; environments are separated by the `dev/`, `test/`, `prod/` key prefix.

## 2.2 Why This Shape

- One Next.js app keeps the UI and API on one build, one deploy, one log stream. Three engineers plus one Tech Lead do not need the overhead of microservices.
- Per-folder service boundaries keep the code organized and make a future extraction easy: each module already has its own router, handler, service, repository, and schema files.
- Bun is the runtime. It gives native TypeScript, `bun:test`, `Bun.SQL`, `Bun.s3`, and `Bun.password` without extra dependencies.
- Redis handles three orthogonal concerns: the daily-reset work-order counter (atomic `INCR`), rate limiting, and cache of master-data lookups.
- Splitting the app machine from the DB machine isolates compute failure from data, keeps the DB ports off the public interfaces, and matches how PT Bangun Djaya Sentosa provisions internal VMs.

## 2.3 Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant NG as Nginx
    participant MW as Middleware
    participant H as Handler
    participant S as Service
    participant DB as Postgres

    C->>NG: HTTPS request + Bearer token
    NG->>MW: /api/v1/... (upstream)
    MW->>MW: JWT verify, RBAC, rate limit
    MW->>H: pass user context
    H->>H: Zod safeParse
    H->>S: call service
    S->>DB: Drizzle (Bun.SQL) + audit write in same txn
    DB-->>S: rows
    S-->>H: DTO
    H-->>C: JSON envelope
```

One middleware pass. One handler. One service call. One DB round trip plus the audit write inside the same transaction when the action is a mutation. No extra hops.

## 2.4 Deployment Architecture

```mermaid
graph LR
    subgraph Dev["Dev"]
        D1["dev-app"]
        D2["dev-db"]
    end
    subgraph Test["Test"]
        T1["test-app"]
        T2["test-db"]
    end
    subgraph Prod["Prod"]
        P1["prod-app"]
        P2["prod-db"]
    end
    GHCR["GHCR<br/>ghcr.io/pt-perkasa-pilar-utama/terral"]
    S3B["S3 bucket"]

    GHCR -->|pull on deploy| D1
    GHCR -->|pull on deploy| T1
    GHCR -->|pull on deploy| P1
    D1 --> D2
    T1 --> T2
    P1 --> P2
    D1 --> S3B
    T1 --> S3B
    P1 --> S3B
```

Deploy policy (see [../DEPLOYMENT_PLAN.md](../DEPLOYMENT_PLAN.md)):

| Environment | Trigger                                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Dev         | Push to `dev` branch triggers CI; image built and tagged `dev`; Tech Lead pulls on `dev-app`, or a `workflow_dispatch` job pulls automatically |
| Test        | Manual via `workflow_dispatch` with Tech Lead approval. The Test environment does not redeploy on every merge.                                 |
| Prod        | GitHub Release publication. The semver tag and `latest` are published; Tech Lead pulls on `prod-app`.                                          |

Domain mapping:

| Environment | URL                                                |
| ----------- | -------------------------------------------------- |
| Dev         | `https://dev.terral.devoutsys.com`                 |
| Test        | `https://test.terral.devoutsys.com`                |
| Prod        | TBD (to be assigned before the production cutover) |

## 2.5 Service Boundary Map

| Service            | Folder                 | Owns                                                                                           |
| ------------------ | ---------------------- | ---------------------------------------------------------------------------------------------- |
| Auth               | `modules/auth/`        | Login, logout, token issue / refresh, cookie handling                                          |
| Work Order         | `modules/work-orders/` | SPK CRUD, status transitions, number generation, travel allowance lookup, additional allowance |
| Audit              | `modules/audit/`       | Audit log writes (shared helper) and the audit query + export endpoints                        |
| Storage            | `modules/storage/`     | S3 object IO, presigned download URLs                                                          |
| Document Generator | `modules/documents/`   | Print HTML (SPK, voucher, additional voucher), QR token lifecycle, redeem callback             |
| Master Data        | `modules/master-data/` | Customers, materials, locations, vehicles, drivers, travel allowance rates, users              |
| Health             | `modules/health/`      | `GET /api/v1/health` and the per-dependency sub-endpoints                                      |

Modules share the `db`, `lib`, and `middleware` packages but do not import each other's internals. When a module needs cross-service logic (for example, the Work Order service needs an audit write), it calls the audit helper in `lib/` rather than reaching into `modules/audit/`.
