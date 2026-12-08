import type {
    AdjustChildBalanceCommand,
    CreateChildAccountCommand,
    SetChildBalanceCommand,
    UpdateChildAccountCommand,
} from "@models/commands/child-account";
import type {ChildAccountDto} from "@models/dto/child-account";
import {
    type ChildAccountRecord,
    type ChildAccount as ChildAccountAlias,
} from "@models/records/child-account";

/**
 * @deprecated Prefer ChildAccountRecord for persistence and ChildAccountDto for browser reads.
 * Kept as an alias of ChildAccountRecord for gradual migration of domain/server call sites.
 */
export type ChildAccount = ChildAccountAlias;

export type {ChildAccountDto, ChildAccountRecord};
export type {
    AdjustChildBalanceCommand,
    CreateChildAccountCommand,
    SetChildBalanceCommand,
    UpdateChildAccountCommand,
};

/** @deprecated Prefer CreateChildAccountCommand. */
export type CreateChildAccountInput = CreateChildAccountCommand;

/** @deprecated Prefer UpdateChildAccountCommand. */
export type UpdateChildAccountInput = UpdateChildAccountCommand;
