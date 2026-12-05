import type { CodexEntry, ElementType, Level, SnapshotRepo } from "@/lib/types";
import catalogData from "./codex-catalog.json";

export interface CatalogEntry {
  id: number;
  linguistName: string;
  type: ElementType;
  year: number;
  color: string | null;
}

export const CATALOG = catalogData as CatalogEntry[];
const byName = new Map(CATALOG.map((c) => [c.linguistName, c]));

/** §4.5: conta se for a linguagem primária ou tiver pelo menos 20% dos bytes. */
export function repoCountsFor(repo: SnapshotRepo, language: string): boolean {
  if (repo.primaryLanguage === language) return true;
  const total = repo.languages.reduce((sum, l) => sum + l.bytes, 0);
  if (total === 0) return false;
  const bytes = repo.languages.find((l) => l.name === language)?.bytes ?? 0;
  return bytes / total >= 0.2;
}

/** nível = min(6, floor(log2(n)) + 1) */
export function speciesLevel(n: number): Level {
  return Math.min(6, Math.floor(Math.log2(n)) + 1) as Level;
}

export function buildCodex(repos: SnapshotRepo[]): CodexEntry[] {
  const names = new Set<string>();
  const colors = new Map<string, string | null>();
  for (const r of repos) {
    if (r.primaryLanguage) names.add(r.primaryLanguage);
    for (const l of r.languages) {
      names.add(l.name);
      if (!colors.has(l.name) || colors.get(l.name) === null) colors.set(l.name, l.color);
    }
  }
  const entries: CodexEntry[] = [];
  for (const name of names) {
    const counting = repos.filter((r) => repoCountsFor(r, name));
    if (counting.length === 0) continue;
    const cat = byName.get(name);
    entries.push({
      id: cat?.id ?? null,
      name,
      color: cat?.color ?? colors.get(name) ?? null,
      type: cat?.type ?? "neutro",
      level: speciesLevel(counting.length),
      repos: counting.length,
      stars: counting.reduce((sum, r) => sum + r.stars, 0),
      bytes: repos.reduce((sum, r) => sum + (r.languages.find((l) => l.name === name)?.bytes ?? 0), 0),
      firstSeen: counting.map((r) => r.createdAt).sort()[0],
    });
  }
  return entries.sort((a, b) => b.level - a.level || b.bytes - a.bytes || a.name.localeCompare(b.name));
}

export function topSpecies(codex: CodexEntry[], n = 3): CodexEntry[] {
  return codex.slice(0, n);
}
