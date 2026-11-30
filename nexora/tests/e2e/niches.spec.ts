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
  const recommended = page.getByRole("button", { name: "Selecionar todos os recomendados" });
  if (await recommended.isVisible()) await recommended.click();
  await page.getByRole("button", { name: "Concluir e abrir o painel" }).click();
  await page.waitForURL(/\/app(\?|$)/);
  await expect(page.getByText("Painel para dentistas")).toBeVisible();
  await expect(page.getByRole("link", { name: "Nova consulta" })).toBeVisible();
  await expect(page.getByText(/consultório odontológico está pronto/)).toBeVisible();
  await page.screenshot({ path: "test-results/nicho-3-painel.png", fullPage: true });

  // Na tela de assinatura (compra), a explicação do painel aparece de novo
  await page.goto("/app/configuracoes/assinatura");
  await expect(page.getByRole("heading", { name: /Como vai funcionar o painel/ })).toBeVisible();
  await page.screenshot({ path: "test-results/nicho-4-assinatura.png", fullPage: true });
});

test("site: página do nicho explica como a NEXORA serve mercados", async ({ page }) => {
  await page.goto("/segmentos/mercados");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NEXORA para mercados e mercearias");
  await expect(page.getByText("Estoque com alerta de reposição")).toBeVisible();
  await page.screenshot({ path: "test-results/nicho-5-site.png", fullPage: true });
  await page.goto("/segmentos");
  await expect(page.getByRole("link", { name: "Pediatras" })).toBeVisible();
});
