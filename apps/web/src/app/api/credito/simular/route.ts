import { NextRequest, NextResponse } from "next/server";
import {
  calcularSimulacaoCredito,
  SimulacaoCreditoInputSchema,
} from "@/lib/credito/simulator";
import { findEditalById } from "@/lib/editais/repository";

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
  return NextResponse.json({
    editalId: edital.id,
    orgaoNome: edital.orgaoNome,
    ...resultado,
  });
}
