import MockClient, {mockChildren, mockRequests, mockUsers} from "./mockClient";
import type {ChildAccountRecord} from "@models/records/child-account";
import {ApprovalStatus} from "@models/transaction";

jest.mock("bcryptjs", () => ({
    compare: jest.fn().mockResolvedValue(true),
    hash: jest.fn().mockResolvedValue("hashed-password"),
}));

describe("MockClient auth role binding", () => {
    it("binds child sessions by user id and fails closed when the profile is missing", async () => {
        const client = new MockClient();
        const orphan = {
            _id: "orphan-child-user",
            username: "orphan-child",
            displayName: "Orphan",
            passwordHash: mockUsers[0].passwordHash,
            isChildAccount: true as const,
        };
        mockUsers.push(orphan);

        try {
            await expect(client.auth({username: "orphan-child", password: "pass123"})).resolves.toBeNull();
            await expect(client.getSession()).resolves.toBeNull();
        } finally {
            mockUsers.pop();
        }
    });

    it("does not treat a shared username as a child session for a guardian login", async () => {
        const client = new MockClient();
        const collidingChild = {
            _id: "collision-child",
            username: "parent1",
            displayName: "Collision",
            isChildAccount: true,
            parentId: "1",
            balance: 1,
            balanceLastUpdated: new Date("2026-01-01T00:00:00.000Z"),
            interest: 0,
        };
        mockChildren.push(collidingChild);

        try {
            const session = await client.auth({username: "parent1", password: "pass123"});
            expect(session).toMatchObject({
                _id: "1",
                username: "parent1",
                isChildAccount: false,
            });
            expect(session).not.toHaveProperty("balance");
            expect(session).not.toHaveProperty("passwordHash");
        } finally {
            mockChildren.pop();
        }
    });
});

describe("MockClient child read authorization", () => {
    it("rejects child profile reads outside the signed session", async () => {
        const client = new MockClient();
        await client.auth({username: "test-adult", password: "pass123"});

        await expect(client.getChildAccount("123")).rejects.toThrow("Child with id 123 not found");
        await expect(client.getChildAccounts("1")).resolves.toBeNull();
    });

    it("lets a child read only their own profile", async () => {
        const client = new MockClient();
        await client.auth({username: "child1", password: "pass123"});

        await expect(client.getChildAccount("2")).resolves.toMatchObject({_id: "2", parentId: "1"});
        await expect(client.getChildAccount("123")).rejects.toThrow("Child with id 123 not found");
        await expect(client.getChildAccounts("1")).resolves.toBeNull();
    });
});

describe("MockClient child provisioning", () => {
    it("creates the profile, login, and opening ledger entry together", async () => {
        const client = new MockClient();
        await client.auth({username: "parent1", password: "pass123"});
        const initialUserCount = mockUsers.length;
        const initialChildCount = mockChildren.length;
        const initialTransactionCount = mockRequests.length;

        try {
            const child = await client.addChildUser({
                username: "new-kid",
                password: "password",
                displayName: "New Kid",
                balance: 25,
                interest: 5,
            });

            expect(mockUsers).toHaveLength(initialUserCount + 1);
            expect(mockChildren).toHaveLength(initialChildCount + 1);
            expect(mockRequests).toHaveLength(initialTransactionCount + 1);
            expect(mockRequests.at(-1)).toMatchObject({
                childId: child?._id,
                originalBalance: 0,
                finalBalance: 25,
                actorId: "1",
            });
        } finally {
            mockUsers.splice(initialUserCount);
            mockChildren.splice(initialChildCount);
            mockRequests.splice(initialTransactionCount);
        }
    });

    it("uses the same validation and duplicate feedback as the API", async () => {
        const client = new MockClient();
        await client.auth({username: "parent1", password: "pass123"});

        await expect(client.addChildUser({
            username: "child1",
            password: "password",
            displayName: "Child",
            balance: 0,
            interest: 0,
        })).rejects.toThrow("Username is already in use");
        await expect(client.addChildUser({
            username: "u".repeat(129),
            password: "password",
            displayName: "Child",
            balance: 0,
            interest: 0,
        })).rejects.toThrow("Invalid child account");
    });
});

