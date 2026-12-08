/**
 * Browser-facing child-account payload.
 * Distinct from ChildAccountRecord so response mapping can evolve (IDs, dates, money)
 * without coupling the UI to persistence. Never includes password material.
 *
 * Wire field names currently match the record for compatibility; treat this type as
 * the contract the browser may read.
 */
export interface ChildAccountDto {
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
    parentId: string;
    balance: number;
    balanceLastUpdated: Date;
    interest: number;
}
