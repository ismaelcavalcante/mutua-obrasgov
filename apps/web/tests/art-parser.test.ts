import { describe, expect, it } from "vitest";
import { buildFallbackParsedArt, parseArtPdfBuffer } from "@/lib/ai/art-parser";

describe("ART/CAT PDF Parser", () => {
  it("extracts specialty and ART number from filename in fallback mode", () => {
    const parsed = buildFallbackParsedArt("ART_2026009812_Subestacao_Eletrica.pdf");
    expect(parsed.especialidade).toBe("ELETRICA");
    expect(parsed.numeroArt).toBe("2026009812");
  });

  it("uses fallback cleanly when GEMINI_API_KEY is not set", async () => {
    const res = await parseArtPdfBuffer(Buffer.from("%PDF-1.4 demo"), "CAT_PGR_SST_4455.pdf");
    expect(res.source).toBe("fallback");
    expect(res.data.especialidade).toBe("SST");
    expect(res.data.numeroArt).toBe("4455");
  });
});
