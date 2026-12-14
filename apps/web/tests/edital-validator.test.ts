import { describe, expect, it } from "vitest";
import { EditalFilterSchema, RaioXEditalSchema } from "@/lib/validators/edital";

describe("EditalFilterSchema", () => {
  it("normalizes UF to uppercase and applies pagination defaults", () => {
    const parsed = EditalFilterSchema.parse({
      uf: "mt",
      esfera: "ESTADUAL",
      apenasRemoto: true,
    });

    expect(parsed.uf).toBe("MT");
    expect(parsed.pagina).toBe(1);
    expect(parsed.limite).toBe(20);
  });

  it("rejects invalid UF length", () => {
    const result = EditalFilterSchema.safeParse({ uf: "MTO" });
    expect(result.success).toBe(false);
  });
});

describe("RaioXEditalSchema", () => {
  it("validates structured AI Raio-X payload", () => {
    const payload = {
      objetoExecutivo: "Contratação de empresa para elaboração de laudo estrutural e PGR.",
      requisitosArt: ["ART de Laudo Técnico Estrutural", "ART de Segurança do Trabalho"],
      certidoesExigidas: ["CND Federal", "CRF FGTS"],
      prazoExecucaoDias: 45,
      scoreRiscoOrgao: 85,
      justificativaRisco: "Órgão com histórico regular de empenhos e pagamentos no PNCP.",
      elegivelRemoto: false,
    };

    expect(RaioXEditalSchema.parse(payload).scoreRiscoOrgao).toBe(85);
  });
});
