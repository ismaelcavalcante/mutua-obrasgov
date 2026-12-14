"""Classificador inicial de objetos de engenharia segundo a Lei 14.133/2021 e Lei 13.303/2016."""

from dataclasses import dataclass

ENGINEERING_KEYWORDS: dict[str, tuple[str, ...]] = {
    "CIVIL": (
        "obra",
        "reforma",
        "pavimentacao",
        "pavimentação",
        "drenagem",
        "edificacao",
        "edificação",
        "projeto basico",
        "projeto básico",
        "laudo estrutural",
        "fiscalizacao de obra",
        "fiscalização de obra",
    ),
    "ELETRICA": (
        "subestacao",
        "subestação",
        "spda",
        "energia solar",
        "fotovoltaica",
        "instalacao eletrica",
        "instalação elétrica",
        "iluminacao publica",
        "iluminação pública",
    ),
    "SST": (
        "pgr",
        "pcmso",
        "ltcat",
        "seguranca do trabalho",
        "segurança do trabalho",
        "periculosidade",
        "insalubridade",
    ),
    "AMBIENTAL": (
        "licenciamento ambiental",
        "saneamento",
        "residuos solidos",
        "resíduos sólidos",
        "eia/rima",
    ),
}

REMOTE_ELIGIBLE_KEYWORDS: tuple[str, ...] = (
    "projeto executivo",
    "projeto basico",
    "projeto básico",
    "bim",
    "orcamento",
    "orçamento",
    "parecer tecnico",
    "parecer técnico",
    "pgr",
    "pcmso",
    "ltcat",
)


@dataclass(frozen=True)
class ClassificationResult:
    """Resultado da classificação de um edital público."""

    is_engineering: bool
    specialties: tuple[str, ...]
    remote_eligible: bool


def classify_edital_object(objeto: str) -> ClassificationResult:
    """Classifica o objeto do edital por especialidade e elegibilidade para entrega remota."""
    normalized = objeto.lower().strip()
    matched_specialties: list[str] = []

    for specialty, keywords in ENGINEERING_KEYWORDS.items():
        if any(keyword in normalized for keyword in keywords):
            matched_specialties.append(specialty)

    remote_eligible = any(keyword in normalized for keyword in REMOTE_ELIGIBLE_KEYWORDS)

    return ClassificationResult(
        is_engineering=len(matched_specialties) > 0,
        specialties=tuple(matched_specialties),
        remote_eligible=remote_eligible,
    )
