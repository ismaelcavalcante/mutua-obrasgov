-- ==============================================================================
-- Mútua ObrasGov — Migration Inicial (PostgreSQL + pgvector + RLS)
-- ==============================================================================

create extension if not exists pgcrypto;
create extension if not exists vector;

-- 1. Associados (Mutualistas Confea/Crea)
create table if not exists public.associados (
  id uuid primary key references auth.users(id) on delete cascade,
  nome_completo text not null,
  crea_numero text not null unique,
  uf char(2) not null,
  municipio text,
  especialidade_principal text not null,
  adimplente_mutua boolean not null default true,
  whatsapp_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Acervo Técnico (ARTs)
create table if not exists public.arts_acervo (
  id uuid primary key default gen_random_uuid(),
  associado_id uuid not null references public.associados(id) on delete cascade,
  numero_art text not null unique,
  especialidade text not null,
  descricao_atividade text not null,
  valor_contrato numeric(14, 2),
  embedding vector(768),
  created_at timestamptz not null default now()
);

-- 3. Editais Públicos (PNCP / Estaduais / Municipais / Estatais)
create table if not exists public.editais (
  id uuid primary key default gen_random_uuid(),
  pncp_id text not null unique,
  esfera text not null check (esfera in ('FEDERAL', 'ESTADUAL', 'MUNICIPAL')),
  regime_juridico text not null check (regime_juridico in ('LEI_14133', 'LEI_13303')),
  modalidade text not null,
  orgao_nome text not null,
  uf char(2) not null,
  municipio text,
  objeto text not null,
  especialidades text[] not null default '{}',
  valor_estimado numeric(14, 2),
  data_abertura timestamptz,
  data_encerramento timestamptz,
  remoto_elegivel boolean not null default false,
  elegivel_credito_mutua boolean not null default true,
  url_origem text not null,
  embedding vector(768),
  created_at timestamptz not null default now()
);

create index if not exists idx_editais_uf_esfera on public.editais (uf, esfera);
create index if not exists idx_editais_especialidades on public.editais using gin (especialidades);

-- 4. Raio-X Estruturado por IA (Cache auditável)
create table if not exists public.edital_raio_x (
  id uuid primary key default gen_random_uuid(),
  edital_id uuid not null unique references public.editais(id) on delete cascade,
  objeto_executivo text not null,
  requisitos_art jsonb not null default '[]'::jsonb,
  certidoes_exigidas jsonb not null default '[]'::jsonb,
  prazo_execucao_dias integer,
  score_risco_orgao integer not null check (score_risco_orgao between 0 and 100),
  justificativa_risco text not null,
  modelo_ia text not null,
  versao_prompt text not null,
  created_at timestamptz not null default now()
);

-- 5. Consórcios Mútua
create table if not exists public.consorcios (
  id uuid primary key default gen_random_uuid(),
  edital_id uuid not null references public.editais(id) on delete cascade,
  criador_id uuid not null references public.associados(id) on delete cascade,
  titulo text not null,
  status text not null default 'ABERTO' check (status in ('ABERTO', 'FECHADO', 'SUBMETIDO')),
  created_at timestamptz not null default now()
);

create table if not exists public.consorcio_membros (
  consorcio_id uuid not null references public.consorcios(id) on delete cascade,
  associado_id uuid not null references public.associados(id) on delete cascade,
  papel_tecnico text not null,
  aceito boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (consorcio_id, associado_id)
);

-- 6. Simulações de Auxílio Reembolsável (EquipMútua & GiroMútua)
create table if not exists public.simulacoes_credito (
  id uuid primary key default gen_random_uuid(),
  associado_id uuid not null references public.associados(id) on delete cascade,
  edital_id uuid references public.editais(id) on delete set null,
  linha_credito text not null check (linha_credito in ('EQUIP_MUTUA', 'GIRO_MUTUA')),
  valor_solicitado numeric(14, 2) not null check (valor_solicitado > 0),
  prazo_meses integer not null check (prazo_meses between 6 and 48),
  taxa_mensal_estimada numeric(6, 4) not null,
  parcela_estimada numeric(14, 2) not null,
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- Row Level Security (RLS) — Isolamento LGPD
-- ==============================================================================
alter table public.associados enable row level security;
alter table public.arts_acervo enable row level security;
alter table public.editais enable row level security;
alter table public.edital_raio_x enable row level security;
alter table public.consorcios enable row level security;
alter table public.consorcio_membros enable row level security;
alter table public.simulacoes_credito enable row level security;

-- Editais e Raio-X: dados públicos do PNCP (leitura para anon e authenticated)
create policy "editais_select_public"
  on public.editais for select
  to anon, authenticated
  using (true);

create policy "raio_x_select_public"
  on public.edital_raio_x for select
  to anon, authenticated
  using (true);

-- Associados: apenas o próprio titular lê/atualiza seu perfil
create policy "associados_owner_all"
  on public.associados for all
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ARTs: apenas o titular gerencia seu acervo
create policy "arts_owner_all"
  on public.arts_acervo for all
  to authenticated
  using (auth.uid() = associado_id)
  with check (auth.uid() = associado_id);

-- Simulações de Crédito: apenas o titular vê suas simulações
create policy "simulacoes_owner_all"
  on public.simulacoes_credito for all
  to authenticated
  using (auth.uid() = associado_id)
  with check (auth.uid() = associado_id);

-- Consórcios: criador ou membro participante
create policy "consorcios_member_select"
  on public.consorcios for select
  to authenticated
  using (
    auth.uid() = criador_id
    or exists (
      select 1 from public.consorcio_membros cm
      where cm.consorcio_id = id and cm.associado_id = auth.uid()
    )
  );

create policy "consorcios_creator_insert"
  on public.consorcios for insert
  to authenticated
  with check (auth.uid() = criador_id);

create policy "consorcio_membros_owner_or_creator"
  on public.consorcio_membros for select
  to authenticated
  using (
    auth.uid() = associado_id
    or exists (
      select 1 from public.consorcios c
      where c.id = consorcio_id and c.criador_id = auth.uid()
    )
  );
