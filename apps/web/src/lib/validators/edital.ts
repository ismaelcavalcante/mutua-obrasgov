import { z } from "zod";

export const EsferaSchema = z.enum(["FEDERAL", "ESTADUAL", "MUNICIPAL"]);

export const RegimeJuridicoSchema = z.enum(["LEI_14133", "LEI_13303"]);

export const ModalidadeSchema = z.enum([
  "DISPENSA_ELETRONICA",
  "INEXIGIBILIDADE",
  "PREGAO_ELETRONICO",
  "CONCORRENCIA",
  "CONCURSO",
  "LICITACAO_ESTATAL",
]);

export const EditalFilterSchema = z.object({
  esfera: EsferaSchema.optional(),
  regime: RegimeJuridicoSchema.optional(),
  modalidade: ModalidadeSchema.optional(),
  uf: z.string().length(2).toUpperCase().optional(),
  apenasRemoto: z.boolean().optional(),
  apenasElegivelCredito: z.boolean().optional(),
  busca: z.string().trim().max(200).optional(),
  pagina: z.number().int().min(1).default(1),
  limite: z.number().int().min(1).max(50).default(20),
});

export const RaioXEditalSchema = z.object({
  objetoExecutivo: z.string().min(10).max(2000),
  requisitosArt: z.array(z.string().min(2)).min(1),
  certidoesExigidas: z.array(z.string().min(2)),
  prazoExecucaoDias: z.number().int().positive().nullable(),
  scoreRiscoOrgao: z.number().int().min(0).max(100),
  justificativaRisco: z.string().min(5).max(1000),
  elegivelRemoto: z.boolean(),
});

export type EditalFilter = z.infer<typeof EditalFilterSchema>;
export type RaioXEdital = z.infer<typeof RaioXEditalSchema>;
