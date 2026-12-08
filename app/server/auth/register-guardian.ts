import type {RegisterGuardianCommand} from "@models/commands/auth";
import type {GuardianAccountDto} from "@models/dto/guardian-account";
import {toGuardianAccountDto} from "@models/mappers/auth";
import type {UserRecord} from "@models/records/user";
import {
    Collection,
    ensureUserUsernameUniqueIndex,
    findOne,
    insertOneOrThrow,
    isDuplicateKeyError,
} from "@server/database/mongodb";
import {hashPassword} from "./password";
import {assertSessionConfigured, createSession} from "./session";

export type GuardianRegistrationResult =
    | {ok: true; account: GuardianAccountDto}
    | {ok: false; reason: "USERNAME_TAKEN"};

export async function registerGuardian(
    registration: RegisterGuardianCommand,
): Promise<GuardianRegistrationResult> {
    assertSessionConfigured();
    await ensureUserUsernameUniqueIndex();

    const existingUser = (await findOne<UserRecord>(Collection.Users, {
        username: registration.username,
    }))?.document;
    if (existingUser) return {ok: false, reason: "USERNAME_TAKEN"};

    const user: Omit<UserRecord, "_id"> = {
        username: registration.username,
        displayName: registration.displayName,
        passwordHash: await hashPassword(registration.password),
        isChildAccount: false,
    };

    try {
        const result = await insertOneOrThrow(Collection.Users, user);
        const account = toGuardianAccountDto({
            _id: result.insertedId,
            username: user.username,
            displayName: user.displayName,
            passwordHash: user.passwordHash,
            isChildAccount: false,
        });

        await createSession({
            userId: result.insertedId,
            familyId: result.insertedId,
            role: "guardian",
        });
        return {ok: true, account};
    } catch (error) {
        if (isDuplicateKeyError(error)) return {ok: false, reason: "USERNAME_TAKEN"};
        throw error;
    }
}
