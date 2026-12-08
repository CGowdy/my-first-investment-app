/**
 * Browser / API intent to provision a child profile under the signed guardian's family.
 */
export interface CreateChildAccountCommand {
    displayName: string;
    username: string;
    password: string;
    balance: number;
    interest: number;
}

/**
 * Browser / API intent to edit a child profile. Password is optional replacement only.
 */
export interface UpdateChildAccountCommand {
    displayName: string;
    username: string;
    password?: string;
    interest: number;
}

/**
 * Browser / API intent to apply a relative balance adjustment for a child account.
 * Callers must not supply before/after ledger balances as authority.
 */
export interface AdjustChildBalanceCommand {
    childId: string;
    amount: number;
}

/**
 * Browser / API intent to set a child's practice balance to an absolute target.
 * The server derives the audited adjustment from the authoritative settled balance.
 */
export interface SetChildBalanceCommand {
    childId: string;
    targetBalance: number;
}
