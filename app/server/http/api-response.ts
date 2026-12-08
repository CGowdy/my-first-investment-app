import type {ApiError} from "@models/api-error";

/**
 * Build the shared API error response used by every application route handler.
 */
export function apiErrorResponse(
    status: number,
    code: string,
    message: string,
    init: ResponseInit = {},
): Response {
    const body: ApiError = {error: {code, message}};
    const {headers: extraHeaders, ...rest} = init;
    const headers = new Headers(extraHeaders);
    return Response.json(body, {status, headers, ...rest});
}

export function unauthenticatedError(): Response {
    return apiErrorResponse(401, "UNAUTHENTICATED", "Authentication required");
}

export function forbiddenError(message = "Access denied"): Response {
    return apiErrorResponse(403, "FORBIDDEN", message);
}

export function notFoundError(message: string): Response {
    return apiErrorResponse(404, "NOT_FOUND", message);
}

export function conflictError(code: string, message: string): Response {
    return apiErrorResponse(409, code, message);
}

export function badRequestError(code: string, message: string): Response {
    return apiErrorResponse(400, code, message);
}

export function serverError(message: string): Response {
    return apiErrorResponse(500, "SERVER_ERROR", message);
}
