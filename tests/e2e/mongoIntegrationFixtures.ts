import fixturesJson from "./mongo-integration-fixtures.json";

export type MongoIntegrationChildFixture = {
    key: "primary" | "spend" | "adjustment" | "growth";
    id: string;
    username: string;
    displayName: string;
    balance: number;
    interest: number;
    balanceAgeDays: number;
};

export type MongoIntegrationFixtures = {
    fixtureKey: string;
    password: string;
    registeredGuardianUsername: string;
    parent: {
        id: string;
        username: string;
        displayName: string;
    };
    children: MongoIntegrationChildFixture[];
};

export const mongoIntegrationFixtures = fixturesJson as MongoIntegrationFixtures;

export function mongoIntegrationChild(key: MongoIntegrationChildFixture["key"]) {
    const child = mongoIntegrationFixtures.children.find((entry) => entry.key === key);
    if (!child) {
        throw new Error(`Unknown Mongo integration child key: ${key}`);
    }
    return child;
}

export const mongoIntegrationPassword = mongoIntegrationFixtures.password;
export const mongoIntegrationParent = mongoIntegrationFixtures.parent;
export const mongoIntegrationPrimaryChild = mongoIntegrationChild("primary");
export const mongoIntegrationSpendChild = mongoIntegrationChild("spend");
export const mongoIntegrationAdjustmentChild = mongoIntegrationChild("adjustment");
export const mongoIntegrationGrowthChild = mongoIntegrationChild("growth");
export const mongoIntegrationRegisteredGuardianUsername =
    mongoIntegrationFixtures.registeredGuardianUsername;
