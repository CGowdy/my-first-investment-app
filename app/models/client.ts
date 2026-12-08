import type {AuthenticatedAccount, GuardianRegistrationData, LoginData} from "@models/auth";
import type {
    CreateChildAccountCommand,
    UpdateChildAccountCommand,
} from "@models/commands/child-account";
import type {
    CreatePurchaseRequestCommand,
    DecidePurchaseRequestCommand,
} from "@models/commands/purchase-request";
import type {TransactionDto} from "@models/dto/transaction";
import {Option} from "@models/option";
import {ChildAccount} from "@models/child-account";
import type {ChildReport} from "@models/child-report";

export default interface IClient {
    auth(userData: LoginData, options?:Option): Promise<AuthenticatedAccount | null>;
    registerGuardian(registration: GuardianRegistrationData): Promise<AuthenticatedAccount>;
    getSession(): Promise<AuthenticatedAccount | null>;
    logout(): Promise<void>;

    //Child CRUD
    addChildUser(childData: CreateChildAccountCommand, options?:Option): Promise<ChildAccount | null>;
    updateChildAccount(childId: string, childData: UpdateChildAccountCommand, options?:Option): Promise<ChildAccount>;
    deleteChildAccount(childId: string, options?:Option): Promise<void>;
    getChildAccount(childUserId: string): Promise<ChildAccount>;
    getChildAccounts(parentId: string, options?:Option): Promise<ChildAccount[]|null>;
    getChildReport(childUserId: string): Promise<ChildReport>;

    // Purchase-request commands (intent only) and TransactionDto responses
    sendRequest(command: CreatePurchaseRequestCommand, options?:Option): Promise<TransactionDto[]>;
    getPendingRequestsForChild(childUserId: string, options?:Option): Promise<TransactionDto[]>;
    getPendingRequestsForParent(parentUserId: string, options?:Option): Promise<TransactionDto[]>;
    approveRequest(command: DecidePurchaseRequestCommand, options?:Option): Promise<TransactionDto[]>;
    rejectRequest(command: DecidePurchaseRequestCommand, options?:Option): Promise<TransactionDto[]>;
    adjustBalance(childUserId: string, adjustment: number, options?:Option): Promise<ChildAccount>;
    setBalance(childUserId: string, balance: number, options?:Option): Promise<ChildAccount>;

}
