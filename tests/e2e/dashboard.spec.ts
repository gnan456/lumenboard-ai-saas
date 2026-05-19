import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/socket.io/**", (route) => route.abort());

  await page.route("**/v1/auth/register", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          token: "test-token",
          user: {
            id: "user_1",
            name: "Maya Chen",
            email: "maya@example.com",
            organizationId: "org_1",
            role: "OWNER"
          }
        },
        requestId: "test"
      })
    });
  });

  await page.route("**/v1/projects", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            id: "project_2",
            name: "Enterprise onboarding",
            description: "Reduce time to value",
            status: "ACTIVE",
            documents: []
          },
          requestId: "test"
        })
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [
          {
            id: "project_1",
            name: "Customer Intelligence",
            description: "Centralized research",
            status: "ACTIVE",
            documents: []
          }
        ],
        requestId: "test"
      })
    });
  });

  await page.route("**/v1/activity", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], requestId: "test" })
    });
  });

  await page.route("**/v1/projects/project_1/documents", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: { id: "doc_1", title: "Launch notes", summary: "Top customer asks" },
        requestId: "test"
      })
    });
  });

  await page.route("**/v1/ai/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: { message: { content: "Prioritize onboarding analytics and risk alerts." } },
        requestId: "test"
      })
    });
  });
});

test("signup leads to a usable dashboard workflow", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Name").fill("Maya Chen");
  await page.getByLabel("Company").fill("Northstar Labs");
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByLabel("Password").fill("change-me-securely");
  await page.getByRole("button", { name: /start workspace/i }).click();

  await expect(page.getByRole("heading", { name: /knowledge command center/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /customer intelligence/i })).toBeVisible();

  await page.getByLabel("New project").fill("Enterprise onboarding");
  await page.getByLabel("Description").fill("Reduce time to value");
  await page.getByRole("button", { name: /create project/i }).click();
  await expect(page.getByRole("button", { name: /enterprise onboarding/i })).toBeVisible();

  await page.getByLabel("Question").fill("What should we prioritize?");
  await page.getByRole("button", { name: /ask workspace ai/i }).click();
  await expect(page.getByText("Prioritize onboarding analytics and risk alerts.")).toBeVisible();
});
