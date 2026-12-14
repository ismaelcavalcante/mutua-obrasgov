import { describe, expect, it } from "vitest";
import { matchParceirosParaEdital } from "@/lib/consorcio/matcher";
import { calcularSimulacaoCredito } from "@/lib/credito/simulator";
import { DEMO_EDITAIS } from "@/lib/editais/demo-data";

describe("Simulador EquipMútua & GiroMútua", () => {
  it("calculates EquipMútua installment at 0.35% monthly rate", () => {
    const res = calcularSimulacaoCredito({
      editalId: "ed-001",
      linhaCredito: "EQUIP_MUTUA",
      valorSolicitado: 36000,
      prazoMeses: 36,
      carenciaMeses: 2,
    });

    expect(res.taxaMensal).toBe(0.0035);
    expect(res.parcelaEstimada).toBeGreaterThan(1000);
    expect(res.totalEstimado).toBeGreaterThan(36000);
  });

  it("calculates GiroMútua installment at 0.49% monthly rate", () => {
    const res = calcularSimulacaoCredito({
      editalId: "ed-002",
      linhaCredito: "GIRO_MUTUA",
      valorSolicitado: 50000,
      prazoMeses: 24,
      carenciaMeses: 2,
    });

    expect(res.taxaMensal).toBe(0.0049);
    expect(res.observacaoLastro).toContain("lastro");
  });
});

describe("Consórcio Mútua Matcher", () => {
  it("finds complementary partners for SINFRA-MT edital", () => {
    const sinfra = DEMO_EDITAIS.find((e) => e.id === "ed-002")!;
    const matches = matchParceirosParaEdital(sinfra);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.some((p) => p.especialidade === "AMBIENTAL")).toBe(true);
  });
});
