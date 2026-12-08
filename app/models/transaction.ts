/**
 * Compatibility barrel: persisted transaction record lives under records/.
 * Prefer TransactionRecord / TransactionDto / purchase-request commands at new call sites.
 */
export {
    ApprovalStatus,
    type Transaction,
    type TransactionRecord,
} from "@models/records/transaction";
