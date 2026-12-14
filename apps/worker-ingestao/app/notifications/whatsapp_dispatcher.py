"""Motor de disparo de alertas de oportunidades via WhatsApp para mutualistas."""

import os
from dataclasses import dataclass

import httpx

from app.connectors.pncp_client import NormalizedEdital


@dataclass(frozen=True)
class AlertDispatchResult:
    """Resultado do disparo de alerta."""

    phone: str
    message: str
    sent: bool
    mode: str


def format_edital_alert(edital: NormalizedEdital) -> str:
    """Formata mensagem objetiva de alerta para WhatsApp."""
    valor_str = (
        f"R$ {edital.valor_estimado:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
        if edital.valor_estimado is not None
        else "Sob consulta"
    )
    remoto_tag = " | 100% Remoto" if edital.remoto_elegivel else ""
    local = f"{edital.municipio}/{edital.uf}" if edital.municipio else edital.uf

    return (
        f"*Mútua ObrasGov — Nova Oportunidade*\n"
        f"Órgão: {edital.orgao_nome} ({local})\n"
        f"Modalidade: {edital.modalidade.replace('_', ' ')}{remoto_tag}\n"
        f"Valor estimado: {valor_str}\n"
        f"Objeto: {edital.objeto[:180]}\n"
        f"Acesse o Raio-X e a minuta no portal: {edital.url_origem}"
    )


def dispatch_whatsapp_alert(
    phone: str,
    edital: NormalizedEdital,
    dry_run: bool = False,
    timeout_seconds: float = 10.0,
) -> AlertDispatchResult:
    """Envia alerta via API WhatsApp configurada ou simula em modo dry-run."""
    message = format_edital_alert(edital)
    api_url = os.getenv("WHATSAPP_API_URL")
    api_token = os.getenv("WHATSAPP_API_TOKEN")

    if dry_run or not api_url or not api_token:
        return AlertDispatchResult(phone=phone, message=message, sent=False, mode="dry-run")

    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json",
    }
    payload = {"to": phone, "message": message}

    with httpx.Client(timeout=timeout_seconds, headers=headers) as client:
        response = client.post(api_url, json=payload)
        response.raise_for_status()

    return AlertDispatchResult(phone=phone, message=message, sent=True, mode="live")
