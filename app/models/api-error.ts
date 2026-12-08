/**
 * Shared HTTP API error envelope.
 *
 * Every failed application route returns this shape so mock and Mongo-backed
 * clients can surface the same machine-readable code and human message.
 * Successful responses remain plain JSON payloads without an envelope.
 */
export interface ApiErrorBody {
    code: string;
    message: string;
}

export interface ApiError {
    error: ApiErrorBody;
}

export function isApiError(value: unknown): value is ApiError {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
    }
    const candidate = value as {error?: unknown};
    if (typeof candidate.error !== "object" || candidate.error === null || Array.isArray(candidate.error)) {
        return false;
    }
    const error = candidate.error as {code?: unknown; message?: unknown};
    return typeof error.code === "string" && typeof error.message === "string";
}
