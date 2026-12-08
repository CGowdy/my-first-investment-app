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

export default interface IClient {
    auth(command: LoginCommand, options?: Option): Promise<AuthenticatedAccount | null>;
    registerGuardian(command: RegisterGuardianCommand): Promise<AuthenticatedAccount>;
    getSession(): Promise<AuthenticatedAccount | null>;
    logout(): Promise<void>;

    // Child CRUD — commands in, ChildAccountDto out
    addChildUser(command: CreateChildAccountCommand, options?: Option): Promise<ChildAccountDto | null>;
    updateChildAccount(childId: string, command: UpdateChildAccountCommand, options?: Option): Promise<ChildAccountDto>;
    deleteChildAccount(childId: string, options?: Option): Promise<void>;
    getChildAccount(childUserId: string): Promise<ChildAccountDto>;
    getChildAccounts(parentId: string, options?: Option): Promise<ChildAccountDto[] | null>;
    getChildReport(childUserId: string): Promise<ChildReport>;

    // Purchase-request commands (intent only) and TransactionDto responses
    sendRequest(command: CreatePurchaseRequestCommand, options?: Option): Promise<TransactionDto[]>;
    getPendingRequestsForChild(childUserId: string, options?: Option): Promise<TransactionDto[]>;
    getPendingRequestsForParent(parentUserId: string, options?: Option): Promise<TransactionDto[]>;
    approveRequest(command: DecidePurchaseRequestCommand, options?: Option): Promise<TransactionDto[]>;
    rejectRequest(command: DecidePurchaseRequestCommand, options?: Option): Promise<TransactionDto[]>;
    adjustBalance(command: AdjustChildBalanceCommand, options?: Option): Promise<ChildAccountDto>;
    setBalance(command: SetChildBalanceCommand, options?: Option): Promise<ChildAccountDto>;
}
