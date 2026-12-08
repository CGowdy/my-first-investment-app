import {MongoClient, ObjectId} from "mongodb";
import bcrypt from "bcryptjs";
import {
    fixtures,
    requiredIntegrationEnv,
    reservedUsernames,
    resolveMongoUri,
} from "./lib/mongo-integration-env.mjs";

const databaseName = requiredIntegrationEnv();
const client = new MongoClient(resolveMongoUri());
const parentId = new ObjectId(fixtures.parent.id);
const passwordHash = await bcrypt.hash(fixtures.password, 12);

const today = new Date();
today.setUTCHours(12, 0, 0, 0);

function checkpointFor(child) {
    const checkpoint = new Date(today);
    checkpoint.setUTCDate(checkpoint.getUTCDate() - child.balanceAgeDays);
    return checkpoint;
}

try {
    const database = client.db(databaseName);
    const users = database.collection("users");
    const childAccounts = database.collection("childaccounts");
    const transactions = database.collection("transactions");

    await users.createIndex({username: 1}, {unique: true, name: "users_username_unique"});

    const collidingAccounts = await users.find({
        username: {$in: reservedUsernames()},
        fixtureKey: {$ne: fixtures.fixtureKey},
    }).toArray();
    const foreignCollisions = collidingAccounts.filter(
        (account) => account.username !== fixtures.registeredGuardianUsername,
    );
    if (foreignCollisions.length > 0) {
        const names = foreignCollisions.map((account) => account.username).join(", ");
        throw new Error(
            `Refusing to seed Mongo integration fixtures; reserved username(s) already exist without fixtureKey=${fixtures.fixtureKey}: ${names}`,
        );
    }

    await users.deleteOne({username: fixtures.registeredGuardianUsername});

    const userWrites = [
        {
            replaceOne: {
                filter: {_id: parentId},
                replacement: {
                    _id: parentId,
                    username: fixtures.parent.username,
                    passwordHash,
                    displayName: fixtures.parent.displayName,
                    isChildAccount: false,
                    fixtureKey: fixtures.fixtureKey,
                },
                upsert: true,
            },
        },
        ...fixtures.children.map((child) => {
            const childObjectId = new ObjectId(child.id);
            return {
                replaceOne: {
                    filter: {_id: childObjectId.toHexString()},
                    replacement: {
                        _id: childObjectId.toHexString(),
                        username: child.username,
                        passwordHash,
                        displayName: child.displayName,
                        isChildAccount: true,
                        fixtureKey: fixtures.fixtureKey,
                    },
                    upsert: true,
                },
            };
        }),
    ];
    await users.bulkWrite(userWrites);

    await childAccounts.bulkWrite(
        fixtures.children.map((child) => {
            const childObjectId = new ObjectId(child.id);
            return {
                replaceOne: {
                    filter: {_id: childObjectId},
                    replacement: {
                        _id: childObjectId,
                        username: child.username,
                        displayName: child.displayName,
                        isChildAccount: true,
                        parentId: parentId.toHexString(),
                        balance: child.balance,
                        balanceLastUpdated: checkpointFor(child),
                        interest: child.interest,
                        fixtureKey: fixtures.fixtureKey,
                    },
                    upsert: true,
                },
            };
        }),
    );

    await transactions.deleteMany({
        $or: [
            {childId: {$in: fixtures.children.map((child) => child.id)}},
            {fixtureKey: {$regex: `^${fixtures.fixtureKey}`}},
        ],
    });

    const adminApproved = 3;
    await transactions.insertMany(
        fixtures.children.map((child) => ({
            childId: child.id,
            originalBalance: 0,
            finalBalance: child.balance,
            date: checkpointFor(child),
            amount: child.balance,
            reason: "Account Creation - Initial balance",
            approved: adminApproved,
            actorId: parentId.toHexString(),
            fixtureKey: `${fixtures.fixtureKey}-opening-${child.key}`,
        })),
    );

    console.log(`MongoDB integration fixtures are ready in database ${databaseName}`);
} finally {
    await client.close();
}
