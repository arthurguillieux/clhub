import { test, expect } from "@playwright/test";
import { Client } from "pg";

/** The home page: three lines for what needs one, the rest on demand; the notifications under the bell; the news gone once read. */
test("the light home page, the bell and the news", async ({ page }) => {
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
  const stamp = Date.now();
  await db.query("update member set news_seen_at = null where id = $1", [me]);
  await db.query("update notification set read_at = now() where member_id = $1 and read_at is null", [me]);
  for (let i = 1; i <= 5; i++) await db.query("insert into notification (member_id, kind, payload, created_at) values ($1, 'club.announcement', $2, now() + ($3 || ' seconds')::interval)", [me, { text: `Mot ${i} du ${stamp}` }, i]);

  await page.goto("/");
  const forMe = page.getByRole("region", { name: "Pour toi" });
  await expect(forMe.getByRole("listitem")).toHaveCount(3);
  await forMe.getByRole("button", { name: /^Voir les \d+ autres$/ }).click();
  await expect(forMe.getByText(`Mot 1 du ${stamp}`)).toBeVisible();

  // Under the bell: one read with a tap, then all of them.
  await page.getByRole("button", { name: "Notifications : 5 non lues" }).click();
  const bell = page.getByRole("dialog", { name: "Notifications" });
  await bell.getByRole("button", { name: new RegExp(`Mot 5 du ${stamp}`) }).click();
  await expect(page.locator('button[aria-label="Notifications : 4 non lues"]')).toHaveCount(1);
  await expect.poll(async () => (await db.query("select count(*)::int n from notification where member_id = $1 and read_at is null", [me])).rows[0].n).toBe(4);
  await bell.getByRole("button", { name: "Tout marquer comme lu" }).click();
  await expect(bell.getByText(`Mot 1 du ${stamp}`)).toBeVisible();
  await bell.getByRole("button", { name: "Fermer" }).click();
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();
  await expect(forMe.getByText(new RegExp(`du ${stamp}`))).toHaveCount(0);

  await page.getByRole("link", { name: /^Nouveau/ }).click();
  await expect(page.getByRole("heading", { name: "Nouveautés" })).toBeVisible();
  await expect.poll(async () => (await db.query("select news_seen_at from member where id = $1", [me])).rows[0].news_seen_at).not.toBeNull();
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Au club" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Nouveau/ })).toHaveCount(0);
  await db.query("delete from notification where member_id = $1 and payload->>'text' like $2", [me, `%du ${stamp}`]);
  await db.end();
});
