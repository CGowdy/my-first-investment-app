# Atomic ledger and balance policy

Every balance-affecting command should produce one durable **Transaction** ledger entry with actor, reason, timestamp, amount, and resulting balance context, written together with the child **Account** balance (MongoDB transactions on the live path; in-process atomicity on mock). Parent adjustments, purchase-request approval, child provisioning opening balances, and simulated growth share this policy; generic balance-overwrite APIs and generic transaction deletion are rejected so the ledger stays auditable.
