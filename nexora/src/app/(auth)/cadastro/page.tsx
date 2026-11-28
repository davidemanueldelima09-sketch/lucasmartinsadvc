import Link from "next/link";
import { SignupForm } from "./form";

export const metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Crie sua conta</h1>
      <p className="mt-1.5 text-sm text-muted">
        14 dias grátis do plano Pro. Sem cartão de crédito. Já tem conta? <Link href="/login" className="font-medium text-primary-ink hover:underline">Entrar</Link>
      </p>
      <SignupForm />
    </>
  );
}
