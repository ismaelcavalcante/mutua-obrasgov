-- ==============================================================================
-- Mútua ObrasGov — Seed Inicial de Demonstração (MT + Nacional)
-- Seguro para reexecução (ON CONFLICT DO NOTHING)
-- ==============================================================================

insert into public.editais (
  pncp_id,
  esfera,
  regime_juridico,
  modalidade,
  orgao_nome,
  uf,
  municipio,
  objeto,
  especialidades,
  valor_estimado,
  data_encerramento,
  remoto_elegivel,
  elegivel_credito_mutua,
  url_origem
) values
(
  '03347127000170-1-000142/2026',
  'MUNICIPAL',
  'LEI_14133',
  'DISPENSA_ELETRONICA',
  'Prefeitura Municipal de Rondonópolis',
  'MT',
  'Rondonópolis',
  'Contratação de serviços de engenharia civil para elaboração de projeto executivo em BIM e orçamento de reforma da UBS Vila Operária.',
  array['CIVIL'],
  84500.00,
  '2026-12-22T14:00:00Z',
  true,
  true,
  'https://pncp.gov.br/app/editais?q=projeto%20executivo%20engenharia'
),
(
  '03507415000144-1-000089/2026',
  'ESTADUAL',
  'LEI_14133',
  'PREGAO_ELETRONICO',
  'SINFRA-MT — Secretaria de Infraestrutura e Logística',
  'MT',
  'Cuiabá',
  'Supervisão técnica, fiscalização de obra rodoviária e acompanhamento ambiental na rodovia MT-242.',
  array['CIVIL', 'AMBIENTAL'],
  340000.00,
  '2026-12-28T10:00:00Z',
  false,
  true,
  'https://pncp.gov.br/app/editais?q=supervisao%20rodoviaria%20engenharia'
),
(
  '03399527000103-1-000051/2026',
  'FEDERAL',
  'LEI_14133',
  'DISPENSA_ELETRONICA',
  'UFMT — Universidade Federal de Mato Grosso',
  'MT',
  'Cuiabá',
  'Adequação elétrica de subestação, projeto de SPDA e laudo técnico de instalações elétricas no Campus Cuiabá.',
  array['ELETRICA'],
  112800.00,
  '2026-12-23T17:00:00Z',
  false,
  true,
  'https://pncp.gov.br/app/editais?q=subestacao%20eletrica%20spda'
),
(
  '03507548000110-1-000019/2026',
  'MUNICIPAL',
  'LEI_14133',
  'DISPENSA_ELETRONICA',
  'Câmara Municipal de Várzea Grande',
  'MT',
  'Várzea Grande',
  'Elaboração de PGR, PCMSO e LTCAT com laudo de insalubridade e periculosidade para servidores.',
  array['SST'],
  67200.00,
  '2026-12-21T16:00:00Z',
  true,
  true,
  'https://pncp.gov.br/app/editais?q=PGR%20PCMSO%20LTCAT'
),
(
  '00000000000191-1-000310/2026',
  'FEDERAL',
  'LEI_13303',
  'LICITACAO_ESTATAL',
  'Caixa Econômica Federal — Engenharia Regional',
  'SP',
  'São Paulo',
  'Elaboração de parecer técnico e laudo estrutural em BIM para inspeção de passarelas e agências regionais.',
  array['CIVIL'],
  145000.00,
  '2027-01-08T15:00:00Z',
  true,
  true,
  'https://pncp.gov.br/app/editais?q=laudo%20estrutural%20engenharia'
)
on conflict (pncp_id) do nothing;
