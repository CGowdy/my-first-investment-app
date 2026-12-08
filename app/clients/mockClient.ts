import IClient from '@models/client';
import type {AuthenticatedAccount, LoginCommand, RegisterGuardianCommand} from "@models/auth";
import type {
    AdjustChildBalanceCommand,
    CreateChildAccountCommand,
    SetChildBalanceCommand,
    UpdateChildAccountCommand,
} from "@models/commands/child-account";
import type {
    CreatePurchaseRequestCommand,
    DecidePurchaseRequestCommand,
} from "@models/commands/purchase-request";
import type {ChildAccountDto} from "@models/dto/child-account";
import type {TransactionDto} from "@models/dto/transaction";
import type {ChildReport} from "@models/child-report";
import {createGuardianAccountDto, toGuardianAccountDto} from "@models/mappers/auth";
import {createChildAccountDto, toChildAccountDto, toChildAccountDtoList} from "@models/mappers/child-account";
import {toTransactionDtoList} from "@models/mappers/transaction";
import type {ChildAccountRecord} from "@models/records/child-account";
import {ApprovalStatus, type TransactionRecord} from "@models/records/transaction";
import type {UserRecord} from "@models/records/user";
import {Option} from "@models/option";
import {guid} from '../helper-functions';
import {compare, hash} from "bcryptjs";
import {approvePurchaseRequest, createPurchaseRequest, denyPurchaseRequest} from "../domain/purchase-request";
import {createBalanceAdjustment} from "../domain/balance-adjustment";
import {createChildAccountRecords, parseCreateChildAccount} from "../domain/child-account-provisioning";
import {applyChildAccountProfileUpdate, parseUpdateChildAccount} from "../domain/child-account-profile";
import {buildChildReport} from "../domain/child-report";
import {createGrowthAccrual, GROWTH_ACTOR_ID, type GrowthAccrualDecision} from "../domain/growth-accrual";
import {createLedgerBalances} from "../domain/ledger-entry";
import {parseGuardianRegistration} from "../domain/guardian-registration";


type MockUser = UserRecord;

const mockPasswordHash = "$2b$12$198GTcO3AK1lq.dt7ZNZV.gdHaOlhOB23msT2Ga0MwALWj2WhdDFm";
const manualTestPasswordHash = "$2b$12$5mTxvwSKsTjEB1FtLcp.EOy5F4OKTNqCVDfXaD5p0MT9/EEtMO.Mu";
const demoStateStorageKey = "my-first-investment-demo-state-v2";
const demoSessionStorageKey = "my-first-investment-demo-session-v2";

type MockState = {
    users: MockUser[];
    children: ChildAccountRecord[];
    requests: TransactionRecord[];
};

function openingLedgerEntry(
    id: string,
    childId: string,
    balance: number,
    familyId: string,
    date: Date,
    reason = "Account Creation - Initial balance",
): TransactionRecord {
    return {
        _id: id,
        childId,
        amount: balance,
        ...createLedgerBalances(0, balance),
        reason,
        approved: ApprovalStatus.AdminApproved,
        date,
        actorId: familyId,
    };
}

