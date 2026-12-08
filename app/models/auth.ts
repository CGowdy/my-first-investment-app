import type {LoginCommand, RegisterGuardianCommand} from "@models/commands/auth";
import type {ChildAccountDto} from "@models/dto/child-account";
import type {GuardianAccountDto} from "@models/dto/guardian-account";

export type {ApiError, ApiErrorBody} from "@models/api-error";
export {isApiError} from "@models/api-error";

export type {LoginCommand, RegisterGuardianCommand};
export type {ChildAccountDto, GuardianAccountDto};

/** @deprecated Prefer LoginCommand. */
export type LoginData = LoginCommand;

/** @deprecated Prefer RegisterGuardianCommand. */
export type GuardianRegistrationData = RegisterGuardianCommand;

export type AuthenticatedUser = GuardianAccountDto;
export type AuthenticatedChildAccount = ChildAccountDto;
export type AuthenticatedAccount = AuthenticatedUser | AuthenticatedChildAccount;
