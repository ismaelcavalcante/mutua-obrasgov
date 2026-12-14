"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, UserCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface TopNavProps {
  userEmail?: string | null;
}

export function TopNav({ userEmail }: TopNavProps) {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-6 py-3.5 shadow-[var(--shadow-sm)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-teal)] text-base font-extrabold text-white">
            M
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-[var(--color-primary)]">
              Mútua ObrasGov
            </h1>
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Radar Nacional de Contratações Públicas — Confea / Crea / Mútua
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-3">
          <Link
            href="/"
            className="hidden rounded-lg px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-main)] sm:inline-flex"
          >
            Radar de Editais
          </Link>

          <Link
            href="/perfil"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--color-primary)]"
          >
            <UserCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            Meu Acervo (ARTs)
          </Link>

          {userEmail ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:border-red-300 hover:text-red-600"
              title={`Conectado como ${userEmail}`}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)]"
            >
              <LogIn className="h-3.5 w-3.5" />
              Entrar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
