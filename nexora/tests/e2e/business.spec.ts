import { expect, test } from "@playwright/test";
import { admin, newCompany } from "./helpers";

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
  // Emissão = hoje (Brasília) e o único depósito já vêm preenchidos
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  await expect(page.locator("#f-issued_on")).toHaveValue(today);
  await expect(page.locator("#f-warehouse_id option:checked")).toHaveText("Depósito principal");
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

test("sem CRM: cadastro rápido de cliente dentro do pedido (padarias e outros nichos)", async ({ page }) => {
  const email = await newCompany(page);
  // Desliga o CRM da empresa (como nos nichos que não o ativam)
  const db = admin();
  const { data: users } = await db.auth.admin.listUsers({ perPage: 1000 });
  const userId = users.users.find((u) => u.email === email)!.id;
  const { data: m } = await db.from("organization_members").select("organization_id").eq("user_id", userId).single();
  const { data: crm } = await db.from("modules").select("id").eq("key", "crm").single();
  await db.from("organization_modules").delete().eq("organization_id", m!.organization_id).eq("module_id", crm!.id);

  await page.goto("/app/vendas/pedidos/novo");
  await expect(page.locator("#f-customer_id")).toContainText("Nenhum cliente ainda");
  await page.getByRole("button", { name: "Novo cliente" }).click();
  await page.getByRole("button", { name: "Usar “Consumidor final”" }).click();
  await page.getByRole("button", { name: "Cadastrar e selecionar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("#f-customer_id option:checked")).toHaveText("Consumidor final");
  await page.getByRole("button", { name: "Cadastrar", exact: true }).click();
  await page.waitForURL(/pedidos\/[0-9a-f-]{36}/);
  await expect(page.getByText("Consumidor final").first()).toBeVisible();
});

test("pedido sem produto cadastrado: cria o produto ali mesmo, adiciona e confirma (celular)", async ({ page }) => {
  await newCompany(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/vendas/pedidos/novo");
  await page.getByRole("button", { name: "Novo cliente" }).click();
  await page.getByRole("button", { name: "Usar “Consumidor final”" }).click();
  await page.getByRole("button", { name: "Cadastrar e selecionar" }).click();
  await expect(page.locator("#f-customer_id option:checked")).toHaveText("Consumidor final");
  await page.getByRole("button", { name: "Cadastrar", exact: true }).click();
  await page.waitForURL(/pedidos\/[0-9a-f-]{36}/);

  // Sem itens não dá para confirmar; o caminho é cadastrar o produto
  await expect(page.getByRole("button", { name: "Confirmar pedido" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Adicionar" })).toBeDisabled();
  await expect(page.getByText("Quantidade", { exact: true })).toBeVisible();
  await expect(page.getByText("Preço unitário", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Novo produto" }).click();
  await page.getByLabel("Nome").fill("Bolo de cenoura");
  await page.getByRole("button", { name: "Cadastrar e selecionar" }).click();
  await expect(page.getByText("Informe um valor, ex.: 12,50.")).toBeVisible();
  await page.getByLabel("Preço de venda (R$)").fill("45,90");
  await page.getByRole("button", { name: "Cadastrar e selecionar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("#item-ref option:checked")).toHaveText("Bolo de cenoura");
  await expect(page.locator("#item-price")).toHaveValue("45.90");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.fill("#item-quantity", "2");
  await page.getByRole("button", { name: "Adicionar" }).click();
  await expect(page.getByText("R$ 91,80").first()).toBeVisible();
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  await expect(page.getByText("Confirmado").first()).toBeVisible();
});
