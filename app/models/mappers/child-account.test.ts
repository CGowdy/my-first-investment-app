import {toChildAccountDto, toChildAccountDtoList} from "./child-account";

describe("toChildAccountDto", () => {
    it("copies a child-account record into the browser DTO without inventing fields", () => {
        const balanceLastUpdated = new Date("2026-01-02T00:00:00.000Z");
        const dto = toChildAccountDto({
            _id: "child-1",
            username: "kid",
            displayName: "Kid",
            parentId: "guardian-1",
            balance: 40,
            balanceLastUpdated,
            interest: 5,
            isChildAccount: true,
        });
        expect(dto).toMatchObject({
            _id: "child-1",
            username: "kid",
            displayName: "Kid",
            parentId: "guardian-1",
            balance: 40,
            balanceLastUpdated,
            interest: 5,
            isChildAccount: true,
        });
        expect(dto).not.toHaveProperty("passwordHash");
    });

    it("always marks the DTO as a child account even when the record omits the flag", () => {
        const dto = toChildAccountDto({
            username: "kid",
            displayName: "Kid",
            parentId: "guardian-1",
            balance: 10,
            balanceLastUpdated: new Date("2026-01-01T00:00:00.000Z"),
            interest: 0,
        });
        expect(dto.isChildAccount).toBe(true);
        expect(dto).not.toHaveProperty("passwordHash");
        expect(JSON.parse(JSON.stringify(dto))).not.toHaveProperty("passwordHash");
    });
});

describe("toChildAccountDtoList", () => {
    it("maps each record", () => {
        expect(toChildAccountDtoList([{
            _id: "a",
            username: "a",
            displayName: "A",
            parentId: "p",
            balance: 1,
            balanceLastUpdated: new Date("2026-01-01T00:00:00.000Z"),
            interest: 1,
        }])).toHaveLength(1);
    });
});
