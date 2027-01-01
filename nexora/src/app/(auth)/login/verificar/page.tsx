import { VerifyForm } from "./form";

export const metadata = { title: "Verificação em duas etapas" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/app";
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Verificação em duas etapas</h1>
      <p className="mt-1.5 text-sm text-muted">Digite o código de 6 dígitos do seu app autenticador (Google Authenticator, Microsoft Authenticator, 1Password…).</p>
      <VerifyForm next={safe} />
    </>
  );
}
