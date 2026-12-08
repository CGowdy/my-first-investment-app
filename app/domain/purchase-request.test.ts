import type {ChildAccountRecord} from "@models/records/child-account";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import {
    approvePurchaseRequest,
    createPurchaseRequest,
    denyPurchaseRequest,
    parsePurchaseRequestBody,
} from "./purchase-request";

const child: ChildAccountRecord = {
    _id: "child-1",
    username: "kid",
    displayName: "Kid",
    parentId: "guardian-1",
    balance: 25,
    balanceLastUpdated: new Date("2026-01-01T00:00:00.000Z"),
    interest: 5,
};
const request: TransactionRecord = {
    _id: "request-1",
    amount: 10,
    childId: "child-1",
    reason: "Book",
    approved: ApprovalStatus.Pending,
    date: new Date("2026-01-01T00:00:00.000Z"),
};
const approvedAt = new Date("2026-01-02T00:00:00.000Z");
const deniedAt = new Date("2026-01-03T00:00:00.000Z");

describe("parsePurchaseRequestBody", () => {
    it("keeps amount and reason and ignores browser authority fields", () => {
        expect(parsePurchaseRequestBody({
            amount: 10,
            reason: "Art supplies",
            actorId: "attacker",
            originalBalance: 999,
        })).toEqual({amount: 10, reason: "Art supplies"});
    });

    it.each([
        null,
        [],
        {},
        {amount: "10", reason: "Nope"},
        {amount: 10},
        {reason: "Nope"},
    ])("rejects invalid request body %p", value => {
        expect(parsePurchaseRequestBody(value)).toBeNull();
    });
});

describe("createPurchaseRequest", () => {
    it("builds a pending proposal without ledger before/after balances", () => {
        expect(createPurchaseRequest({
            amount: 10,
            reason: "  Art supplies  ",
            childId: "child-1",
            actorId: "child-1",
            requestedAt: request.date,
        })).toEqual({
            amount: 10,
            childId: "child-1",
            reason: "Art supplies",
            approved: ApprovalStatus.Pending,
            date: request.date,
            actorId: "child-1",
        });
    });

    it("rejects invalid proposals", () => {
        expect(createPurchaseRequest({
            amount: 0,
            reason: "Nope",
            childId: "child-1",
            actorId: "child-1",
            requestedAt: request.date,
        })).toBeNull();
    });
});

describe("approvePurchaseRequest", () => {
    it("returns an audited approval with atomic before/after balances", () => {
        expect(approvePurchaseRequest(request, child, "guardian-1", approvedAt)).toEqual({
            ok: true,
            balance: 15,
            transaction: {
                ...request,
                approved: ApprovalStatus.Approved,
                originalBalance: 25,
                finalBalance: 15,
                actorId: "guardian-1",
                approvedAt,
            },
        });
    });

    it("rejects terminal requests", () => {
        expect(approvePurchaseRequest(
            {...request, approved: ApprovalStatus.Rejected},
            child,
            "guardian-1",
            approvedAt,
        )).toEqual({ok: false, reason: "INVALID_TRANSITION"});
    });

    it("rejects requests that exceed the balance", () => {
        expect(approvePurchaseRequest({...request, amount: 30}, child, "guardian-1", approvedAt))
            .toEqual({ok: false, reason: "INSUFFICIENT_BALANCE"});
    });

    it("rejects a request attached to a different child", () => {
        expect(approvePurchaseRequest({...request, childId: "child-2"}, child, "guardian-1", approvedAt))
            .toEqual({ok: false, reason: "INVALID_REQUEST"});
    });
});

describe("denyPurchaseRequest", () => {
    it("records the denying guardian without inventing ledger balances", () => {
        expect(denyPurchaseRequest(
            {...request, originalBalance: 25},
            "guardian-1",
            deniedAt,
        )).toEqual({
            ok: true,
            transaction: {
                _id: "request-1",
                amount: 10,
                childId: "child-1",
                reason: "Book",
                approved: ApprovalStatus.Rejected,
                date: request.date,
                actorId: "guardian-1",
                approvedAt: deniedAt,
            },
        });
    });

    it("rejects terminal requests", () => {
        expect(denyPurchaseRequest(
            {...request, approved: ApprovalStatus.Approved},
            "guardian-1",
            deniedAt,
        )).toEqual({ok: false, reason: "INVALID_TRANSITION"});
    });
});
