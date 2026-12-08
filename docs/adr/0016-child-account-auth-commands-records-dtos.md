# Child-account and auth use commands, records, and DTOs

Extend ADR 0014 beyond purchase requests: child-account and auth surfaces keep application **commands**, persisted **records**, and browser **DTOs** distinct. Guardians and children authenticate with `LoginCommand` / `RegisterGuardianCommand`; login rows are `UserRecord` (passwordHash never leaves the server); child projections are `ChildAccountRecord`; browser reads `GuardianAccountDto` / `ChildAccountDto` via explicit mappers. Child provisioning, profile edits, and balance adjustments cross `IClient` as commands (`CreateChildAccountCommand`, `UpdateChildAccountCommand`, `AdjustChildBalanceCommand`, `SetChildBalanceCommand`) and return DTOs. Mock and Mongo clients share that contract; wire JSON field names stay compatible with existing parsers.

## Considered Options

- Keep shared `ChildAccount` / `LoginData` types for UI, API, domain, and Mongo — rejected because session and list responses were still record-shaped and password-bearing user rows could be confused with account DTOs.
- Fold this into a full ID/date/money wire redesign — rejected as too broad; continue incremental folder migration with compatible wire fields.
