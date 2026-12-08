import {Collection, findById, insertOne, updateOneById, withMongoTransaction} from "@server/database/mongodb";
import type {ChildAccountRecord} from "@models/records/child-account";
import type {TransactionRecord} from "@models/records/transaction";
import {toChildAccountDto} from "@models/mappers/child-account";
import {
    createBalanceAdjustment,
    parseBalanceAdjustmentInput,
} from "../../../../domain/balance-adjustment";
import {createGrowthAccrual} from "../../../../domain/growth-accrual";
import {canManageChild} from "../../../../server/auth/authorization";
import {readSession} from "../../../../server/auth/session";
import {persistChildGrowth} from "../../../../server/growth/settle-child-growth";
import {
    apiErrorResponse,
    badRequestError,
    notFoundError,
    serverError,
    unauthenticatedError,
} from "../../../../server/http/api-response";
import {readJsonBody} from "../../../../server/http/read-json";

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}) {
    try {
        const session = await readSession();
        if (!session) {
            return unauthenticatedError();
        }

        const parsed = parseBalanceAdjustmentInput(await readJsonBody(req));
        if (!parsed.ok) {
            return badRequestError(
                parsed.code,
                parsed.code === "INVALID_BALANCE"
                    ? "Balance must be a non-negative number"
                    : "Provide an adjustment amount or target balance",
            );
        }
        const {id} = await params;

        const result = await withMongoTransaction(async databaseSession => {
            const child = (await findById<ChildAccountRecord>(Collection.ChildAccounts, id, databaseSession))?.document;
            if (!child?._id || !canManageChild(session, child)) return {error: "NOT_FOUND" as const};

            const recordedAt = new Date();
            const growth = createGrowthAccrual(child, recordedAt, {checkpointIfZero: true});
            const amount = parsed.value.kind === "targetBalance"
                ? parsed.value.targetBalance - growth.account.balance
                : parsed.value.amount;
            if (parsed.value.kind === "targetBalance" && amount === 0) {
                return {child: await persistChildGrowth(child, growth, databaseSession)};
            }

            const decision = createBalanceAdjustment(growth.account, id, amount, session.userId, recordedAt);
            if (!decision.ok) return {error: decision.reason};
            const settledChild = await persistChildGrowth(child, growth, databaseSession);

            const transactionResult = await insertOne<TransactionRecord>(
                Collection.Transactions,
                decision.transaction,
                databaseSession,
            );
            if (!transactionResult?.insertedId) throw new Error("Failed to record adjustment");

            const accountResult = await updateOneById<ChildAccountRecord>(
                Collection.ChildAccounts,
                id,
                {balance: decision.balance},
                databaseSession,
            );
            if (!accountResult?.matchedCount) throw new Error("Failed to update child account");

            return {child: {...settledChild, balance: decision.balance}};
        });

        if ("error" in result) {
            if (result.error === "NOT_FOUND") {
                return notFoundError("Child account not found");
            }
            const code = result.error === "INSUFFICIENT_BALANCE"
                ? "INSUFFICIENT_BALANCE"
                : "INVALID_ADJUSTMENT";
            const message = code === "INSUFFICIENT_BALANCE"
                ? "Adjustment cannot make the balance negative"
                : "Adjustment must be a non-zero finite number";
            return apiErrorResponse(400, code, message);
        }
        return Response.json(toChildAccountDto(result.child));
    } catch {
        return serverError("Unable to adjust balance");
    }
};
