"use client";

import { useEffect, useRef, useState } from "react";
import { Filter, Laptop, Loader2, RotateCcw, Search } from "lucide-react";
import { ConsorcioModal } from "@/components/consorcio/ConsorcioModal";
import { CreditoModal } from "@/components/credito/CreditoModal";
import { EditalCard } from "@/components/editais/EditalCard";
import { RadarAnalytics } from "@/components/editais/RadarAnalytics";
import { RaioXModal } from "@/components/editais/RaioXModal";
import { ESTADOS_BRASIL } from "@/lib/confea/catalog";
import type { EditalItem, EditaisQueryResult, Esfera, RegimeJuridico } from "@/lib/editais/types";

interface RadarWorkspaceProps {
  initialEditais: EditalItem[];
  initialTotal: number;
  dataSource: "supabase" | "demo";
}

const PAGE_SIZE = 20;

export function RadarWorkspace({
  initialEditais,
  initialTotal,
  dataSource,
}: RadarWorkspaceProps) {
  const [editais, setEditais] = useState<EditalItem[]>(initialEditais);
  const [total, setTotal] = useState<number>(initialTotal);
  const [pagina, setPagina] = useState(1);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [busca, setBusca] = useState("");
  const [esfera, setEsfera] = useState<Esfera | "">("");
  const [regime, setRegime] = useState<RegimeJuridico | "">("");
  const [uf, setUf] = useState("");
  const [apenasRemoto, setApenasRemoto] = useState(false);

  const [selectedEdital, setSelectedEdital] = useState<EditalItem | null>(null);
  const [creditoEdital, setCreditoEdital] = useState<EditalItem | null>(null);
  const [consorcioEdital, setConsorcioEdital] = useState<EditalItem | null>(null);

  const isFirstRender = useRef(true);

  function buildApiUrl(targetPage: number): string {
    const params = new URLSearchParams();
    if (busca.trim()) params.set("busca", busca.trim());
    if (esfera) params.set("esfera", esfera);
    if (regime) params.set("regime", regime);
    if (uf) params.set("uf", uf);
    if (apenasRemoto) params.set("apenasRemoto", "true");
    params.set("pagina", String(targetPage));
    params.set("limite", String(PAGE_SIZE));
    return `/api/editais?${params.toString()}`;
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingList(true);
      try {
        const res = await fetch(buildApiUrl(1), { signal: controller.signal });
        if (!res.ok) return;
        const json = (await res.json()) as EditaisQueryResult;
        setEditais(json.items);
        setTotal(json.total);
        setPagina(1);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setEditais([]);
        }
      } finally {
        setLoadingList(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, esfera, regime, uf, apenasRemoto]);

  async function handleLoadMore() {
    const nextPage = pagina + 1;
    setLoadingMore(true);
    try {
      const res = await fetch(buildApiUrl(nextPage));
      if (!res.ok) return;
      const json = (await res.json()) as EditaisQueryResult;
      setEditais((prev) => [...prev, ...json.items]);
      setTotal(json.total);
      setPagina(nextPage);
    } finally {
      setLoadingMore(false);
    }
  }

  const hasActiveFilters = Boolean(busca || esfera || regime || uf || apenasRemoto);

  function resetFilters() {
    setBusca("");
    setEsfera("");
    setRegime("");
    setUf("");
    setApenasRemoto(false);
  }

  return (
    <div className="space-y-6">
      <RadarAnalytics
        editais={editais}
        activeEsfera={esfera}
        onSelectEsfera={(value) => setEsfera(value)}
      />

      <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
        <aside className="flex h-fit flex-col gap-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-primary)]">
              <Filter className="h-4 w-4" />
              Filtros do Radar
            </div>
            <span className="rounded bg-[var(--bg-surface-alt)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
              {dataSource === "supabase" ? "PNCP Live" : "Modo Demo"}
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="radar-busca" className="text-xs font-semibold text-[var(--text-main)]">
              Buscar objeto, órgão ou cidade
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-light)]" />
              <input
                id="radar-busca"
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Ex: BIM, subestação, PGR..."
                className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm text-[var(--text-main)] outline-none focus:border-[var(--border-focus)]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="radar-esfera" className="text-xs font-semibold text-[var(--text-main)]">
              Esfera Federativa
            </label>
            <select
              id="radar-esfera"
              value={esfera}
              onChange={(e) => setEsfera(e.target.value as Esfera | "")}
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-main)] outline-none focus:border-[var(--border-focus)]"
            >
              <option value="">Todas as esferas</option>
              <option value="FEDERAL">Federal (União / PNCP)</option>
              <option value="ESTADUAL">Estadual</option>
              <option value="MUNICIPAL">Municipal (Prefeituras)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="radar-regime" className="text-xs font-semibold text-[var(--text-main)]">
              Regime Jurídico
            </label>
            <select
              id="radar-regime"
              value={regime}
              onChange={(e) => setRegime(e.target.value as RegimeJuridico | "")}
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-main)] outline-none focus:border-[var(--border-focus)]"
            >
              <option value="">Todos os regimes</option>
              <option value="LEI_14133">Lei nº 14.133/2021 (Nova Lei)</option>
              <option value="LEI_13303">Lei nº 13.303/2016 (Estatais)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="radar-uf" className="text-xs font-semibold text-[var(--text-main)]">
              Estado / DF
            </label>
            <select
              id="radar-uf"
              value={uf}
              onChange={(e) => setUf(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-main)] outline-none focus:border-[var(--border-focus)]"
            >
              <option value="">Todo o Brasil</option>
              {ESTADOS_BRASIL.map((estado) => (
                <option key={estado.uf} value={estado.uf}>
                  {estado.uf} — {estado.nome}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-alt)] p-3 text-xs font-semibold text-[var(--text-main)]">
            <input
              type="checkbox"
              checked={apenasRemoto}
              onChange={(e) => setApenasRemoto(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-teal)]"
            />
            <Laptop className="h-4 w-4 text-[var(--color-teal-dark)]" />
            <span>Apenas entregas 100% remotas</span>
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 py-2 text-xs font-semibold text-[var(--text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          )}
        </aside>

        <section className="flex flex-col gap-4">
          {loadingList ? (
            <div className="space-y-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-40 animate-pulse rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
                />
              ))}
            </div>
          ) : editais.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
              Nenhum edital encontrado para os filtros selecionados. Limpe os filtros para
              visualizar todas as oportunidades.
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                {editais.map((edital) => (
                  <EditalCard
                    key={edital.id}
                    edital={edital}
                    onOpenRaioX={(item) => setSelectedEdital(item)}
                    onOpenConsorcio={(item) => setConsorcioEdital(item)}
                    onOpenCredito={(item) => setCreditoEdital(item)}
                  />
                ))}
              </div>

              {editais.length < total && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-5 py-2.5 text-xs font-bold text-[var(--color-primary)] shadow-[var(--shadow-sm)] hover:border-[var(--color-primary)] disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Carregar mais ({editais.length} de {total})
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {selectedEdital && (
          <RaioXModal edital={selectedEdital} onClose={() => setSelectedEdital(null)} />
        )}
        {creditoEdital && (
          <CreditoModal edital={creditoEdital} onClose={() => setCreditoEdital(null)} />
        )}
        {consorcioEdital && (
          <ConsorcioModal edital={consorcioEdital} onClose={() => setConsorcioEdital(null)} />
        )}
      </div>
    </div>
  );
}
