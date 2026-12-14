import type { EditalFilter } from "@/lib/validators/edital";

export type Esfera = "FEDERAL" | "ESTADUAL" | "MUNICIPAL";
export type RegimeJuridico = "LEI_14133" | "LEI_13303";

export interface EditalItem {
  id: string;
  pncpId: string;
  esfera: Esfera;
  regimeJuridico: RegimeJuridico;
  modalidade: string;
  orgaoNome: string;
  uf: string;
  municipio: string | null;
  objeto: string;
  especialidades: string[];
  valorEstimado: number | null;
  dataEncerramento: string | null;
  remotoElegivel: boolean;
  elegivelCreditoMutua: boolean;
  compatibilidadeArt: number;
  urlOrigem: string;
}

export interface EditaisQueryResult {
  items: EditalItem[];
  total: number;
  pagina: number;
  limite: number;
  source: "supabase" | "demo";
}

export type RadarFilterInput = EditalFilter;
