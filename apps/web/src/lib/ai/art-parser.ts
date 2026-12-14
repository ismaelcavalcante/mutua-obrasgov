import { z } from "zod";
import { ESPECIALIDADE_CODES } from "@/lib/confea/catalog";

export const ArtEspecialidadeSchema = z.enum(ESPECIALIDADE_CODES);

export const ParsedArtSchema = z.object({
  numeroArt: z.string().trim().min(3).max(40),
  especialidade: ArtEspecialidadeSchema,
  descricaoAtividade: z.string().trim().min(5).max(500),
  valorContrato: z.number().nonnegative().nullable(),
  creaDetectado: z.string().trim().max(30).nullable(),
});

export type ParsedArtResult = z.infer<typeof ParsedArtSchema>;

const GEMINI_ART_SCHEMA = {
  type: "OBJECT",
  properties: {
    numeroArt: { type: "STRING" },
    especialidade: {
      type: "STRING",
      enum: [...ESPECIALIDADE_CODES],
    },
    descricaoAtividade: { type: "STRING" },
    valorContrato: { type: "NUMBER", nullable: true },
    creaDetectado: { type: "STRING", nullable: true },
  },
  required: [
    "numeroArt",
    "especialidade",
    "descricaoAtividade",
    "valorContrato",
    "creaDetectado",
  ],
};

export function buildFallbackParsedArt(filename: string): ParsedArtResult {
  const cleanName = filename.replace(/\.pdf$/i, "").trim();
  const upper = cleanName.toUpperCase();

  let especialidade: ParsedArtResult["especialidade"] = "CIVIL";
  if (upper.includes("ELETR") || upper.includes("SPDA")) especialidade = "ELETRICA";
  else if (upper.includes("SST") || upper.includes("PGR") || upper.includes("SEGUR"))
    especialidade = "SST";
  else if (upper.includes("AMB")) especialidade = "AMBIENTAL";

  const digits = cleanName.replace(/\D/g, "");
  const numeroArt = digits.length >= 4 ? digits.slice(0, 14) : `ART-${Date.now().toString().slice(-6)}`;

  return ParsedArtSchema.parse({
    numeroArt,
    especialidade,
    descricaoAtividade: `Atividade técnica importada do documento ${filename}`,
    valorContrato: null,
    creaDetectado: null,
  });
}

export async function parseArtPdfBuffer(
  buffer: Buffer,
  filename: string
): Promise<{ data: ParsedArtResult; source: "gemini" | "fallback" }> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL_RAIO_X || "gemini-2.5-flash";

  if (!apiKey) {
    return {
      data: buildFallbackParsedArt(filename),
      source: "fallback",
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const base64Pdf = buffer.toString("base64");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: "Extraia os dados principais desta ART ou CAT do CREA: numeroArt, especialidade (CIVIL, ELETRICA, MECANICA, SST, AMBIENTAL, AGRONOMIA, QUIMICA, PRODUCAO, MINAS_GEOLOGIA, AGRIMENSURA, COMPUTACAO ou OUTRAS), descricaoAtividade resumida, valorContrato numérico (ou null) e creaDetectado (ou null).",
            },
            {
              inline_data: {
                mime_type: "application/pdf",
                data: base64Pdf,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: GEMINI_ART_SCHEMA,
      },
    }),
  });

  if (!response.ok) {
    return {
      data: buildFallbackParsedArt(filename),
      source: "fallback",
    };
  }

  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    return {
      data: buildFallbackParsedArt(filename),
      source: "fallback",
    };
  }

  return {
    data: ParsedArtSchema.parse(JSON.parse(rawText)),
    source: "gemini",
  };
}
