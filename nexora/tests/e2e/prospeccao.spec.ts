import { createServer, type Server } from "node:http";
import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, newCompany } from "./helpers";

// Servidor falso no lugar do Overpass (OVERPASS_URL=http://127.0.0.1:4599 ao rodar os E2E)
const PORT = Number(new URL(process.env.OVERPASS_URL ?? "http://127.0.0.1:4599").port);
let server: Server;
const queries: string[] = [];

test.beforeAll(async () => {
  server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    queries.push(new URLSearchParams(body).get("data") ?? new URL(req.url ?? "/", "http://x").searchParams.get("data") ?? "");
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ elements: [
      { type: "node", id: 101, tags: { name: "Padaria Teste Zap", "contact:whatsapp": "+55 41 99999-8888", "addr:city": "Curitiba", website: "https://padariateste.com.br" } },
      { type: "node", id: 102, tags: { name: "Padaria Fixa", phone: "(41) 3333-4444", "addr:city": "Curitiba" } },
      { type: "node", id: 103, tags: { name: "Rede Nacional de Pães", brand: "Rede", phone: "41 98888-7777" } },
      { type: "node", id: 104, tags: { name: "Padaria Sem Telefone" } },
    ] }));
  });
  await new Promise<void>((r) => server.listen(PORT, "127.0.0.1", () => r()));
});
test.afterAll(() => new Promise<void>((r) => server.close(() => r())));

function totp(secret: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000)).padStart(6, "0");
}

test("superadmin busca empresas por segmento e cidade e abre o WhatsApp com a mensagem", async ({ page }) => {
  test.skip(!process.env.OVERPASS_URL, "defina OVERPASS_URL=http://127.0.0.1:4599 para rodar");
  test.setTimeout(120_000);
  const email = await newCompany(page, "David Prospecta");
  await page.goto("/app/configuracoes/perfil");
  await page.getByRole("button", { name: /Ativar com app autenticador/ }).click();
  const secret = (await page.locator("code").first().innerText()).trim();
  await page.fill("#mfa-code", totp(secret));
  await page.getByRole("button", { name: "Confirmar e ativar" }).click();
  await expect(page.getByText("Verificação em duas etapas ativada")).toBeVisible();
  await admin().from("profiles").update({ is_superadmin: true }).eq("email", email);

  await page.goto("/admin");
  await page.getByRole("link", { name: "Prospecção" }).first().click();
  await expect(page.getByRole("heading", { name: "Prospecção" })).toBeVisible();
  await page.selectOption("#segmento", "padarias");
  await page.selectOption("#uf", "PR");
  await page.fill("#cidade", "curitiba");
  const unique = `padaria ${Date.now()}`; // busca nova a cada execução (o resultado fica em cache por 1 dia)
  await page.fill("#q", unique);
  await page.getByRole("button", { name: "Buscar empresas" }).click();

  await expect(page.getByText("2 de 4 empresas")).toBeVisible();
  expect(queries.some((q) => q.includes('area["ISO3166-2"="BR-PR"]') && q.includes(unique.split(" ")[1]))).toBe(true);
  await expect(page.getByText("Padaria Teste Zap")).toBeVisible();
  await expect(page.getByText("Rede Nacional de Pães")).toBeHidden();
  const href = await page.getByRole("link", { name: "WhatsApp" }).first().getAttribute("href");
  expect(href).toContain("https://wa.me/5541999998888?text=");
  expect(decodeURIComponent(href!.split("text=")[1])).toContain("Sou o David, do NEXORA. Vi a Padaria Teste Zap aqui em Curitiba");

  await page.getByLabel("Esconder redes").uncheck();
  await page.getByLabel("Só com telefone").uncheck();
  await expect(page.getByText("4 de 4 empresas")).toBeVisible();
  await page.getByRole("button", { name: "Marcar como contatado" }).first().click();
  await expect(page.getByText(/Contatado em/)).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Baixar planilha/ }).click();
  expect((await download).suggestedFilename()).toBe("prospeccao-padarias-pr-curitiba.csv");
  await page.screenshot({ path: "test-results/prospeccao.png", fullPage: true });
});

test("usuário comum não acessa a prospecção", async ({ page }) => {
  await newCompany(page, "Cliente Comum");
  const res = await page.goto("/admin/prospeccao?uf=PR&segmento=padarias");
  expect(res?.status()).toBe(404);
});
