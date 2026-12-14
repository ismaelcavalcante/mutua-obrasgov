import { NextRequest, NextResponse } from "next/server";
import { generateRaioX } from "@/lib/ai/raio-x";
import { findEditalById } from "@/lib/editais/repository";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const clientIp = getClientIdentifier(request);
  const limit = checkRateLimit(`raio-x:${clientIp}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Limite de requisições de IA atingido. Aguarde alguns segundos." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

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
