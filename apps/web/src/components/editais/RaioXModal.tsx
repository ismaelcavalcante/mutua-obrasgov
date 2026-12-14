"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Printer,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { RaioXResult } from "@/lib/ai/raio-x";
import type { EditalItem } from "@/lib/editais/types";

interface RaioXModalProps {
  edital: EditalItem;
  onClose: () => void;
}

export function RaioXModal({ edital, onClose }: RaioXModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [raioX, setRaioX] = useState<RaioXResult | null>(null);

  const [nomeProponente, setNomeProponente] = useState("");
  const [documentoProponente, setDocumentoProponente] = useState("");
  const [creaNumero, setCreaNumero] = useState("");
  const [valorProposto, setValorProposto] = useState(
    edital.valorEstimado ? String(edital.valorEstimado) : ""
  );
  const [minutaLoading, setMinutaLoading] = useState(false);
  const [minutaError, setMinutaError] = useState<string | null>(null);
  const [minutaMarkdown, setMinutaMarkdown] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadRaioX() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/editais/${encodeURIComponent(edital.id)}/raio-x`, {
          method: "POST",
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Erro ao carregar Raio-X");
        }
        if (active) setRaioX(json as RaioXResult);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Erro inesperado");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRaioX();
    return () => {
      active = false;
    };
  }, [edital.id]);

  async function handleGenerateMinuta(e: React.FormEvent) {
    e.preventDefault();
    setMinutaLoading(true);
    setMinutaError(null);
    try {
      const res = await fetch(`/api/editais/${encodeURIComponent(edital.id)}/minuta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomeProponente,
          documentoProponente,
          creaNumero,
          valorProposto: Number(valorProposto),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Erro ao gerar minuta");
      }
      setMinutaMarkdown(json.markdown as string);
    } catch (err) {
      setMinutaError(err instanceof Error ? err.message : "Erro ao gerar minuta");
    } finally {
      setMinutaLoading(false);
    }
  }

  function handleDownloadMinuta() {
    if (!minutaMarkdown) return;
    const blob = new Blob([minutaMarkdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `minuta-${edital.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePrintPdf() {
    if (!minutaMarkdown) return;
    const printWindow = window.open("", "_blank", "width=840,height=900");
    if (!printWindow) return;

    const escaped = minutaMarkdown
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    printWindow.document.open();
    printWindow.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Minuta de Proposta — ${edital.id}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; color: #0f172a; line-height: 1.6; }
    header { border-bottom: 2px solid #004b87; padding-bottom: 12px; margin-bottom: 24px; }
    header h1 { margin: 0; font-size: 16px; color: #004b87; }
    header p { margin: 4px 0 0; font-size: 11px; color: #64748b; }
    pre { white-space: pre-wrap; font-family: inherit; font-size: 13px; }
  </style>
</head>
<body>
  <header>
    <h1>Mútua ObrasGov — Minuta de Proposta Técnica e Comercial</h1>
    <p>Documento de apoio à decisão • Processo PNCP: ${edital.pncpId.replace(/</g, "&lt;")}</p>
  </header>
  <pre>${escaped}</pre>
</body>
</html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="raiox-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-lg)]">
        <header className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface-alt)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 id="raiox-modal-title" className="text-base font-bold text-[var(--text-main)]">
                Raio-X do Edital &amp; Minuta de Proposta
              </h2>
              <p className="font-mono text-xs text-[var(--text-muted)]">
                {edital.orgaoNome} • {edital.pncpId}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--border-default)] hover:text-[var(--text-main)]"
            aria-label="Fechar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {loading && (
            <div className="space-y-4 py-2" aria-busy="true">
              <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-surface-alt)]" />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="h-28 animate-pulse rounded-xl bg-[var(--bg-surface-alt)]" />
                <div className="h-28 animate-pulse rounded-xl bg-[var(--bg-surface-alt)]" />
              </div>
              <div className="h-16 animate-pulse rounded-xl bg-[var(--bg-surface-alt)]" />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {raioX && (
            <>
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[var(--color-primary)]">
                    Objeto Executivo
                  </span>
                  <span className="rounded bg-[var(--bg-surface-alt)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    {raioX.source.toUpperCase()} • {raioX.versaoPrompt}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-main)]">
                  {raioX.data.objetoExecutivo}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-default)] p-4">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                    Requisitos de ART / Acervo
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[var(--text-main)]">
                    {raioX.data.requisitosArt.map((req) => (
                      <li key={req} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-teal)]" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[var(--border-default)] p-4">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                    Certidões &amp; Habilitação
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[var(--text-main)]">
                    {raioX.data.certidoesExigidas.map((cert) => (
                      <li key={cert} className="flex items-start gap-2">
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                        <span>{cert}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-alt)] p-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-[var(--text-main)]">
                    Score de Segurança Orçamentária / Pagamento
                  </span>
                  <span className="font-mono text-sm text-[var(--color-primary)]">
                    {raioX.data.scoreRiscoOrgao}/100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-default)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-teal)]"
                    style={{ width: `${raioX.data.scoreRiscoOrgao}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  {raioX.data.justificativaRisco}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] p-4">
                <h3 className="mb-3 text-sm font-bold text-[var(--color-primary)]">
                  Gerador de Minuta de Proposta (Lei 14.133 / 13.303)
                </h3>
                <form onSubmit={handleGenerateMinuta} className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="text"
                    placeholder="Nome Completo ou Razão Social"
                    value={nomeProponente}
                    onChange={(e) => setNomeProponente(e.target.value)}
                    className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
                  />
                  <input
                    required
                    type="text"
                    placeholder="CPF ou CNPJ"
                    value={documentoProponente}
                    onChange={(e) => setDocumentoProponente(e.target.value)}
                    className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
                  />
                  <input
                    required
                    type="text"
                    placeholder="Registro CREA (ex: MT-12345/D)"
                    value={creaNumero}
                    onChange={(e) => setCreaNumero(e.target.value)}
                    className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
                  />
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="Valor Proposto (R$)"
                    value={valorProposto}
                    onChange={(e) => setValorProposto(e.target.value)}
                    className="rounded-lg border border-[var(--border-default)] px-3 py-2 font-mono text-sm outline-none focus:border-[var(--border-focus)]"
                  />
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={minutaLoading}
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                    >
                      {minutaLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Gerar Minuta Pronta
                    </button>
                    {minutaMarkdown && (
                      <>
                        <button
                          type="button"
                          onClick={handleDownloadMinuta}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-teal)] bg-[var(--color-teal-light)] px-4 py-2 text-xs font-bold text-[var(--color-teal-dark)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Baixar (.md)
                        </button>
                        <button
                          type="button"
                          onClick={handlePrintPdf}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-primary)] bg-[var(--color-primary-light)] px-4 py-2 text-xs font-bold text-[var(--color-primary)]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Imprimir / Salvar PDF
                        </button>
                      </>
                    )}
                  </div>
                </form>

                {minutaError && (
                  <p className="mt-2 text-xs text-red-600">{minutaError}</p>
                )}

                {minutaMarkdown && (
                  <pre className="mt-4 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100">
                    {minutaMarkdown}
                  </pre>
                )}
              </div>

              <p className="flex items-start gap-2 rounded-lg bg-[var(--color-accent-light)] p-3 text-[11px] text-[var(--badge-mun-fg)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Aviso de apoio à decisão: o Raio-X e a minuta são gerados por inteligência
                  artificial com base nos metadados do PNCP. Confira sempre o edital oficial antes
                  do envio da proposta.
                </span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
