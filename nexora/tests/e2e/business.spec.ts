import { expect, test } from "@playwright/test";
import { newCompany } from "./helpers";

test("ciclo comercial: produto → entrada de estoque → pedido → confirmação → recebimento", async ({ page }) => {
  await newCompany(page);

  await page.goto("/app/vendas/produtos/novo");
  await page.fill("#f-name", "Café Especial 1kg");
  await page.fill("#f-sku", "CAF-1KG");
  await page.fill("#f-min_stock", "5");
  await page.fill("#f-cost", "38,50");
  await page.fill("#f-price", "79,90");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.getByRole("link", { name: "Café Especial 1kg" })).toBeVisible();

  await page.goto("/app/estoque/movimentacoes/novo");
  await page.selectOption("#f-product_id", { label: "Café Especial 1kg" });
  await page.selectOption("#f-warehouse_id", { index: 1 });
  await page.fill("#f-quantity", "20");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await page.waitForURL("**/movimentacoes?**");

  await page.goto("/app/crm/clientes/novo");
  await page.fill("#f-name", "Padaria Central");
  await page.fill("#f-document", "11222333000181");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.getByRole("link", { name: "Padaria Central" })).toBeVisible();

  await page.goto("/app/vendas/pedidos/novo");
  await page.selectOption("#f-customer_id", { label: "Padaria Central" });
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await page.waitForURL(/pedidos\/[0-9a-f-]{36}/);
  await page.selectOption("select[name=ref]", { label: "Café Especial 1kg" });
  await page.fill("input[name=quantity]", "17");
  await page.getByRole("button", { name: "Adicionar" }).click();
  await expect(page.getByText("R$ 1.358,30").first()).toBeVisible();
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  await expect(page.getByText("Confirmado").first()).toBeVisible();

  await page.goto("/app/estoque");
  const row = page.getByRole("row", { name: /Café Especial 1kg/ });
  await expect(row).toContainText("3 un");
  await expect(row).toContainText("Repor");

  await page.goto("/app/financeiro/lancamentos");
  await page.getByRole("button", { name: "Receber" }).first().click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.locator("td").getByText("Liquidado").first()).toBeVisible();

  await page.goto("/app");
  await expect(page.getByText("Faturamento do mês").locator("..")).toContainText("R$ 1.358,30");
});

test("validação server-side do CRUD: CPF/CNPJ inválido é recusado", async ({ page }) => {
  await newCompany(page);
  await page.goto("/app/crm/clientes/novo");
  await page.fill("#f-name", "Cliente X");
  await page.fill("#f-document", "11111111111");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.getByText("CPF/CNPJ inválido")).toBeVisible();
  await expect(page.locator("#f-name")).toHaveValue("Cliente X");
});
