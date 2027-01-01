import { expect, test } from "@playwright/test";

test("namerni padec", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Registracija" }).click();
  await expect(page.getByText("To besedilo ne obstaja")).toBeVisible();
});