import { expect, test } from "@playwright/test";

test("manifest PWA servido com os campos corretos", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  const m = await res.json();
  expect(m.short_name).toBe("NEXORA");
  expect(m.start_url).toBe("/app");
  expect(m.display).toBe("standalone");
  expect(m.theme_color).toBe("#0B0B0D");
  expect(m.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
  for (const icon of m.icons) expect((await request.get(icon.src)).status()).toBe(200);
});

test("CSP com nonce presente na home", async ({ request }) => {
  const res = await request.get("/");
  const csp = res.headers()["content-security-policy"] ?? "";
  expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
  expect(csp).toContain("frame-ancestors 'none'");
});

for (const path of ["/", "/login"]) {
  test(`sem violações de CSP em ${path}`, async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text()); });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(violations).toEqual([]);
  });
}

test("cadastro mostra o plano escolhido no site", async ({ page }) => {
  await page.goto("/cadastro?plano=pro&ciclo=anual");
  await expect(page.getByTestId("plan-chip")).toContainText("Pro");
  await expect(page.getByTestId("plan-chip")).toContainText("anual");
});

test("plano inexistente na URL é ignorado", async ({ page }) => {
  await page.goto("/cadastro?plano=hack&ciclo=anual");
  await expect(page.getByTestId("plan-chip")).toHaveCount(0);
});
