# Architecture

Durable decisions already made are recorded under `docs/adr/`. Shared product language lives in root `GLOSSARY.md`. New work that changes a durable design choice should add or update an ADR in the same PR (see `AGENTS.md` and `docs/agents/domain.md`).

## Current prototype

The repository is a single Next.js 16 App Router application:

```text
React pages and components
        |
ClientContext -> IClient
        |              |
   MockClient     MongoDbClient
                       |
              Next.js route handlers
                       |
        Server application services
                       |
             MongoDB adapter
                       |
          MongoDB Node.js driver
```

`AuthContext` restores a server-issued, signed HttpOnly session into React state through the selected data client. The dashboard selects a child or parent view from `isChildAccount`. `IClient` provides a replaceable browser-side data facade, which is useful for deterministic tests, but currently mixes transport concerns with application operations.

Guardian child-dashboard mode is presentation state owned by the dashboard page. It renders a guardian-owned child profile through the child UI without replacing the signed guardian session. The same child-facing commands remain available, but server routes authorize the guardian-family relationship explicitly and record the signed guardian as the actor when a guardian acts on the child's behalf.

The data model centers on users, child accounts, and transactions. Usernames are protected by the unique `users_username_unique` database index. Balances are also stored directly on child accounts for fast reads, while completed ledger entries are the auditable explanation of every balance change. Each completed balance-changing row records `originalBalance` and `finalBalance` together with actor, reason, timestamp, and amount. Pending purchase requests are proposals only and do not carry settlement balances until approval. See `docs/adr/0005-atomic-ledger-balance-policy.md`. Simulated growth is settled lazily during authenticated account reads and before balance mutations.

Guardian child-profile edits first settle or checkpoint pending growth under the prior interest rate, then update the login identity and child-account projection in one MongoDB transaction after an ownership check. Password replacement is optional and is hashed server-side; password material is never returned to the browser. A requested balance edit is deliberately a separate audited target-balance command that derives its adjustment from the authoritative settled balance, so profile editing cannot bypass the transaction ledger or apply a stale browser-side delta.

Lazy growth settlement uses no scheduler or background invocation. A request that already needs an account calculates completed 24-hour UTC periods since `balanceLastUpdated`; if at least one cent is due, the app writes one explanatory growth transaction and the resulting balance atomically. Multiple inactive days collapse into one entry, while partial days remain pending. Principal-changing commands checkpoint at the mutation time so a new principal is never applied retroactively.

Child reports are read models derived from the authorized transaction ledger after settling current growth. Approved purchase requests feed the spending summary; system-authored growth entries feed the interest-growth summary. Long-term Pretend Zone projections are pure domain calculations sampled into a bounded set of chart points and never write account or transaction data.

The public portfolio deployment deliberately selects `MockClient`. Its fictional state and session are serialized to browser `sessionStorage`, which isolates each visitor and preserves direct refreshes within the same tab. It has an explicit reset operation and receives no MongoDB credentials. This is a showcase boundary, not a substitute for server-backed multi-family persistence.

## Current boundaries

| Area | Location | Responsibility today |
| --- | --- | --- |
| UI | `app/components`, `app/dashboard` | Login, dashboards, forms, and request actions |
| Client state | `app/context` | Selected data client and browser-side session |
| Client gateway | `app/clients` | Mock behavior or HTTP calls to route handlers |
| HTTP API | `app/api` | HTTP request parsing, authorization entry points, response translation, and server-operation coordination |
| Shared HTTP contract | `app/server/http`, `app/models/api-error.ts` | Safe JSON reads and the shared `{error: {code, message}}` failure envelope |
| Server services | `app/server` | Server-only application orchestration, authentication, and persistence adapters |
| Data adapter | `app/server/database/mongodb.ts` | Server-only MongoDB driver access and legacy response-shape compatibility |
| Domain rules | `app/domain` | Framework-independent decisions such as request approval and resulting balance changes |
<<<<<<< HEAD
| Domain-shaped types | `app/models` | Split into application **commands**, persisted **records**, and browser **DTOs** (purchase-request slice first; see `docs/adr/0014-commands-records-dtos.md`) |
| Browser flows | `tests/e2e` | Mock Chromium/Firefox/WebKit PR gate (ADR 0015) plus reserved-fixture live-Mongo Playwright (`mongo-chromium`, see ADR 0012) |
=======
| Domain-shaped types | `app/models` | Split into application **commands**, persisted **records**, and browser **DTOs** for purchase-request, child-account, and auth surfaces (see `docs/adr/0014-commands-records-dtos.md`, `docs/adr/0016-child-account-auth-commands-records-dtos.md`) |
| Browser flows | `tests/e2e` | Mock Chromium PR gate plus reserved-fixture live-Mongo Playwright (`mongo-chromium`, see ADR 0012) |
>>>>>>> 5261bbe (Separate child-account and auth commands, records, and DTOs)

## Main architectural risks

1. MongoDB response shapes and ObjectId representations still leak through application code. The adapter currently preserves the retired Data API response envelope to keep this migration narrow.
2. Some business behavior remains spread across components, clients, and route handlers instead of application services.
3. Floating-point currency remains a risk even though growth calculations now use injected UTC timestamps and round credited amounts to cents.
4. Remaining non-slice models (reports, options, and transitional aliases) still need the same command/record/DTO discipline; purchase-request, child-account, and auth are separated (failed responses already share one error envelope).

## Target direction

Keep one backend and two eventual clients:

```text
Parent/guardian web       Child mobile or installable web app
          \                 /
           Versioned application API
                      |
        authenticated application services
                      |
      domain rules + append-only transaction ledger
                      |
              database repositories
```

Recommended sequencing:

1. Stabilize the existing web prototype and make mock flows deterministic.
2. Define the family/guardian/child authorization model and replace prototype authentication.
3. Finish retiring transitional aliases and converge on a single representation for IDs, dates, statuses, and money across the remaining models.
4. Make transactions the auditable source of balance changes, with atomic writes or database transactions.
5. Extract framework-independent domain rules for requests, approvals, balance changes, and growth.
6. Make the responsive child experience excellent, then choose whether a PWA is sufficient or a native shell is justified.

## Design constraints for new work

- Route handlers translate HTTP; they should not own core financial-learning rules.
- Data-bearing routes must authorize the signed session against the requested family or child resource; path and body IDs are never authorization.
- UI components render state and collect intent; they should not directly enforce authorization or ledger invariants.
- Every balance-affecting command should produce one durable ledger entry with actor, reason, timestamp, amount, before balance (`originalBalance`), and after balance (`finalBalance`), written atomically with the child balance update.
- Status changes should be explicit valid transitions, not arbitrary numeric enum updates.
- Store timestamps in UTC and inject a clock into time-dependent domain logic and tests.
- Validate untrusted request bodies with shared parsers at every API boundary and return the shared `{error: {code, message}}` envelope (see `docs/adr/0013-shared-api-error-and-validation-contract.md`).
- Keep persisted types separate from API DTOs and UI view models.
- Treat the future mobile client as a consumer of the same application API, not a second implementation of the rules.
