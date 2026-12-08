import type {ChildAccount} from "@models/child-account";
import type {IUser} from "@models/user";

export type {ApiError, ApiErrorBody} from "@models/api-error";
export {isApiError} from "@models/api-error";

export interface LoginData {
    username: string;
    password: string;
}

export interface GuardianRegistrationData extends LoginData {
    displayName: string;
}

export type AuthenticatedUser = IUser;
export type AuthenticatedChildAccount = ChildAccount;
export type AuthenticatedAccount = AuthenticatedUser | AuthenticatedChildAccount;
