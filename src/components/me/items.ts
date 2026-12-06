export type IconName = "card" | "book" | "swords" | "trend" | "file";
export type SideItem = { href: string; label: string; icon: IconName; count?: number | null };

export const ME_ITEMS: Omit<SideItem, "count">[] = [
  { href: "/me", label: "Carta", icon: "card" },
  { href: "/me/codex", label: "Codex", icon: "book" },
  { href: "/me/battles", label: "Batalhas", icon: "swords" },
  { href: "/me/evolution", label: "Evolução", icon: "trend" },
  { href: "/me/readme", label: "README", icon: "file" },
];
