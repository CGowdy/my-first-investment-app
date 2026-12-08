# Framework-independent domain rules

Shared financial-learning decisions (purchase approval, balance adjustments, growth accrual, child provisioning, and related status transitions) live in `app/domain` so React, route handlers, and MongoDB adapters do not each reimplement them. Route handlers translate HTTP; UI collects intent; a future mobile client should consume the same application API semantics rather than a second rule engine.
