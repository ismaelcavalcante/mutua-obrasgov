"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Users, X } from "lucide-react";
import type { MutualistaParceiro } from "@/lib/consorcio/matcher";
import type { EditalItem } from "@/lib/editais/types";

interface ConsorcioModalProps {
  edital: EditalItem;
  onClose: () => void;
}

export function ConsorcioModal({ edital, onClose }: ConsorcioModalProps) {
  const [parceiros, setParceiros] = useState<MutualistaParceiro[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [titulo, setTitulo] = useState(`Consórcio Técnico — ${edital.municipio ?? edital.uf}`);
  const [criadorNome, setCriadorNome] = useState("");
  const [criadorCrea, setCriadorCrea] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadParceiros() {
      setLoading(true);
      try {
        const res = await fetch(`/api/consorcios?editalId=${encodeURIComponent(edital.id)}`);
        const json = await res.json();
        if (active && res.ok) {
          setParceiros((json.parceiros as MutualistaParceiro[]) ?? []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadParceiros();
    return () => {
      active = false;
    };
  }, [edital.id]);

  function toggleParceiro(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/consorcios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          editalId: edital.id,
          titulo,
          criadorNome,
          criadorCrea,
          parceirosIds: selectedIds,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erro ao criar consórcio");
      setCreatedId(json.id as string);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao formar consórcio");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consorcio-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-lg)]">
        <header className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface-alt)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h2 id="consorcio-modal-title" className="text-base font-bold text-[var(--text-main)]">
                Módulo Consórcio Mútua
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Some acervos técnicos (ARTs) com outros mutualistas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--border-default)]"
            aria-label="Fechar consórcio"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Buscando mutualistas com acervo complementar...
            </div>
          ) : createdId ? (
            <div className="space-y-2 rounded-xl border border-[var(--color-teal)]/30 bg-[var(--color-teal-light)] p-5 text-sm text-[var(--color-teal-dark)]">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5" />
                Consórcio registrado com sucesso!
              </div>
              <p className="text-xs text-[var(--text-main)]">
                Protocolo <span className="font-mono font-semibold">{createdId}</span> criado para{" "}
                <strong>{selectedIds.length}</strong> parceiro(s) convidado(s).
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="text"
                  placeholder="Seu Nome Completo"
                  value={criadorNome}
                  onChange={(e) => setCriadorNome(e.target.value)}
                  className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
                />
                <input
                  required
                  type="text"
                  placeholder="Seu CREA (ex: MT-12345/D)"
                  value={criadorCrea}
                  onChange={(e) => setCriadorCrea(e.target.value)}
                  className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
                />
              </div>

              <input
                required
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
              />

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  Selecione parceiros compatíveis ({parceiros.length})
                </p>
                {parceiros.map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        checked
                          ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]"
                          : "border-[var(--border-default)] bg-[var(--bg-canvas)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleParceiro(p.id)}
                        className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
                      />
                      <div className="text-xs">
                        <div className="font-bold text-[var(--text-main)]">
                          {p.nome}{" "}
                          <span className="font-mono font-normal text-[var(--text-muted)]">
                            ({p.creaNumero} • {p.especialidade})
                          </span>
                        </div>
                        <p className="mt-0.5 text-[var(--text-muted)]">{p.acervoResumo}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting || selectedIds.length === 0}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Enviar Convite de Consórcio ({selectedIds.length})
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
