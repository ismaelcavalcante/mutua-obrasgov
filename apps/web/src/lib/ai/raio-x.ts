import { createClient } from "@supabase/supabase-js";
import type { EditalItem } from "@/lib/editais/types";
import { RaioXEditalSchema, type RaioXEdital } from "@/lib/validators/edital";

export const RAIO_X_PROMPT_VERSION = "v1.0.0";

export interface RaioXResult {
  editalId: string;
  data: RaioXEdital;
  modeloIa: string;
  versaoPrompt: string;
  source: "cache" | "gemini" | "demo";
}

const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    objetoExecutivo: { type: "STRING" },
    requisitosArt: { type: "ARRAY", items: { type: "STRING" } },
    certidoesExigidas: { type: "ARRAY", items: { type: "STRING" } },
    prazoExecucaoDias: { type: "INTEGER", nullable: true },
    scoreRiscoOrgao: { type: "INTEGER" },
    justificativaRisco: { type: "STRING" },
    elegivelRemoto: { type: "BOOLEAN" },
  },
  required: [
    "objetoExecutivo",
    "requisitosArt",
    "certidoesExigidas",
    "prazoExecucaoDias",
    "scoreRiscoOrgao",
    "justificativaRisco",
    "elegivelRemoto",
  ],
};

function buildPrompt(edital: EditalItem): string {
  return [
    "Você é um engenheiro especialista em contratações públicas (Lei 14.133/2021 e Lei 13.303/2016).",
    "Analise os dados do edital abaixo e gere um Raio-X executivo objetivo para um profissional associado à Mútua/Confea/Crea.",
    "Não invente cláusulas não informadas; quando um dado não estiver explícito, adote o padrão legal da modalidade.",
    `Órgão: ${edital.orgaoNome} (${edital.municipio ? `${edital.municipio}/` : ""}${edital.uf})`,
    `Esfera: ${edital.esfera} | Regime: ${edital.regimeJuridico} | Modalidade: ${edital.modalidade}`,
    `Valor Estimado: ${edital.valorEstimado !== null ? `R$ ${edital.valorEstimado.toFixed(2)}` : "Sob consulta"}`,
    `Objeto: ${edital.objeto}`,
    `Especialidades identificadas: ${edital.especialidades.join(", ") || "Engenharia Geral"}`,
  ].join("\n");
}

export function buildDemoRaioX(edital: EditalItem): RaioXEdital {
  const artList =
    edital.especialidades.length > 0
      ? edital.especialidades.map((esp) => `ART de ${esp} compatível com o objeto (${edital.modalidade.replaceAll("_", " ")})`)
      : ["ART registrada no CREA compatível com o objeto técnico"];

  const isDispensa = edital.modalidade === "DISPENSA_ELETRONICA";
  const scoreRisco = edital.esfera === "FEDERAL" ? 90 : edital.esfera === "ESTADUAL" ? 84 : 78;

  return RaioXEditalSchema.parse({
    objetoExecutivo: `Resumo executivo (${edital.orgaoNome}): ${edital.objeto} Modalidade ${edital.modalidade.replaceAll("_", " ")} sob ${edital.regimeJuridico === "LEI_13303" ? "Lei das Estatais (13.303/16)" : "Nova Lei de Licitações (14.133/21)"}.`,
    requisitosArt: artList,
    certidoesExigidas: isDispensa
      ? [
          "Certidão de Regularidade do CREA (Pessoa Física/Jurídica)",
          "CND Federal / Dívida Ativa da União",
          "CRF FGTS e CNDT (para PJ)",
        ]
      : [
          "Certidão de Acervo Técnico (CAT) com atestado registrado no CREA",
          "CND Federal, Estadual e Municipal",
          "CRF FGTS, CNDT e Balanço Patrimonial",
        ],
    prazoExecucaoDias: isDispensa ? 30 : 90,
    scoreRiscoOrgao: scoreRisco,
    justificativaRisco: `Ente ${edital.esfera.toLowerCase()} com publicação regular no PNCP e enquadramento jurídico claro (${edital.regimeJuridico}).`,
    elegivelRemoto: edital.remotoElegivel,
  });
}

async function getCachedRaioX(editalId: string): Promise<RaioXResult | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !serviceKey) return null;

  const supabase = createClient(supabaseUrl, serviceKey);
  const { data, error } = await supabase
    .from("edital_raio_x")
    .select("*")
    .eq("edital_id", editalId)
    .maybeSingle();

  if (error || !data) return null;

  const parsed = RaioXEditalSchema.safeParse({
    objetoExecutivo: data.objeto_executivo,
    requisitosArt: data.requisitos_art,
    certidoesExigidas: data.certidoes_exigidas,
    prazoExecucaoDias: data.prazo_execucao_dias,
    scoreRiscoOrgao: data.score_risco_orgao,
    justificativaRisco: data.justificativa_risco,
    elegivelRemoto: true,
  });

  if (!parsed.success) return null;

  return {
    editalId,
    data: parsed.data,
    modeloIa: String(data.modelo_ia),
    versaoPrompt: String(data.versao_prompt),
    source: "cache",
  };
}

async function saveRaioXCache(editalId: string, data: RaioXEdital, model: string): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return;

  const supabase = createClient(supabaseUrl, serviceKey);
  await supabase.from("edital_raio_x").upsert(
    {
      edital_id: editalId,
      objeto_executivo: data.objetoExecutivo,
      requisitos_art: data.requisitosArt,
      certidoes_exigidas: data.certidoesExigidas,
      prazo_execucao_dias: data.prazoExecucaoDias,
      score_risco_orgao: data.scoreRiscoOrgao,
      justificativa_risco: data.justificativaRisco,
      modelo_ia: model,
      versao_prompt: RAIO_X_PROMPT_VERSION,
    },
    { onConflict: "edital_id" }
  );
}

export async function generateRaioX(edital: EditalItem): Promise<RaioXResult> {
  const cached = await getCachedRaioX(edital.id);
  if (cached) return cached;

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL_RAIO_X || "gemini-2.5-flash";

  if (!apiKey) {
    return {
      editalId: edital.id,
      data: buildDemoRaioX(edital),
      modeloIa: "mutua-deterministic-fallback",
      versaoPrompt: RAIO_X_PROMPT_VERSION,
      source: "demo",
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(edital) }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Falha na Gemini API (${response.status})`);
  }

  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Resposta vazia da Gemini API ao gerar Raio-X.");
  }

  const parsed = RaioXEditalSchema.parse(JSON.parse(rawText));
  await saveRaioXCache(edital.id, parsed, model);

  return {
    editalId: edital.id,
    data: parsed,
    modeloIa: model,
    versaoPrompt: RAIO_X_PROMPT_VERSION,
    source: "gemini",
  };
}
