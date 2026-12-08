/**
 * Persisted login identity row (users collection).
 * Includes passwordHash for server/mock verification only — never send to the browser.
 */
export interface UserRecord {
    _id?: string;
    username: string;
    displayName: string;
    passwordHash: string;
    isChildAccount?: boolean;
}

/** @deprecated Prefer UserRecord. */
export type StoredUser = UserRecord;
