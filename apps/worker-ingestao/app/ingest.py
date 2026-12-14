"""Pipeline CLI de ingestão de contratações públicas (PNCP -> Supabase)."""

import argparse
import json
import os
from datetime import datetime, timedelta, timezone

from app.connectors.pncp_client import (
    PNCP_DEFAULT_BASE_URL,
    NormalizedEdital,
    PncpQueryParams,
    fetch_pncp_contratacoes,
)


def upsert_editais_supabase(editais: list[NormalizedEdital]) -> int:
    """Persiste editais normalizados no Supabase via upsert por `pncp_id`."""
    supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL") or os.getenv("SUPABASE_URL")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not supabase_url or not service_key:
        raise RuntimeError(
            "Variáveis SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias."
        )

    from supabase import create_client

    client = create_client(supabase_url, service_key)
    rows = [e.to_db_row() for e in editais]
    if not rows:
        return 0
    client.table("editais").upsert(rows, on_conflict="pncp_id").execute()
    return len(rows)


def run_ingestion(
    uf: str | None,
    days_back: int,
    modalidade: int,
    dry_run: bool,
) -> list[NormalizedEdital]:
    """Executa uma janela de coleta do PNCP e opcionalmente persiste no Supabase."""
    now = datetime.now(timezone.utc)
    start = now - timedelta(days=max(1, days_back))
    base_url = os.getenv("PNCP_API_BASE_URL", PNCP_DEFAULT_BASE_URL)

    params = PncpQueryParams(
        data_inicial=start.strftime("%Y%m%d"),
        data_final=now.strftime("%Y%m%d"),
        codigo_modalidade=modalidade,
        uf=uf,
    )
    editais = fetch_pncp_contratacoes(params=params, base_url=base_url)

    if not dry_run and editais:
        upsert_editais_supabase(editais)

    return editais


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingestão PNCP — Mútua ObrasGov")
    parser.add_argument("--uf", default=os.getenv("INGESTION_DEFAULT_UF", "MT"))
    parser.add_argument("--days", type=int, default=7)
    parser.add_argument("--modalidade", type=int, default=8)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    uf = None if args.uf.upper() == "ALL" else args.uf.upper()
    editais = run_ingestion(
        uf=uf,
        days_back=args.days,
        modalidade=args.modalidade,
        dry_run=args.dry_run,
    )
    print(json.dumps({"ingested": len(editais), "dry_run": args.dry_run}, ensure_ascii=False))


if __name__ == "__main__":
    main()
