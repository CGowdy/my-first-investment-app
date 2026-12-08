import {toGuardianAccountDto} from "./auth";

describe("toGuardianAccountDto", () => {
    it("returns an allowlisted account DTO without the password hash", () => {
        expect(toGuardianAccountDto({
            _id: "guardian-1",
            username: "parent1",
            displayName: "Parent One",
            passwordHash: "secret-hash",
            isChildAccount: false,
        })).toEqual({
            _id: "guardian-1",
            username: "parent1",
            displayName: "Parent One",
            isChildAccount: false,
        });
    });

    it("defaults isChildAccount to false when omitted on the record", () => {
        expect(toGuardianAccountDto({
            username: "parent1",
            displayName: "Parent One",
            passwordHash: "secret-hash",
        }).isChildAccount).toBe(false);
    });
});
