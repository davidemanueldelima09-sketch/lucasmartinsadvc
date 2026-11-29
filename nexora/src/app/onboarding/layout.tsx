import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { signOut } from "@/lib/actions/session";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface-2">
      <header className="flex h-16 items-center justify-between border-b border-border bg-background px-6">
        <Link href="/"><Logo /></Link>
        <form action={signOut}><button className="text-[13px] text-muted hover:text-foreground">Sair</button></form>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">{children}</main>
    </div>
  );
}
