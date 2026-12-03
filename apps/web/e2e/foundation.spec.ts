import { expect, test } from "@playwright/test";

test("foundation shell renders without public brand claims", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Website Brand System/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Website Brand System");
  await expect(page.getByText("Public brand content is not enabled yet.")).toBeVisible();
});

test("foundation shell exposes accessible document structure", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("main")).toBeVisible();
  const headings = page.getByRole("heading", { level: 1 });
  await expect(headings).toHaveCount(1);
  await expect(headings).toHaveText("Website Brand System");
});

test("foundation shell remains readable at mobile and desktop widths", async ({ page }) => {
  for (const viewport of [
    { width: 375, height: 667 },
    { width: 1280, height: 720 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const horizontalOverflow = await page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth - root.clientWidth;
    });
    expect(horizontalOverflow).toBeLessThanOrEqual(1);
  }
});

test("unknown route returns a deterministic not-found page", async ({ page }) => {
  const response = await page.goto("/not-a-phase-1-route");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  await expect(page.getByText("This page could not be found.")).toBeVisible();
});

test("browser back and forward navigation preserve the expected pages", async ({ page }) => {
  await page.goto("/");
  await page.goto("/not-a-phase-1-route");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Website Brand System");
  await page.goForward();
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
});

test("health endpoint reports a migrated, healthy database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  const body = (await response.json()) as Record<string, unknown>;
  expect(body).toMatchObject({
    status: "healthy",
    component: "web",
  });
  expect(Number.isNaN(Date.parse(String(body.observedAt)))).toBe(false);
});

test("health response exposes only the safe public fields", async ({ request }) => {
  const response = await request.get("/api/health");
  const body = (await response.json()) as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual(["component", "observedAt", "status"]);
  const serialized = JSON.stringify(body);
  expect(serialized).not.toContain("foundation.db");
  expect(serialized).not.toContain("stack");
  expect(serialized).not.toContain("DATABASE_PATH");
});
