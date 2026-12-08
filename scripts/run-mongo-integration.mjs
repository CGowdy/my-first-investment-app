import {spawnSync} from "node:child_process";
import dotenv from "dotenv";
import {requiredIntegrationEnv} from "./lib/mongo-integration-env.mjs";

dotenv.config({path: ".env.local"});

function runNodeScript(script, args = [], environment = process.env) {
    return spawnSync(process.execPath, [script, ...args], {
        cwd: process.cwd(),
        env: environment,
        stdio: "inherit",
    });
}

function runPlaywright(environment) {
    return spawnSync(
        process.execPath,
        [
            "node_modules/@playwright/test/cli.js",
            "test",
            "--project=mongo-chromium",
            "--workers=1",
        ],
        {
            cwd: process.cwd(),
            env: environment,
            stdio: "inherit",
        },
    );
}

let exitCode = 1;

try {
    requiredIntegrationEnv();

    const seed = runNodeScript("scripts/seed-mongo-integration.mjs");
    if (seed.status !== 0) {
        exitCode = seed.status ?? 1;
    } else {
        const tests = runPlaywright({
            ...process.env,
            PLAYWRIGHT_MONGO_INTEGRATION: "1",
            AUTH_SECRET: process.env.AUTH_SECRET ?? "playwright-integration-only-session-secret",
        });
        exitCode = tests.status ?? 1;
    }
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    exitCode = 1;
} finally {
    const canClean = Boolean(
        process.env.MONGODB_DATABASE
        && process.env.MONGO_INTEGRATION_CONFIRM_DATABASE
        && process.env.MONGO_INTEGRATION_CONFIRM_DATABASE === process.env.MONGODB_DATABASE
        && (process.env.MONGODB_URI
            || (process.env.MONGODB_USERNAME && process.env.MONGODB_PASSWORD && process.env.MONGODB_CLUSTER_HOST)),
    );
    if (canClean) {
        const cleanup = runNodeScript("scripts/cleanup-mongo-integration.mjs");
        if (cleanup.status !== 0 && exitCode === 0) {
            exitCode = cleanup.status ?? 1;
        }
    }
}

process.exitCode = exitCode;
