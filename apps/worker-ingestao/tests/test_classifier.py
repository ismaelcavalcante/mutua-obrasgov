import unittest
from unittest.mock import MagicMock, patch

from app.connectors.pncp_client import (
    NormalizedEdital,
    PncpQueryParams,
    build_pncp_search_params,
    fetch_pncp_contratacoes,
    normalize_pncp_item,
)
from app.connectors.querido_diario_client import normalize_gazette_item
from app.notifications.whatsapp_dispatcher import dispatch_whatsapp_alert
from app.parsers.lei_14133_classifier import classify_edital_object


class ClassifierAndPncpTests(unittest.TestCase):
    def test_identifies_civil_and_sst_remote_edital(self) -> None:
        result = classify_edital_object(
            "Elaboração de Projeto Executivo em BIM e PGR para reforma de UBS municipal."
        )
        self.assertTrue(result.is_engineering)
        self.assertIn("CIVIL", result.specialties)
        self.assertIn("SST", result.specialties)
        self.assertTrue(result.remote_eligible)

    def test_ignores_non_engineering_object(self) -> None:
        result = classify_edital_object("Aquisição de material de expediente e café.")
        self.assertFalse(result.is_engineering)
        self.assertEqual(result.specialties, ())

    def test_builds_pncp_query_params_clamped(self) -> None:
        params = build_pncp_search_params(
            PncpQueryParams(
                data_inicial="20261201",
                data_final="20261214",
                uf="mt",
                tamanho_pagina=100,
            )
        )
        self.assertEqual(params["uf"], "MT")
        self.assertEqual(params["tamanhoPagina"], 50)

    def test_normalizes_engineering_pncp_item(self) -> None:
        raw = {
            "numeroControlePNCP": "03507415000144-1-000089/2026",
            "objetoCompra": "Projeto executivo em BIM para drenagem urbana",
            "modalidadeId": 8,
            "valorTotalEstimado": 95000.0,
            "orgaoEntidade": {"razaoSocial": "Prefeitura de Cuiabá", "esferaId": "M"},
            "unidadeOrgao": {"ufSigla": "MT", "municipioNome": "Cuiabá"},
            "amparoLegal": {"nome": "Lei 14.133/2021, Art. 75, I"},
        }
        normalized = normalize_pncp_item(raw)
        self.assertIsNotNone(normalized)
        assert normalized is not None
        self.assertEqual(normalized.esfera, "MUNICIPAL")
        self.assertEqual(normalized.regime_juridico, "LEI_14133")
        self.assertEqual(normalized.modalidade, "DISPENSA_ELETRONICA")
        self.assertTrue(normalized.remoto_elegivel)
        self.assertEqual(
            normalized.url_origem,
            "https://pncp.gov.br/app/editais/03507415000144/2026/89",
        )
        self.assertEqual(normalized.to_db_row()["uf"], "MT")

    def test_filters_out_non_engineering_pncp_item(self) -> None:
        raw = {
            "numeroControlePNCP": "00000000000000-1-000001/2026",
            "objetoCompra": "Aquisição de copos descartáveis e açúcar",
        }
        self.assertIsNone(normalize_pncp_item(raw))

    def test_whatsapp_alert_dry_run_formats_message(self) -> None:
        edital = NormalizedEdital(
            pncp_id="03347127000170-1-000142/2026",
            esfera="MUNICIPAL",
            regime_juridico="LEI_14133",
            modalidade="DISPENSA_ELETRONICA",
            orgao_nome="Prefeitura de Rondonópolis",
            uf="MT",
            municipio="Rondonópolis",
            objeto="Elaboração de projeto executivo em BIM",
            especialidades=("CIVIL",),
            valor_estimado=84500.0,
            data_abertura=None,
            data_encerramento=None,
            remoto_elegivel=True,
            elegivel_credito_mutua=True,
            url_origem="https://pncp.gov.br/app/editais/123",
        )
        res = dispatch_whatsapp_alert("+5565999999999", edital, dry_run=True)
        self.assertEqual(res.mode, "dry-run")
        self.assertFalse(res.sent)
        self.assertIn("Rondonópolis/MT", res.message)
        self.assertIn("100% Remoto", res.message)

    def test_normalizes_querido_diario_engineering_gazette(self) -> None:
        raw = {
            "territory_id": "5103403",
            "territory_name": "Cuiabá",
            "state_code": "MT",
            "date": "2026-12-10",
            "url": "https://queridodiario.ok.org.br/gazette/123",
            "excerpts": ["Extrato de dispensa para elaboração de projeto básico de drenagem urbana."],
        }
        normalized = normalize_gazette_item(raw)
        self.assertIsNotNone(normalized)
        assert normalized is not None
        self.assertEqual(normalized.esfera, "MUNICIPAL")
        self.assertEqual(normalized.modalidade, "DIARIO_OFICIAL")
        self.assertTrue(normalized.pncp_id.startswith("QD-MT-5103403-2026-12-10-"))

    @patch("app.connectors.pncp_client.httpx.Client")
    def test_fetch_pncp_paginates_across_total_pages(self, mock_client_cls: MagicMock) -> None:
        page1 = MagicMock()
        page1.json.return_value = {
            "totalPaginas": 2,
            "data": [
                {
                    "numeroControlePNCP": "03507415000144-1-000001/2026",
                    "objetoCompra": "Projeto executivo de drenagem urbana",
                    "orgaoEntidade": {"esferaId": "M", "razaoSocial": "Prefeitura A"},
                    "unidadeOrgao": {"ufSigla": "MT"},
                }
            ],
        }
        page2 = MagicMock()
        page2.json.return_value = {
            "totalPaginas": 2,
            "data": [
                {
                    "numeroControlePNCP": "03507415000144-1-000002/2026",
                    "objetoCompra": "Laudo de SPDA e subestação elétrica",
                    "orgaoEntidade": {"esferaId": "E", "razaoSocial": "Estado B"},
                    "unidadeOrgao": {"ufSigla": "MT"},
                }
            ],
        }

        client_instance = mock_client_cls.return_value.__enter__.return_value
        client_instance.get.side_effect = [page1, page2]

        items = fetch_pncp_contratacoes(
            PncpQueryParams(data_inicial="20261201", data_final="20261214")
        )
        self.assertEqual(len(items), 2)
        self.assertEqual(client_instance.get.call_count, 2)


if __name__ == "__main__":
    unittest.main()
