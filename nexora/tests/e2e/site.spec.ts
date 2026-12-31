import { expect, test } from "@playwright/test";

for (const path of ["/", "/funcionalidades", "/segmentos", "/planos", "/sobre", "/contato", "/termos", "/privacidade", "/parceiros", "/dicas", "/dicas/fluxo-de-caixa-pequena-empresa", "/dicas/como-calcular-preco-de-venda", "/dicas/controle-de-estoque-pequena-empresa"]) {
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
  expect(xml).toContain("/dicas/controle-de-estoque-pequena-empresa");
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

for (const [width, height] of [[390, 844], [390, 664], [1280, 800], [1440, 900]]) {
  test(`aviso de cookies não cobre os botões da home (${width}x${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const notice = page.getByRole("region", { name: "Aviso de cookies" });
    await expect(notice).toBeVisible();
    // Sem rolar a página: os botões precisam estar na tela e receber o clique com o aviso aberto.
    for (const link of [
      page.locator("main").getByRole("link", { name: "Testar grátis" }),
      page.locator("main").getByRole("link", { name: "Planos", exact: true }),
      page.locator("header").getByRole("link", { name: "Começar grátis" }),
    ]) {
      await expect.poll(() => link.first().evaluate((el) => {
        const r = el.getBoundingClientRect();
        const inside = r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
        return inside && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      })).toBe(true);
    }
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.locator("main").getByRole("link", { name: "Testar grátis" }).first().click();
    await expect(page).toHaveURL(/\/cadastro/);
  });
}

test("aviso de cookies fecha e não volta", async ({ page }) => {
  await page.goto("/planos");
  const notice = page.getByRole("region", { name: "Aviso de cookies" });
  await notice.getByRole("button", { name: "Entendi" }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(notice).toHaveCount(0);
});

test("cabeçalho cabe em celular estreito (320px): Começar grátis e menu inteiros na tela", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.locator("header").getByRole("link", { name: "Começar grátis" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeInViewport({ ratio: 1 });
});

test("preço por ano em /planos tem contraste de 4,5:1 nos três cartões", async ({ page }) => {
  await page.goto("/planos");
  const lines = page.getByText(/cobrados por ano|cobrado mensalmente/);
  await expect(lines).toHaveCount(3);
  // Fundo de cada cartão no ponto menos favorável: branco e, no plano em destaque, o azul do topo do degradê.
  const ratios = await lines.evaluateAll((els) => els.map((el) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const lum = () => {
      const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    ctx.fillStyle = el.parentElement!.textContent!.includes("Mais escolhido") ? "#cbe8fb" : "#ffffff";
    ctx.fillRect(0, 0, 1, 1);
    const bg = lum();
    ctx.fillStyle = getComputedStyle(el).color; // a transparência é composta sobre o fundo
    ctx.fillRect(0, 0, 1, 1);
    return (bg + 0.05) / (lum() + 0.05);
  }));
  for (const r of ratios) expect(r).toBeGreaterThanOrEqual(4.5);
  expect(Math.max(...ratios)).toBeLessThan(21);
});
