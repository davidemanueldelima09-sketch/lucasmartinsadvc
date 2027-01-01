import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const PASSWORD = "SenhaForte123";

export function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321", process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}

export function uniq(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Cria usuário confirmado direto pela API admin (evita o rate limit de cadastro). */
export async function createUser(name: string) {
  const email = `${uniq("e2e")}@nexora.test`;
  const { error } = await admin().auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  return email;
}

/**
 * A suíte inteira roda do mesmo IP e passa de 20 logins em 5 min (limite `login:${ip}` de produção).
 * Zera só os contadores de login do banco local antes de cada login — o limite real não muda.
 */
export async function resetLoginRateLimit() {
  const { error } = await admin().from("rate_limits").delete().like("key", "login:%");
  if (error) throw error;
}

export async function login(page: Page, email: string) {
  await resetLoginRateLimit();
  await page.goto("/login");
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
}

export async function onboard(page: Page, company: string, segment = "Comércio e varejo") {
  // Passo 1: escolher como começar (teste grátis do Pro = 3 dias)
  await page.waitForURL("**/onboarding/plano**");
  await page.getByRole("button", { name: "Testar grátis por 3 dias" }).click();
  await page.waitForURL(/\/onboarding(\?|$)/);
  await page.fill("#name", company);
  // Sem nicho: "Meu negócio não está na lista" abre a escolha por segmento
  await page.getByRole("button", { name: "Meu negócio não está na lista" }).click();
  await page.getByRole("radio", { name: new RegExp(segment) }).click();
  // Contas criadas fora do formulário de cadastro precisam aceitar os Termos no onboarding
  const terms = page.getByRole("checkbox", { name: /Li e aceito/ });
  if (await terms.isVisible()) await terms.check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL("**/onboarding/modulos");
  await page.getByRole("button", { name: "Selecionar todos os recomendados" }).click();
  await page.getByRole("button", { name: "Concluir e abrir o painel" }).click();
  await page.waitForURL(/\/app(\?|$)/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Bom dia|Boa tarde|Boa noite/);
}

export async function newCompany(page: Page, name = "Ana Teste") {
  const email = await createUser(name);
  await login(page, email);
  await onboard(page, `${uniq("Empresa ")}`);
  return email;
}
