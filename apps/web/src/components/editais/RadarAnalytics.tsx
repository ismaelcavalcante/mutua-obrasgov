"use client";

import { useMemo } from "react";
import { BarChart3, Laptop, PieChart, Sparkles, TrendingUp } from "lucide-react";
import type { EditalItem, Esfera } from "@/lib/editais/types";

interface RadarAnalyticsProps {
  editais: EditalItem[];
  activeEsfera: Esfera | "";
  onSelectEsfera: (esfera: Esfera | "") => void;
}

function formatCompactBrl(value: number): string {
  if (value >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toFixed(2).replace(".", ",")}M`;
  }
  if (value >= 1_000) {
    return `R$ ${(value / 1_000).toFixed(1).replace(".", ",")}k`;
  }
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

const ESFERA_CONFIG: Record<
  Esfera,
  { label: string; color: string; bgClass: string }
> = {
  FEDERAL: {
    label: "Federal (União)",
    color: "#1e3a8a",
    bgClass: "bg-[#1e3a8a]",
  },
  ESTADUAL: {
    label: "Estadual",
    color: "#00a896",
    bgClass: "bg-[#00a896]",
  },
  MUNICIPAL: {
    label: "Municipal",
    color: "#f59e0b",
    bgClass: "bg-[#f59e0b]",
  },
};

export function RadarAnalytics({
  editais,
  activeEsfera,
  onSelectEsfera,
}: RadarAnalyticsProps) {
  const stats = useMemo(() => {
    const total = editais.length;
    const totalVolume = editais.reduce((acc, e) => acc + (e.valorEstimado ?? 0), 0);
    const remotos = editais.filter((e) => e.remotoElegivel).length;
    const dispensas = editais.filter((e) => e.modalidade === "DISPENSA_ELETRONICA").length;
    const avgMatch =
      total > 0
        ? Math.round(editais.reduce((acc, e) => acc + e.compatibilidadeArt, 0) / total)
        : 0;

    const byEsfera: Record<Esfera, { count: number; volume: number }> = {
      FEDERAL: { count: 0, volume: 0 },
      ESTADUAL: { count: 0, volume: 0 },
      MUNICIPAL: { count: 0, volume: 0 },
    };

    const byEspecialidade = new Map<string, { count: number; volume: number }>();

    for (const item of editais) {
      byEsfera[item.esfera].count += 1;
      byEsfera[item.esfera].volume += item.valorEstimado ?? 0;

      const specs = item.especialidades.length > 0 ? item.especialidades : ["GERAL"];
      for (const spec of specs) {
        const current = byEspecialidade.get(spec) ?? { count: 0, volume: 0 };
        current.count += 1;
        current.volume += item.valorEstimado ?? 0;
        byEspecialidade.set(spec, current);
      }
    }

    const especialidadesList = Array.from(byEspecialidade.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 5);

    const maxSpecVolume = Math.max(1, ...especialidadesList.map((s) => s.volume));

    return {
      total,
      totalVolume,
      remotos,
      dispensas,
      avgMatch,
      byEsfera,
      especialidadesList,
      maxSpecVolume,
    };
  }, [editais]);

  // Donut SVG geometry (radius 38, circumference ~238.76)
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const esferasOrder: Esfera[] = ["FEDERAL", "ESTADUAL", "MUNICIPAL"];
  const totalCountForDonut = Math.max(1, stats.total);

  let cumulativeOffset = 0;
  const donutSegments = esferasOrder.map((key) => {
    const count = stats.byEsfera[key].count;
    const fraction = count / totalCountForDonut;
    const dashLength = fraction * circumference;
    const segment = {
      key,
      count,
      volume: stats.byEsfera[key].volume,
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset: -cumulativeOffset,
      color: ESFERA_CONFIG[key].color,
      label: ESFERA_CONFIG[key].label,
    };
    cumulativeOffset += dashLength;
    return segment;
  });

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Oportunidades Ativas</span>
            <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-extrabold text-[var(--text-main)]">
              {stats.total}
            </span>
            <span className="rounded-full bg-[var(--color-primary-light)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary)]">
              {stats.dispensas} dispensas
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Volume Mapeado</span>
            <TrendingUp className="h-4 w-4 text-[var(--color-teal)]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-extrabold text-[var(--color-primary)]">
              {formatCompactBrl(stats.totalVolume)}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Lei 14.133 / 13.303
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>100% Remoto / BIM</span>
            <Laptop className="h-4 w-4 text-[var(--color-teal-dark)]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-extrabold text-[var(--text-main)]">
              {stats.remotos}
            </span>
            <span className="rounded-full bg-[var(--color-teal-light)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--color-teal-dark)]">
              {stats.total > 0 ? Math.round((stats.remotos / stats.total) * 100) : 0}% do radar
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Aderência Média (ART)</span>
            <span className="font-mono text-xs font-bold text-[var(--color-primary)]">
              {stats.avgMatch}%
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-alt)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-teal)] transition-all duration-300"
              style={{ width: `${stats.avgMatch}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            Baseado no acervo e UF selecionados
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Donut: Esferas Federativas */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChart className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-sm font-bold text-[var(--text-main)]">
                Distribuição por Esfera Federativa
              </h2>
            </div>
            {activeEsfera && (
              <button
                type="button"
                onClick={() => onSelectEsfera("")}
                className="cursor-pointer text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
              >
                Mostrar todas
              </button>
            )}
          </div>

          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#f1f5f9"
                  strokeWidth="14"
                />
                {stats.total > 0 &&
                  donutSegments.map((seg) =>
                    seg.count > 0 ? (
                      <circle
                        key={seg.key}
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth={activeEsfera === seg.key ? "17" : "14"}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        className="cursor-pointer transition-all duration-300"
                        onClick={() =>
                          onSelectEsfera(activeEsfera === seg.key ? "" : seg.key)
                        }
                      />
                    ) : null
                  )}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-extrabold text-[var(--text-main)]">
                  {stats.total}
                </span>
                <span className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                  editais
                </span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2">
              {donutSegments.map((seg) => {
                const isSelected = activeEsfera === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() => onSelectEsfera(isSelected ? "" : seg.key)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]"
                        : "border-[var(--border-default)] bg-[var(--bg-canvas)] hover:border-[var(--color-primary)]/40"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-semibold text-[var(--text-main)]">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${ESFERA_CONFIG[seg.key].bgClass}`}
                      />
                      {seg.label}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[var(--text-muted)]">
                      {seg.count} • {formatCompactBrl(seg.volume)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Horizontal Bars: Volume por Especialidade */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--color-teal)]" />
              <h2 className="text-sm font-bold text-[var(--text-main)]">
                Volume Financeiro por Especialidade
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">Top 5</span>
          </div>

          {stats.especialidadesList.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              Sem dados para os filtros atuais.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.especialidadesList.map((spec) => {
                const widthPct = Math.max(
                  8,
                  Math.round((spec.volume / stats.maxSpecVolume) * 100)
                );
                return (
                  <div key={spec.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--text-main)]">
                        {spec.name}{" "}
                        <span className="font-normal text-[var(--text-muted)]">
                          ({spec.count})
                        </span>
                      </span>
                      <span className="font-mono font-bold text-[var(--color-primary)]">
                        {formatCompactBrl(spec.volume)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-alt)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-teal)] transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
