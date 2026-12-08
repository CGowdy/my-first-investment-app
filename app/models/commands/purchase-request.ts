/**
 * Browser / IClient intent to propose a purchase. Matches the HTTP body fields
 * validated by `parsePurchaseRequestBody` plus the path `childId`.
 * Server fills actor and timestamp; balance fields are never accepted from the client.
 */
export interface CreatePurchaseRequestCommand {
    childId: string;
    amount: number;
    reason: string;
}

/**
 * Browser / API intent to approve or deny a pending purchase request by id only.
 * Callers must not supply status, balances, amount, or childId as authority.
 */
export interface DecidePurchaseRequestCommand {
    requestId: string;
}
