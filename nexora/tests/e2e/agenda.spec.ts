import { expect, test } from "@playwright/test";
import { createUser, login, uniq } from "./helpers";

test("agenda: formulário vazio valida sem quebrar e o horário salvo é o mesmo que aparece", async ({ page }) => {
  test.setTimeout(120_000);
  const email = await createUser("Ana Dentista");
  await login(page, email);
  await page.waitForURL("**/onboarding/plano**");
  await page.getByRole("button", { name: "Testar grátis por 3 dias" }).click();
  await page.waitForURL(/\/onboarding(\?|$)/);
  await page.fill("#name", uniq("Odonto "));
  await page.getByRole("radio", { name: "Dentistas" }).click();
  const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
  if (await terms.isVisible()) await terms.check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL("**/onboarding/modulos");
  await page.getByRole("button", { name: "Concluir e abrir o painel" }).click();
  await page.waitForURL(/\/app(\?|$)/);

  // Dentista: o sistema fala "Pacientes" no menu, na lista e no cadastro
  const nav = page.getByRole("navigation", { name: "Principal" });
  await page.goto("/app/crm/clientes");
  await expect(page.getByRole("heading", { name: "Pacientes" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Novo paciente" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Pacientes" })).toBeVisible();
  await expect(page.getByText("Clientes", { exact: true })).toHaveCount(0);

  // Paciente
  await page.goto("/app/crm/clientes/novo");
  await expect(page.getByRole("heading", { name: "Novo paciente" })).toBeVisible();
  await page.fill("#f-name", "Paciente Teste");
  await page.getByRole("button", { name: /Salvar|Criar|Cadastrar/ }).first().click();
  await page.waitForURL((u) => !u.pathname.endsWith("/novo"));

  // Formulário vazio: mostra validação, não a tela de erro
  await page.goto("/app/servicos/agenda/novo");
  await page.getByRole("button", { name: /Salvar|Criar|Cadastrar/ }).first().click();
  await expect(page.getByText("Algo deu errado")).toHaveCount(0);
  await expect(page.getByText("Campo obrigatório").first()).toBeVisible();

  // Consulta às 10:00 continua às 10:00 depois de salva
  await page.selectOption("#f-customer_id", { label: "Paciente Teste" });
  await page.fill("#f-starts_at", "2026-12-10T10:00");
  await page.fill("#f-ends_at", "2026-12-10T11:00");
  await page.getByRole("button", { name: /Salvar|Criar|Cadastrar/ }).first().click();
  await page.waitForURL((u) => !u.pathname.endsWith("/novo"));
  await page.goto("/app/servicos/agenda");
  await expect(page.getByText(/10\/12\/2026.{0,6}10:00/).first()).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Paciente" })).toBeVisible();
  await page.goto("/app/crm/clientes");
  await page.screenshot({ path: "test-results/dentista-pacientes.png" });
});
