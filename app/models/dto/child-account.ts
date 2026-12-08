declare const childAccountDtoBrand: unique symbol;

/**
 * Browser-facing child-account payload.
 * Branded so persisted records are not assignable to this type; build via mapper copy.
 * The brand is a symbol key and is omitted by `JSON.stringify` / `Response.json`.
 *
 * Wire field names currently match the record for compatibility; treat this type as
 * the contract the browser may read. Never includes password material.
 */
export type ChildAccountDto = {
    readonly [childAccountDtoBrand]: "ChildAccountDto";
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
    parentId: string;
    balance: number;
    balanceLastUpdated: Date;
    interest: number;
};

/** Shared brand token for constructing DTOs by copy in the child-account mapper. */
export const childAccountDtoBrandKey: typeof childAccountDtoBrand = childAccountDtoBrand;
