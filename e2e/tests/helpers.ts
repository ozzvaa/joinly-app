import { expect, type Page } from "@playwright/test";

export const PASSWORD = "Geslo1234";

// Vsak test ustvari svoje podatke, zato so testi neodvisni in ponovljivi.
export function unique(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function emailFor(name: string) {
  return `${name}@example.com`;
}

export async function fillRegistration(page: Page, name: string, passwordConfirm = PASSWORD) {
  await page.getByLabel("Ime", { exact: true }).fill(name);
  await page.getByLabel("Epoštni naslov").fill(emailFor(name));
  await page.getByLabel("Geslo", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Ponovitev gesla").fill(passwordConfirm);
  await page.getByRole("button", { name: "Registriraj se" }).click();
}

export async function fillLogin(page: Page, name: string, password = PASSWORD) {
  await page.getByLabel("Epoštni naslov").fill(emailFor(name));
  await page.getByLabel("Geslo").fill(password);
  await page.getByRole("button", { name: "Prijava" }).click();
}

export async function registerAndLogin(page: Page, name: string) {
  await page.goto("/register");
  await fillRegistration(page, name);
  await expect(page.getByText("Registracija uspešna.")).toBeVisible();
  await fillLogin(page, name);
  await expect(page.getByRole("button", { name: "Odjava" })).toBeVisible();
}

export async function createEvent(page: Page, title: string) {
  const day = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  await page.getByRole("link", { name: "Ustvari dogodek" }).click();
  await page.getByLabel("Naslov", { exact: true }).fill(title);
  await page.getByLabel("Opis").fill("Dogodek, ustvarjen v E2E-testu.");
  await page.getByLabel("Kategorija").selectOption("Tek");
  await page.getByLabel("Težavnost").selectOption("Lahko");
  await page.getByLabel("Lokacija").fill("Maribor");
  await page.getByLabel("Regija").selectOption("Podravska");
  await page.getByLabel("Začetek").fill(`${day}T10:00`);
  await page.getByLabel("Konec").fill(`${day}T12:00`);
  await page.getByLabel("Največje število udeležencev").fill("10");
  await page.getByRole("button", { name: "Objavi dogodek" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}
