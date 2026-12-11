import { createHmac } from "node:crypto";
import { test, expect } from "@playwright/test";
import { newCompany, PASSWORD } from "./helpers";

/** TOTP (RFC 6238) a partir da chave base32 exibida no cadastro do autenticador. */
function totp(secret: string, offset = 0) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offset));
  const h = createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000)).padStart(6, "0");
}

test("verificação em duas etapas: ativar, exigir no login e liberar com o código", async ({ page }) => {
  test.setTimeout(120_000);
  const email = await newCompany(page, "Dona Segura");

  await page.goto("/app/configuracoes/perfil");
  await page.getByRole("button", { name: /Ativar com app autenticador/ }).click();
  await expect(page.getByAltText("QR code para o app autenticador")).toBeVisible();
  const secret = (await page.locator("code").first().innerText()).trim();
  await page.fill("#mfa-code", totp(secret));
  await page.getByRole("button", { name: "Confirmar e ativar" }).click();
  await expect(page.getByText("Verificação em duas etapas ativada")).toBeVisible();

  // Novo login: senha sozinha não basta
  await page.context().clearCookies();
  await page.goto("/login");
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/login/verificar**");

  // Tentar pular a etapa abrindo o painel direto também cai na verificação
  await page.goto("/app/crm/clientes");
  await expect(page).toHaveURL(/\/login\/verificar/);

  await page.fill("#code", "000000");
  await page.getByRole("button", { name: "Verificar e entrar" }).click();
  await expect(page.getByText(/Código inválido/)).toBeVisible();

  await page.fill("#code", totp(secret));
  await page.getByRole("button", { name: "Verificar e entrar" }).click();
  await page.waitForURL(/\/app/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("superadmin inexistente para usuário comum (404)", async ({ page }) => {
  await newCompany(page, "Usuário Comum");
  const res = await page.goto("/admin");
  expect(res?.status()).toBe(404);
});
