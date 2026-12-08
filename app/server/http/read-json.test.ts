/** @jest-environment node */

import {readJsonBody} from "./read-json";

describe("readJsonBody", () => {
    it("returns parsed JSON objects", async () => {
        const request = new Request("http://localhost/api/example", {
            method: "POST",
            body: JSON.stringify({amount: 10}),
        });

        await expect(readJsonBody(request)).resolves.toEqual({amount: 10});
    });

    it("returns null for invalid JSON", async () => {
        const request = new Request("http://localhost/api/example", {
            method: "POST",
            body: "{not-json",
            headers: {"Content-Type": "application/json"},
        });

        await expect(readJsonBody(request)).resolves.toBeNull();
    });
});
