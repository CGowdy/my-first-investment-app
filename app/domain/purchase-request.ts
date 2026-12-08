import type {ChildAccountRecord} from "@models/records/child-account";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import {createLedgerBalances} from "./ledger-entry";

export type ApprovalFailure = "INVALID_REQUEST" | "INVALID_TRANSITION" | "INSUFFICIENT_BALANCE";

export type ApprovalDecision =
    | {ok: true; transaction: TransactionRecord; balance: number}
    | {ok: false; reason: ApprovalFailure};

export type DenialFailure = "INVALID_REQUEST" | "INVALID_TRANSITION";

export type DenialDecision =
    | {ok: true; transaction: TransactionRecord}
    | {ok: false; reason: DenialFailure};

export type PurchaseRequestCommand = {
    amount: number;
    reason: string;
    childId: string;
    actorId: string;
    requestedAt: Date;
};

export type PurchaseRequestBody = {
    amount: number;
    reason: string;
};

/**
 * Extract amount and reason from an untrusted request body. Path/session fields
 * supply child and actor identity; browser-supplied ids and balances are ignored.
 */
export function parsePurchaseRequestBody(value: unknown): PurchaseRequestBody | null {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return null;
    }

    const body = value as Record<string, unknown>;
    if (typeof body.amount !== "number" || typeof body.reason !== "string") {
        return null;
    }

    return {amount: body.amount, reason: body.reason};
}

/**
 * Pending purchase requests are proposals. They must not carry ledger before/after
 * balances; those are recorded only when a guardian approves and the balance changes.
 */
export function createPurchaseRequest(command: PurchaseRequestCommand): TransactionRecord | null {
    const reason = command.reason.trim();
    if (
        !Number.isFinite(command.amount)
        || command.amount <= 0
        || reason.length < 1
        || reason.length > 500
        || !command.childId
        || !command.actorId
    ) {
        return null;
    }

    return {
        amount: command.amount,
        childId: command.childId,
        reason,
        approved: ApprovalStatus.Pending,
        date: command.requestedAt,
        actorId: command.actorId,
    };
}

export function approvePurchaseRequest(
    request: TransactionRecord,
    child: ChildAccountRecord,
    guardianId: string,
    approvedAt: Date,
): ApprovalDecision {
    if (
        request.childId !== child._id
        || !Number.isFinite(request.amount)
        || request.amount <= 0
    ) {
        return {ok: false, reason: "INVALID_REQUEST"};
    }
    if (request.approved !== ApprovalStatus.Pending) {
        return {ok: false, reason: "INVALID_TRANSITION"};
    }

    const balance = child.balance - request.amount;
    if (balance < 0) return {ok: false, reason: "INSUFFICIENT_BALANCE"};

    return {
        ok: true,
        balance,
        transaction: {
            ...request,
            approved: ApprovalStatus.Approved,
            ...createLedgerBalances(child.balance, balance),
            actorId: guardianId,
            approvedAt,
        },
    };
}

export function denyPurchaseRequest(
    request: TransactionRecord,
    guardianId: string,
    deniedAt: Date,
): DenialDecision {
    if (!request.childId || !Number.isFinite(request.amount) || request.amount <= 0) {
        return {ok: false, reason: "INVALID_REQUEST"};
    }
    if (request.approved !== ApprovalStatus.Pending) {
        return {ok: false, reason: "INVALID_TRANSITION"};
    }

    const {
        originalBalance: _ignoredOriginalBalance,
        finalBalance: _ignoredFinalBalance,
        ...requestWithoutBalances
    } = request;

    return {
        ok: true,
        transaction: {
            ...requestWithoutBalances,
            approved: ApprovalStatus.Rejected,
            actorId: guardianId,
            approvedAt: deniedAt,
        },
    };
}
