import { expect, test } from "@playwright/test";

test("foundation shell renders without public brand claims", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Website Brand System");
  await expect(page.getByText("Public brand content is not enabled yet.")).toBeVisible();
});

test("health endpoint reports a migrated, healthy database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    status: "healthy",
    component: "web",
  });
});
