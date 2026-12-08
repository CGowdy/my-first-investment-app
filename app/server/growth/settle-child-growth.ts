import type {ClientSession} from "mongodb";
import type {ChildAccountRecord} from "@models/records/child-account";
import type {TransactionRecord} from "@models/records/transaction";
import {Collection, insertOneOrThrow, updateOneByIdOrThrow} from "@server/database/mongodb";
import {createGrowthAccrual, type GrowthAccrualDecision} from "../../domain/growth-accrual";

export async function settleChildGrowth(
    child: ChildAccountRecord,
    asOf: Date,
    databaseSession: ClientSession,
    options: {checkpointIfZero?: boolean} = {},
): Promise<ChildAccountRecord> {
    const decision = createGrowthAccrual(child, asOf, options);
    return persistChildGrowth(child, decision, databaseSession);
}

export async function persistChildGrowth(
    originalChild: ChildAccountRecord,
    decision: GrowthAccrualDecision,
    databaseSession: ClientSession,
): Promise<ChildAccountRecord> {
    const child = decision.account;
    if (!child._id) throw new Error("Child account does not have an id");
    if (decision.account === originalChild) return child;

    if (decision.transaction) {
        await insertOneOrThrow<TransactionRecord>(Collection.Transactions, decision.transaction, databaseSession);
    }
    const update = await updateOneByIdOrThrow<ChildAccountRecord>(Collection.ChildAccounts, child._id, {
        balance: decision.account.balance,
        balanceLastUpdated: decision.account.balanceLastUpdated,
    }, databaseSession);
    if (!update?.matchedCount) throw new Error("Failed to settle simulated growth");

    return decision.account;
}