function createInitialState(): MockState {
    const now = Date.now();
    const openedAt = new Date(now - 90 * 86_400_000);
    return {
        children: [
            {_id: "2", username: 'child1', displayName: 'Child 1', parentId: "1", balance: 250, balanceLastUpdated: new Date(), interest: 12},
            {_id: "123", username: 'child2', displayName: 'Child 2', parentId: "1", balance: 1150, balanceLastUpdated: new Date(), interest: 12},
            {_id: "manual-child", username: 'test-child', displayName: 'Test Child', parentId: "manual-parent", balance: 100, balanceLastUpdated: new Date(), interest: 5},
            {_id: "demo-maya", username: 'demo-maya', displayName: 'Maya', parentId: "demo-parent", balance: 250, balanceLastUpdated: new Date(), interest: 12},
            {_id: "demo-theo", username: 'demo-theo', displayName: 'Theo', parentId: "demo-parent", balance: 1150, balanceLastUpdated: new Date(), interest: 7},
        ],
        users: [
            {_id: "1", username: 'parent1', passwordHash: mockPasswordHash, displayName: 'Parent One'},
            {_id: "2", username: 'child1', passwordHash: mockPasswordHash, displayName: 'Child 1', isChildAccount: true},
            {_id: "123", username: 'child2', passwordHash: mockPasswordHash, displayName: 'Child 2', isChildAccount: true},
            {_id: "manual-parent", username: 'test-adult', passwordHash: manualTestPasswordHash, displayName: 'Test Adult', isChildAccount: false},
            {_id: "manual-child", username: 'test-child', passwordHash: manualTestPasswordHash, displayName: 'Test Child', isChildAccount: true},
            {_id: "demo-parent", username: 'demo-parent', passwordHash: mockPasswordHash, displayName: 'Jordan'},
            {_id: "demo-maya", username: 'demo-maya', passwordHash: mockPasswordHash, displayName: 'Maya', isChildAccount: true},
            {_id: "demo-theo", username: 'demo-theo', passwordHash: mockPasswordHash, displayName: 'Theo', isChildAccount: true},
        ],
        requests: [
            openingLedgerEntry("opening-child1", "2", 250, "1", openedAt),
            openingLedgerEntry("opening-child2", "123", 1150, "1", openedAt),
            openingLedgerEntry("opening-manual-child", "manual-child", 100, "manual-parent", openedAt, "Manual test account - initial balance"),
            openingLedgerEntry("opening-demo-maya", "demo-maya", 275.32, "demo-parent", new Date(now - 40 * 86_400_000)),
            openingLedgerEntry("opening-demo-theo", "demo-theo", 1136.87, "demo-parent", new Date(now - 70 * 86_400_000)),
            {_id: "demo-pending-maya", childId: "demo-maya", amount: 24.50, reason: "A family pass for the science museum", approved: ApprovalStatus.Pending, date: new Date(now - 3_600_000), actorId: "demo-maya"},
            {_id: "demo-pending-theo", childId: "demo-theo", amount: 39, reason: "A new skateboard helmet", approved: ApprovalStatus.Pending, date: new Date(now - 86_400_000), actorId: "demo-theo"},
            {_id: "demo-growth-maya", childId: "demo-maya", amount: 2.68, ...createLedgerBalances(275.32, 278), reason: "Simulated growth: 30 days at 12% annual", approved: ApprovalStatus.AdminApproved, date: new Date(now - 8 * 86_400_000), actorId: GROWTH_ACTOR_ID},
            {_id: "demo-spending-maya", childId: "demo-maya", amount: 28, ...createLedgerBalances(278, 250), reason: "Art supplies for a weekend project", approved: ApprovalStatus.Approved, approvedAt: new Date(now - 6 * 86_400_000), date: new Date(now - 6 * 86_400_000), actorId: "demo-parent"},
            {_id: "demo-growth-theo", childId: "demo-theo", amount: 13.13, ...createLedgerBalances(1136.87, 1150), reason: "Simulated growth: 60 days at 7% annual", approved: ApprovalStatus.AdminApproved, date: new Date(now - 10 * 86_400_000), actorId: GROWTH_ACTOR_ID},
        ],
    };
}

function storage(): Storage | null {
    if (process.env.NODE_ENV === "test" || typeof window === "undefined") return null;
    return window.sessionStorage;
}

function loadStoredState(): MockState | null {
    try {
        const rawState = storage()?.getItem(demoStateStorageKey);
        if (!rawState) return null;
        const parsed = JSON.parse(rawState) as MockState;
        parsed.children.forEach(child => child.balanceLastUpdated = new Date(child.balanceLastUpdated));
        parsed.requests.forEach(request => {
            request.date = new Date(request.date);
            if (request.approvedAt) request.approvedAt = new Date(request.approvedAt);
        });
        return parsed;
    } catch {
        return null;
    }
}

const initialState = loadStoredState() ?? createInitialState();

