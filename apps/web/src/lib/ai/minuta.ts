import { z } from "zod";
import type { EditalItem } from "@/lib/editais/types";

export const MinutaInputSchema = z.object({
  nomeProponente: z.string().trim().min(3).max(150),
  documentoProponente: z.string().trim().min(11).max(20),
  creaNumero: z.string().trim().min(4).max(30),
  valorProposto: z.number().positive(),
  prazoValidadeDias: z.number().int().min(15).max(180).default(60),
});

export type MinutaInput = z.infer<typeof MinutaInputSchema>;

function formatBrl(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function generateMinutaMarkdown(edital: EditalItem, input: MinutaInput): string {
  const regimeTexto =
    edital.regimeJuridico === "LEI_13303"
      ? "Lei Federal nº 13.303/2016 (Regulamento Interno da Estatal)"
      : "Lei Federal nº 14.133/2021 (Nova Lei de Licitações e Contratos)";

  const dataAtual = new Date().toLocaleDateString("pt-BR");

  return `# PROPOSTA TÉCNICA E COMERCIAL

**À:** ${edital.orgaoNome}  
**Localidade:** ${edital.municipio ? `${edital.municipio}/${edital.uf}` : edital.uf}  
**Referência PNCP:** \`${edital.pncpId}\`  
**Modalidade:** ${edital.modalidade.replaceAll("_", " ")}  
**Enquadramento Legal:** ${regimeTexto}

---

## 1. IDENTIFICAÇÃO DO PROPONENTE

- **Razão Social / Nome:** ${input.nomeProponente}
- **CPF / CNPJ:** ${input.documentoProponente}
- **Registro Profissional (CREA):** ${input.creaNumero}

---

## 2. OBJETO DA PROPOSTA

Apresentamos proposta para execução integral do objeto abaixo, em estrita observância às especificações técnicas do termo de referência:

> ${edital.objeto}

---

## 3. VALOR GLOBAL E CONDIÇÕES COMERCIAIS

- **Valor Global Proposto:** **${formatBrl(input.valorProposto)}**
- **Validade da Proposta:** ${input.prazoValidadeDias} dias corridos a contar da data de apresentação.
- **Execução:** ${edital.remotoElegivel ? "Entregas técnicas digitais compatíveis com execução remota." : "Atendimento presencial e entregas técnicas conforme cronograma físico-financeiro."}

---

## 4. DECLARAÇÕES LEGAIS (ART. 63 / LEI Nº 14.133/2021)

1. Declaramos plena concordância com todas as cláusulas do edital e seus anexos.
2. Declaramos que a proposta compreende a integralidade dos custos para atendimento dos direitos trabalhistas, encargos sociais, tributos e emissão de Anotação de Responsabilidade Técnica (ART).
3. Declaramos inexistência de fatos impeditivos para contratar com a Administração Pública.

---

Local e data: ${edital.municipio ?? edital.uf}, ${dataAtual}.

__________________________________________________  
**${input.nomeProponente}**  
CREA: ${input.creaNumero}

---
*Minuta gerada como apoio à decisão pelo Portal Mútua ObrasGov. Revise integralmente os anexos oficiais antes da submissão.*
`;
}
