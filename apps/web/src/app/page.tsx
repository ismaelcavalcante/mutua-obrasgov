import { RadarWorkspace } from "@/components/editais/RadarWorkspace";
import { TopNav } from "@/components/layout/TopNav";
import { applyDynamicArtMatch, type UserAcervoContext } from "@/lib/editais/match";
import { queryEditais } from "@/lib/editais/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [result, supabase] = await Promise.all([
    queryEditais({ pagina: 1, limite: 20 }),
    createSupabaseServerClient(),
  ]);

  const authUser = supabase ? (await supabase.auth.getUser()).data.user : null;

  let userContext: UserAcervoContext | null = null;
  if (supabase && authUser) {
    const [{ data: profile }, { data: arts }] = await Promise.all([
      supabase
        .from("associados")
        .select("especialidade_principal, uf")
        .eq("id", authUser.id)
        .maybeSingle(),
      supabase
        .from("arts_acervo")
        .select("especialidade")
        .eq("associado_id", authUser.id),
    ]);

    if (profile) {
      userContext = {
        especialidadePrincipal: String(profile.especialidade_principal),
        uf: String(profile.uf),
        artsEspecialidades: (arts ?? []).map((a) => String(a.especialidade)),
      };
    }
  }

  const editaisWithMatch = applyDynamicArtMatch(result.items, userContext);

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav userEmail={authUser?.email ?? null} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        <RadarWorkspace
          initialEditais={editaisWithMatch}
          initialTotal={result.total}
          dataSource={result.source}
        />
      </main>
    </div>
  );
}
