import { describe, expect, it } from "vitest";
import { DEMO_EDITAIS, filterEditais } from "@/lib/editais/demo-data";
import { queryEditais } from "@/lib/editais/repository";

describe("filterEditais", () => {
  it("filters by UF and remote eligibility", () => {
    const results = filterEditais(DEMO_EDITAIS, {
      uf: "MT",
      apenasRemoto: true,
      pagina: 1,
      limite: 20,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results.every((item) => item.uf === "MT" && item.remotoElegivel)).toBe(true);
  });

  it("filters by Lei 13.303 regime", () => {
    const results = filterEditais(DEMO_EDITAIS, {
      regime: "LEI_13303",
      pagina: 1,
      limite: 20,
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.id).toBe("ed-005");
  });

  it("filters by search query across object and organization", () => {
    const results = filterEditais(DEMO_EDITAIS, {
      busca: "subestação",
      pagina: 1,
      limite: 20,
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.uf).toBe("MT");
  });
});

describe("queryEditais demo fallback", () => {
  it("returns demo editais when Supabase env vars are not set", async () => {
    const result = await queryEditais({ pagina: 1, limite: 20 });
    expect(result.source).toBe("demo");
    expect(result.items.length).toBe(DEMO_EDITAIS.length);
  });
});
