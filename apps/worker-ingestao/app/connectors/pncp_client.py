"""Cliente HTTP e normalizador para a API oficial de consulta do PNCP."""

from dataclasses import dataclass
from typing import Any

import httpx

from app.parsers.lei_14133_classifier import classify_edital_object

PNCP_DEFAULT_BASE_URL = "https://pncp.gov.br/api/consulta/v1"

ESFERA_MAP: dict[str, str] = {
    "F": "FEDERAL",
    "E": "ESTADUAL",
    "M": "MUNICIPAL",
}

MODALIDADE_MAP: dict[int, str] = {
    1: "LEILAO_ELETRONICO",
    4: "CONCORRENCIA_ELETRONICA",
    5: "CONCORRENCIA_PRESENCIAL",
    6: "PREGAO_ELETRONICO",
    7: "PREGAO_PRESENCIAL",
    8: "DISPENSA_ELETRONICA",
    9: "INEXIGIBILIDADE",
}


@dataclass(frozen=True)
class PncpQueryParams:
    """Parâmetros de consulta ao endpoint de publicações do PNCP."""

    data_inicial: str  # Formato YYYYMMDD
    data_final: str    # Formato YYYYMMDD
    codigo_modalidade: int = 8  # 8 = Dispensa de Licitação (padrão PNCP)
    uf: str | None = "MT"
    pagina: int = 1
    tamanho_pagina: int = 50


@dataclass(frozen=True)
class NormalizedEdital:
    """Representação normalizada de um edital pronta para persistência no Supabase."""

    pncp_id: str
    esfera: str
    regime_juridico: str
    modalidade: str
    orgao_nome: str
    uf: str
    municipio: str | None
    objeto: str
    especialidades: tuple[str, ...]
    valor_estimado: float | None
    data_abertura: str | None
    data_encerramento: str | None
    remoto_elegivel: bool
    elegivel_credito_mutua: bool
    url_origem: str

    def to_db_row(self) -> dict[str, Any]:
        """Converte o registro para o formato esperado pela tabela `public.editais`."""
        return {
            "pncp_id": self.pncp_id,
            "esfera": self.esfera,
            "regime_juridico": self.regime_juridico,
            "modalidade": self.modalidade,
            "orgao_nome": self.orgao_nome,
            "uf": self.uf,
            "municipio": self.municipio,
            "objeto": self.objeto,
            "especialidades": list(self.especialidades),
            "valor_estimado": self.valor_estimado,
            "data_abertura": self.data_abertura,
            "data_encerramento": self.data_encerramento,
            "remoto_elegivel": self.remoto_elegivel,
            "elegivel_credito_mutua": self.elegivel_credito_mutua,
            "url_origem": self.url_origem,
        }


def build_pncp_search_params(params: PncpQueryParams) -> dict[str, Any]:
    """Monta o dicionário de query params validado para a API do PNCP."""
    query: dict[str, Any] = {
        "dataInicial": params.data_inicial,
        "dataFinal": params.data_final,
        "codigoModalidadeContratacao": params.codigo_modalidade,
        "pagina": max(1, params.pagina),
        "tamanhoPagina": min(max(1, params.tamanho_pagina), 50),
    }
    if params.uf:
        query["uf"] = params.uf.upper()
    return query


def build_pncp_public_url(pncp_id: str) -> str:
    """Converte `numeroControlePNCP` (CNPJ-1-SEQ/ANO) na rota pública oficial do PNCP."""
    if "/" in pncp_id and "-" in pncp_id:
        left, ano = pncp_id.split("/", 1)
        parts = left.split("-")
        if len(parts) == 3 and parts[0].isdigit() and parts[2].isdigit() and ano.isdigit():
            cnpj, _, seq = parts
            return f"https://pncp.gov.br/app/editais/{cnpj}/{ano}/{int(seq)}"
    return f"https://pncp.gov.br/app/editais?q={pncp_id}"


