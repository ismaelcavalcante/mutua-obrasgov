import { NextRequest, NextResponse } from "next/server";
import { queryEditais } from "@/lib/editais/repository";
import { EditalFilterSchema } from "@/lib/validators/edital";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  const parsed = EditalFilterSchema.safeParse({
    esfera: sp.get("esfera") || undefined,
    regime: sp.get("regime") || undefined,
    modalidade: sp.get("modalidade") || undefined,
    uf: sp.get("uf") || undefined,
    apenasRemoto: sp.get("apenasRemoto") === "true" ? true : undefined,
    apenasElegivelCredito: sp.get("apenasElegivelCredito") === "true" ? true : undefined,
    busca: sp.get("busca") || undefined,
    pagina: sp.get("pagina") ? Number(sp.get("pagina")) : undefined,
    limite: sp.get("limite") ? Number(sp.get("limite")) : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parâmetros de filtro inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await queryEditais(parsed.data);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno ao consultar editais";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
