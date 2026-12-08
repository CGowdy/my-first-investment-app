import {ChildAccount} from "@models/child-account";
import {
    Collection,
    ensureUserUsernameUniqueIndex,
    findOne,
    insertOneOrThrow,
    isDuplicateKeyError,
    withMongoTransaction,
} from "@server/database/mongodb";
import {Transaction} from "@models/transaction";
import {hashPassword} from "../../server/auth/password";
import type {StoredUser} from "../../server/auth/types";
import {toAuthenticatedChildAccount} from "../auth/security";
import {readSession} from "../../server/auth/session";
import {createChildAccountRecords, parseCreateChildAccount} from "../../domain/child-account-provisioning";
import {
    apiErrorResponse,
    badRequestError,
    conflictError,
    forbiddenError,
    serverError,
    unauthenticatedError,
} from "../../server/http/api-response";
import {readJsonBody} from "../../server/http/read-json";

export const POST = async (req: Request) => {
    try {
        const session = await readSession();
        if (!session) {
            return unauthenticatedError();
        }
        if (session.role !== "guardian" || session.userId !== session.familyId) {
            return forbiddenError("Guardian access required");
        }

        const requestData = parseCreateChildAccount(await readJsonBody(req));
        if (!requestData) {
            return badRequestError("INVALID_CHILD_ACCOUNT", "Invalid child account");
        }
        await ensureUserUsernameUniqueIndex();
        const passwordHash = await hashPassword(requestData.password);

        const result = await withMongoTransaction(async databaseSession => {
            const existingUser = (await findOne<StoredUser>(
                Collection.Users,
                {username: requestData.username},
                databaseSession,
            ))?.document;
            if (existingUser) return {error: "USERNAME_TAKEN" as const};

            const createdAt = new Date();
            const storedChildAccount: Omit<ChildAccount, "_id"> = {
                username: requestData.username,
                displayName: requestData.displayName,
                isChildAccount: true,
                parentId: session.familyId,
                balance: requestData.balance,
                balanceLastUpdated: createdAt,
                interest: requestData.interest,
            };
            const childInsert = await insertOneOrThrow(Collection.ChildAccounts, storedChildAccount, databaseSession);

            const records = createChildAccountRecords({
                childId: childInsert.insertedId,
                familyId: session.familyId,
                username: requestData.username,
                displayName: requestData.displayName,
                passwordHash,
                balance: requestData.balance,
                interest: requestData.interest,
                createdAt,
            });
            await insertOneOrThrow<Transaction>(
                Collection.Transactions,
                records.openingTransaction,
                databaseSession,
            );

            await insertOneOrThrow<StoredUser>(Collection.Users, records.user, databaseSession);

            return {child: records.childAccount};
        });

        if ("error" in result) {
            return conflictError("USERNAME_TAKEN", "Username is already in use");
        }
        return Response.json(toAuthenticatedChildAccount(result.child));
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            return apiErrorResponse(409, "USERNAME_TAKEN", "Username is already in use");
        }
        return serverError("Unable to create child account");
    }
};
