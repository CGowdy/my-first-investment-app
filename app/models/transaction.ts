

export interface Transaction {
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
