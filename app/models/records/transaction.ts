/**
 * Persisted transaction / purchase-request ledger row.
 * Domains and database adapters own this shape; browsers must not write it directly.
 */
export interface TransactionRecord {
    _id?: string;
    amount: number;
    /**
     * Ledger before-balance. Required on completed balance-changing rows
     * (`Approved` purchases and `AdminApproved` adjustments/growth/openings).
     * Pending purchase proposals must omit this field.
     */
    originalBalance?: number;
    /**
     * Ledger after-balance. Required together with `originalBalance` on every
     * completed balance-changing row. Pending proposals must omit this field.
     */
    finalBalance?: number;
    date: Date;
    childId: string;
    reason: string;
    approved: ApprovalStatus;
    approvedAt?: Date;
    actorId?: string;
}

export enum ApprovalStatus {
    Pending,
    Approved,
    Rejected,
    AdminApproved
}

/** @deprecated Prefer TransactionRecord; kept for gradual migration of non-slice call sites. */
export type Transaction = TransactionRecord;
