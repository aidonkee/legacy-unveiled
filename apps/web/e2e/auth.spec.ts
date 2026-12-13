import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Для E2E нужна переменная ${name} (запускайте из корня: npm run e2e)`);
  return value;
}

const SUPABASE_URL = requireEnv("VITE_SUPABASE_URL");
const ANON_KEY = requireEnv("VITE_SUPABASE_ANON_KEY");
const SERVICE_ROLE_KEY = requireEnv("TEST_SUPABASE_SERVICE_ROLE_KEY");
// Ключ, под которым supabase-js хранит сессию в localStorage.
const STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

async function createSession(): Promise<{ userId: string; session: unknown }> {
  const email = `e2e-${randomUUID()}@example.com`;
  const password = `pw-${randomUUID()}`;
  const created = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: SERVICE_ROLE_KEY, authorization: `Bearer ${SERVICE_ROLE_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { user_name: "e2e-octocat", avatar_url: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" },
    }),
  });
  expect(created.ok).toBe(true);
  const { id } = (await created.json()) as { id: string };
  const signedIn = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  expect(signedIn.ok).toBe(true);
  return { userId: id, session: await signedIn.json() };
}

async function deleteUser(userId: string) {
  await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: "DELETE",
    headers: { apikey: SERVICE_ROLE_KEY, authorization: `Bearer ${SERVICE_ROLE_KEY}` },
  });
}

async function restoreSession(page: Page, session: unknown) {
  await page.addInitScript(
    ([key, value]) => {
      // Сессия подкладывается один раз за вкладку, иначе после выхода она вернулась бы при следующей навигации.
      if (window.sessionStorage.getItem("e2e-session-seeded")) return;
      window.sessionStorage.setItem("e2e-session-seeded", "1");
      window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, JSON.stringify(session)] as const,
  );
}

test("без входа кабинет и оплата недоступны: редирект на главную", async ({ page }) => {
  for (const path of ["/dashboard", "/checkout"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("button", { name: /Access_Terminal/ }).first()).toBeVisible();
  }
});

test("кнопка входа ведёт на OAuth GitHub через Supabase Auth", async ({ page }) => {
  await page.goto("/");
  const appOrigin = new URL(page.url()).origin;
  const authorize = page.waitForRequest((request) => request.url().startsWith(`${SUPABASE_URL}/auth/v1/authorize`));
  await page.getByRole("button", { name: /Access_Terminal/ }).first().click();
  const url = new URL((await authorize).url());
  expect(url.searchParams.get("provider")).toBe("github");
  expect(url.searchParams.get("redirect_to")).toBe(appOrigin);
});

test("сессия переживает перезагрузку, выход закрывает кабинет", async ({ page }) => {
  const { userId, session } = await createSession();
  try {
    await restoreSession(page, session);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("Legacy Exhumator").first()).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto("/");
    await expect(page.getByText("e2e-octocat").first()).toBeVisible();
    await page.getByRole("link", { name: "Open dashboard" }).first().click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto("/");
    await page.getByRole("button", { name: "Sign out" }).first().click();
    await expect(page.getByRole("button", { name: /Access_Terminal/ }).first()).toBeVisible();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/$/);
  } finally {
    await deleteUser(userId);
  }
});
