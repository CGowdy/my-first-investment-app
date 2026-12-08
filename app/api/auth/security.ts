import type {LoginCommand} from "@models/commands/auth";
import type {ChildAccountDto} from "@models/dto/child-account";
import type {GuardianAccountDto} from "@models/dto/guardian-account";
import {toGuardianAccountDto} from "@models/mappers/auth";
import {toChildAccountDto} from "@models/mappers/child-account";
import type {ChildAccountRecord} from "@models/records/child-account";
import type {UserRecord} from "@models/records/user";

const MAX_USERNAME_LENGTH = 128;
const MAX_PASSWORD_LENGTH = 256;

export function parseLoginData(value: unknown): LoginCommand | null {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return null;
    }

    const candidate = value as Record<string, unknown>;
    if (typeof candidate.username !== "string" || typeof candidate.password !== "string") {
        return null;
    }

    if (
        candidate.username.length < 1
        || candidate.username.length > MAX_USERNAME_LENGTH
        || candidate.password.length < 1
        || candidate.password.length > MAX_PASSWORD_LENGTH
    ) {
        return null;
    }

    return {
        username: candidate.username,
        password: candidate.password,
    };
}

export function toAuthenticatedUser(user: UserRecord): GuardianAccountDto {
    return toGuardianAccountDto(user);
}

export function toAuthenticatedChildAccount(account: ChildAccountRecord): ChildAccountDto {
    return toChildAccountDto(account);
}
