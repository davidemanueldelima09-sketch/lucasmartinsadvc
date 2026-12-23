import { expect, test } from "@playwright/test";

for (const path of ["/", "/funcionalidades", "/segmentos", "/planos", "/sobre", "/contato", "/termos", "/privacidade", "/parceiros", "/dicas", "/dicas/fluxo-de-caixa-pequena-empresa", "/dicas/como-calcular-preco-de-venda"]) {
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
  expect(xml).toContain("/dicas/como-calcular-preco-de-venda");
});

test("dicas de gestão: lista leva ao artigo, com chamada para o teste grátis", async ({ page }) => {
  await page.goto("/dicas");
  await page.getByRole("link", { name: /Fluxo de caixa na pequena empresa/ }).click();
  await expect(page).toHaveURL(/\/dicas\/fluxo-de-caixa-pequena-empresa$/);
  await expect(page.getByRole("link", { name: /Fazer o teste grátis/ })).toHaveAttribute("href", "/cadastro");
  await expect(page.locator("footer").getByRole("link", { name: "Dicas de gestão" })).toBeVisible();
});

test("títulos com máscara aparecem no Chrome (/planos e home)", async ({ page }) => {
  const shown = async () => {
    const h1 = page.locator("h1").first();
    await expect(h1).toBeVisible();
    await expect.poll(() => h1.evaluate((el) => {
      const inner = el.parentElement as HTMLElement;
      const s = getComputedStyle(inner);
      return Number(s.opacity) === 1 && !s.clipPath.includes("100%");
    }), { timeout: 5000 }).toBe(true);
  };
  await page.goto("/planos");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Preço claro");
  await shown();
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  for (let y = 0; y < 30; y++) await page.mouse.wheel(0, -400);
  const blocks = page.locator("[data-mask-reveal]");
  const n = await blocks.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    await blocks.nth(i).scrollIntoViewIfNeeded();
    await expect(blocks.nth(i)).toHaveAttribute("data-mask-reveal", "shown");
  }
});
