import { expect, test } from "@playwright/test";
import { createUser, login, uniq } from "./helpers";

test("dentista: escolhe o nicho, vê como o painel funciona e entra no painel do consultório", async ({ page }) => {
  const email = await createUser("Bia Dentista");
  await login(page, email);
  await page.waitForURL("**/onboarding/plano**");
  await page.getByRole("button", { name: "Testar grátis por 3 dias" }).click();
  await page.waitForURL(/\/onboarding(\?|$)/);
  await page.fill("#name", uniq("Odonto "));
  await page.getByRole("radio", { name: "Dentistas" }).click();
  const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
  if (await terms.isVisible()) await terms.check();
  await page.screenshot({ path: "test-results/nicho-1-cadastro.png", fullPage: true });
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL("**/onboarding/modulos");
  await expect(page.getByRole("heading", { name: /Como vai funcionar o painel do seu consultório odontológico/ })).toBeVisible();
  await page.screenshot({ path: "test-results/nicho-2-explicacao.png", fullPage: true });
  // O teste Pro inclui Pessoas: como o passo a passo cita os dentistas da equipe, o módulo já vem marcado
  await expect(page.getByRole("button", { name: /^Pessoas/ })).toHaveAttribute("aria-pressed", "true");
  const recommended = page.getByRole("button", { name: "Selecionar todos os recomendados" });
  if (await recommended.isVisible()) await recommended.click();
  await page.getByRole("button", { name: "Concluir e abrir o painel" }).click();
  await page.waitForURL(/\/app(\?|$)/);
  await expect(page.getByText("Painel para dentistas")).toBeVisible();
  await expect(page.getByRole("link", { name: "Nova consulta" })).toBeVisible();
  await expect(page.getByText(/consultório odontológico está pronto/)).toBeVisible();
  await expect(page.getByText("Cadastre os dentistas da equipe em Pessoas")).toBeVisible();
  await expect(page.getByText("Marque as consultas da semana na Agenda")).toBeVisible();
  await page.screenshot({ path: "test-results/nicho-3-painel.png", fullPage: true });

  // Na tela de assinatura (compra), a explicação do painel aparece de novo
  await page.goto("/app/configuracoes/assinatura");
  await expect(page.getByRole("heading", { name: /Como vai funcionar o painel/ })).toBeVisible();
  await page.screenshot({ path: "test-results/nicho-4-assinatura.png", fullPage: true });
});

test("padaria no teste Pro: avisa que Produção é do Business e o painel não mostra o que não pode usar", async ({ page }) => {
  const email = await createUser("Rui Padeiro");
  await login(page, email);
  await page.waitForURL("**/onboarding/plano**");
  await page.getByRole("button", { name: "Testar grátis por 3 dias" }).click();
  await page.waitForURL(/\/onboarding(\?|$)/);
  await page.fill("#name", uniq("Padaria "));
  await page.getByRole("radio", { name: "Padarias e confeitarias" }).click();
  const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
  if (await terms.isVisible()) await terms.check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL("**/onboarding/modulos");
  const notice = page.getByRole("note", { name: /Produção exige o plano Business/ });
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("link", { name: "Assinar o Business" })).toHaveAttribute("href", "/app/configuracoes/assinatura#contratar");
  await expect(page.getByText("Monte as fichas técnicas dos produtos")).toHaveCount(0);
  await page.getByRole("button", { name: "Concluir e abrir o painel" }).click();
  await page.waitForURL(/\/app(\?|$)/);
  await expect(page.getByText("Painel para padarias e confeitarias")).toBeVisible();
  await expect(page.getByRole("link", { name: "Nova produção" })).toHaveCount(0);
  await expect(page.getByText(/fichas técnicas/)).toHaveCount(0);
  await expect(page.getByText("Cadastre os insumos e o estoque inicial")).toBeVisible();
  // O Pro inclui Compras (já marcado para a padaria): o passo dos fornecedores continua
  await expect(page.getByText("Cadastre os fornecedores")).toBeVisible();
});

test("padaria no teste Start: sem o módulo Compras, o painel não manda cadastrar fornecedores", async ({ page }) => {
  const email = await createUser("Lia Padeira");
  await login(page, email);
  await page.waitForURL("**/onboarding/plano**");
  await page.getByRole("button", { name: "Testar grátis por 7 dias" }).click();
  await page.waitForURL(/\/onboarding(\?|$)/);
  await page.fill("#name", uniq("Padaria Start "));
  await page.getByRole("radio", { name: "Padarias e confeitarias" }).click();
  const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
  if (await terms.isVisible()) await terms.check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL("**/onboarding/modulos");
  await expect(page.getByText("Cadastre os insumos e o estoque inicial")).toBeVisible();
  await expect(page.getByText("Cadastre os fornecedores")).toHaveCount(0);
  await page.getByRole("button", { name: "Concluir e abrir o painel" }).click();
  await page.waitForURL(/\/app(\?|$)/);
  await expect(page.getByText("Cadastre os insumos e o estoque inicial")).toBeVisible();
  await expect(page.getByText("Cadastre os fornecedores")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Comprar insumos" })).toHaveCount(0);
});

test("dentista no teste Start: sem Pessoas e Agenda, nenhum passo manda usar esses módulos", async ({ page }) => {
  const email = await createUser("Caio Dentista");
  await login(page, email);
  await page.waitForURL("**/onboarding/plano**");
  await page.getByRole("button", { name: "Testar grátis por 7 dias" }).click();
  await page.waitForURL(/\/onboarding(\?|$)/);
  await page.fill("#name", uniq("Odonto Start "));
  await page.getByRole("radio", { name: "Dentistas" }).click();
  const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
  if (await terms.isVisible()) await terms.check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL("**/onboarding/modulos");
  const semModulo = page.getByText(/em Pessoas|na Agenda|Agenda por profissional/);
  await expect(page.getByText("Cadastre os primeiros pacientes")).toBeVisible();
  await expect(semModulo).toHaveCount(0);
  // Pessoas fora do plano não vira "essencial" no aviso de upgrade
  await expect(page.getByRole("note", { name: /Pessoas/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Concluir e abrir o painel" }).click();
  await page.waitForURL(/\/app(\?|$)/);
  await expect(page.getByText("Cadastre os primeiros pacientes")).toBeVisible();
  await expect(semModulo).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Nova consulta" })).toHaveCount(0);
});

test("site: página do nicho explica como a NEXORA serve mercados", async ({ page }) => {
  await page.goto("/segmentos/mercados");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NEXORA para mercados e mercearias");
  await expect(page.getByText("Estoque com alerta de reposição")).toBeVisible();
  await page.screenshot({ path: "test-results/nicho-5-site.png", fullPage: true });
  await page.goto("/segmentos");
  await expect(page.getByRole("link", { name: "Pediatras" })).toBeVisible();
});
