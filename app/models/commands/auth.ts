/**
 * Browser / IClient intent to sign in. Matches the HTTP body fields
 * validated by `parseLoginData`. Credentials are never echoed in responses.
 */
export interface LoginCommand {
    username: string;
    password: string;
}

/**
 * Browser / API intent to self-register a guardian family admin.
 * Password is accepted once for hashing; responses use GuardianAccountDto only.
 */
export interface RegisterGuardianCommand {
    username: string;
    displayName: string;
    password: string;
}
