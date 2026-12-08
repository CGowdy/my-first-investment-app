import {apiErrorResponse} from "../../../../server/http/api-response";

// The old path ambiguously treated its parent id as a child id. Use /api/childaccount/:id/adjustment.
export async function POST() {
    return apiErrorResponse(410, "GONE", "This endpoint has moved");
}
