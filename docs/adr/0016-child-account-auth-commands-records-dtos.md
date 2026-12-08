# Child-account and auth use commands, records, and DTOs

Extend ADR 0014 beyond purchase requests: child-account and auth surfaces keep application **commands**, persisted **records**, and browser **DTOs** distinct. Guardians and children authenticate with `LoginCommand` / `RegisterGuardianCommand`; login rows are `UserRecord`; child projections are `ChildAccountRecord`; HTTP responses and `IClient` reads use branded `GuardianAccountDto` / `ChildAccountDto` built by allowlist copy (so a `UserRecord` is not assignable to a guardian DTO). Child provisioning, profile edits, and balance adjustments cross `IClient` as commands (`CreateChildAccountCommand`, `UpdateChildAccountCommand`, `AdjustChildBalanceCommand`, `SetChildBalanceCommand`) and return DTOs. Mock and Mongo clients share that contract; wire JSON field names stay compatible with existing parsers. Transitional aliases (`LoginData`, `ChildAccount`, `StoredUser`, `IUser`) remain for gradual migration.

HTTP and mapper paths omit `password` / `passwordHash` from browser payloads. The portfolio `MockClient` still keeps fictional `UserRecord` rows (including demo password hashes) in tab `sessionStorage` with the rest of the mock database — see `docs/adr/0008-portfolio-mockclient-session-storage.md`. That showcase store is not the Mongo-backed API boundary; demo session restore re-maps through the same DTO builders.

## Considered Options

- Keep shared `ChildAccount` / `LoginData` types for UI, API, domain, and Mongo — rejected because session and list responses were still record-shaped and password-bearing user rows could be confused with account DTOs.
- Fold this into a full ID/date/money wire redesign — rejected as too broad; continue incremental folder migration with compatible wire fields.