export const mockChildren: ChildAccountRecord[] = initialState.children;
export const mockUsers: MockUser[] = initialState.users;
export const mockRequests: TransactionRecord[] = initialState.requests;

function persistMockState(): void {
    try {
        storage()?.setItem(demoStateStorageKey, JSON.stringify({users: mockUsers, children: mockChildren, requests: mockRequests}));
    } catch {}
}

function persistSession(session: AuthenticatedAccount | null): void {
    try {
        if (session) storage()?.setItem(demoSessionStorageKey, JSON.stringify(session));
        else storage()?.removeItem(demoSessionStorageKey);
    } catch {}
}

function loadStoredSession(): AuthenticatedAccount | null {
    try {
        const rawSession = storage()?.getItem(demoSessionStorageKey);
        if (!rawSession) return null;
        const parsed = JSON.parse(rawSession) as Record<string, unknown>;
        // Rebuild through DTO builders so stored extras (e.g. passwordHash) cannot re-enter session state.
        if (parsed.isChildAccount) {
            if (
                typeof parsed.username !== "string"
                || typeof parsed.displayName !== "string"
                || typeof parsed.parentId !== "string"
                || typeof parsed.balance !== "number"
                || typeof parsed.interest !== "number"
                || parsed.balanceLastUpdated === undefined
                || parsed.balanceLastUpdated === null
            ) {
                return null;
            }
            const balanceLastUpdated = new Date(parsed.balanceLastUpdated as string | number | Date);
            if (Number.isNaN(balanceLastUpdated.getTime())) return null;
            return createChildAccountDto({
                _id: typeof parsed._id === "string" ? parsed._id : undefined,
                username: parsed.username,
                displayName: parsed.displayName,
                parentId: parsed.parentId,
                balance: parsed.balance,
                balanceLastUpdated,
                interest: parsed.interest,
            });
        }
        if (typeof parsed.username !== "string" || typeof parsed.displayName !== "string") return null;
        return createGuardianAccountDto({
            _id: typeof parsed._id === "string" ? parsed._id : undefined,
            username: parsed.username,
            displayName: parsed.displayName,
            isChildAccount: false,
        });
    } catch {
        return null;
    }
}

function canAccessMockChild(
    session: AuthenticatedAccount | null,
    child: ChildAccountRecord,
): boolean {
    if (!session?._id) return false;
    if (session.isChildAccount) return session._id === child._id;
    return child.parentId === session._id;
}

function canManageMockFamily(session: AuthenticatedAccount | null, familyId: string): boolean {
    return Boolean(session?._id && !session.isChildAccount && session._id === familyId);
}

function settleMockChildGrowth(child: ChildAccountRecord, asOf: Date, checkpointIfZero = false): ChildAccountRecord {
    const decision = createGrowthAccrual(child, asOf, {checkpointIfZero});
    return applyMockGrowthDecision(child, decision);
}

function applyMockGrowthDecision(child: ChildAccountRecord, decision: GrowthAccrualDecision): ChildAccountRecord {
    if (decision.account !== child) Object.assign(child, decision.account);
    if (decision.transaction) mockRequests.push({...decision.transaction, _id: guid()});
    persistMockState();
    return child;
}

export default class MockClient implements IClient {
    private session: AuthenticatedAccount | null = loadStoredSession();

    async registerGuardian(value: RegisterGuardianCommand): Promise<AuthenticatedAccount> {
        const registration = parseGuardianRegistration(value);
        if (!registration) throw new Error("Enter a username, display name, and non-empty password");
        if (mockUsers.some(user => user.username === registration.username)) {
            throw new Error("Username is already in use");
        }

        const guardian: MockUser = {
            _id: guid(),
            username: registration.username,
            displayName: registration.displayName,
            passwordHash: await hash(registration.password, 12),
            isChildAccount: false,
        };
        mockUsers.push(guardian);
        persistMockState();
        this.session = toGuardianAccountDto(guardian);
        persistSession(this.session);
        return this.session;
    }

