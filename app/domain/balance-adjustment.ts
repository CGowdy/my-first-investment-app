import type {ChildAccountRecord} from "@models/records/child-account";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import {createLedgerBalances} from "./ledger-entry";

export type BalanceAdjustmentDecision =
    | {ok: true; balance: number; transaction: TransactionRecord}
    | {ok: false; reason: "INVALID_ADJUSTMENT" | "INSUFFICIENT_BALANCE"};

export type BalanceAdjustmentInput =
    | {kind: "amount"; amount: number}
    | {kind: "targetBalance"; targetBalance: number};

export type BalanceAdjustmentParseResult =
    | {ok: true; value: BalanceAdjustmentInput}
    | {ok: false; code: "INVALID_ADJUSTMENT" | "INVALID_BALANCE"};

const MAX_BALANCE = 1_000_000_000;

/**
 * Parse guardian balance-adjustment intent from an untrusted request body.
 * Exactly one of `amount` or `targetBalance` must be present.
 */
export function parseBalanceAdjustmentInput(value: unknown): BalanceAdjustmentParseResult {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return {ok: false, code: "INVALID_ADJUSTMENT"};
    }

    const body = value as Record<string, unknown>;
    const hasAmount = typeof body.amount === "number";
    const hasTargetBalance = typeof body.targetBalance === "number";
    if (hasAmount === hasTargetBalance) {
        return {ok: false, code: "INVALID_ADJUSTMENT"};
    }

    if (hasAmount) {
        const amount = body.amount;
        if (typeof amount !== "number" || !Number.isFinite(amount)) {
            return {ok: false, code: "INVALID_ADJUSTMENT"};
        }
        return {ok: true, value: {kind: "amount", amount}};
    }

    const targetBalance = body.targetBalance;
    if (
        typeof targetBalance !== "number"
        || !Number.isFinite(targetBalance)
        || targetBalance < 0
        || targetBalance > MAX_BALANCE
    ) {
        return {ok: false, code: "INVALID_BALANCE"};
    }

    return {ok: true, value: {kind: "targetBalance", targetBalance}};
}

export function createBalanceAdjustment(
    child: ChildAccountRecord,
    childId: string,
    amount: number,
    guardianId: string,
    recordedAt: Date,
): BalanceAdjustmentDecision {
    if (!Number.isFinite(amount) || amount === 0) {
        return {ok: false, reason: "INVALID_ADJUSTMENT"};
    }

    const balance = child.balance + amount;
    if (balance < 0) return {ok: false, reason: "INSUFFICIENT_BALANCE"};

    return {
        ok: true,
        balance,
        transaction: {
            amount,
            childId,
            ...createLedgerBalances(child.balance, balance),
            approved: ApprovalStatus.AdminApproved,
            reason: "Parent Balance Adjustment",
            date: recordedAt,
            actorId: guardianId,
        },
    };
}
