# Mongo Playwright fixture isolation

Live-Mongo Playwright runs against a shared Atlas database, not an ephemeral per-run cluster. Safety comes from reserved fixture ObjectIds and usernames, a shared `fixtureKey`, serial `mongo-chromium` workers, a `MONGO_INTEGRATION_CONFIRM_DATABASE` latch that must exactly equal `MONGODB_DATABASE`, and seed/cleanup that only touch those fixtures. Mock Chromium stays the default PR gate; `npm run test:e2e:integration` is the scheduled/manual integration gate.

## Considered Options

- Ephemeral Atlas or local Mongo per run: strongest isolation, but higher ops cost for a free-tier prototype and slower scheduled jobs.
- Wipe the whole integration database each run: simple, but unsafe if credentials ever point at a shared or production-like database.
- Reserved fixtures + confirm latch (chosen): keeps one durable Atlas database, makes cross-test contention explicit via serial workers, and refuses seed/cleanup unless the operator confirms the target database name.