    async auth(userData: LoginCommand): Promise<AuthenticatedAccount | null> {
        const user = mockUsers.find(candidate => candidate.username === userData.username);
        if (!user || !await compare(userData.password, user.passwordHash)) return null;
        // Mirror POST /api/auth: role comes from UserRecord.isChildAccount; child binds by _id.
        if (user.isChildAccount) {
            const child = mockChildren.find(candidate => candidate._id === user._id);
            if (!child) return null;
            settleMockChildGrowth(child, new Date());
            this.session = toChildAccountDto(child);
        } else {
            this.session = toGuardianAccountDto(user);
        }
        persistSession(this.session);
        return this.session;
    }

    getSession(): Promise<AuthenticatedAccount | null> {
        if (this.session?.isChildAccount && this.session._id) {
            const child = mockChildren.find(candidate => candidate._id === this.session?._id);
            if (child) this.session = toChildAccountDto(settleMockChildGrowth(child, new Date()));
        }
        return Promise.resolve(this.session);
    }

    logout(): Promise<void> {
        this.session = null;
        persistSession(null);
        return Promise.resolve();
    }

    resetDemo(): Promise<void> {
        const resetState = createInitialState();
        mockUsers.splice(0, mockUsers.length, ...resetState.users);
        mockChildren.splice(0, mockChildren.length, ...resetState.children);
        mockRequests.splice(0, mockRequests.length, ...resetState.requests);
        this.session = null;
        try {
            storage()?.removeItem(demoStateStorageKey);
            storage()?.removeItem(demoSessionStorageKey);
        } catch {}
        return Promise.resolve();
    }

    //Child CRUD
    async addChildUser(childData: CreateChildAccountCommand): Promise<ChildAccountDto | null> {
        if (!this.session?._id || this.session.isChildAccount) throw new Error("Guardian access required");
        const requestData = parseCreateChildAccount(childData);
        if (!requestData) throw new Error("Invalid child account");
        if (mockUsers.some(user => user.username === requestData.username)) {
            throw new Error("Username is already in use");
        }

        const records = createChildAccountRecords({
            childId: guid(),
            familyId: this.session._id,
            username: requestData.username,
            displayName: requestData.displayName,
            passwordHash: await hash(requestData.password, 12),
            balance: requestData.balance,
            interest: requestData.interest,
            createdAt: new Date(),
        });
        mockUsers.push(records.user);
        mockChildren.push(records.childAccount);
        mockRequests.push({...records.openingTransaction, _id: guid()});
        persistMockState();
        return toChildAccountDto(records.childAccount);
    }

    async updateChildAccount(childId: string, childData: UpdateChildAccountCommand): Promise<ChildAccountDto> {
        const child = mockChildren.find(candidate => candidate._id === childId);
        if (!child || !this.session?._id || this.session.isChildAccount || child.parentId !== this.session._id) {
            throw new Error("Child account not found");
        }

        const update = parseUpdateChildAccount(childData);
        if (!update) throw new Error("Enter valid child account details");
        if (mockUsers.some(user => user._id !== childId && user.username === update.username)) {
            throw new Error("Username is already in use");
        }

        const user = mockUsers.find(candidate => candidate._id === childId);
        if (!user) throw new Error("Child account not found");

        Object.assign(user, {
            displayName: update.displayName,
            username: update.username,
            ...(update.password ? {passwordHash: await hash(update.password, 12)} : {}),
        });
        const settledChild = settleMockChildGrowth(child, new Date(), true);
        Object.assign(child, applyChildAccountProfileUpdate(settledChild, update));
        persistMockState();
        return toChildAccountDto(child);
    }

    getChildAccounts(parentId: string): Promise<ChildAccountDto[] | null> {
        if (!canManageMockFamily(this.session, parentId)) {
            return Promise.resolve(null);
        }
        return Promise.resolve(toChildAccountDtoList(mockChildren
            .filter(child => child.parentId === parentId)
            .map(child => settleMockChildGrowth(child, new Date()))));
    }

