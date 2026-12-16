import { expect, test } from "@playwright/test";

for (const path of ["/", "/funcionalidades", "/segmentos", "/planos", "/sobre", "/contato", "/termos", "/privacidade", "/parceiros", "/dicas", "/dicas/fluxo-de-caixa-pequena-empresa"]) {
  test(`página pública ${path} carrega sem erros`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("planos vêm do banco de dados", async ({ page }) => {
  await page.goto("/planos");
  for (const plan of ["Start", "Pro", "Business"]) await expect(page.getByText(plan, { exact: true }).first()).toBeVisible();
});

test("sem rolagem horizontal no celular", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("Google: robots.txt libera o site e aponta o mapa; sitemap lista os nichos", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).toContain("Disallow: /app");
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  expect(xml).toContain("/segmentos/dentistas");
  expect(xml).toContain("/planos");
  expect(xml).toContain("/dicas/fluxo-de-caixa-pequena-empresa");
});

test("dicas de gestão: lista leva ao artigo, com chamada para o teste grátis", async ({ page }) => {
  await page.goto("/dicas");
  await page.getByRole("link", { name: /Fluxo de caixa na pequena empresa/ }).click();
  await expect(page).toHaveURL(/\/dicas\/fluxo-de-caixa-pequena-empresa$/);
  await expect(page.getByRole("link", { name: /Fazer o teste grátis/ })).toHaveAttribute("href", "/cadastro");
  await expect(page.locator("footer").getByRole("link", { name: "Dicas de gestão" })).toBeVisible();
});
