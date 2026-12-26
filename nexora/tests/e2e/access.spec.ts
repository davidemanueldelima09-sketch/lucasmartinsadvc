import { test, expect } from "@playwright/test";
import { admin, createUser, login, newCompany, uniq } from "./helpers";

test("assinar agora: sem pagamento confirmado o painel não abre", async ({ page }) => {
  test.setTimeout(120_000);
  const email = await createUser("Quer Assinar");
  await login(page, email);
  await page.waitForURL("**/onboarding/plano");
  await page.getByRole("button", { name: "Assinar Pro" }).click();
  await page.waitForURL(/\/onboarding(\?|$)/);
  await page.fill("#name", uniq("Assina "));
  await page.getByRole("radio", { name: "Mercados e mercearias" }).click();
  const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
  if (await terms.isVisible()) await terms.check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText(/informe o CNPJ ou CPF/)).toBeVisible(); // documento obrigatório para assinar
  await page.fill("#document", "11222333000181");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL("**/onboarding/pagamento");
  await expect(page.getByRole("heading", { name: "Falta só o pagamento" })).toBeVisible();
  // Na compra, a explicação do painel do nicho escolhido aparece
  await expect(page.getByRole("heading", { name: /Como vai funcionar o painel do seu mercado/ })).toBeVisible();

  // Tentar entrar direto no painel e nos módulos volta para o pagamento
  for (const path of ["/app", "/app/crm/clientes", "/onboarding/modulos"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/onboarding\/pagamento/);
  }
});

test("teste grátis vencido: painel bloqueado, só assinar ou cancelar", async ({ page }) => {
  test.setTimeout(120_000);
  const email = await newCompany(page, "Teste Vencido");
  const db = admin();
  const { data: u } = await db.from("profiles").select("id").eq("email", email).single();
  const { data: m } = await db.from("organization_members").select("organization_id").eq("user_id", u!.id).single();
  const past = new Date(Date.now() - 60_000).toISOString();
  await db.from("subscriptions").update({ trial_ends_at: past, current_period_end: past }).eq("organization_id", m!.organization_id);

  for (const path of ["/app", "/app/crm/clientes", "/app/financeiro"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/app\/bloqueado/);
  }
  await expect(page.getByRole("heading", { name: "Seu teste grátis acabou" })).toBeVisible();
  await page.getByRole("link", { name: /Assinar para continuar/ }).click();
  await expect(page).toHaveURL(/\/app\/configuracoes\/assinatura#contratar/);
  // Teste vencido: "Contratar plano" vem primeiro e já está na tela; sem "Em avaliação" nem "Cancelar assinatura"
  const contratar = page.getByRole("heading", { name: "Contratar plano" });
  await expect(contratar).toBeInViewport();
  await expect(page.getByText("Teste encerrado")).toBeVisible();
  await expect(page.getByText("Em avaliação")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancelar assinatura" })).toHaveCount(0);
  // No celular, a aba ativa fica inteira à vista na barra de abas
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/configuracoes/assinatura");
  await expect(page.getByRole("link", { name: "Plano e cobrança" })).toBeInViewport({ ratio: 1 });
  await page.goto("/app/configuracoes/privacidade");
  await expect(page).toHaveURL(/\/app\/configuracoes\/privacidade/);
});

test("login com teste vencido mostra Assinar para continuar (sem tela em branco)", async ({ page, context }) => {
  test.setTimeout(120_000);
  const email = await newCompany(page, "Volta Assinar");
  const db = admin();
  const { data: u } = await db.from("profiles").select("id").eq("email", email).single();
  const { data: m } = await db.from("organization_members").select("organization_id").eq("user_id", u!.id).single();
  const past = new Date(Date.now() - 60_000).toISOString();
  await db.from("subscriptions").update({ trial_ends_at: past, current_period_end: past }).eq("organization_id", m!.organization_id);

  // Sai e entra de novo: o login (server action) leva direto à tela de bloqueio com o botão de pagar
  await context.clearCookies();
  let rsc = 0;
  page.on("request", (r) => { if (r.url().includes("/app/bloqueado")) rsc++; });
  await login(page, email);
  await expect(page).toHaveURL(/\/app\/bloqueado/);
  await expect(page.getByRole("heading", { name: "Seu teste grátis acabou" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Assinar para continuar/ })).toBeVisible();
  // Sem requisições em loop
  await page.waitForTimeout(1500);
  expect(rsc).toBeLessThan(6);
});
