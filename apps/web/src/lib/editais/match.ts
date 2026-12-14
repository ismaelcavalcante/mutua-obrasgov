import type { EditalItem } from "@/lib/editais/types";

export interface UserAcervoContext {
  especialidadePrincipal: string;
  uf: string;
  artsEspecialidades: string[];
}

export function computeArtMatchScore(
  edital: EditalItem,
  userContext: UserAcervoContext | null
): number {
  if (!userContext) {
    return edital.compatibilidadeArt;
  }

  let score = 45;
  const userSpecs = new Set([
    userContext.especialidadePrincipal.toUpperCase(),
    ...userContext.artsEspecialidades.map((s) => s.toUpperCase()),
  ]);

  const editalSpecs = edital.especialidades.map((s) => s.toUpperCase());
  const hasDirectSpecialtyMatch = editalSpecs.some((spec) => userSpecs.has(spec));

  if (hasDirectSpecialtyMatch) {
    score += 35;
  } else if (editalSpecs.length === 0) {
    score += 15;
  }

  if (edital.uf.toUpperCase() === userContext.uf.toUpperCase() || edital.remotoElegivel) {
    score += 12;
  }

  if (userContext.artsEspecialidades.length > 0) {
    score += Math.min(8, userContext.artsEspecialidades.length * 2);
  }

  return Math.min(99, Math.max(20, score));
}

export function applyDynamicArtMatch(
  editais: EditalItem[],
  userContext: UserAcervoContext | null
): EditalItem[] {
  if (!userContext) return editais;

  return editais
    .map((edital) => ({
      ...edital,
      compatibilidadeArt: computeArtMatchScore(edital, userContext),
    }))
    .sort((a, b) => b.compatibilidadeArt - a.compatibilidadeArt);
}
