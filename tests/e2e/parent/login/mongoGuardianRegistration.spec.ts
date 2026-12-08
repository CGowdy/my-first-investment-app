import {expect, test} from "@playwright/test";
import {configMongoEnvironment} from "@playwrightHelpers";
import {mongoIntegrationRegisteredGuardianUsername} from "../../mongoIntegrationFixtures";

test("a new guardian can register against MongoDB", async ({page}) => {
    await configMongoEnvironment(page);
    await page.goto("/dashboard");

    await page.getByRole("button", {name: "Create an account"}).click();
    await page.getByLabel("Display name").fill("Playwright Guardian");
    await page.getByLabel("Username").fill(mongoIntegrationRegisteredGuardianUsername);
    await page.getByLabel("Password", {exact: true}).fill("x");
    await page.getByLabel("Confirm password").fill("x");
    await page.getByRole("button", {name: "Create account", exact: true}).click();

    await expect(page.getByText("Good morning, Playwright Guardian.")).toBeVisible();
    await expect(page.getByRole("link", {name: "Logout"})).toBeVisible();
});
