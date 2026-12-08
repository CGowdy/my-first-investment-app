import {MongoClient, ObjectId} from "mongodb";
import {
    fixtures,
    requiredIntegrationEnv,
    reservedChildIds,
    reservedUsernames,
    resolveMongoUri,
} from "./lib/mongo-integration-env.mjs";

const databaseName = requiredIntegrationEnv();
const client = new MongoClient(resolveMongoUri());
const childIds = reservedChildIds();
const reservedIds = [fixtures.parent.id, ...childIds];

try {
    const database = client.db(databaseName);
    const users = database.collection("users");
    const childAccounts = database.collection("childaccounts");
    const transactions = database.collection("transactions");

    const transactionResult = await transactions.deleteMany({
        $or: [
            {childId: {$in: childIds}},
            {actorId: {$in: reservedIds}},
            {fixtureKey: {$regex: `^${fixtures.fixtureKey}`}},
        ],
    });

    const childResult = await childAccounts.deleteMany({
        $or: [
            {fixtureKey: fixtures.fixtureKey},
            {_id: {$in: childIds.map((id) => new ObjectId(id))}},
        ],
    });

    const userResult = await users.deleteMany({
        $or: [
            {fixtureKey: fixtures.fixtureKey},
            {username: {$in: reservedUsernames()}},
            {_id: new ObjectId(fixtures.parent.id)},
            {_id: {$in: childIds}},
        ],
    });

    console.log(
        `MongoDB integration fixtures were removed from ${databaseName}`
        + ` (users=${userResult.deletedCount}, childaccounts=${childResult.deletedCount}, transactions=${transactionResult.deletedCount})`,
    );
} finally {
    await client.close();
}
