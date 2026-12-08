/**
 * Browser / API intent to provision a child profile under the signed guardian's family.
 */
export interface CreateChildAccountCommand {
    displayName: string;
    username: string;
    password: string;
    balance: number;
    interest: number;
}

/**
 * Browser / API intent to edit a child profile. Password is optional replacement only.
 */
export interface UpdateChildAccountCommand {
    displayName: string;
    username: string;
    password?: string;
    interest: number;
}
