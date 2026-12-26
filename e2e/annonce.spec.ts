import { test, expect } from "@playwright/test";
import { Client } from "pg";

/** An announcement with a picture: chosen, made small in the page, shown in the preview, sent as a test. */
test("admin announcement with a picture", async ({ page }) => {
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  await db.query("update member set role = 'admin' where id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)");
  await page.goto("/");
  const logo = page.getByRole("link", { name: /LE CLHUB/ }).first();
  for (let i = 0; i < 3; i++) await logo.click();
  await page.locator('input[name="code"]').fill("e2e-admin-code");
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page.locator('input[name="code"]')).toHaveCount(0, { timeout: 15_000 });

  const fs = await import("node:fs");
  const dir = "public/uploads/annonces";
  const before = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []);
  await page.goto("/admin/annonce");
  // The ready-made texts: the village first, with its picture; Joyeux Noël, the salon and the arène, the quiz and the arcade one click away.
  await expect(page.getByLabel("Titre dans le mail")).toHaveValue("Le CLHUB présente : LE VILLAGE");
  await expect(page.locator('img[src^="blob:"]')).toBeVisible();
  await page.getByRole("button", { name: "Joyeux Noël" }).click();
  await expect(page.getByLabel("Titre dans le mail")).toHaveValue("Joyeux Noël !");
  await expect(page.locator('img[src^="blob:"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Le salon et l'arène" }).click();
  await expect(page.getByLabel("Titre dans le mail")).toHaveValue("Le salon et l'arène");
  await page.getByRole("button", { name: "Les quiz" }).click();
  await expect(page.getByLabel("Titre dans le mail")).toHaveValue("Les quiz du CLHUB");
  await page.getByRole("button", { name: "La borne d'arcade" }).click();
  await expect(page.getByLabel("Titre dans le mail")).toHaveValue("Vos métiers ont envahi la borne");
  await page.locator("#image-pick").setInputFiles("public/icons/icon-512.png");
  const preview = page.locator('img[src^="blob:"]');
  await expect(preview).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/annonce-1.png`, fullPage: true });
  await page.getByRole("button", { name: "M'envoyer un essai" }).click();
  await expect(page.getByText(/Essai envoyé à/)).toBeVisible();

  // The picture was kept, small and in JPEG, under /uploads/annonces.
  const added = fs.readdirSync(dir).filter((f) => !before.has(f));
  expect(added.some((f) => f.endsWith(".jpg"))).toBe(true);
  for (const f of added) fs.rmSync(`${dir}/${f}`);
  await db.query("update member set role = 'member' where id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)");
  await db.end();
});
