import { expect, test } from "@playwright/test";
import { admin, createUser, login, uniq } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

async function noHorizontalScroll(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("onboarding no celular (390px): sem endereço de subdomínio, barra de módulos cabe na tela e mesmo nome gera endereços diferentes", async ({ page }) => {
  const company = uniq("Padaria Celular ");
  for (const [i, person] of ["Caio Celular", "Duda Celular"].entries()) {
    const email = await createUser(person);
    await page.context().clearCookies();
    await login(page, email);
    await page.waitForURL("**/onboarding/plano**");
    await page.getByRole("button", { name: "Testar grátis por 3 dias" }).click();
    await page.waitForURL(/\/onboarding(\?|$)/);
    // O domínio próprio ainda não existe: não pedir nem prometer subdomínio
    await expect(page.locator("#slug")).toHaveCount(0);
    await expect(page.getByText(/subdomínio/)).toHaveCount(0);
    await noHorizontalScroll(page);
    await page.fill("#name", company);
    await page.getByRole("button", { name: "Meu negócio não está na lista" }).click();
    await page.getByRole("radio", { name: /Comércio e varejo/ }).click();
    const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
    if (await terms.isVisible()) await terms.check();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.waitForURL("**/onboarding/modulos");
    await noHorizontalScroll(page);
    await expect(page.locator("p", { hasText: "Durante o teste" }).first()).toHaveText(/sentido\. Durante o teste/);
    const button = page.getByRole("button", { name: "Concluir e abrir o painel" });
    const box = await button.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    if (i === 0) await page.screenshot({ path: "test-results/onboarding-celular-modulos.png" });
    await button.click();
    await page.waitForURL(/\/app(\?|$)/);
  }
  // Duas empresas com o mesmo nome: o segundo endereço ganha sufixo em vez de dar erro
  const { data } = await admin().from("organizations").select("slug").eq("name", company);
  expect(data).toHaveLength(2);
  expect(new Set(data!.map((o) => o.slug)).size).toBe(2);
});
