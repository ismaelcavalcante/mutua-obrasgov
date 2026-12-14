import { NextRequest, NextResponse } from "next/server";
import {
  calcularSimulacaoCredito,
  SimulacaoCreditoInputSchema,
} from "@/lib/credito/simulator";
import { findEditalById } from "@/lib/editais/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = SimulacaoCreditoInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parâmetros de simulação inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const edital = await findEditalById(parsed.data.editalId);
  if (!edital) {
    return NextResponse.json({ error: "Edital não encontrado" }, { status: 404 });
  }

  const resultado = calcularSimulacaoCredito(parsed.data);

  let persisted = false;
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { error } = await supabase.from("simulacoes_credito").insert({
        associado_id: user.id,
        edital_id: UUID_REGEX.test(edital.id) ? edital.id : null,
        linha_credito: resultado.linhaCredito,
        valor_solicitado: resultado.valorSolicitado,
        prazo_meses: resultado.prazoMeses,
        taxa_mensal_estimada: resultado.taxaMensal,
        parcela_estimada: resultado.parcelaEstimada,
      });
      persisted = !error;
    }
  }

  return NextResponse.json({
    editalId: edital.id,
    orgaoNome: edital.orgaoNome,
    persisted,
    ...resultado,
  });
}
