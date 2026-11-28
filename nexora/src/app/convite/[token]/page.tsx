import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/context";
import { acceptInvitation } from "@/lib/actions/settings";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Convite" };

export default async function InvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { token } = await params;
  const { erro } = await searchParams;
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/convite/${token}`)}`);
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-2 px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-background p-8 text-center shadow-card">
        <Logo className="justify-center" />
        <h1 className="mt-6 text-lg font-semibold">Você foi convidado para uma empresa no NEXORA</h1>
        <p className="mt-2 text-[13px] text-muted">Conectado como {user.email}. O convite precisa ter sido enviado para este e-mail.</p>
        {erro && <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">{erro}</p>}
        <form action={acceptInvitation} className="mt-6"><input type="hidden" name="token" value={token} /><Button type="submit" className="w-full" size="lg">Aceitar convite</Button></form>
        <Link href="/app" className="mt-4 block text-[13px] text-muted hover:text-foreground">Agora não</Link>
      </div>
    </main>
  );
}
