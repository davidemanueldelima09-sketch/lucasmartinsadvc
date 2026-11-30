import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, newCompany } from "./helpers";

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

test("superadmin vê a sede dos agentes em 3D com o status real", async ({ page }) => {
  test.setTimeout(120_000);
  const db = admin();
  const email = await newCompany(page, "Dono Nexora");
  // Superadmin exige verificação em duas etapas
  await page.goto("/app/configuracoes/perfil");
  await page.getByRole("button", { name: /Ativar com app autenticador/ }).click();
  const secret = (await page.locator("code").first().innerText()).trim();
  await page.fill("#mfa-code", totp(secret));
  await page.getByRole("button", { name: "Confirmar e ativar" }).click();
  await expect(page.getByText("Verificação em duas etapas ativada")).toBeVisible();
  await db.from("profiles").update({ is_superadmin: true }).eq("email", email);
  await db.from("agent_status").update({ estado: "trabalhando", tarefa: "Implementando a página de nichos", ultimo: "Testes verdes", atualizado_em: new Date().toISOString() }).eq("id", "eng");

  await page.goto("/admin/agentes");
  await expect(page.getByRole("heading", { name: "Sede dos agentes" })).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByText("Agora: Implementando a página de nichos")).toBeVisible();
  await expect(page.getByText("1 trabalhando · 9 descansando")).toBeVisible();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: "test-results/sede-admin.png" });

  // Histórico: início, commit com arquivos e fim
  const t0 = Date.now();
  await db.from("agent_log").insert([
    { agent_id: "eng", tipo: "inicio", texto: "Implementando a página de nichos", ref: "abc1234", created_at: new Date(t0 - 60 * 60e3).toISOString() },
    { agent_id: "eng", tipo: "commit", texto: "Nichos no cadastro", ref: "0123456789abcdef", created_at: new Date(t0 - 30 * 60e3).toISOString(),
      detalhes: { adicionados: ["src/lib/niches.ts"], editados: ["src/app/app/page.tsx", "src/app/onboarding/page.tsx"], excluidos: ["src/old.ts"], renomeados: [] } },
    { agent_id: "eng", tipo: "fim", texto: "Nichos prontos e testados", created_at: new Date(t0 - 5 * 60e3).toISOString(),
      detalhes: { commits: 1, adicionados: 1, editados: 2, excluidos: 1, renomeados: 0 } },
  ]);
  await page.getByRole("link", { name: "Histórico completo" }).click();
  await expect(page.getByRole("heading", { name: "Histórico dos agentes" })).toBeVisible();
  await expect(page.getByText("Começou a trabalhar").first()).toBeVisible();
  await expect(page.getByText("Foi descansar").first()).toBeVisible();
  await page.getByText(/adicionou 1 · editou 2 · excluiu 1/).first().click();
  await expect(page.getByText("src/lib/niches.ts").first()).toBeVisible();
  await page.screenshot({ path: "test-results/historico-agentes.png", fullPage: true });
  await page.getByRole("link", { name: /Engenharia/ }).first().click();
  await expect(page).toHaveURL(/agente=eng/);
  await db.from("agent_status").update({ estado: "descansando", tarefa: null }).eq("id", "eng");
});

test("usuário comum não acessa a sede dos agentes", async ({ page }) => {
  await newCompany(page, "Cliente Comum");
  const res = await page.goto("/admin/agentes");
  expect(res?.status()).toBe(404);
});
