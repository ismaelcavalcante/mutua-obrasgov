import { describe, expect, it } from "vitest";
import { generateMinutaMarkdown, MinutaInputSchema } from "@/lib/ai/minuta";
import { buildDemoRaioX, generateRaioX } from "@/lib/ai/raio-x";
import { DEMO_EDITAIS } from "@/lib/editais/demo-data";

describe("Raio-X IA", () => {
  it("builds deterministic fallback Raio-X when GEMINI_API_KEY is not set", async () => {
    const edital = DEMO_EDITAIS[0]!;
    const result = await generateRaioX(edital);

    expect(result.source).toBe("demo");
    expect(result.editalId).toBe(edital.id);
    expect(result.data.requisitosArt.length).toBeGreaterThan(0);
    expect(result.data.scoreRiscoOrgao).toBeGreaterThanOrEqual(0);
    expect(result.data.scoreRiscoOrgao).toBeLessThanOrEqual(100);
  });

  it("includes Lei 13.303 wording for state-owned company editais", () => {
    const estatal = DEMO_EDITAIS.find((e) => e.regimeJuridico === "LEI_13303")!;
    const raioX = buildDemoRaioX(estatal);
    expect(raioX.objetoExecutivo).toContain("13.303");
  });
});

describe("Minuta de Proposta", () => {
  it("validates proponent input and renders formatted Markdown", () => {
    const edital = DEMO_EDITAIS[0]!;
    const input = MinutaInputSchema.parse({
      nomeProponente: "Engenharia Cerrado Ltda",
      documentoProponente: "12.345.678/0001-90",
      creaNumero: "MT-99887/D",
      valorProposto: 82000,
    });

    const md = generateMinutaMarkdown(edital, input);
    expect(md).toContain("PROPOSTA TÉCNICA E COMERCIAL");
    expect(md).toContain("Engenharia Cerrado Ltda");
    expect(md).toContain("MT-99887/D");
    expect(md).toContain(edital.pncpId);
  });
});
