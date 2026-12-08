import {Collection, findById, updateOne} from "@server/database/mongodb";
import type {ChildAccountRecord} from "@models/records/child-account";
import {toTransactionDtoList} from "@models/mappers/transaction";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import {denyPurchaseRequest} from "../../../../domain/purchase-request";
import {canManageChild} from "../../../../server/auth/authorization";
import {readSession} from "../../../../server/auth/session";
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

        // Path id is the only client-supplied identifier; body is ignored.
        const {id} = await params;
        const transaction = (await findById<TransactionRecord>(Collection.Transactions, id))?.document;
        if (!transaction) return notFoundError("Request not found");
        const child = (await findById<ChildAccountRecord>(Collection.ChildAccounts, transaction.childId))?.document;
        if (!child || !canManageChild(session, child)) {
            return notFoundError("Request not found");
        }

        const deniedAt = new Date();
        const decision = denyPurchaseRequest(transaction, session.userId, deniedAt);
        if (!decision.ok) {
            return conflictError("INVALID_TRANSITION", "Only pending requests can be denied");
        }

        const updateResult = await updateOne<TransactionRecord>(Collection.Transactions, {
            _id: {$oid: id},
            approved: ApprovalStatus.Pending,
        }, {
            approved: decision.transaction.approved,
            actorId: decision.transaction.actorId,
            approvedAt: decision.transaction.approvedAt,
        });
        if (!updateResult?.matchedCount) {
            return conflictError("INVALID_TRANSITION", "Request is no longer pending");
        }

        return Response.json(toTransactionDtoList(await findPendingFamilyRequests(session.familyId)));
    } catch {
        return serverError("Unable to deny request");
    }
}
