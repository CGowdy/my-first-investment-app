import type {ChildAccountRecord} from "@models/records/child-account";
import {
    Collection,
    ensureUserUsernameUniqueIndex,
    findById,
    isDuplicateKeyError,
    updateOneByIdOrThrow,
    withMongoTransaction,
} from "@server/database/mongodb";
import {applyChildAccountProfileUpdate, parseUpdateChildAccount} from "../../../domain/child-account-profile";
import {canAccessChild, canManageChild} from "../../../server/auth/authorization";
import {hashPassword} from "../../../server/auth/password";
import {readSession} from "../../../server/auth/session";
import {settleChildGrowth} from "../../../server/growth/settle-child-growth";
import {
    apiErrorResponse,
    badRequestError,
    notFoundError,
    serverError,
    unauthenticatedError,
} from "../../../server/http/api-response";
import {readJsonBody} from "../../../server/http/read-json";
import {toAuthenticatedChildAccount} from "../../auth/security";

export const GET = async (_req: Request, {params}: {params: Promise<{id: string}>}) => {
    try {
        const session = await readSession();
        if (!session) return unauthenticatedError();

        const {id} = await params;
        const result = await withMongoTransaction(async databaseSession => {
            const childAccount = (await findById<ChildAccountRecord>(Collection.ChildAccounts, id, databaseSession))?.document;
            if (!childAccount || !canAccessChild(session, childAccount)) return null;
            return settleChildGrowth(childAccount, new Date(), databaseSession);
        });
        if (!result) {
            return notFoundError("Child account not found");
        }

        return Response.json(toAuthenticatedChildAccount(result));
    } catch {
        return serverError("Unable to load child account");
    }
};

export const PATCH = async (req: Request, {params}: {params: Promise<{id: string}>}) => {
    try {
        const session = await readSession();
        if (!session) return unauthenticatedError();

        const update = parseUpdateChildAccount(await readJsonBody(req));
        if (!update) {
            return badRequestError("INVALID_ACCOUNT", "Enter valid child account details");
        }

        await ensureUserUsernameUniqueIndex();
        const {id} = await params;
        const updatedChild = await withMongoTransaction(async databaseSession => {
            const child = (await findById<ChildAccountRecord>(Collection.ChildAccounts, id, databaseSession))?.document;
            if (!child || !canManageChild(session, child)) return null;

            const settledChild = await settleChildGrowth(child, new Date(), databaseSession, {checkpointIfZero: true});
            const nextChild = applyChildAccountProfileUpdate(settledChild, update);
            const passwordHash = update.password ? await hashPassword(update.password) : undefined;
            const userUpdate = await updateOneByIdOrThrow(Collection.Users, id, {
                displayName: update.displayName,
                username: update.username,
                ...(passwordHash ? {passwordHash} : {}),
            }, databaseSession);
            if (!userUpdate.matchedCount) throw new Error("Failed to update child login");

            const childUpdate = await updateOneByIdOrThrow(Collection.ChildAccounts, id, {
                displayName: update.displayName,
                username: update.username,
                interest: update.interest,
            }, databaseSession);
            if (!childUpdate.matchedCount) throw new Error("Failed to update child account");

            return toAuthenticatedChildAccount(nextChild);
        });

        if (!updatedChild) return notFoundError("Child account not found");
        return Response.json(updatedChild);
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            return apiErrorResponse(409, "USERNAME_TAKEN", "Username is already in use");
        }
        return serverError("Unable to update child account");
    }
};
