"use client";

import { useState } from "react";
import { Landmark, Loader2, X } from "lucide-react";
import type { LinhaCredito, SimulacaoCreditoOutput } from "@/lib/credito/simulator";
import type { EditalItem } from "@/lib/editais/types";

interface CreditoModalProps {
  edital: EditalItem;
  onClose: () => void;
}

function formatBrl(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function CreditoModal({ edital, onClose }: CreditoModalProps) {
  const [linhaCredito, setLinhaCredito] = useState<LinhaCredito>("GIRO_MUTUA");
  const [valorSolicitado, setValorSolicitado] = useState(
    edital.valorEstimado ? String(Math.min(Math.round(edital.valorEstimado * 0.4), 150000)) : "35000"
  );
  const [prazoMeses, setPrazoMeses] = useState("24");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<SimulacaoCreditoOutput | null>(null);

  async function handleSimular(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/credito/simular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          editalId: edital.id,
          linhaCredito,
          valorSolicitado: Number(valorSolicitado),
          prazoMeses: Number(prazoMeses),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erro ao simular crédito");
      setResultado(json as SimulacaoCreditoOutput);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credito-modal-title"
    >
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-lg)]">
        <header className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface-alt)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-teal)] text-white">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <h2 id="credito-modal-title" className="text-base font-bold text-[var(--text-main)]">
                Simulador Auxílio Mútua Fácil
              </h2>
              <p className="text-xs text-[var(--text-muted)]">{edital.orgaoNome}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--border-default)]"
            aria-label="Fechar simulador"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <form onSubmit={handleSimular} className="space-y-4 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setLinhaCredito("EQUIP_MUTUA")}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                linhaCredito === "EQUIP_MUTUA"
                  ? "border-[var(--color-teal)] bg-[var(--color-teal-light)] text-[var(--color-teal-dark)]"
                  : "border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-main)]"
              }`}
            >
              <strong className="block text-sm">EquipMútua</strong>
              <span>0,35% a.m. • Drones, BIM e medição</span>
            </button>
            <button
              type="button"
              onClick={() => setLinhaCredito("GIRO_MUTUA")}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                linhaCredito === "GIRO_MUTUA"
                  ? "border-[var(--color-teal)] bg-[var(--color-teal-light)] text-[var(--color-teal-dark)]"
                  : "border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-main)]"
              }`}
            >
              <strong className="block text-sm">GiroMútua</strong>
              <span>0,49% a.m. • Lastro no contrato público</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--text-main)]">
              Valor Solicitado (R$)
              <input
                required
                type="number"
                min="1000"
                max="500000"
                step="500"
                value={valorSolicitado}
                onChange={(e) => setValorSolicitado(e.target.value)}
                className="rounded-lg border border-[var(--border-default)] px-3 py-2 font-mono text-sm outline-none focus:border-[var(--border-focus)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--text-main)]">
              Prazo (meses)
              <select
                value={prazoMeses}
                onChange={(e) => setPrazoMeses(e.target.value)}
                className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
              >
                <option value="12">12 meses</option>
                <option value="24">24 meses</option>
                <option value="36">36 meses</option>
              </select>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-teal)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-teal-dark)] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Calcular Condições Mútua
          </button>

          {error && <p className="text-xs text-red-600">{error}</p>}

          {resultado && (
            <div className="space-y-2 rounded-xl border border-[var(--color-teal)]/30 bg-[var(--color-teal-light)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--color-teal-dark)]">
                  Parcela Estimada ({resultado.prazoMeses}x)
                </span>
                <span className="font-mono text-lg font-extrabold text-[var(--color-primary)]">
                  {formatBrl(resultado.parcelaEstimada)}
                </span>
              </div>
              <p className="text-xs text-[var(--text-main)]">
                Taxa subsidiada:{" "}
                <strong className="font-mono">
                  {(resultado.taxaMensal * 100).toFixed(2)}% a.m.
                </strong>{" "}
                • Carência inicial: <strong>{resultado.carenciaMeses} meses</strong>
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">{resultado.observacaoLastro}</p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
