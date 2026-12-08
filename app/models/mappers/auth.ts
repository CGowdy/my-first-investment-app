import type {GuardianAccountDto} from "@models/dto/guardian-account";
import type {UserRecord} from "@models/records/user";

/**
 * Maps a persisted login identity to the browser-facing guardian DTO.
 * Strips passwordHash so credential material never crosses the API boundary.
 */
export function toGuardianAccountDto(user: UserRecord): GuardianAccountDto {
    const dto: GuardianAccountDto = {
        username: user.username,
        displayName: user.displayName,
        isChildAccount: user.isChildAccount ?? false,
    };
    if (user._id !== undefined) dto._id = user._id;
    return dto;
}
