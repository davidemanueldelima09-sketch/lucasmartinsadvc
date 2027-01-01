import { expect, test } from "@playwright/test";
import { createUser, login, onboard, uniq } from "./helpers";

test("cadastro pela interface, onboarding por segmento e painel", async ({ page }) => {
  await page.goto("/cadastro");
  await page.fill("#full_name", "Carla Souza");
  await page.fill("#email", `${uniq("ui")}@nexora.test`);
  await page.fill("#password", "SenhaForte123");
  await page.check("input[name=terms]");
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await onboard(page, uniq("Loja "));
  // Módulos essenciais do varejo aparecem no menu; produção (plano Business) não
  const nav = page.getByRole("navigation", { name: "Principal" });
  await expect(nav.getByRole("link", { name: "Estoque" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Produção" })).toHaveCount(0);
});

test("plano escolhido no site já vem selecionado em 'Como você quer começar?'", async ({ page }) => {
  await page.goto("/cadastro?plano=business&ciclo=anual");
  await page.fill("#full_name", "Bruno Lima");
  await page.fill("#email", `${uniq("plano")}@nexora.test`);
  await page.fill("#password", "SenhaForte123");
  await page.check("input[name=terms]");
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await page.waitForURL("**/onboarding/plano**");
  const chosen = page.getByTestId("preferred-plan");
  await expect(chosen).toHaveCount(1);
  await expect(chosen).toContainText("Business");
  await expect(chosen).toContainText("Plano que você escolheu");
  await expect(page.getByRole("radio", { name: /Anual/ })).toHaveAttribute("aria-checked", "true");
});

test("plano pela URL do link de confirmação também é pré-selecionado", async ({ page }) => {
  await login(page, await createUser("Dora Reis"));
  await page.waitForURL("**/onboarding/plano**");
  await page.goto("/onboarding/plano?plano=start&ciclo=mensal");
  await expect(page.getByTestId("preferred-plan")).toContainText("Start");
  await expect(page.getByRole("radio", { name: "Mensal" })).toHaveAttribute("aria-checked", "true");
  // Plano inexistente cai no destaque padrão, sem selo
  await page.goto("/onboarding/plano?plano=hack");
  await expect(page.getByTestId("preferred-plan")).toHaveCount(0);
});

test("valida senha fraca no cliente", async ({ page }) => {
  await page.goto("/cadastro");
  await page.fill("#full_name", "Teste");
  await page.fill("#email", "fraca@nexora.test");
  await page.fill("#password", "123");
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await expect(page.getByText("Mínimo de 10 caracteres")).toBeVisible();
});

test("login com senha errada mostra erro genérico", async ({ page }) => {
  await page.goto("/login");
  await page.fill("#email", "naoexiste@nexora.test");
  await page.fill("#password", "SenhaErrada123");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
});

test("rotas internas exigem autenticação", async ({ page }) => {
  await page.goto("/app/financeiro");
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Ffinanceiro/);
});