describe("MockClient child profile updates", () => {
    it("updates both child records while leaving balance changes to the adjustment command", async () => {
        const client = new MockClient();
        await client.auth({username: "parent1", password: "pass123"});
        const child = mockChildren.find(candidate => candidate._id === "123")!;
        const user = mockUsers.find(candidate => candidate._id === "123")!;
        const originalChild = {...child};
        const originalUser = {...user};

        try {
            const updated = await client.updateChildAccount("123", {
                displayName: "Kid Updated",
                username: "kid-updated",
                password: "new password",
                interest: 8,
            });

            expect(updated).toMatchObject({
                displayName: "Kid Updated",
                username: "kid-updated",
                interest: 8,
                balance: originalChild.balance,
            });
            expect(user).toMatchObject({
                displayName: "Kid Updated",
                username: "kid-updated",
                passwordHash: "hashed-password",
            });
        } finally {
            Object.assign(child, originalChild);
            Object.assign(user, originalUser);
        }
    });

    it("sets a requested target balance and records only the authoritative difference", async () => {
        const client = new MockClient();
        await client.auth({username: "parent1", password: "pass123"});
        const child = mockChildren.find(candidate => candidate._id === "123")!;
        const originalChild = {...child};
        const initialTransactionCount = mockRequests.length;

        try {
            const updated = await client.setBalance({childId: "123", targetBalance: 1200});

            expect(updated.balance).toBe(1200);
            expect(mockRequests.at(-1)).toMatchObject({
                originalBalance: originalChild.balance,
                finalBalance: 1200,
                amount: 1200 - originalChild.balance,
            });
        } finally {
            Object.assign(child, originalChild);
            mockRequests.splice(initialTransactionCount);
        }
    });

    it("rejects updates from an unrelated guardian", async () => {
        const client = new MockClient();
        await client.auth({username: "test-adult", password: "pass123"});

        await expect(client.updateChildAccount("123", {
            displayName: "Nope",
            username: "nope",
            interest: 5,
        })).rejects.toThrow("Child account not found");
    });
});

describe("MockClient growth accrual", () => {
    it("settles elapsed growth when a guardian loads children", async () => {
        const client = new MockClient();
        await client.auth({username: "parent1", password: "pass123"});
        const initialChildCount = mockChildren.length;
        const initialTransactionCount = mockRequests.length;
        mockChildren.push({
            _id: "growth-child",
            username: "growth-child",
            displayName: "Growth Child",
            isChildAccount: true,
            parentId: "1",
            balance: 1000,
            balanceLastUpdated: new Date("2025-01-01T12:00:00.000Z"),
            interest: 5,
        });

        try {
            const children = await client.getChildAccounts("1");

            expect(children?.find(child => child._id === "growth-child")?.balance).toBeGreaterThan(1000);
            expect(mockRequests.at(-1)).toMatchObject({
                childId: "growth-child",
                reason: expect.stringContaining("Simulated growth"),
                actorId: "system:growth-rule",
            });
        } finally {
            mockChildren.splice(initialChildCount);
            mockRequests.splice(initialTransactionCount);
        }
    });

    it("creates purchase proposals without trusting client balance fields", async () => {
        const client = new MockClient();
        await client.auth({username: "child1", password: "pass123"});
        const initialTransactionCount = mockRequests.length;

        try {
            const pending = await client.sendRequest({
                amount: 12,
                reason: "Markers",
                childId: "2",
            });

            expect(pending).toHaveLength(1);
            expect(pending[0]).toMatchObject({
                amount: 12,
                reason: "Markers",
                childId: "2",
                approved: ApprovalStatus.Pending,
                actorId: "2",
            });
            expect(pending[0]).not.toHaveProperty("originalBalance");
            expect(pending[0]).not.toHaveProperty("finalBalance");
        } finally {
            mockRequests.splice(initialTransactionCount);
        }
    });

    it("denies requests with the guardian actor and no ledger balances", async () => {
        const client = new MockClient();
        await client.auth({username: "parent1", password: "pass123"});
        const initialTransactionCount = mockRequests.length;
        mockRequests.push({
            _id: "deny-request",
            amount: 8,
            childId: "2",
            reason: "Decline me",
            approved: ApprovalStatus.Pending,
            date: new Date("2026-01-01T00:00:00.000Z"),
            originalBalance: 250,
        });

        try {
            await client.rejectRequest({requestId: "deny-request"});

            expect(mockRequests.find(request => request._id === "deny-request")).toMatchObject({
                approved: ApprovalStatus.Rejected,
                actorId: "1",
                approvedAt: expect.any(Date),
            });
            expect(mockRequests.find(request => request._id === "deny-request")).not.toHaveProperty("originalBalance");
            expect(mockRequests.find(request => request._id === "deny-request")).not.toHaveProperty("finalBalance");
        } finally {
            mockRequests.splice(initialTransactionCount);
        }
    });

    it("does not checkpoint pending growth when a balance change is rejected", async () => {
        jest.useFakeTimers().setSystemTime(new Date("2025-01-01T23:00:00.000Z"));
        const client = new MockClient();
        await client.auth({username: "parent1", password: "pass123"});
        const initialChildCount = mockChildren.length;
        const initialTransactionCount = mockRequests.length;
        const checkpoint = new Date("2025-01-01T12:00:00.000Z");
        const account: ChildAccountRecord = {
            _id: "rejected-growth-child",
            username: "rejected-growth-child",
            displayName: "Rejected Growth Child",
            isChildAccount: true,
            parentId: "1",
            balance: 10,
            balanceLastUpdated: checkpoint,
            interest: 5,
        };
        mockChildren.push(account);

        try {
            await expect(client.adjustBalance({childId: account._id!, amount: -20})).rejects.toThrow(
                "Adjustment cannot make the balance negative",
            );
            expect(account.balanceLastUpdated).toBe(checkpoint);
            expect(mockRequests).toHaveLength(initialTransactionCount);
        } finally {
            mockChildren.splice(initialChildCount);
            mockRequests.splice(initialTransactionCount);
            jest.useRealTimers();
        }
    });
});