def normalize_pncp_item(item: dict[str, Any]) -> NormalizedEdital | None:
    """Normaliza um item bruto do PNCP e filtra apenas objetos de engenharia."""
    objeto = str(item.get("objetoCompra") or "").strip()
    pncp_id = str(item.get("numeroControlePNCP") or "").strip()
    if not objeto or not pncp_id:
        return None

    classification = classify_edital_object(objeto)
    if not classification.is_engineering:
        return None

    orgao = item.get("orgaoEntidade") or {}
    unidade = item.get("unidadeOrgao") or {}
    esfera_raw = str(orgao.get("esferaId") or "M").upper()
    esfera = ESFERA_MAP.get(esfera_raw, "MUNICIPAL")

    modalidade_id = item.get("modalidadeId")
    modalidade_nome = str(item.get("modalidadeNome") or "").strip()
    modalidade = (
        MODALIDADE_MAP.get(int(modalidade_id), modalidade_nome or "OUTRA")
        if modalidade_id is not None
        else (modalidade_nome or "OUTRA")
    )

    uf = str(unidade.get("ufSigla") or item.get("uf") or "BR").upper()[:2]
    municipio = unidade.get("municipioNome")
    orgao_nome = str(orgao.get("razaoSocial") or "Órgão Público").strip()

    valor_raw = item.get("valorTotalEstimado")
    valor_estimado = float(valor_raw) if valor_raw is not None else None

    amparo = str((item.get("amparoLegal") or {}).get("nome") or "").lower()
    regime_juridico = "LEI_13303" if "13.303" in amparo else "LEI_14133"

    url_origem = str(
        item.get("linkSistemaOrigem") or build_pncp_public_url(pncp_id)
    )

    return NormalizedEdital(
        pncp_id=pncp_id,
        esfera=esfera,
        regime_juridico=regime_juridico,
        modalidade=modalidade,
        orgao_nome=orgao_nome,
        uf=uf,
        municipio=str(municipio).strip() if municipio else None,
        objeto=objeto,
        especialidades=classification.specialties,
        valor_estimado=valor_estimado,
        data_abertura=item.get("dataAberturaProposta"),
        data_encerramento=item.get("dataEncerramentoProposta"),
        remoto_elegivel=classification.remote_eligible,
        elegivel_credito_mutua=True,
        url_origem=url_origem,
    )


def fetch_pncp_contratacoes(
    params: PncpQueryParams,
    base_url: str = PNCP_DEFAULT_BASE_URL,
    timeout_seconds: float = 20.0,
    max_pages: int = 10,
) -> list[NormalizedEdital]:
    """Consulta a API oficial do PNCP paginando até `totalPaginas` (limite `max_pages`)."""
    endpoint = f"{base_url.rstrip('/')}/contratacoes/publicacao"
    headers = {"Accept": "application/json", "User-Agent": "MutuaObrasGov/0.1"}

    results: list[NormalizedEdital] = []
    seen_ids: set[str] = set()
    current_page = max(1, params.pagina)

    with httpx.Client(timeout=timeout_seconds, headers=headers) as client:
        while current_page < params.pagina + max(1, max_pages):
            page_params = PncpQueryParams(
                data_inicial=params.data_inicial,
                data_final=params.data_final,
                codigo_modalidade=params.codigo_modalidade,
                uf=params.uf,
                pagina=current_page,
                tamanho_pagina=params.tamanho_pagina,
            )
            response = client.get(endpoint, params=build_pncp_search_params(page_params))
            response.raise_for_status()
            payload = response.json()

            raw_items = payload.get("data") or []
            for raw in raw_items:
                normalized = normalize_pncp_item(raw)
                if normalized is not None and normalized.pncp_id not in seen_ids:
                    seen_ids.add(normalized.pncp_id)
                    results.append(normalized)

            total_paginas = int(payload.get("totalPaginas") or 1)
            if current_page >= total_paginas or not raw_items:
                break
            current_page += 1

    return results
