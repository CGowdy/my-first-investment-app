# Commands, records, and browser DTOs stay separate

Application write intents are **commands**, Mongo/mock persistence uses **records**, and the browser reads **DTOs**. The purchase-request slice is the first vertical cut: `CreatePurchaseRequestCommand` / `DecidePurchaseRequestCommand` cross `IClient` and HTTP, domain + adapters own `TransactionRecord`, and responses map through `toTransactionDto` so UI never fabricates ledger rows or mutates approval status as authority. HTTP body parsing stays with `parsePurchaseRequestBody` from the shared validation contract (`docs/adr/0013-shared-api-error-and-validation-contract.md`); wire JSON field names stay compatible so both seams compose.

## Considered Options

- Keep one shared `Transaction` type for UI, API, domain, and Mongo (status quo) — rejected because browsers kept inventing balances/status and a future mobile client would inherit the leak.
- Rename every entity and change wire IDs/dates in one PR — rejected as too broad beside API-validation; migrate remaining surfaces behind the same folders incrementally (child-account and auth follow in `docs/adr/0016-child-account-auth-commands-records-dtos.md`).
