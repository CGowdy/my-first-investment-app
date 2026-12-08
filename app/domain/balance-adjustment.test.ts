import type {ChildAccountRecord} from "@models/records/child-account";
import {ApprovalStatus} from "@models/transaction";
import {createBalanceAdjustment, parseBalanceAdjustmentInput} from "./balance-adjustment";

const child: ChildAccountRecord = {
    _id: "child-1",
    username: "kid",
    displayName: "Kid",
    parentId: "guardian-1",
    balance: 25,
    balanceLastUpdated: new Date("2026-01-01T00:00:00.000Z"),
    interest: 5,
};
const recordedAt = new Date("2026-01-02T00:00:00.000Z");

describe("parseBalanceAdjustmentInput", () => {
    it("accepts an amount adjustment", () => {
        expect(parseBalanceAdjustmentInput({amount: 10, childId: "attacker"})).toEqual({
            ok: true,
            value: {kind: "amount", amount: 10},
        });
    });

    it("accepts a non-negative target balance", () => {
        expect(parseBalanceAdjustmentInput({targetBalance: 40})).toEqual({
            ok: true,
            value: {kind: "targetBalance", targetBalance: 40},
        });
    });

    it.each([
        null,
        [],
        {},
        {amount: "10"},
        {amount: 10, targetBalance: 40},
        {amount: Number.POSITIVE_INFINITY},
    ])("rejects malformed adjustment shape %p", value => {
        expect(parseBalanceAdjustmentInput(value)).toEqual({ok: false, code: "INVALID_ADJUSTMENT"});
    });

    it.each([
        {targetBalance: -1},
        {targetBalance: Number.NaN},
        {targetBalance: 1_000_000_001},
    ])("rejects invalid target balance %p", value => {
        expect(parseBalanceAdjustmentInput(value)).toEqual({ok: false, code: "INVALID_BALANCE"});
    });
});

describe("createBalanceAdjustment", () => {
    it("creates an audited positive adjustment", () => {
        expect(createBalanceAdjustment(child, "child-1", 10, "guardian-1", recordedAt)).toEqual({
            ok: true,
            balance: 35,
            transaction: {
                amount: 10,
                childId: "child-1",
                originalBalance: 25,
                finalBalance: 35,
                approved: ApprovalStatus.AdminApproved,
                reason: "Parent Balance Adjustment",
                date: recordedAt,
                actorId: "guardian-1",
            },
        });
    });

    it("creates an audited withdrawal", () => {
        expect(createBalanceAdjustment(child, "child-1", -10, "guardian-1", recordedAt)).toMatchObject({
            ok: true,
            balance: 15,
            transaction: {originalBalance: 25, finalBalance: 15},
        });
    });

    it.each([0, Number.NaN, Number.POSITIVE_INFINITY])("rejects invalid amount %s", amount => {
        expect(createBalanceAdjustment(child, "child-1", amount, "guardian-1", recordedAt))
            .toEqual({ok: false, reason: "INVALID_ADJUSTMENT"});
    });

    it("rejects a withdrawal that would make the balance negative", () => {
        expect(createBalanceAdjustment(child, "child-1", -30, "guardian-1", recordedAt))
            .toEqual({ok: false, reason: "INSUFFICIENT_BALANCE"});
    });
});
