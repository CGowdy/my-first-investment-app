import {isApiError} from "@models/api-error";

/**
 * Extract the shared API error message from a failed fetch response, falling
 * back to a route-specific default when the body is missing or malformed.
 */
export async function readApiErrorMessage(response: Response, fallback: string): Promise<string> {
    const body = await response.json().catch(() => null);
    return isApiError(body) ? body.error.message : fallback;
}
