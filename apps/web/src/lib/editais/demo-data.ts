import type { EditalItem } from "@/lib/editais/types";
import type { EditalFilter } from "@/lib/validators/edital";

export const DEMO_EDITAIS: EditalItem[] = [
  {
    id: "ed-001",
    pncpId: "03347127000170-1-000142/2026",
    esfera: "MUNICIPAL",
    regimeJuridico: "LEI_14133",
    modalidade: "DISPENSA_ELETRONICA",
    orgaoNome: "Prefeitura Municipal de Rondonópolis",
    uf: "MT",
    municipio: "Rondonópolis",
    objeto:
      "Contratação de serviços de engenharia civil para elaboração de projeto executivo em BIM e orçamento de reforma da UBS Vila Operária.",
    especialidades: ["CIVIL"],
    valorEstimado: 84500,
    dataEncerramento: "2026-12-22T14:00:00Z",
    remotoElegivel: true,
    elegivelCreditoMutua: true,
    compatibilidadeArt: 96,
    urlOrigem: "https://pncp.gov.br/app/editais?q=projeto%20executivo%20engenharia",
  },
  {
    id: "ed-002",
    pncpId: "03507415000144-1-000089/2026",
    esfera: "ESTADUAL",
    regimeJuridico: "LEI_14133",
    modalidade: "PREGAO_ELETRONICO",
    orgaoNome: "SINFRA-MT — Secretaria de Infraestrutura e Logística",
    uf: "MT",
    municipio: "Cuiabá",
    objeto:
      "Supervisão técnica, fiscalização de obra rodoviária e acompanhamento ambiental na rodovia MT-242.",
    especialidades: ["CIVIL", "AMBIENTAL"],
    valorEstimado: 340000,
    dataEncerramento: "2026-12-28T10:00:00Z",
    remotoElegivel: false,
    elegivelCreditoMutua: true,
    compatibilidadeArt: 88,
    urlOrigem: "https://pncp.gov.br/app/editais?q=supervisao%20rodoviaria%20engenharia",
  },
  {
    id: "ed-003",
    pncpId: "03399527000103-1-000051/2026",
    esfera: "FEDERAL",
    regimeJuridico: "LEI_14133",
    modalidade: "DISPENSA_ELETRONICA",
    orgaoNome: "UFMT — Universidade Federal de Mato Grosso",
    uf: "MT",
    municipio: "Cuiabá",
    objeto:
      "Adequação elétrica de subestação, projeto de SPDA e laudo técnico de instalações elétricas no Campus Cuiabá.",
    especialidades: ["ELETRICA"],
    valorEstimado: 112800,
    dataEncerramento: "2026-12-23T17:00:00Z",
    remotoElegivel: false,
    elegivelCreditoMutua: true,
    compatibilidadeArt: 92,
    urlOrigem: "https://pncp.gov.br/app/editais?q=subestacao%20eletrica%20spda",
  },
  {
    id: "ed-004",
    pncpId: "03507548000110-1-000019/2026",
    esfera: "MUNICIPAL",
    regimeJuridico: "LEI_14133",
    modalidade: "DISPENSA_ELETRONICA",
    orgaoNome: "Câmara Municipal de Várzea Grande",
    uf: "MT",
    municipio: "Várzea Grande",
    objeto:
      "Elaboração de PGR, PCMSO e LTCAT com laudo de insalubridade e periculosidade para servidores.",
    especialidades: ["SST"],
    valorEstimado: 67200,
    dataEncerramento: "2026-12-21T16:00:00Z",
    remotoElegivel: true,
    elegivelCreditoMutua: true,
    compatibilidadeArt: 94,
    urlOrigem: "https://pncp.gov.br/app/editais?q=PGR%20PCMSO%20LTCAT",
  },
  {
    id: "ed-005",
    pncpId: "00000000000191-1-000310/2026",
    esfera: "FEDERAL",
    regimeJuridico: "LEI_13303",
    modalidade: "LICITACAO_ESTATAL",
    orgaoNome: "Caixa Econômica Federal — Engenharia Regional",
    uf: "SP",
    municipio: "São Paulo",
    objeto:
      "Elaboração de parecer técnico e laudo estrutural em BIM para inspeção de passarelas e agências regionais.",
    especialidades: ["CIVIL"],
    valorEstimado: 145000,
    dataEncerramento: "2027-01-08T15:00:00Z",
    remotoElegivel: true,
    elegivelCreditoMutua: true,
    compatibilidadeArt: 89,
    urlOrigem: "https://pncp.gov.br/app/editais?q=laudo%20estrutural%20engenharia",
  },
];

export function filterEditais(items: EditalItem[], filter: EditalFilter): EditalItem[] {
  const busca = filter.busca?.toLowerCase().trim();

  return items.filter((item) => {
    if (filter.esfera && item.esfera !== filter.esfera) return false;
    if (filter.regime && item.regimeJuridico !== filter.regime) return false;
    if (filter.modalidade && item.modalidade !== filter.modalidade) return false;
    if (filter.uf && item.uf.toUpperCase() !== filter.uf.toUpperCase()) return false;
    if (filter.apenasRemoto && !item.remotoElegivel) return false;
    if (filter.apenasElegivelCredito && !item.elegivelCreditoMutua) return false;
    if (busca) {
      const haystack = `${item.objeto} ${item.orgaoNome} ${item.municipio ?? ""} ${item.pncpId}`.toLowerCase();
      if (!haystack.includes(busca)) return false;
    }
    return true;
  });
}
