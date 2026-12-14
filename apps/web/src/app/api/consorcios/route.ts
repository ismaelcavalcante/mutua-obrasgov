import { NextRequest, NextResponse } from "next/server";
import {
  CreateConsorcioSchema,
  DEMO_PARCEIROS_MUTUA,
  matchParceirosParaEdital,
} from "@/lib/consorcio/matcher";
import { findEditalById } from "@/lib/editais/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  let consorcioId = `cons-${Date.now()}`;
  let persisted = false;

  const supabase = await createSupabaseServerClient();
  if (supabase && UUID_REGEX.test(edital.id)) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: inserted, error } = await supabase
        .from("consorcios")
        .insert({
          edital_id: edital.id,
          criador_id: user.id,
          titulo: parsed.data.titulo,
          status: "ABERTO",
        })
        .select("id")
        .single();

      if (!error && inserted?.id) {
        consorcioId = String(inserted.id);
        persisted = true;
      }
    }
  }

  return NextResponse.json(
    {
      id: consorcioId,
      persisted,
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
