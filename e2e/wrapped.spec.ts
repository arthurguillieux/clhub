import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/** The Wrapped and the members' pages follow the Bibliothèque: what was finished, the work read by several, never the « Discret ». */
test("the Wrapped and a member's page tell the Bibliothèques", async ({ page }) => {
  const stamp = Date.now();
  const title = `Roman partagé ${stamp}`;
  const readers = await Promise.all(["Léa", "Sam", "Noé"].map((n, i) => createTestMember(`${n} ${stamp}`, `e2e-wr-${i}-${stamp}@example.test`)));
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const work = await db.query("insert into reco (shelf, title, creator) values ('roman', $1, $2) returning id", [title, `Autrice ${stamp}`]);
  for (const r of readers) await db.query("insert into shelf_entry (reco_id, member_id, status, finished_on, owned) values ($1, $2, 'lu', current_date, true)", [work.rows[0].id, r.memberId]);
  const secret = await db.query("insert into reco (shelf, title) values ('roman', $1) returning id", [`Secret ${stamp}`]);
  await db.query("insert into shelf_entry (reco_id, member_id, status, finished_on, discreet) values ($1, $2, 'lu', current_date, true)", [secret.rows[0].id, readers[0]!.memberId]);
  await db.end();

  await page.goto("/wrapped");
  await expect(page.getByText(`Dans les bibliothèques, « ${title} » a été lu par 3 membres.`)).toBeVisible();
  await expect(page.getByText(/œuvres? finies? dans les bibliothèques/)).toBeVisible();
  await expect(page.getByText(`L'auteur du club : Autrice ${stamp}, lu par 3 membres.`)).toBeVisible();

  await page.goto(`/membres/${readers[0]!.memberId}`);
  await expect(page.getByText(/^1 œuvre dans sa bibliothèque$/)).toBeVisible();
  await expect(page.getByText(/^1 œuvre finie$/)).toBeVisible();

  // Her Bibliothèque, at its own address (the old one sends there); a fiche opens over it.
  await page.goto(`/bibliotheque?de=${readers[0]!.memberId}`);
  await expect(page).toHaveURL(new RegExp(`/bibliotheque/de/${readers[0]!.memberId}$`));
  await page.getByRole("button", { name: "Affichage" }).click();
  await page.getByRole("button", { name: "Couvertures" }).click();
  await page.getByRole("tab", { name: /^Tout/ }).click();
  await page.getByRole("link", { name: new RegExp(title) }).click();
  const sheet = page.getByRole("dialog", { name: title });
  await expect(sheet.getByRole("heading", { name: title })).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`/bibliotheque/de/${readers[0]!.memberId}#affichage=couvertures&vue=tout`));
});
