import { NextRequest, NextResponse } from "next/server";
import {
  CreateConsorcioSchema,
  DEMO_PARCEIROS_MUTUA,
  matchParceirosParaEdital,
} from "@/lib/consorcio/matcher";
import { findEditalById } from "@/lib/editais/repository";

export async function GET(request: NextRequest) {
  const editalId = request.nextUrl.searchParams.get("editalId");
  if (!editalId) {
    return NextResponse.json({ parceiros: DEMO_PARCEIROS_MUTUA });
  }

  const edital = await findEditalById(editalId);
  if (!edital) {
    return NextResponse.json({ error: "Edital não encontrado" }, { status: 404 });
  }

  return NextResponse.json({
    editalId: edital.id,
    parceiros: matchParceirosParaEdital(edital),
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = CreateConsorcioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados do consórcio inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const edital = await findEditalById(parsed.data.editalId);
  if (!edital) {
    return NextResponse.json({ error: "Edital não encontrado" }, { status: 404 });
  }

  const parceiros = DEMO_PARCEIROS_MUTUA.filter((p) =>
    parsed.data.parceirosIds.includes(p.id)
  );

  return NextResponse.json(
    {
      id: `cons-${Date.now()}`,
      status: "ABERTO",
      editalId: edital.id,
      titulo: parsed.data.titulo,
      criador: {
        nome: parsed.data.criadorNome,
        crea: parsed.data.criadorCrea,
      },
      parceirosConvidados: parceiros,
    },
    { status: 201 }
  );
}
