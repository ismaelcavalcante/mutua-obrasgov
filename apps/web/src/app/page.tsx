import { RadarWorkspace } from "@/components/editais/RadarWorkspace";
import { TopNav } from "@/components/layout/TopNav";
import { queryEditais } from "@/lib/editais/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [result, supabase] = await Promise.all([
    queryEditais({ pagina: 1, limite: 20 }),
    createSupabaseServerClient(),
  ]);

  const authUser = supabase ? (await supabase.auth.getUser()).data.user : null;

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav userEmail={authUser?.email ?? null} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        <RadarWorkspace initialEditais={result.items} dataSource={result.source} />
      </main>
    </div>
  );
}