    deleteChildAccount(childId: string): Promise<void> {
        const userIndex = mockUsers.findIndex(user => user._id === childId);
        mockUsers.splice(userIndex, 1);
        persistMockState();
        return Promise.resolve();
    }

    // Purchase-request commands → persisted records → browser DTOs
    getPendingRequestsForChild(userId: string, options?: Option): Promise<TransactionDto[]> {
        return new Promise((resolve, reject) => {
            if (options?.error) reject(new Error(options.error));
            const child = mockChildren.find(child => child._id === userId);
            if (!child) reject(new Error(`User with id ${userId} not found`));
            if (child) {
                resolve(toTransactionDtoList(mockRequests.filter(
                    request => request.childId === child._id && request.approved === ApprovalStatus.Pending,
                )));
            }
        });
    }

    getPendingRequestsForParent(parentUserId: string, options?: Option): Promise<TransactionDto[]> {
        return new Promise((resolve, reject) => {
            if (options?.error) reject(new Error(options.error));
            const parent = mockUsers.find(user => user._id === parentUserId);
            if (!parent) reject(new Error(`User with id ${parentUserId} not found`));
            resolve(toTransactionDtoList(mockRequests.filter(request =>
                mockChildren.filter(child => child.parentId === parentUserId).map(child => child._id).includes(request.childId)
                && request.approved === ApprovalStatus.Pending)));
        });
    }

    sendRequest(command: CreatePurchaseRequestCommand, options?: Option): Promise<TransactionDto[]> {
        return new Promise((resolve, reject) => {
            if (options?.error) {
                reject(new Error(options.error));
                return;
            }
            const child = mockChildren.find(candidate => candidate._id === command.childId);
            const canSubmit = child && this.session?._id && (
                (this.session.isChildAccount && this.session._id === child._id)
                || (!this.session.isChildAccount && this.session._id === child.parentId)
            );
            if (!child || !canSubmit || !this.session?._id) {
                reject(new Error('Child not found'));
                return;
            }

            const request = createPurchaseRequest({
                amount: command.amount,
                reason: command.reason,
                childId: child._id!,
                actorId: this.session._id,
                requestedAt: new Date(),
            });
            if (!request) {
                reject(new Error("A positive amount and reason are required"));
                return;
            }

            mockRequests.push({...request, _id: guid()});
            persistMockState();
            resolve(toTransactionDtoList(mockRequests.filter(
                candidate => candidate.childId === child._id && candidate.approved === ApprovalStatus.Pending,
            )));
        });
    }

    approveRequest(command: DecidePurchaseRequestCommand, options?: Option): Promise<TransactionDto[]> {
        return new Promise((resolve, reject) => {
            if (options?.error) reject(new Error(options.error));
            const transactionIndex = mockRequests.findIndex(request => request._id === command.requestId);
            if (transactionIndex === -1) {
                reject(new Error(`Transaction with id ${command.requestId} not found`));
                return;
            }
            const transactionToApprove = mockRequests[transactionIndex];
            const child = mockChildren.find(child => child._id === transactionToApprove.childId);
            if (!child?._id || !this.session?._id || this.session.isChildAccount || child.parentId !== this.session._id) {
                reject(new Error('Request not found'));
                return;
            }
            const approvedAt = new Date();
            const growth = createGrowthAccrual(child, approvedAt, {checkpointIfZero: true});
            const decision = approvePurchaseRequest(transactionToApprove, growth.account, this.session._id, approvedAt);
            if (!decision.ok) {
                reject(new Error(decision.reason));
                return;
            }
            applyMockGrowthDecision(child, growth);
            Object.assign(transactionToApprove, decision.transaction);
            child.balance = decision.balance;
            persistMockState();
            resolve(toTransactionDtoList(mockRequests.filter(request =>
                mockChildren.some(candidate => candidate.parentId === child.parentId && candidate._id === request.childId)
                && request.approved === ApprovalStatus.Pending)));
        });
    }

