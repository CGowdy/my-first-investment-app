import {buildChildReport} from "../../../../domain/child-report";
import type {ChildAccountRecord} from "@models/records/child-account";
import type {TransactionRecord} from "@models/records/transaction";
import {Collection, findById, findMany, withMongoTransaction} from "@server/database/mongodb";
import {canAccessChild} from "../../../../server/auth/authorization";
import {readSession} from "../../../../server/auth/session";
import {settleChildGrowth} from "../../../../server/growth/settle-child-growth";
import {notFoundError, serverError, unauthenticatedError} from "../../../../server/http/api-response";

export async function GET(_req: Request, {params}: {params: Promise<{id: string}>}) {
    try {
        const session = await readSession();
        if (!session) {
            return unauthenticatedError();
        }

        const {id} = await params;
        const report = await withMongoTransaction(async databaseSession => {
            const child = (await findById<ChildAccountRecord>(Collection.ChildAccounts, id, databaseSession))?.document;
            if (!child || !canAccessChild(session, child)) return null;

            const settledChild = await settleChildGrowth(child, new Date(), databaseSession);
            const transactionResult = await findMany<TransactionRecord>(
                Collection.Transactions,
                {childId: settledChild._id},
                databaseSession,
            );
            if (!transactionResult) throw new Error("Unable to read the child ledger");
            return buildChildReport(transactionResult.documents);
        });

        if (!report) {
            return notFoundError("Child account not found");
        }
        return Response.json(report);
    } catch {
        return serverError("Unable to load child report");
    }
}
