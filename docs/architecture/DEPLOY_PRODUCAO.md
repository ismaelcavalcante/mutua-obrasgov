# Guia de Deploy & Operação em Produção — Mútua ObrasGov

> Checklist técnico para colocar a plataforma em produção definitiva antes da Final do **Mútua Inova+ (Fevereiro/2027)**.

---

## 1. Banco de Dados & Storage (Supabase)

1. Crie um projeto no Supabase (região `sa-east-1` / São Paulo para menor latência).
2. Execute a migration inicial:
   - [202612140001_initial_schema.sql](file:///c:/Users/caval/OneDrive/%C3%81rea%20de%20Trabalho/Antigravity/MUTUA/supabase/migrations/202612140001_initial_schema.sql)
3. (Opcional para validação inicial) Execute o seed de demonstração:
   - [seed.sql](file:///c:/Users/caval/OneDrive/%C3%81rea%20de%20Trabalho/Antigravity/MUTUA/supabase/seed.sql)
4. Confirme que **Row Level Security (RLS)** está ativo em todas as 7 tabelas.

---

## 2. Aplicação Web & API (Vercel)

1. Conecte o repositório GitHub na Vercel com **Root Directory** = `apps/web`.
2. Configure as variáveis de ambiente (conforme [.env.example](file:///c:/Users/caval/OneDrive/%C3%81rea%20de%20Trabalho/Antigravity/MUTUA/.env.example)):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (somente Server-Side)
   - `GEMINI_API_KEY` e `GEMINI_MODEL_RAIO_X=gemini-2.5-flash`
3. Após o deploy, valide o endpoint de saúde:
   - `GET /api/health` deve retornar `"status": "ok"`, `"mode": "supabase"` e `"aiEnabled": true`.

---

## 3. Worker de Ingestão PNCP (Railway / Fly.io / Cron)

1. Configure o serviço Python apontando para `apps/worker-ingestao`.
2. Instale as dependências (`pip install .`) e configure as variáveis:
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PNCP_API_BASE_URL`, `INGESTION_DEFAULT_UF=MT`.
3. Agende a execução periódica (ex: a cada 1 hora):
   ```bash
   python -m app.ingest --uf MT --days 7 --modalidade 8
   ```
4. Para testar sem gravar no banco:
   ```bash
   python -m app.ingest --uf MT --days 7 --dry-run
   ```
