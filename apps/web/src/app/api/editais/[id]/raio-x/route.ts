import { NextRequest, NextResponse } from "next/server";
import { generateRaioX } from "@/lib/ai/raio-x";
import { findEditalById } from "@/lib/editais/repository";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const edital = await findEditalById(id);

  if (!edital) {
    return NextResponse.json({ error: "Edital não encontrado" }, { status: 404 });
  }

  try {
    const result = await generateRaioX(edital);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao gerar Raio-X";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
