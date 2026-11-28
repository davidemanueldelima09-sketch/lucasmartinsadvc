import Link from "next/link";
import { LoginForm } from "./form";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  const { next, erro } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Entrar no NEXORA</h1>
      <p className="mt-1.5 text-sm text-muted">
        Ainda não tem conta? <Link href="/cadastro" className="font-medium text-primary-ink hover:underline">Comece grátis por 14 dias</Link>
      </p>
      {erro && <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">O link de acesso é inválido ou expirou.</p>}
      <LoginForm next={next} />
    </>
  );
}
