import type {ApprovalStatus} from "@models/records/transaction";

/**
 * Browser-facing transaction / pending-request payload.
 * Distinct from TransactionRecord so response mapping can evolve (IDs, dates, money)
 * without coupling the UI to persistence.
 *
 * Wire field names currently match the record for compatibility with the parallel
 * API-validation work; treat this type as the contract the browser may read.
 */
export interface TransactionDto {
    _id?: string;
    amount: number;
    originalBalance?: number;
    finalBalance?: number;
    date: Date;
    childId: string;
    reason: string;
    approved: ApprovalStatus;
    approvedAt?: Date;
    actorId?: string;
}
