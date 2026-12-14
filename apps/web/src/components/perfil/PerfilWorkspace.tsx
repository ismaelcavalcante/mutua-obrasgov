"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, FileUp, Loader2, Plus, User } from "lucide-react";
import type { ParsedArtResult } from "@/lib/ai/art-parser";
import { CONFEA_ESPECIALIDADES, ESTADOS_BRASIL } from "@/lib/confea/catalog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface AssociadoProfile {
  nome_completo: string;
  crea_numero: string;
  uf: string;
  municipio: string | null;
  especialidade_principal: string;
  whatsapp_opt_in: boolean;
}

export interface ArtItem {
  id: string;
  numero_art: string;
  especialidade: string;
  descricao_atividade: string;
  valor_contrato: number | null;
}

interface PerfilWorkspaceProps {
  userId: string;
  userEmail: string;
  initialProfile: AssociadoProfile | null;
  initialArts: ArtItem[];
}

export function PerfilWorkspace({
  userId,
  userEmail,
  initialProfile,
  initialArts,
}: PerfilWorkspaceProps) {
  const [nome, setNome] = useState(initialProfile?.nome_completo ?? "");
  const [crea, setCrea] = useState(initialProfile?.crea_numero ?? "");
  const [uf, setUf] = useState(initialProfile?.uf ?? "MT");
  const [municipio, setMunicipio] = useState(initialProfile?.municipio ?? "");
  const [municipiosUf, setMunicipiosUf] = useState<string[]>([]);
  const [loadingMunicipios, setLoadingMunicipios] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMunicipios() {
      if (!uf || uf.length !== 2) return;
      setLoadingMunicipios(true);
      try {
        const res = await fetch(
          `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(uf)}/municipios?orderBy=nome`
        );
        if (!res.ok) return;
        const data = (await res.json()) as Array<{ nome: string }>;
        if (active) {
          setMunicipiosUf(data.map((m) => m.nome));
        }
      } catch {
        if (active) setMunicipiosUf([]);
      } finally {
        if (active) setLoadingMunicipios(false);
      }
    }
    loadMunicipios();
    return () => {
      active = false;
    };
  }, [uf]);
  const [especialidade, setEspecialidade] = useState(
    initialProfile?.especialidade_principal ?? "CIVIL"
  );
  const [whatsappOptIn, setWhatsappOptIn] = useState(
    initialProfile?.whatsapp_opt_in ?? false
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [arts, setArts] = useState<ArtItem[]>(initialArts);
  const [numeroArt, setNumeroArt] = useState("");
  const [artEsp, setArtEsp] = useState("CIVIL");
  const [artDesc, setArtDesc] = useState("");
  const [artValor, setArtValor] = useState("");
  const [savingArt, setSavingArt] = useState(false);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [artErr, setArtErr] = useState<string | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("associados").upsert(
        {
          id: userId,
          nome_completo: nome.trim(),
          crea_numero: crea.trim().toUpperCase(),
          uf: uf.trim().toUpperCase(),
          municipio: municipio.trim() || null,
          especialidade_principal: especialidade,
          whatsapp_opt_in: whatsappOptIn,
        },
        { onConflict: "id" }
      );
      if (error) throw error;
      setProfileMsg("Perfil mutualista salvo com sucesso!");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Erro ao salvar perfil");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddArt(e: React.FormEvent) {
    e.preventDefault();
    setSavingArt(true);
    setArtErr(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("arts_acervo")
        .insert({
          associado_id: userId,
          numero_art: numeroArt.trim().toUpperCase(),
          especialidade: artEsp,
          descricao_atividade: artDesc.trim(),
          valor_contrato: artValor ? Number(artValor) : null,
        })
        .select("id, numero_art, especialidade, descricao_atividade, valor_contrato")
        .single();

      if (error) throw error;
      setArts((prev) => [data as ArtItem, ...prev]);
      setNumeroArt("");
      setArtDesc("");
      setArtValor("");
      setPdfNotice(null);
    } catch (err) {
      setArtErr(
        err instanceof Error
          ? err.message
          : "Erro ao registrar ART (salve seu perfil CREA antes)."
      );
    } finally {
      setSavingArt(false);
    }
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsingPdf(true);
    setArtErr(null);
    setPdfNotice(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/perfil/parse-art", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Falha ao ler PDF da ART/CAT");

      const parsed = json.data as ParsedArtResult;
      setNumeroArt(parsed.numeroArt);
      setArtEsp(parsed.especialidade);
      setArtDesc(parsed.descricaoAtividade);
      if (parsed.valorContrato !== null) {
        setArtValor(String(parsed.valorContrato));
      }
      if (!crea && parsed.creaDetectado) {
        setCrea(parsed.creaDetectado.toUpperCase());
      }
      setPdfNotice(
        `Dados extraídos (${json.source === "gemini" ? "Gemini IA" : "leitura rápida"}). Revise e clique em "Adicionar ART".`
      );
    } catch (err) {
      setArtErr(err instanceof Error ? err.message : "Erro ao processar PDF");
    } finally {
      setParsingPdf(false);
      e.target.value = "";
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
        <div className="mb-4 flex items-center gap-2 border-b border-[var(--border-default)] pb-3">
          <User className="h-5 w-5 text-[var(--color-primary)]" />
          <div>
            <h2 className="text-base font-bold text-[var(--text-main)]">
              Cadastro Mutualista (Confea/Crea)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">{userEmail}</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <input
            required
            type="text"
            placeholder="Nome Completo"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              placeholder="CREA (ex: MT-12345/D)"
              value={crea}
              onChange={(e) => setCrea(e.target.value.toUpperCase())}
              className="rounded-lg border border-[var(--border-default)] px-3 py-2 font-mono text-sm uppercase outline-none focus:border-[var(--border-focus)]"
            />
            <select
              value={especialidade}
              onChange={(e) => setEspecialidade(e.target.value)}
              className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
            >
              {CONFEA_ESPECIALIDADES.map((esp) => (
                <option key={esp.code} value={esp.code}>
                  {esp.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              required
              value={uf}
              onChange={(e) => {
                setUf(e.target.value);
                setMunicipio("");
              }}
              aria-label="Estado ou Distrito Federal"
              className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
            >
              {ESTADOS_BRASIL.map((estado) => (
                <option key={estado.uf} value={estado.uf}>
                  {estado.uf} — {estado.nome}
                </option>
              ))}
            </select>
            <div>
              <input
                type="text"
                list="municipios-uf-list"
                placeholder={
                  loadingMunicipios
                    ? `Carregando municípios de ${uf}...`
                    : `Município (${uf}) — digite ou selecione`
                }
                value={municipio}
                onChange={(e) => setMunicipio(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
              />
              <datalist id="municipios-uf-list">
                {municipiosUf.map((nomeMun) => (
                  <option key={nomeMun} value={nomeMun} />
                ))}
              </datalist>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-main)]">
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={(e) => setWhatsappOptIn(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-teal)]"
            />
            Receber alertas de editais compatíveis no WhatsApp
          </label>

          {profileErr && <p className="text-xs text-red-600">{profileErr}</p>}
          {profileMsg && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-teal-dark)]">
              <CheckCircle2 className="h-4 w-4" />
              {profileMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
          >
            {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Salvar Perfil Mutualista
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
        <div className="mb-4 flex items-center gap-2 border-b border-[var(--border-default)] pb-3">
          <Award className="h-5 w-5 text-[var(--color-teal)]" />
          <div>
            <h2 className="text-base font-bold text-[var(--text-main)]">
              Meu Acervo Técnico (ARTs)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Base usada para matching e consórcios
            </p>
          </div>
        </div>

        <div className="mb-4 rounded-xl border border-dashed border-[var(--color-teal)]/50 bg-[var(--color-teal-light)] p-3.5">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-semibold text-[var(--color-teal-dark)]">
            <span className="inline-flex items-center gap-2">
              {parsingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileUp className="h-4 w-4" />
              )}
              {parsingPdf
                ? "Lendo PDF da ART/CAT..."
                : "Importar PDF de ART ou CAT do CREA (preenchimento automático)"}
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              disabled={parsingPdf}
              onChange={handlePdfUpload}
              className="hidden"
            />
            <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--color-primary)] shadow-2xs">
              Selecionar PDF
            </span>
          </label>
          {pdfNotice && (
            <p className="mt-2 text-[11px] font-medium text-[var(--color-teal-dark)]">
              {pdfNotice}
            </p>
          )}
        </div>

        <form onSubmit={handleAddArt} className="mb-5 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              placeholder="Número da ART"
              value={numeroArt}
              onChange={(e) => setNumeroArt(e.target.value)}
              className="rounded-lg border border-[var(--border-default)] px-3 py-2 font-mono text-sm outline-none focus:border-[var(--border-focus)]"
            />
            <select
              value={artEsp}
              onChange={(e) => setArtEsp(e.target.value)}
              className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
            >
              {CONFEA_ESPECIALIDADES.map((esp) => (
                <option key={esp.code} value={esp.code}>
                  {esp.label}
                </option>
              ))}
            </select>
          </div>

          <input
            required
            type="text"
            placeholder="Descrição resumida da atividade técnica"
            value={artDesc}
            onChange={(e) => setArtDesc(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm outline-none focus:border-[var(--border-focus)]"
          />

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              min="0"
              step="100"
              placeholder="Valor do contrato (opcional)"
              value={artValor}
              onChange={(e) => setArtValor(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--border-default)] px-3 py-2 font-mono text-sm outline-none focus:border-[var(--border-focus)]"
            />
            <button
              type="submit"
              disabled={savingArt}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--color-teal)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-teal-dark)] disabled:opacity-60"
            >
              {savingArt ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Adicionar ART
            </button>
          </div>
          {artErr && <p className="text-xs text-red-600">{artErr}</p>}
        </form>

        <div className="space-y-2.5">
          {arts.length === 0 ? (
            <p className="rounded-lg bg-[var(--bg-canvas)] p-4 text-center text-xs text-[var(--text-muted)]">
              Nenhuma ART cadastrada ainda. Salve seu perfil e adicione suas ARTs acima.
            </p>
          ) : (
            arts.map((art) => (
              <div
                key={art.id}
                className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3 text-xs"
              >
                <div className="flex items-center justify-between font-bold text-[var(--color-primary)]">
                  <span className="font-mono">ART {art.numero_art}</span>
                  <span>{art.especialidade}</span>
                </div>
                <p className="mt-1 text-[var(--text-main)]">{art.descricao_atividade}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
