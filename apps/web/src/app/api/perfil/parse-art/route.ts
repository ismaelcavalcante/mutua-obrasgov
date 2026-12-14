import { NextRequest, NextResponse } from "next/server";
import { parseArtPdfBuffer } from "@/lib/ai/art-parser";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  const clientIp = getClientIdentifier(request);
  const limit = checkRateLimit(`parse-art:${clientIp}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Muitas leituras de PDF seguidas. Aguarde alguns segundos." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Autenticação necessária" }, { status: 401 });
    }
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Arquivo PDF não enviado" }, { status: 400 });
  }

  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "Apenas arquivos PDF são aceitos" }, { status: 400 });
  }

  if (file.size > MAX_PDF_BYTES) {
    return NextResponse.json(
      { error: "O arquivo PDF excede o limite de 5 MB" },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const result = await parseArtPdfBuffer(buffer, file.name);

  return NextResponse.json(result);
}
