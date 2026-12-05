/** FNV-1a de 32 bits. Usado também para escolhas determinísticas (narração). */
export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Número de série do card: "#" + 4 hexadecimais de hash(githubId). Sobrevive a renomeações. */
export function serialOf(githubId: number): string {
  return "#" + (fnv1a(String(githubId)) & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}
