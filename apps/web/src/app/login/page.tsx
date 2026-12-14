"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) throw authError;
        router.push("/perfil");
        router.refresh();
      } else {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) throw signUpError;
        setMessage(
          "Cadastro realizado! Se a confirmação por e-mail estiver ativa, verifique sua caixa de entrada ou tente entrar."
        );
        setMode("login");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha na autenticação");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-7 shadow-[var(--shadow-md)]">
          <div className="mb-6 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary-light)] text-[var(--color-primary)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--text-main)]">
                {mode === "login" ? "Acesso do Mutualista" : "Criar Conta Mutualista"}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Integração Confea / Crea / Mútua (LGPD)
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--text-main)]">
              E-mail profissional
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="engenheiro@crea.org.br"
                className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--text-main)]">
              Senha (mínimo 6 caracteres)
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
              />
            </label>

            {error && (
              <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>
            )}
            {message && (
              <p className="rounded-lg bg-[var(--color-teal-light)] p-2.5 text-xs text-[var(--color-teal-dark)]">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" ? "Entrar no Portal" : "Criar Minha Conta"}
            </button>
          </form>

          <div className="mt-5 border-t border-[var(--border-default)] pt-4 text-center text-xs text-[var(--text-muted)]">
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="cursor-pointer font-semibold text-[var(--color-primary)] hover:underline"
              >
                Ainda não tem conta? Cadastre-se aqui
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode("login")}
                className="cursor-pointer font-semibold text-[var(--color-primary)] hover:underline"
              >
                Já possui conta? Fazer login
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
