import { redirect } from "next/navigation";
import { TopNav } from "@/components/layout/TopNav";
import {
  PerfilWorkspace,
  type ArtItem,
  type AssociadoProfile,
} from "@/components/perfil/PerfilWorkspace";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: arts }] = await Promise.all([
    supabase
      .from("associados")
      .select(
        "nome_completo, crea_numero, uf, municipio, especialidade_principal, whatsapp_opt_in"
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("arts_acervo")
      .select("id, numero_art, especialidade, descricao_atividade, valor_contrato")
      .eq("associado_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav userEmail={user.email ?? null} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <PerfilWorkspace
          userId={user.id}
          userEmail={user.email ?? ""}
          initialProfile={(profile as AssociadoProfile | null) ?? null}
          initialArts={(arts as ArtItem[] | null) ?? []}
        />
      </main>
    </div>
  );
}
