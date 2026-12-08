/** Runtime + type brand so persisted child records are not assignable to this DTO. */
export const childAccountDtoBrandKey: unique symbol = Symbol("ChildAccountDto");

/**
 * Browser-facing child-account payload.
 * Branded so persisted records are not assignable to this type; build via mapper copy.
 * The brand is a symbol key and is omitted by `JSON.stringify` / `Response.json`.
 *
 * Wire field names currently match the record for compatibility; treat this type as
 * the contract the browser may read. Never includes password material.
 */
export type ChildAccountDto = {
    readonly [childAccountDtoBrandKey]: "ChildAccountDto";
    _id?: string;
    username: string;
    displayName: string;
    isChildAccount?: boolean;
    parentId: string;
    balance: number;
    balanceLastUpdated: Date;
    interest: number;
};
