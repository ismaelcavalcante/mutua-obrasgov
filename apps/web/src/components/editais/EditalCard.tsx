import { ExternalLink, Laptop, Landmark, MapPin, Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { EditalItem, Esfera } from "@/lib/editais/types";

const ESFERA_LABEL: Record<Esfera, string> = {
  FEDERAL: "Federal",
  ESTADUAL: "Estadual",
  MUNICIPAL: "Municipal",
};

const ESFERA_VARIANT: Record<Esfera, "federal" | "estadual" | "municipal"> = {
  FEDERAL: "federal",
  ESTADUAL: "estadual",
  MUNICIPAL: "municipal",
};

const ESFERA_BORDER: Record<Esfera, string> = {
  FEDERAL: "border-l-4 border-l-[#1e3a8a]",
  ESTADUAL: "border-l-4 border-l-[#00a896]",
  MUNICIPAL: "border-l-4 border-l-[#f59e0b]",
};

function formatCurrency(value: number | null): string {
  if (value === null) return "Sob consulta";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

interface EditalCardProps {
  edital: EditalItem;
  onOpenRaioX?: (edital: EditalItem) => void;
  onOpenConsorcio?: (edital: EditalItem) => void;
  onOpenCredito?: (edital: EditalItem) => void;
}

export function EditalCard({
  edital,
  onOpenRaioX,
  onOpenConsorcio,
  onOpenCredito,
}: EditalCardProps) {
  return (
    <article
      className={`flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-default)] ${ESFERA_BORDER[edital.esfera]} bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={ESFERA_VARIANT[edital.esfera]}>
              {ESFERA_LABEL[edital.esfera]}
            </Badge>
            <Badge variant="neutral">
              {edital.regimeJuridico === "LEI_13303" ? "Lei 13.303" : "Lei 14.133"}
            </Badge>
            <Badge variant="neutral">{edital.modalidade.replaceAll("_", " ")}</Badge>
            {edital.remotoElegivel && (
              <Badge variant="teal">
                <Laptop className="h-3 w-3" />
                100% Remoto
              </Badge>
            )}
          </div>

          <span className="rounded-full bg-[var(--color-primary-light)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--color-primary)]">
            {edital.compatibilidadeArt}% Match ART
          </span>
        </div>

        <div>
          <p className="text-xs font-semibold text-[var(--text-muted)]">{edital.orgaoNome}</p>
          <h3 className="mt-1 text-base font-bold leading-snug text-[var(--text-main)]">
            {edital.objeto}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            {edital.municipio ? `${edital.municipio}/${edital.uf}` : edital.uf}
          </span>
          <span className="font-mono text-[11px] text-[var(--text-light)]">
            PNCP: {edital.pncpId}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-default)] pt-4">
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Valor Estimado
          </span>
          <span className="font-mono text-lg font-bold text-[var(--color-primary)]">
            {formatCurrency(edital.valorEstimado)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {edital.elegivelCreditoMutua && (
            <button
              type="button"
              onClick={() => onOpenCredito?.(edital)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-teal)]/30 bg-[var(--color-teal-light)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-teal-dark)] hover:border-[var(--color-teal)]"
            >
              <Landmark className="h-3.5 w-3.5" />
              Equip/GiroMútua
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenConsorcio?.(edital)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--color-primary)]"
          >
            <Users className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            Consórcio
          </button>
          <button
            type="button"
            onClick={() => onOpenRaioX?.(edital)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Raio-X IA
          </button>
          <a
            href={edital.urlOrigem}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            aria-label={`Abrir edital ${edital.pncpId} no portal oficial`}
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
