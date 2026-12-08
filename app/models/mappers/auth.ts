import {guardianAccountDtoBrandKey, type GuardianAccountDto} from "@models/dto/guardian-account";
import type {UserRecord} from "@models/records/user";

type GuardianAccountFields = {
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
};

/**
 * Builds a branded guardian DTO by copying only allowlisted fields.
 * Callers must not cast a `UserRecord` into this shape.
 */
export function createGuardianAccountDto(fields: GuardianAccountFields): GuardianAccountDto {
    const dto: GuardianAccountDto = {
        [guardianAccountDtoBrandKey]: "GuardianAccountDto",
        username: fields.username,
        displayName: fields.displayName,
        isChildAccount: fields.isChildAccount ?? false,
    };
    if (fields._id !== undefined) dto._id = fields._id;
    return dto;
}

/**
 * Maps a persisted login identity to the browser-facing guardian DTO.
 * Copies allowlisted fields only so passwordHash cannot cross the API boundary.
 */
export function toGuardianAccountDto(user: UserRecord): GuardianAccountDto {
    return createGuardianAccountDto({
        _id: user._id,
        username: user.username,
        displayName: user.displayName,
        isChildAccount: user.isChildAccount,
    });
}
