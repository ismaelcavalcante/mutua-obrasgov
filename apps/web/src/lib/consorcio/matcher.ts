import { z } from "zod";
import type { EditalItem } from "@/lib/editais/types";

export interface MutualistaParceiro {
  id: string;
  nome: string;
  creaNumero: string;
  uf: string;
  municipio: string;
  especialidade: string;
  acervoResumo: string;
  disponivelRemoto: boolean;
}

export const CreateConsorcioSchema = z.object({
  editalId: z.string().min(1),
  titulo: z.string().trim().min(5).max(120),
  criadorNome: z.string().trim().min(3).max(100),
  criadorCrea: z.string().trim().min(4).max(30),
  parceirosIds: z.array(z.string().min(1)).min(1).max(5),
});

export type CreateConsorcioInput = z.infer<typeof CreateConsorcioSchema>;

export const DEMO_PARCEIROS_MUTUA: MutualistaParceiro[] = [
  {
    id: "par-01",
    nome: "Eng.ª Camila Duarte",
    creaNumero: "MT-24810/D",
    uf: "MT",
    municipio: "Cuiabá",
    especialidade: "AMBIENTAL",
    acervoResumo: "Licenciamento ambiental rodoviário, PGRS e supervisão SINFRA",
    disponivelRemoto: true,
  },
  {
    id: "par-02",
    nome: "Eng. Rafael Mendes",
    creaNumero: "MT-31094/D",
    uf: "MT",
    municipio: "Rondonópolis",
    especialidade: "ELETRICA",
    acervoResumo: "Subestações de média tensão, SPDA e eficiência energética",
    disponivelRemoto: false,
  },
  {
    id: "par-03",
    nome: "Eng.ª Juliana Nogueira",
    creaNumero: "MT-19402/D",
    uf: "MT",
    municipio: "Várzea Grande",
    especialidade: "SST",
    acervoResumo: "PGR, PCMSO, LTCAT e perícias de insalubridade/periculosidade",
    disponivelRemoto: true,
  },
  {
    id: "par-04",
    nome: "Eng. Lucas Ferreira",
    creaNumero: "SP-509211/D",
    uf: "SP",
    municipio: "São Paulo",
    especialidade: "CIVIL",
    acervoResumo: "Modelagem BIM, laudos estruturais de pontes e passarelas",
    disponivelRemoto: true,
  },
];

export function matchParceirosParaEdital(edital: EditalItem): MutualistaParceiro[] {
  const specs = new Set(edital.especialidades);
  return DEMO_PARCEIROS_MUTUA.filter((p) => {
    const sameSpec = specs.size === 0 || specs.has(p.especialidade);
    const geoMatch = edital.remotoElegivel ? p.disponivelRemoto || p.uf === edital.uf : p.uf === edital.uf;
    return sameSpec || geoMatch;
  });
}
