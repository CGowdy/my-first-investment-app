import {ApprovalStatus, type Transaction} from "@models/transaction";

export type LedgerBalances = {
    originalBalance: number;
    finalBalance: number;
};

export type CompletedLedgerEntry = Transaction & LedgerBalances;

/**
 * Build the before/after pair required on every completed balance-changing ledger row.
 * Pending purchase requests must not call this — they are proposals, not settlements.
 */
export function createLedgerBalances(
    originalBalance: number,
    finalBalance: number,
): LedgerBalances {
    if (!Number.isFinite(originalBalance) || !Number.isFinite(finalBalance)) {
        throw new Error("Ledger balances must be finite numbers");
    }

    return {originalBalance, finalBalance};
}

export function hasCompletedLedgerBalances(
    transaction: Transaction,
): transaction is CompletedLedgerEntry {
    return Number.isFinite(transaction.originalBalance)
        && Number.isFinite(transaction.finalBalance);
}

export function isCompletedBalanceChange(transaction: Transaction): boolean {
    return (
        (transaction.approved === ApprovalStatus.Approved
            || transaction.approved === ApprovalStatus.AdminApproved)
        && hasCompletedLedgerBalances(transaction)
    );
}
