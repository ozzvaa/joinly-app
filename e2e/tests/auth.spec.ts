import { expect, test } from "@playwright/test";
import { fillLogin, fillRegistration, registerAndLogin, unique } from "./helpers";

test("registration fails with mismatched passwords, then succeeds", async ({ page }) => {
  const name = unique("registracija");

  await page.goto("/");
  await page.getByRole("link", { name: "Registracija" }).click();
  await fillRegistration(page, name, "DrugoGeslo1234");
  await expect(page.getByText("Gesli se ne ujemata.")).toBeVisible();

  await fillRegistration(page, name);
  await expect(page.getByText("Registracija uspešna.")).toBeVisible();

  await fillLogin(page, name);
  await page.getByRole("link", { name: "Moj profil" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
});

test("login fails with wrong password, then succeeds and survives reload until logout", async ({ page }) => {
  const name = unique("prijava");
  await registerAndLogin(page, name);
  await page.getByRole("button", { name: "Odjava" }).click();

  await page.getByRole("link", { name: "Prijava" }).click();
  await fillLogin(page, name, "NapacnoGeslo");
  await expect(page.getByText("Napačen epoštni naslov ali geslo")).toBeVisible();

  await fillLogin(page, name);
  await expect(page.getByText(name)).toBeVisible();
  await page.reload();
  await expect(page.getByText(name)).toBeVisible();

  await page.getByRole("button", { name: "Odjava" }).click();
  await expect(page.getByRole("link", { name: "Prijava" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Prijava" })).toBeVisible();
});
