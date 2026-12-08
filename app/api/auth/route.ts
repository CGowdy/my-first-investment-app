import dotenv from "dotenv";
import {Collection, findById, findOne, withMongoTransaction} from "@server/database/mongodb";
import type {ChildAccountRecord} from "@models/records/child-account";
import type {UserRecord} from "@models/records/user";
import {parseLoginData, toAuthenticatedChildAccount, toAuthenticatedUser} from "./security";
import {verifyPassword} from "../../server/auth/password";
import {createSession, deleteSession, readSession} from "../../server/auth/session";
import {settleChildGrowth} from "../../server/growth/settle-child-growth";
import {apiErrorResponse, unauthenticatedError} from "../../server/http/api-response";
import {readJsonBody} from "../../server/http/read-json";

dotenv.config();

export const POST = async (req: Request) => {
    try {
        const requestData = await readJsonBody(req);
        const loginData = parseLoginData(requestData);
        if (!loginData) {
            return apiErrorResponse(400, "INVALID_LOGIN_REQUEST", "Invalid login request");
        }

        const userFindResult = await findOne<UserRecord>(Collection.Users, {
            username: loginData.username,
        });
        const foundUser = userFindResult?.document;
        if (!foundUser || !await verifyPassword(loginData.password, foundUser.passwordHash)) {
            return apiErrorResponse(401, "INVALID_CREDENTIALS", "Invalid username or password");
        }
        if (!foundUser._id) throw new Error('User does not have an id');
        if (!foundUser.isChildAccount) {
            await createSession({
                userId: foundUser._id,
                familyId: foundUser._id,
                role: "guardian",
            });
            return Response.json(toAuthenticatedUser(foundUser));
        }

        const childAccount = await withMongoTransaction(async databaseSession => {
            const child = (await findOne<ChildAccountRecord>(
                Collection.ChildAccounts,
                {_id: {$oid: foundUser._id}},
                databaseSession,
            ))?.document;
            if (!child) throw new Error("Child profile is missing");
            return settleChildGrowth(child, new Date(), databaseSession);
        });
        await createSession({
            userId: foundUser._id,
            familyId: childAccount.parentId,
            role: "child",
        });
        return Response.json(toAuthenticatedChildAccount(childAccount));

    } catch (error) {
        console.error("Authentication request failed");
        return apiErrorResponse(500, "AUTHENTICATION_FAILED", "Authentication failed");
    }
}

export const GET = async () => {
    try {
        const session = await readSession();
        if (!session) {
            return unauthenticatedError();
        }

        const userResult = await findById<UserRecord>(Collection.Users, session.userId);
        const user = userResult?.document;
        if (!user) {
            await deleteSession();
            return unauthenticatedError();
        }

        if (session.role === "child") {
            const child = await withMongoTransaction(async databaseSession => {
                const account = (await findById<ChildAccountRecord>(
                    Collection.ChildAccounts,
                    session.userId,
                    databaseSession,
                ))?.document;
                return account ? settleChildGrowth(account, new Date(), databaseSession) : null;
            });
            if (!child) {
                await deleteSession();
                return unauthenticatedError();
            }
            return Response.json(toAuthenticatedChildAccount(child));
        }

        return Response.json(toAuthenticatedUser(user));
    } catch {
        return apiErrorResponse(500, "SESSION_LOOKUP_FAILED", "Unable to restore session");
    }
};

export const DELETE = async () => {
    await deleteSession();
    return Response.json({ok: true});
};
