import { expect, test } from "@playwright/test";
import { createEvent, registerAndLogin, unique } from "./helpers";

test("organizer creates an event and finds it in their profile after reload", async ({ page }) => {
  const title = unique("Nov dogodek");
  await registerAndLogin(page, unique("organizator"));
  await createEvent(page, title);

  await page.getByRole("link", { name: "Moj profil" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Organizirani dogodki (1)" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("organizer edits an event and the changes persist after reload", async ({ page }) => {
  const newTitle = unique("Urejen dogodek");
  await registerAndLogin(page, unique("organizator"));
  await createEvent(page, unique("Dogodek"));

  await page.getByRole("link", { name: "Uredi dogodek" }).click();
  await page.getByLabel("Naslov", { exact: true }).fill(newTitle);
  await page.getByLabel("Največje število udeležencev").fill("25");
  await page.getByRole("button", { name: "Shrani spremembe" }).click();

  await expect(page.getByRole("heading", { name: newTitle })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: newTitle })).toBeVisible();
  await expect(page.getByText("0 / 25")).toBeVisible();
});

test("another user filters events, joins one and finds it in their profile after reload", async ({ page }) => {
  const title = unique("Skupni tek");
  await registerAndLogin(page, unique("organizator"));
  await createEvent(page, title);
  await page.getByRole("button", { name: "Odjava" }).click();
  await expect(page.getByRole("link", { name: "Prijava" })).toBeVisible();

  await registerAndLogin(page, unique("udelezenec"));
  await page.getByLabel("Išči dogodke po naslovu").fill(title);
  await page.getByLabel("Regija").selectOption("Gorenjska");
  await page.getByRole("button", { name: "Uporabi filtre" }).click();
  await expect(page.getByText("Ni zadetkov")).toBeVisible();

  await page.getByLabel("Regija").selectOption("Podravska");
  await page.getByRole("button", { name: "Uporabi filtre" }).click();
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("button", { name: "Prijavi se na dogodek" }).click();
  await expect(page.getByRole("button", { name: "Odjavi se" })).toBeVisible();

  await page.getByRole("link", { name: "Moj profil" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Prihajajoče prijave (1)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});
