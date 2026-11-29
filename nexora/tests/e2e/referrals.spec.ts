import { test, expect } from "@playwright/test";
import { admin, createUser, login, newCompany, onboard, uniq } from "./helpers";

test("indicação: link → cadastro → empresa com 7 dias a mais de teste", async ({ page }) => {
  test.setTimeout(150_000);
  await newCompany(page, "Quem Indica");
  await page.goto("/app/configuracoes/indicacoes");
  const link = (await page.locator("code").first().innerText()).trim();
  const code = link.split("/r/")[1];
  expect(code).toMatch(/^[a-z0-9]{6,16}$/);

  // Visitante abre o link: vai ao cadastro com o código guardado
  await page.context().clearCookies();
  await page.goto(`/r/${code}`);
  await expect(page).toHaveURL(/\/cadastro/);

  const email = await createUser("Indicada");
  await login(page, email);
  const company = uniq("Indicada ");
  await onboard(page, company);

  const db = admin();
  const { data: org } = await db.from("organizations").select("id").eq("name", company).single();
  const { data: ref } = await db.from("referrals").select("status").eq("referred_org_id", org!.id).single();
  expect(ref?.status).toBe("trial");
  const { data: sub } = await db.from("subscriptions").select("trial_ends_at").eq("organization_id", org!.id).single();
  const days = Math.round((new Date(sub!.trial_ends_at!).getTime() - Date.now()) / 86_400_000);
  expect(days).toBeGreaterThanOrEqual(9); // Pro: 3 + 7

  await page.goto("/app/configuracoes/indicacoes");
  await expect(page.getByText("Nenhuma indicação ainda")).toBeVisible(); // a indicada não vê a indicação de quem a indicou
});

test("parceiro: cadastro fica pendente e, aprovado, recebe o link", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/parceiros");
  await expect(page.getByRole("heading", { name: "Regras do programa" })).toBeVisible();

  const email = await createUser("Contador Parceiro");
  await login(page, email);
  await page.waitForURL(/\/onboarding/);
  await page.goto("/parceiro");
  await page.fill("#name", "Contabilidade Parceira");
  await page.fill("#document", "11222333000181");
  await page.selectOption("#pix_type", "EMAIL");
  await page.fill("#pix", "pix@parceiro.test");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Quero ser parceiro" }).click();
  await expect(page.getByText("Cadastro em análise")).toBeVisible();

  const db = admin();
  const { data: u } = await db.from("profiles").select("id").eq("email", email).single();
  await db.from("partners").update({ status: "approved" }).eq("user_id", u!.id);
  await page.reload();
  await expect(page.getByText("Seu link de parceiro")).toBeVisible();
  await expect(page.locator("code").first()).toContainText("/r/");
});
