import {Collection, findById, updateOne, updateOneById, withMongoTransaction} from "@server/database/mongodb";
import type {ChildAccountRecord} from "@models/records/child-account";
import {toTransactionDtoList} from "@models/mappers/transaction";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import {canManageChild} from "../../../../server/auth/authorization";
import {readSession} from "../../../../server/auth/session";
import {approvePurchaseRequest} from "../../../../domain/purchase-request";
import {createGrowthAccrual} from "../../../../domain/growth-accrual";
import {persistChildGrowth} from "../../../../server/growth/settle-child-growth";
import {findPendingFamilyRequests} from "../../../../server/requests/find-pending-family-requests";
import {
    conflictError,
    notFoundError,
    serverError,
    unauthenticatedError,
} from "../../../../server/http/api-response";

export async function POST(_req: Request, {params}: {params: Promise<{id: string}>}) {
    try {
        const session = await readSession();
        if (!session) return unauthenticatedError();

        const {id} = await params;
        const result = await withMongoTransaction(async databaseSession => {
            // Path id is the only client-supplied identifier; body is ignored.
            const transaction = (await findById<TransactionRecord>(Collection.Transactions, id, databaseSession))?.document;
            if (!transaction) return {error: "NOT_FOUND" as const};
            const child = (await findById<ChildAccountRecord>(Collection.ChildAccounts, transaction.childId, databaseSession))?.document;
            if (!child || !canManageChild(session, child)) return {error: "NOT_FOUND" as const};
            const approvedAt = new Date();
            const growth = createGrowthAccrual(child, approvedAt, {checkpointIfZero: true});
            const decision = approvePurchaseRequest(transaction, growth.account, session.userId, approvedAt);
            if (!decision.ok) return {error: decision.reason};

            const transactionUpdate = await updateOne<TransactionRecord>(Collection.Transactions, {
                _id: {$oid: id},
                approved: ApprovalStatus.Pending,
            }, {
                approved: decision.transaction.approved,
                originalBalance: decision.transaction.originalBalance,
                finalBalance: decision.transaction.finalBalance,
                actorId: decision.transaction.actorId,
                approvedAt: decision.transaction.approvedAt,
            }, databaseSession);
            if (!transactionUpdate?.matchedCount) return {error: "INVALID_TRANSITION" as const};

            await persistChildGrowth(child, growth, databaseSession);
            const accountUpdate = await updateOneById<ChildAccountRecord>(
                Collection.ChildAccounts,
                child._id!,
                {balance: decision.balance},
                databaseSession,
            );
            if (!accountUpdate?.matchedCount) throw new Error("Failed to update child balance");

            return {pending: await findPendingFamilyRequests(session.familyId, databaseSession)};
        });

        if ("error" in result) {
            if (result.error === "NOT_FOUND") {
                return notFoundError("Request not found");
            }
            if (result.error === "INSUFFICIENT_BALANCE") {
                return conflictError("INSUFFICIENT_BALANCE", "Request exceeds the available balance");
            }
            return conflictError("INVALID_TRANSITION", "Request is no longer pending");
        }
        return Response.json(toTransactionDtoList(result.pending));
    } catch {
        return serverError("Unable to approve request");
    }
}
