import type {GuardianAccountDto} from "@models/dto/guardian-account";
import type {UserRecord} from "@models/records/user";
import {toGuardianAccountDto} from "./auth";

describe("toGuardianAccountDto", () => {
    it("returns an allowlisted account DTO without the password hash", () => {
        const dto = toGuardianAccountDto({
            _id: "guardian-1",
            username: "parent1",
            displayName: "Parent One",
            passwordHash: "secret-hash",
            isChildAccount: false,
        });
        expect(dto).toMatchObject({
            _id: "guardian-1",
            username: "parent1",
            displayName: "Parent One",
            isChildAccount: false,
        });
        expect(dto).not.toHaveProperty("password");
        expect(dto).not.toHaveProperty("passwordHash");
        expect(JSON.parse(JSON.stringify(dto))).not.toHaveProperty("passwordHash");
    });

    it("defaults isChildAccount to false when omitted on the record", () => {
        expect(toGuardianAccountDto({
            username: "parent1",
            displayName: "Parent One",
            passwordHash: "secret-hash",
        }).isChildAccount).toBe(false);
    });

    it("keeps UserRecord unassignable to GuardianAccountDto at compile time", () => {
        const user = {
            username: "parent1",
            displayName: "Parent One",
            passwordHash: "secret-hash",
        } satisfies UserRecord;
        // @ts-expect-error password-bearing UserRecord must not satisfy GuardianAccountDto
        const _dto: GuardianAccountDto = user;
        void _dto;
    });
});
