import { expect, test } from "@playwright/test";
import { onboard, uniq } from "./helpers";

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
