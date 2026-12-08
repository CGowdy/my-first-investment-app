import {Collection, findById, findMany, insertOne} from "@server/database/mongodb";
import type {ChildAccountRecord} from "@models/records/child-account";
import {toTransactionDtoList} from "@models/mappers/transaction";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import {createPurchaseRequest, parsePurchaseRequestBody} from "../../../../domain/purchase-request";
import {canAccessChild, canSubmitRequestForChild} from "../../../../server/auth/authorization";
import {readSession} from "../../../../server/auth/session";
import {
    badRequestError,
    notFoundError,
    serverError,
    unauthenticatedError,
} from "../../../../server/http/api-response";
import {readJsonBody} from "../../../../server/http/read-json";

async function loadChild(id: string): Promise<ChildAccountRecord | null> {
    return (await findById<ChildAccountRecord>(Collection.ChildAccounts, id))?.document ?? null;
}

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}) {
    try {
        const session = await readSession();
        if (!session) return unauthenticatedError();

        const {id} = await params;
        const child = await loadChild(id);
        if (!child || !canSubmitRequestForChild(session, child)) return notFoundError("Child account not found");

        // Accept only create-intent fields; path/session supply child and actor.
        const body = parsePurchaseRequestBody(await readJsonBody(req));
        if (!body) {
            return badRequestError("INVALID_REQUEST", "A positive amount and reason are required");
        }

        const transaction = createPurchaseRequest({
            amount: body.amount,
            reason: body.reason,
            childId: id,
            actorId: session.userId,
            requestedAt: new Date(),
        });
        if (!transaction) {
            return badRequestError("INVALID_REQUEST", "A positive amount and reason are required");
        }

        const insertResult = await insertOne(Collection.Transactions, transaction);
        if (!insertResult?.insertedId) throw new Error("Failed to create request");

        const pendingTransactions = await findMany<TransactionRecord>(Collection.Transactions, {
            childId: id,
            approved: ApprovalStatus.Pending,
        });
        return Response.json(toTransactionDtoList(pendingTransactions?.documents ?? []));
    } catch {
        return serverError("Unable to create request");
    }
}

export async function GET(_req: Request, {params}: {params: Promise<{id: string}>}) {
    try {
        const session = await readSession();
        if (!session) return unauthenticatedError();

        const {id} = await params;
        const child = await loadChild(id);
        if (!child || !canAccessChild(session, child)) return notFoundError("Child account not found");

        const transactions = await findMany<TransactionRecord>(Collection.Transactions, {
            childId: id,
            approved: ApprovalStatus.Pending,
        });
        return Response.json(toTransactionDtoList(transactions?.documents ?? []));
    } catch {
        return serverError("Unable to load requests");
    }
}
