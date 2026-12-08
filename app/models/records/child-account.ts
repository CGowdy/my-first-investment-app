/**
 * Persisted child-account projection (practice balance + growth settings).
 * Domains and database adapters own this shape; browsers must not write it directly.
 */
export interface ChildAccountRecord {
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
    parentId: string;
    balance: number;
    balanceLastUpdated: Date;
    interest: number;
}

/** @deprecated Prefer ChildAccountRecord; kept for gradual migration of non-slice call sites. */
export type ChildAccount = ChildAccountRecord;
