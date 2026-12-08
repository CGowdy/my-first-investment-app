import type {ChildAccount} from "@models/child-account";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import {Collection, findMany} from "@server/database/mongodb";
import type {ClientSession} from "mongodb";

export async function findPendingFamilyRequests(
    familyId: string,
    databaseSession?: ClientSession,
): Promise<TransactionRecord[]> {
    const children = (await findMany<ChildAccount>(
        Collection.ChildAccounts,
        {parentId: familyId},
        databaseSession,
    ))?.documents ?? [];
    const childIds = children.flatMap(child => child._id ? [child._id] : []);
    if (childIds.length === 0) return [];

    return (await findMany<TransactionRecord>(
        Collection.Transactions,
        {childId: {$in: childIds}, approved: ApprovalStatus.Pending},
        databaseSession,
    ))?.documents ?? [];
}
