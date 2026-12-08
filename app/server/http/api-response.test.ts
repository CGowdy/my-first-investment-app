/** @jest-environment node */

import {isApiError} from "@models/api-error";
import {
    apiErrorResponse,
    badRequestError,
    conflictError,
    forbiddenError,
    notFoundError,
    serverError,
    unauthenticatedError,
} from "./api-response";

describe("apiErrorResponse", () => {
    it("returns the shared envelope and status", async () => {
        const response = apiErrorResponse(400, "INVALID_REQUEST", "A positive amount and reason are required");

        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "INVALID_REQUEST",
                message: "A positive amount and reason are required",
            },
        });
    });

    it("preserves extra response headers", () => {
        const response = apiErrorResponse(
            405,
            "METHOD_NOT_ALLOWED",
            "Transaction deletion is not supported",
            {headers: {Allow: ""}},
        );

        expect(response.status).toBe(405);
        expect(response.headers.get("Allow")).toBe("");
    });

    it.each([
        [unauthenticatedError(), 401, "UNAUTHENTICATED", "Authentication required"],
        [forbiddenError(), 403, "FORBIDDEN", "Access denied"],
        [forbiddenError("Guardian access required"), 403, "FORBIDDEN", "Guardian access required"],
        [notFoundError("Child account not found"), 404, "NOT_FOUND", "Child account not found"],
        [conflictError("USERNAME_TAKEN", "Username is already in use"), 409, "USERNAME_TAKEN", "Username is already in use"],
        [badRequestError("INVALID_ADJUSTMENT", "Provide an adjustment amount or target balance"), 400, "INVALID_ADJUSTMENT", "Provide an adjustment amount or target balance"],
        [serverError("Unable to adjust balance"), 500, "SERVER_ERROR", "Unable to adjust balance"],
    ])("convenience helper matches the contract %#", async (response, status, code, message) => {
        expect(response.status).toBe(status);
        const body = await response.json();
        expect(isApiError(body)).toBe(true);
        expect(body).toEqual({error: {code, message}});
    });
});
