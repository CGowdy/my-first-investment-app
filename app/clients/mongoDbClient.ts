import IClient from "@models/client";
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
import {Option} from "@models/option";
import type {ChildReport} from "@models/child-report";
import {readApiErrorMessage} from "./read-api-error";

type DeleteChildAccountResponse = {deletedCount: number};

export default class MongoDbClient implements IClient {

    async registerGuardian(registration: RegisterGuardianCommand): Promise<AuthenticatedAccount> {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            body: JSON.stringify(registration),
        });
        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Unable to create account"));
        }
        return await response.json() as AuthenticatedAccount;
    }

    async auth(userData: LoginCommand, options?: Option | undefined): Promise<AuthenticatedAccount | null> {
        try {
            const response = await fetch(`/api/auth`, {
                method: "POST",
                body: JSON.stringify(userData),
            });
            if (!response.ok) return null;
            return await response.json() as AuthenticatedAccount;
        } catch (e) {
            console.log(e);
            return null;
        }
    }

    async getSession(): Promise<AuthenticatedAccount | null> {
        try {
            const response = await fetch(`/api/auth`);
            if (!response.ok) return null;
            return await response.json() as AuthenticatedAccount;
        } catch {
            return null;
        }
    }

    async logout(): Promise<void> {
        await fetch(`/api/auth`, {method: "DELETE"});
    }

    async addChildUser(childData: CreateChildAccountCommand, options?: Option | undefined): Promise<ChildAccountDto | null> {
        const response = await fetch("/api/childaccount", {
            method: "POST",
            body: JSON.stringify(childData),
        });
        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Unable to create child account"));
        }
        return await response.json() as ChildAccountDto;
    }

    async updateChildAccount(childId: string, childData: UpdateChildAccountCommand): Promise<ChildAccountDto> {
        const response = await fetch(`/api/childaccount/${childId}`, {
            method: "PATCH",
            body: JSON.stringify(childData),
        });
        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Unable to update child account"));
        }
        return await response.json() as ChildAccountDto;
    }

    async getChildAccounts(parentId: string, options?: Option | undefined): Promise<ChildAccountDto[] | null> {
        try {
            const url = `/api/parent/${parentId}/childaccount`;
            return await this.get<ChildAccountDto[]>(url);
        } catch (e) {
            console.log(e);
            return null;
        }
    }

    async getChildAccount(childUserId: string): Promise<ChildAccountDto> {
        try {
            const response = await this.get<ChildAccountDto>(`/api/childaccount/${childUserId}`);
            return response as ChildAccountDto;
        } catch (e) {
            console.log(e);
            throw e;
        }
    }

    async deleteChildAccount(childId: string, options?: Option | undefined): Promise<void> {
        try {
            const response = await this.delete<DeleteChildAccountResponse>(`/api/childaccount/${childId}`);
            if (response?.deletedCount === 0) console.log('no user deleted');
            return Promise.resolve();
        } catch (e) {
            console.log(e);
            return Promise.resolve();
        }
    }

    sendRequest(command: CreatePurchaseRequestCommand, options?: Option | undefined): Promise<TransactionDto[]> {
        const response = this.post<TransactionDto[]>(
            `/api/childaccount/${command.childId}/transactions`,
            {amount: command.amount, reason: command.reason},
        );
        return response as Promise<TransactionDto[]>;
    }

    getPendingRequestsForChild(userId: string, options?: Option | undefined): Promise<TransactionDto[]> {
        const response = this.get<TransactionDto[]>(`/api/childaccount/${userId}/transactions`);
        return response as Promise<TransactionDto[]>;
    }

    getPendingRequestsForParent(parentUserId: string, options?: Option): Promise<TransactionDto[]> {
        const response = this.get<TransactionDto[]>(`/api/parent/${parentUserId}/transactions`);
        return response as Promise<TransactionDto[]>;
    }

    async approveRequest(command: DecidePurchaseRequestCommand, options?: Option | undefined): Promise<TransactionDto[]> {
        const response = await fetch(`/api/transactions/${command.requestId}/approve`, {
            method: "POST",
        });
        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Unable to approve request"));
        }
        return await response.json() as TransactionDto[];
    }

    rejectRequest(command: DecidePurchaseRequestCommand, options?: Option | undefined): Promise<TransactionDto[]> {
        const response = this.post<TransactionDto[]>(`/api/transactions/${command.requestId}/deny`, {});
        return response as Promise<TransactionDto[]>;
    }

    async adjustBalance(command: AdjustChildBalanceCommand, options?: Option | undefined): Promise<ChildAccountDto> {
        const response = await fetch(`/api/childaccount/${command.childId}/adjustment`, {
            method: "POST",
            body: JSON.stringify({amount: command.amount}),
        });
        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Unable to adjust balance"));
        }
        return await response.json() as ChildAccountDto;
    }

    async getChildReport(childUserId: string): Promise<ChildReport> {
        const response = await fetch(`/api/childaccount/${childUserId}/report`);
        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Unable to load child report"));
        }
        return await response.json() as ChildReport;
    }

    async setBalance(command: SetChildBalanceCommand): Promise<ChildAccountDto> {
        const response = await fetch(`/api/childaccount/${command.childId}/adjustment`, {
            method: "POST",
            body: JSON.stringify({targetBalance: command.targetBalance}),
        });
        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Unable to set balance"));
        }
        return await response.json() as ChildAccountDto;
    }

    private async get<T>(url: string, body?: any, headers?: any): Promise<T | null> {
        try {
            const response = await fetch(url, {
                method: 'GET',
                body: JSON.stringify(body),
                headers: headers
            });
            return await response.json();
        } catch (e) {
            console.log(e);
            return null;
        }
    }

    private async post<T>(url: string, body?: any, headers?: any): Promise<T | null> {
        try {
            const response = await fetch(url, {
                method: 'POST',
                body: JSON.stringify(body),
                headers: headers
            });
            return await response.json();
        } catch (e) {
            console.log(e);
            return null;
        }
    }

    private async put<T>(url: string, body?: any, headers?: any): Promise<T | null> {
        try {
            const response = await fetch(url, {
                method: 'PUT',
                body: JSON.stringify(body),
                headers: headers
            });
            return await response.json();
        } catch (e) {
            console.log(e);
            return null;
        }
    }

    private async delete<T>(url: string, body?: any, headers?: any): Promise<T | null> {
        try {
            const response = await fetch(url, {
                method: 'DELETE',
                body: JSON.stringify(body),
                headers: headers
            });
            return await response.json();
        } catch (e) {
            console.log(e);
            return null;
        }
    }
}
