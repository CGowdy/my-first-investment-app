import {ApprovalStatus} from "@models/records/transaction";
import {toTransactionDto, toTransactionDtoList} from "./transaction";

describe("toTransactionDto", () => {
    it("copies a completed ledger row into the browser DTO without inventing fields", () => {
        const recordedAt = new Date("2026-01-02T00:00:00.000Z");
        expect(toTransactionDto({
            _id: "tx-1",
            amount: -10,
            originalBalance: 40,
            finalBalance: 30,
            date: recordedAt,
            childId: "child-1",
            reason: "Book",
            approved: ApprovalStatus.Approved,
            approvedAt: recordedAt,
            actorId: "guardian-1",
        })).toEqual({
            _id: "tx-1",
            amount: -10,
            originalBalance: 40,
            finalBalance: 30,
            date: recordedAt,
            childId: "child-1",
            reason: "Book",
            approved: ApprovalStatus.Approved,
            approvedAt: recordedAt,
            actorId: "guardian-1",
        });
    });

    it("omits optional settlement balances on pending proposals", () => {
        const dto = toTransactionDto({
            amount: 5,
            date: new Date("2026-01-01T00:00:00.000Z"),
            childId: "child-1",
            reason: "Markers",
            approved: ApprovalStatus.Pending,
            actorId: "child-1",
        });
        expect(dto).not.toHaveProperty("originalBalance");
        expect(dto).not.toHaveProperty("finalBalance");
        expect(dto.approved).toBe(ApprovalStatus.Pending);
    });
});

describe("toTransactionDtoList", () => {
    it("maps each record", () => {
        expect(toTransactionDtoList([{
            _id: "a",
            amount: 1,
            date: new Date("2026-01-01T00:00:00.000Z"),
            childId: "child-1",
            reason: "One",
            approved: ApprovalStatus.Pending,
        }])).toHaveLength(1);
    });
});
