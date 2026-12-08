import {IUser} from "@models/user";
import type {
    CreateChildAccountCommand,
    UpdateChildAccountCommand,
} from "@models/commands/child-account";

/**
 * Persisted child-account projection (practice balance + growth settings).
 * Browser mutations should use CreateChildAccountCommand / UpdateChildAccountCommand.
 */
export interface ChildAccount extends IUser {
    parentId: string;
    balance: number;
    balanceLastUpdated: Date;
    interest: number;
}

/** @deprecated Prefer CreateChildAccountCommand. */
export type CreateChildAccountInput = CreateChildAccountCommand;

export type {CreateChildAccountCommand, UpdateChildAccountCommand};
