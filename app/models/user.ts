import type {GuardianAccountDto} from "@models/dto/guardian-account";
import type {UserRecord} from "@models/records/user";

/**
 * @deprecated Prefer GuardianAccountDto for browser reads and UserRecord for persistence.
 * Kept as the historical shared identity shape (no password) for gradual migration.
 */
export type IUser = GuardianAccountDto;

export type {GuardianAccountDto, UserRecord};
