const low = (s: string) => s.toLowerCase();

export const tags = {
  card: (login: string) => `card:${low(login)}`,
  duels: (login: string) => `duels:${low(login)}`,
  duel: (id: string) => `duel:${id}`,
  deck: (owner: string) => `deck:${low(owner)}`,
};