    rejectRequest(command: DecidePurchaseRequestCommand, options?: Option): Promise<TransactionDto[]> {
        return new Promise((resolve, reject) => {
            if (options?.error) {
                reject(new Error(options.error));
                return;
            }
            const transactionIndex = mockRequests.findIndex(request => request._id === command.requestId);
            if (transactionIndex === -1) {
                reject(new Error(`Transaction with id ${command.requestId} not found`));
                return;
            }
            const transactionToReject = mockRequests[transactionIndex];
            const child = mockChildren.find(candidate => candidate._id === transactionToReject.childId);
            if (!child?._id || !this.session?._id || this.session.isChildAccount || child.parentId !== this.session._id) {
                reject(new Error("Request not found"));
                return;
            }

            const decision = denyPurchaseRequest(transactionToReject, this.session._id, new Date());
            if (!decision.ok) {
                reject(new Error(decision.reason));
                return;
            }

            mockRequests[transactionIndex] = {_id: transactionToReject._id, ...decision.transaction};
            persistMockState();
            resolve(toTransactionDtoList(mockRequests.filter(request =>
                mockChildren.some(candidate => candidate.parentId === child.parentId && candidate._id === request.childId)
                && request.approved === ApprovalStatus.Pending)));
        });
    }

    getChildAccount(childUserId: string): Promise<ChildAccountDto> {
        return new Promise((resolve, reject) => {
            const child = mockChildren.find(candidate => candidate._id === childUserId);
            if (!child || !canAccessMockChild(this.session, child)) {
                reject(new Error(`Child with id ${childUserId} not found`));
                return;
            }
            resolve(toChildAccountDto(settleMockChildGrowth(child, new Date())));
        });
    }

    adjustBalance(command: AdjustChildBalanceCommand, options?: Option): Promise<ChildAccountDto> {
        return new Promise((resolve, reject) => {
            if (options?.error) reject(new Error(options.error));
            const child = mockChildren.find(child => child._id === command.childId);
            if (!child || !this.session?._id || this.session.isChildAccount || child.parentId !== this.session._id) {
                reject(new Error(`Child with id ${command.childId} not found`));
                return;
            }
            const recordedAt = new Date();
            const growth = createGrowthAccrual(child, recordedAt, {checkpointIfZero: true});
            const decision = createBalanceAdjustment(growth.account, command.childId, command.amount, this.session._id, recordedAt);
            if (!decision.ok) {
                reject(new Error(decision.reason === "INSUFFICIENT_BALANCE"
                    ? "Adjustment cannot make the balance negative"
                    : "Adjustment must be a non-zero finite number"));
                return;
            }
            applyMockGrowthDecision(child, growth);
            mockRequests.push({...decision.transaction, _id: guid()});
            child.balance = decision.balance;
            persistMockState();
            resolve(toChildAccountDto(child));
        })
    }

    getChildReport(childUserId: string): Promise<ChildReport> {
        const child = mockChildren.find(candidate => candidate._id === childUserId);
        const canAccess = child && this.session?._id && (
            (this.session.isChildAccount && this.session._id === child._id)
            || (!this.session.isChildAccount && this.session._id === child.parentId)
        );
        if (!child || !canAccess) return Promise.reject(new Error("Child account not found"));
        settleMockChildGrowth(child, new Date());
        return Promise.resolve(buildChildReport(mockRequests.filter(request => request.childId === childUserId)));
    }

    async setBalance(command: SetChildBalanceCommand, options?: Option): Promise<ChildAccountDto> {
        if (!Number.isFinite(command.targetBalance) || command.targetBalance < 0 || command.targetBalance > 1_000_000_000) {
            throw new Error("Balance must be a non-negative number");
        }
        const child = mockChildren.find(candidate => candidate._id === command.childId);
        if (!child || !this.session?._id || this.session.isChildAccount || child.parentId !== this.session._id) {
            throw new Error(`Child with id ${command.childId} not found`);
        }
        const settledChild = settleMockChildGrowth(child, new Date(), true);
        const adjustment = command.targetBalance - settledChild.balance;
        if (adjustment === 0) return toChildAccountDto(settledChild);
        return this.adjustBalance({childId: command.childId, amount: adjustment}, options);
    }

}

