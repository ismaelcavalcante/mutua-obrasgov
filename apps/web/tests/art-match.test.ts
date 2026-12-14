import { describe, expect, it } from "vitest";
import { DEMO_EDITAIS } from "@/lib/editais/demo-data";
import { applyDynamicArtMatch, computeArtMatchScore } from "@/lib/editais/match";

describe("Dynamic ART Match", () => {
  it("scores matching specialty and UF higher than mismatched ones", () => {
    const eleEdital = DEMO_EDITAIS.find((e) => e.especialidades.includes("ELETRICA"))!;
    const sstEdital = DEMO_EDITAIS.find((e) => e.especialidades.includes("SST"))!;

    const userContext = {
      especialidadePrincipal: "ELETRICA",
      uf: "MT",
      artsEspecialidades: ["ELETRICA"],
    };

    const eleScore = computeArtMatchScore(eleEdital, userContext);
    const sstScore = computeArtMatchScore(sstEdital, userContext);

    expect(eleScore).toBeGreaterThan(sstScore);
    expect(eleScore).toBeGreaterThanOrEqual(90);
  });

  it("sorts editais descending by dynamic compatibility score", () => {
    const sorted = applyDynamicArtMatch(DEMO_EDITAIS, {
      especialidadePrincipal: "SST",
      uf: "MT",
      artsEspecialidades: ["SST"],
    });

    expect(sorted[0]?.especialidades).toContain("SST");
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i - 1]!.compatibilidadeArt).toBeGreaterThanOrEqual(
        sorted[i]!.compatibilidadeArt
      );
    }
  });
});
