import {toTransactionDtoList} from "@models/mappers/transaction";
import {canManageFamily} from "../../../../server/auth/authorization";
import {readSession} from "../../../../server/auth/session";
import {findPendingFamilyRequests} from "../../../../server/requests/find-pending-family-requests";
import {forbiddenError, serverError, unauthenticatedError} from "../../../../server/http/api-response";

export async function GET(_req: Request, {params}: {params: Promise<{id: string}>}) {
    try {
        const session = await readSession();
        if (!session) {
            return unauthenticatedError();
        }

        const {id} = await params;
        if (!canManageFamily(session, id)) {
            return forbiddenError();
        }

        return Response.json(toTransactionDtoList(await findPendingFamilyRequests(session.familyId)));
    } catch {
        return serverError("Unable to load requests");
    }
}
