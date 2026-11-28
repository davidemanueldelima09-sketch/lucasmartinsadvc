import { expect, test } from "@playwright/test";
import { newCompany } from "./helpers";

test("empresa B não acessa registro da empresa A pela URL (IDOR)", async ({ browser }) => {
  const a = await browser.newPage();
  await newCompany(a, "Ana A");
  await a.goto("/app/crm/clientes/novo");
  await a.fill("#f-name", "Cliente Confidencial A");
  await a.getByRole("button", { name: "Cadastrar" }).click();
  await a.getByRole("link", { name: "Cliente Confidencial A" }).click();
  await a.waitForURL(/clientes\/[0-9a-f-]{36}/);
  const url = a.url();

  const ctxB = await browser.newContext();
  const b = await ctxB.newPage();
  await newCompany(b, "Bruno B");
  await b.goto(url);
  await expect(b.getByText("Registro não encontrado")).toBeVisible();
  await expect(b.getByText("Cliente Confidencial A")).toHaveCount(0);
  await b.goto("/app/crm/clientes");
  await expect(b.getByText("Cliente Confidencial A")).toHaveCount(0);
  await ctxB.close();
});

test("usuário comum não acessa o superadmin", async ({ page }) => {
  await newCompany(page);
  const res = await page.goto("/admin");
  expect(res?.status()).toBe(404);
});
