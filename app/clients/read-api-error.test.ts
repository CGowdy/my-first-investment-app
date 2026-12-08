/** @jest-environment node */

import {readApiErrorMessage} from "./read-api-error";

describe("readApiErrorMessage", () => {
    it("reads the shared envelope message", async () => {
        const response = new Response(JSON.stringify({
            error: {code: "USERNAME_TAKEN", message: "Username is already in use"},
        }), {status: 409});

        await expect(readApiErrorMessage(response, "fallback")).resolves.toBe("Username is already in use");
    });

    it("falls back when the body is not an ApiError", async () => {
        const response = new Response("nope", {status: 500});

        await expect(readApiErrorMessage(response, "Unable to create account")).resolves
            .toBe("Unable to create account");
    });
});
