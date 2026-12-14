import { NextRequest, NextResponse } from "next/server";
import { generateMinutaMarkdown, MinutaInputSchema } from "@/lib/ai/minuta";
import { findEditalById } from "@/lib/editais/repository";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const edital = await findEditalById(id);

  if (!edital) {
    return NextResponse.json({ error: "Edital não encontrado" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido no corpo da requisição" }, { status: 400 });
  }

  const parsed = MinutaInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados do proponente inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const markdown = generateMinutaMarkdown(edital, parsed.data);
  const safeFilename = `minuta-${edital.id}.md`;

  return NextResponse.json({
    editalId: edital.id,
    filename: safeFilename,
    markdown,
  });
}
