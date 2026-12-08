declare const guardianAccountDtoBrand: unique symbol;

/**
 * Browser-facing guardian (adult) account payload after auth or session restore.
 * Branded so a password-bearing `UserRecord` is not assignable to this type.
 * The brand is a symbol key and is omitted by `JSON.stringify` / `Response.json`.
 */
export type GuardianAccountDto = {
    readonly [guardianAccountDtoBrand]: "GuardianAccountDto";
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
};

/** Shared brand token for constructing DTOs by copy in the auth mapper. */
export const guardianAccountDtoBrandKey: typeof guardianAccountDtoBrand = guardianAccountDtoBrand;
