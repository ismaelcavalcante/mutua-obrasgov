import { z } from "zod";

export const LinhaCreditoSchema = z.enum(["EQUIP_MUTUA", "GIRO_MUTUA"]);

export const SimulacaoCreditoInputSchema = z.object({
  editalId: z.string().min(1),
  linhaCredito: LinhaCreditoSchema,
  valorSolicitado: z.number().positive().max(500000),
  prazoMeses: z.number().int().min(6).max(36),
  carenciaMeses: z.number().int().min(0).max(6).default(2),
});

export type LinhaCredito = z.infer<typeof LinhaCreditoSchema>;
export type SimulacaoCreditoInput = z.infer<typeof SimulacaoCreditoInputSchema>;

export interface SimulacaoCreditoOutput {
  linhaCredito: LinhaCredito;
  nomeLinha: string;
  valorSolicitado: number;
  prazoMeses: number;
  carenciaMeses: number;
  taxaMensal: number;
  parcelaEstimada: number;
  totalEstimado: number;
  observacaoLastro: string;
}

const TAXA_MENSAL_POR_LINHA: Record<LinhaCredito, number> = {
  EQUIP_MUTUA: 0.0035, // 0,35% a.m. subsidiada
  GIRO_MUTUA: 0.0049,  // 0,49% a.m. com lastro no empenho/contrato
};

export function calcularSimulacaoCredito(
  input: SimulacaoCreditoInput
): SimulacaoCreditoOutput {
  const taxa = TAXA_MENSAL_POR_LINHA[input.linhaCredito];
  const n = input.prazoMeses;
  const pv = input.valorSolicitado;

  // Tabela Price: PMT = PV * [ i * (1+i)^n ] / [ (1+i)^n - 1 ]
  const fator = Math.pow(1 + taxa, n);
  const parcela = Number(((pv * (taxa * fator)) / (fator - 1)).toFixed(2));
  const total = Number((parcela * n).toFixed(2));

  return {
    linhaCredito: input.linhaCredito,
    nomeLinha:
      input.linhaCredito === "EQUIP_MUTUA"
        ? "EquipMútua (Equipamentos, Drones, BIM e EPIs)"
        : "GiroMútua (Capital Inicial de Mobilização)",
    valorSolicitado: pv,
    prazoMeses: n,
    carenciaMeses: input.carenciaMeses,
    taxaMensal: taxa,
    parcelaEstimada: parcela,
    totalEstimado: total,
    observacaoLastro:
      input.linhaCredito === "GIRO_MUTUA"
        ? "Simulação com lastro previsto no contrato/empenho público homologado."
        : "Financiamento para aquisição de instrumentos, notebooks BIM, drones e softwares.",
  };
}
