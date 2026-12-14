"""Conector para a API aberta do Querido Diário (Diários Oficiais Municipais)."""

import hashlib
from dataclasses import dataclass
from typing import Any

import httpx

from app.connectors.pncp_client import NormalizedEdital
from app.parsers.lei_14133_classifier import classify_edital_object

QUERIDO_DIARIO_BASE_URL = "https://api.queridodiario.ok.org.br"


@dataclass(frozen=True)
class QueridoDiarioQuery:
    """Parâmetros de busca nos diários oficiais municipais."""

    published_since: str  # YYYY-MM-DD
    published_until: str  # YYYY-MM-DD
    querystring: str = "engenharia OR dispensa OR licitação OR obra"
    size: int = 20


def normalize_gazette_item(item: dict[str, Any]) -> NormalizedEdital | None:
    """Normaliza uma publicação de Diário Oficial municipal para o formato do Radar."""
    territory_name = str(item.get("territory_name") or "").strip()
    state_code = str(item.get("state_code") or "").upper()[:2]
    date = str(item.get("date") or "").strip()
    url = str(item.get("url") or "").strip()
    excerpts = item.get("excerpts") or []

    snippet = " ".join(str(e).strip() for e in excerpts if e).strip()
    if not snippet or not url or not state_code:
        return None

    classification = classify_edital_object(snippet)
    if not classification.is_engineering:
        return None

    territory_id = str(item.get("territory_id") or state_code)
    url_hash = hashlib.sha1(url.encode("utf-8")).hexdigest()[:8]
    pncp_id = f"QD-{state_code}-{territory_id}-{date}-{url_hash}"

    return NormalizedEdital(
        pncp_id=pncp_id,
        esfera="MUNICIPAL",
        regime_juridico="LEI_14133",
        modalidade="DIARIO_OFICIAL",
        orgao_nome=f"Diário Oficial — {territory_name}/{state_code}",
        uf=state_code,
        municipio=territory_name or None,
        objeto=snippet[:400],
        especialidades=classification.specialties,
        valor_estimado=None,
        data_abertura=f"{date}T00:00:00Z" if date else None,
        data_encerramento=None,
        remoto_elegivel=classification.remote_eligible,
        elegivel_credito_mutua=True,
        url_origem=url,
    )


def fetch_querido_diario_editais(
    query: QueridoDiarioQuery,
    uf_filter: str | None = None,
    base_url: str = QUERIDO_DIARIO_BASE_URL,
    timeout_seconds: float = 20.0,
) -> list[NormalizedEdital]:
    """Consulta a API aberta do Querido Diário e extrai publicações de engenharia."""
    endpoint = f"{base_url.rstrip('/')}/gazettes"
    params: dict[str, Any] = {
        "querystring": query.querystring,
        "published_since": query.published_since,
        "published_until": query.published_until,
        "size": min(max(1, query.size), 50),
        "excerpt_size": 400,
        "number_of_excerpts": 1,
    }

    headers = {"Accept": "application/json", "User-Agent": "MutuaObrasGov/0.1"}
    with httpx.Client(timeout=timeout_seconds, headers=headers) as client:
        response = client.get(endpoint, params=params)
        response.raise_for_status()
        payload = response.json()

    gazettes = payload.get("gazettes") or []
    results: list[NormalizedEdital] = []
    for raw in gazettes:
        normalized = normalize_gazette_item(raw)
        if normalized is None:
            continue
        if uf_filter and normalized.uf != uf_filter.upper():
            continue
        results.append(normalized)

    return results
