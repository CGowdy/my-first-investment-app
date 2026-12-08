import {ApprovalStatus, type Transaction} from "@models/transaction";
import {
    createLedgerBalances,
    hasCompletedLedgerBalances,
    isCompletedBalanceChange,
} from "./ledger-entry";

describe("createLedgerBalances", () => {
    it("returns a required before/after pair", () => {
        expect(createLedgerBalances(25, 15)).toEqual({
            originalBalance: 25,
            finalBalance: 15,
        });
    });

    it.each([
        [Number.NaN, 10],
        [10, Number.POSITIVE_INFINITY],
        [Number.NEGATIVE_INFINITY, 0],
    ])("rejects non-finite balances %#", (originalBalance, finalBalance) => {
        expect(() => createLedgerBalances(originalBalance, finalBalance)).toThrow(
            "Ledger balances must be finite numbers",
        );
    });
});

describe("completed ledger detection", () => {
    const completed: Transaction = {
        amount: 10,
        childId: "child-1",
        reason: "Books",
        approved: ApprovalStatus.Approved,
        date: new Date("2026-01-01T00:00:00.000Z"),
        originalBalance: 25,
        finalBalance: 15,
    };

    it("requires both balances on completed balance changes", () => {
        expect(hasCompletedLedgerBalances(completed)).toBe(true);
        expect(isCompletedBalanceChange(completed)).toBe(true);
        expect(isCompletedBalanceChange({
            ...completed,
            approved: ApprovalStatus.AdminApproved,
        })).toBe(true);
    });

    it("treats pending proposals without settlement balances as incomplete", () => {
        const pending: Transaction = {
            ...completed,
            approved: ApprovalStatus.Pending,
            originalBalance: undefined,
            finalBalance: undefined,
        };

        expect(hasCompletedLedgerBalances(pending)).toBe(false);
        expect(isCompletedBalanceChange(pending)).toBe(false);
    });

    it("rejects approved rows that are missing a before or after balance", () => {
        expect(isCompletedBalanceChange({
            ...completed,
            originalBalance: undefined,
        })).toBe(false);
        expect(isCompletedBalanceChange({
            ...completed,
            finalBalance: undefined,
        })).toBe(false);
    });
});
