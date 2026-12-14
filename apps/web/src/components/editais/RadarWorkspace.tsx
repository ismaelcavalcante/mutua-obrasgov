"use client";

import { useMemo, useState } from "react";
import { Filter, Laptop, Search, ShieldCheck } from "lucide-react";
import { ConsorcioModal } from "@/components/consorcio/ConsorcioModal";
import { CreditoModal } from "@/components/credito/CreditoModal";
import { EditalCard } from "@/components/editais/EditalCard";
import { RaioXModal } from "@/components/editais/RaioXModal";
import { filterEditais } from "@/lib/editais/demo-data";
import type { EditalItem, Esfera, RegimeJuridico } from "@/lib/editais/types";

interface RadarWorkspaceProps {
  initialEditais: EditalItem[];
  dataSource: "supabase" | "demo";
}

export function RadarWorkspace({ initialEditais, dataSource }: RadarWorkspaceProps) {
  const [busca, setBusca] = useState("");
  const [esfera, setEsfera] = useState<Esfera | "">("");
  const [regime, setRegime] = useState<RegimeJuridico | "">("");
  const [uf, setUf] = useState("");
  const [apenasRemoto, setApenasRemoto] = useState(false);
  const [selectedEdital, setSelectedEdital] = useState<EditalItem | null>(null);
  const [creditoEdital, setCreditoEdital] = useState<EditalItem | null>(null);
  const [consorcioEdital, setConsorcioEdital] = useState<EditalItem | null>(null);

  const filteredEditais = useMemo(
    () =>
      filterEditais(initialEditais, {
        busca: busca || undefined,
        esfera: esfera || undefined,
        regime: regime || undefined,
        uf: uf.trim().length === 2 ? uf.trim().toUpperCase() : undefined,
        apenasRemoto: apenasRemoto || undefined,
        pagina: 1,
        limite: 50,
      }),
    [initialEditais, busca, esfera, regime, uf, apenasRemoto]
  );

  const totalVolume = useMemo(
    () => filteredEditais.reduce((acc, item) => acc + (item.valorEstimado ?? 0), 0),
    [filteredEditais]
  );

  return (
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
            Estado (UF)
          </label>
          <input
            id="radar-uf"
            type="text"
            maxLength={2}
            value={uf}
            onChange={(e) => setUf(e.target.value.toUpperCase())}
            placeholder="Ex: MT, SP (vazio = Brasil)"
            className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm uppercase text-[var(--text-main)] outline-none focus:border-[var(--border-focus)]"
          />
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
      </aside>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-5 py-3.5 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--color-teal)]" />
            <span>
              <strong className="text-[var(--text-main)]">{filteredEditais.length}</strong>{" "}
              oportunidades compatíveis encontradas
            </span>
          </div>
          <div className="font-mono text-sm font-bold text-[var(--color-primary)]">
            Volume mapeado:{" "}
            {new Intl.NumberFormat("pt-BR", {
              style: "currency",
              currency: "BRL",
              maximumFractionDigits: 0,
            }).format(totalVolume)}
          </div>
        </div>

        {filteredEditais.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
            Nenhum edital encontrado para os filtros selecionados. Limpe os filtros para visualizar
            todas as oportunidades.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredEditais.map((edital) => (
              <EditalCard
                key={edital.id}
                edital={edital}
                onOpenRaioX={(item) => setSelectedEdital(item)}
                onOpenConsorcio={(item) => setConsorcioEdital(item)}
                onOpenCredito={(item) => setCreditoEdital(item)}
              />
            ))}
          </div>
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
  );
}
