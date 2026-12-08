import type {ChildAccountRecord} from "@models/records/child-account";
import {toChildAccountDtoList} from "@models/mappers/child-account";
import {Collection, findMany, withMongoTransaction} from "@server/database/mongodb";
import {canManageFamily} from "../../../../server/auth/authorization";
import {readSession} from "../../../../server/auth/session";
import {settleChildGrowth} from "../../../../server/growth/settle-child-growth";
import {forbiddenError, serverError, unauthenticatedError} from "../../../../server/http/api-response";

export const revalidate = 0;

export const GET = async (_req: Request, {params}: {params: Promise<{id: string}>}) => {
    try {
        const session = await readSession();
        if (!session) {
            return unauthenticatedError();
        }

        const {id} = await params;
        if (!canManageFamily(session, id)) {
            return forbiddenError();
        }

        const children = await withMongoTransaction(async databaseSession => {
            const result = await findMany<ChildAccountRecord>(
                Collection.ChildAccounts,
                {parentId: session.familyId},
                databaseSession,
            );
            const settledChildren: ChildAccountRecord[] = [];
            const asOf = new Date();
            for (const child of result?.documents ?? []) {
                settledChildren.push(await settleChildGrowth(child, asOf, databaseSession));
            }
            return settledChildren;
        });
        return Response.json(toChildAccountDtoList(children));
    } catch {
        return serverError("Unable to load child accounts");
    }
};
