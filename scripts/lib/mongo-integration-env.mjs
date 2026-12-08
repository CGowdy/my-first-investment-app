import {readFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import dotenv from "dotenv";

dotenv.config({path: ".env.local"});

const fixturesPath = join(
    dirname(fileURLToPath(import.meta.url)),
    "../../tests/e2e/mongo-integration-fixtures.json",
);

export const fixtures = JSON.parse(readFileSync(fixturesPath, "utf8"));

export function requiredIntegrationEnv() {
    const database = process.env.MONGODB_DATABASE;
    if (!database) {
        throw new Error("MONGODB_DATABASE is required for Mongo Playwright integration");
    }

    const confirm = process.env.MONGO_INTEGRATION_CONFIRM_DATABASE;
    if (!confirm) {
        throw new Error(
            "MONGO_INTEGRATION_CONFIRM_DATABASE is required and must exactly equal MONGODB_DATABASE. "
            + "This latch keeps seed/cleanup from touching an unintended Atlas database.",
        );
    }
    if (confirm !== database) {
        throw new Error(
            `MONGO_INTEGRATION_CONFIRM_DATABASE (${confirm}) must exactly equal MONGODB_DATABASE (${database})`,
        );
    }

    return database;
}

export function resolveMongoUri() {
    if (process.env.MONGODB_URI) {
        return process.env.MONGODB_URI;
    }

    const username = process.env.MONGODB_USERNAME;
    const password = process.env.MONGODB_PASSWORD;
    const host = process.env.MONGODB_CLUSTER_HOST;
    if (!username || !password || !host) {
        throw new Error(
            "MONGODB_URI or MONGODB_USERNAME, MONGODB_PASSWORD, and MONGODB_CLUSTER_HOST are required",
        );
    }

    return `mongodb+srv://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}/?appName=Cluster0`;
}

export function reservedUsernames() {
    return [
        fixtures.parent.username,
        ...fixtures.children.map((child) => child.username),
        fixtures.registeredGuardianUsername,
    ];
}

export function reservedChildIds() {
    return fixtures.children.map((child) => child.id);
}
