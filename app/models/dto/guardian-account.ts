/** Runtime + type brand so a password-bearing `UserRecord` is not assignable to this DTO. */
export const guardianAccountDtoBrandKey: unique symbol = Symbol("GuardianAccountDto");

/**
 * Browser-facing guardian (adult) account payload after auth or session restore.
 * Branded so a password-bearing `UserRecord` is not assignable to this type.
 * The brand is a symbol key and is omitted by `JSON.stringify` / `Response.json`.
 */
export type GuardianAccountDto = {
    readonly [guardianAccountDtoBrandKey]: "GuardianAccountDto";
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
};
