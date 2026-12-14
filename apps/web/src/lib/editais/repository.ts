import { createClient } from "@supabase/supabase-js";
import { DEMO_EDITAIS, filterEditais } from "@/lib/editais/demo-data";
import type { EditalItem, EditaisQueryResult } from "@/lib/editais/types";
import type { EditalFilter } from "@/lib/validators/edital";

interface SupabaseEditalRow {
  id: string;
  pncp_id: string;
  esfera: EditalItem["esfera"];
  regime_juridico: EditalItem["regimeJuridico"];
  modalidade: string;
  orgao_nome: string;
  uf: string;
  municipio: string | null;
  objeto: string;
  especialidades: string[] | null;
  valor_estimado: number | null;
  data_encerramento: string | null;
  remoto_elegivel: boolean;
  elegivel_credito_mutua: boolean;
  url_origem: string;
}

function mapSupabaseRow(row: SupabaseEditalRow): EditalItem {
  return {
    id: row.id,
    pncpId: row.pncp_id,
    esfera: row.esfera,
    regimeJuridico: row.regime_juridico,
    modalidade: row.modalidade,
    orgaoNome: row.orgao_nome,
    uf: row.uf,
    municipio: row.municipio,
    objeto: row.objeto,
    especialidades: row.especialidades ?? [],
    valorEstimado: row.valor_estimado,
    dataEncerramento: row.data_encerramento,
    remotoElegivel: row.remoto_elegivel,
    elegivelCreditoMutua: row.elegivel_credito_mutua,
    compatibilidadeArt: 90,
    urlOrigem: row.url_origem,
  };
}

export async function queryEditais(filter: EditalFilter): Promise<EditaisQueryResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    const filtered = filterEditais(DEMO_EDITAIS, filter);
    const start = (filter.pagina - 1) * filter.limite;
    return {
      items: filtered.slice(start, start + filter.limite),
      total: filtered.length,
      pagina: filter.pagina,
      limite: filter.limite,
      source: "demo",
    };
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  let query = supabase
    .from("editais")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (filter.esfera) query = query.eq("esfera", filter.esfera);
  if (filter.regime) query = query.eq("regime_juridico", filter.regime);
  if (filter.modalidade) query = query.eq("modalidade", filter.modalidade);
  if (filter.uf) query = query.eq("uf", filter.uf);
  if (filter.apenasRemoto) query = query.eq("remoto_elegivel", true);
  if (filter.apenasElegivelCredito) query = query.eq("elegivel_credito_mutua", true);
  if (filter.busca) {
    const safeTerm = filter.busca.replace(/[,()]/g, " ").trim();
    if (safeTerm) {
      query = query.or(
        `objeto.ilike.%${safeTerm}%,orgao_nome.ilike.%${safeTerm}%,municipio.ilike.%${safeTerm}%`
      );
    }
  }

  const from = (filter.pagina - 1) * filter.limite;
  const to = from + filter.limite - 1;
  const { data, count, error } = await query.range(from, to);

  if (error) {
    throw new Error(`Erro ao consultar editais no Supabase: ${error.message}`);
  }

  return {
    items: ((data as SupabaseEditalRow[] | null) ?? []).map(mapSupabaseRow),
    total: count ?? 0,
    pagina: filter.pagina,
    limite: filter.limite,
    source: "supabase",
  };
}

export async function findEditalById(id: string): Promise<EditalItem | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return DEMO_EDITAIS.find((item) => item.id === id) ?? null;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data, error } = await supabase
    .from("editais")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return mapSupabaseRow(data as SupabaseEditalRow);
}
