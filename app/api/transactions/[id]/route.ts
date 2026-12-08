import {apiErrorResponse} from "../../../server/http/api-response";

// Generic transaction deletion is intentionally unavailable in the product API.
export async function DELETE() {
    return apiErrorResponse(
        405,
        "METHOD_NOT_ALLOWED",
        "Transaction deletion is not supported",
        {headers: {Allow: ""}},
    );
}
