import { buildDeck, ELEMENTS, hasWon, resolveRound, shuffle, type LiveCard } from "@/lib/rules/match";
import type { CardModel, ElementType, RarityTier } from "@/lib/types";

export const ROUND_MS = 15_000;
export const ABANDON_MS = 30_000;
export const COUNTDOWN_MS = 3_000;
export const HOST_WINDOW_MS = 15_000;
export const READY_MS = 30_000;
export const TABLE_MS = 600_000;
export const HAND_SIZE = 5;

export type Side = "a" | "b";
export type MatchMode = "desafio" | "treino";
export type MatchStatus = "aberta" | "contagem" | "jogando" | "fim" | "expirada";

export interface Seat {
  login: string;
  card: CardModel;
  deck: LiveCard[];
  hand: LiveCard[];
  kept: LiveCard[];
  played: LiveCard | null;
  lastSeen: number;
}

export interface RoundLog {
  a: LiveCard;
  b: LiveCard;
  winner: Side | "empate";
  auto: { a: boolean; b: boolean };
}

export interface MatchState {
  id: string;
  mode: MatchMode;
  status: MatchStatus;
  createdAt: number;
  a: Seat;
  b: Seat | null;
  startsAt: number | null;
  roundEndsAt: number | null;
  rounds: RoundLog[];
  auto: { a: boolean; b: boolean };
  winner: Side | "empate" | null;
  endedBy: "combo" | "baralho" | "wo" | null;
  version: number;
  seed: string;
  recorded?: boolean;
  ready?: { a: boolean; b: boolean };
  joinedAt?: number;
  code?: string;
  game?: number;
  rematch?: { a: boolean; b: boolean };
  series?: Series;
}

export interface PlayerView {
  login: string;
  name: string | null;
  avatarUrl: string;
  type: ElementType;
  tier: RarityTier;
  ovr: number;
  kept: LiveCard[];
  handCount: number;
  deckCount: number;
  played: boolean;
}

export interface MatchView {
  id: string;
  mode: MatchMode;
  status: MatchStatus;
  you: Side | null;
  players: { a: PlayerView; b: PlayerView | null };
  hand: LiveCard[];
  youPlayed: LiveCard | null;
  theyPlayed: boolean;
  played: { a: boolean; b: boolean };
  rounds: RoundLog[];
  startsAt: number | null;
  roundEndsAt: number | null;
  winner: Side | "empate" | null;
  endedBy: MatchState["endedBy"];
  ready: { a: boolean; b: boolean } | null;
  readyEndsAt: number | null;
  code: string | null;
  game: number;
  rematch: { a: boolean; b: boolean } | null;
  series: Series;
  version: number;
}

const low = (s: string) => s.toLowerCase();
const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const seedOf = (s: MatchState) => s.seed ?? s.id;
const other = (s: Side): Side => (s === "a" ? "b" : "a");

function seat(card: CardModel, now: number): Seat {
  return { login: card.login, card, deck: [], hand: [], kept: [], played: null, lastSeen: now };
}

function deal(s: Seat, seed: string): Seat {
  const deck = shuffle(buildDeck(s.card), `${seed}:${low(s.login)}`);
  return { ...s, hand: deck.slice(0, HAND_SIZE), deck: deck.slice(HAND_SIZE), kept: [], played: null };
}

function sideOf(s: MatchState, login: string | null): Side | null {
  if (!login) return null;
  if (low(s.a.login) === low(login)) return "a";
  if (s.b && s.mode === "desafio" && low(s.b.login) === low(login)) return "b";
  return null;
}

export function openTable(id: string, host: CardModel, now: number, seed: string = newSeed()): MatchState {
  return {
    id, mode: "desafio", status: "aberta", createdAt: now, a: seat(host, now), b: null,
    startsAt: null, roundEndsAt: null, rounds: [], auto: { a: false, b: false }, winner: null, endedBy: null, version: 1, seed,
  };
}

function begin(s: MatchState, b: Seat, now: number): MatchState {
  return { ...s, status: "contagem", a: deal(s.a, seedOf(s)), b: deal(b, seedOf(s)), startsAt: now + COUNTDOWN_MS, version: s.version + 1 };
}

export function startTraining(id: string, player: CardModel, bot: CardModel, now: number, seed: string = newSeed()): MatchState {
  return begin({ ...openTable(id, player, now, seed), mode: "treino" }, seat(bot, now), now);
}

const hostGone = (s: MatchState, now: number) => now - s.a.lastSeen > HOST_WINDOW_MS || now - s.createdAt > TABLE_MS;

export function join(s: MatchState, guest: CardModel, now: number): MatchState | "FECHADA" | "PROPRIA" | "CHEIA" {
  if (s.b) return "CHEIA";
  if (s.status !== "aberta" || hostGone(s, now)) return "FECHADA";
  if (low(guest.login) === low(s.a.login)) return "PROPRIA";
  return { ...begin(s, seat(guest, now), now), startsAt: null, ready: { a: false, b: false }, joinedAt: now };
}

export function markReady(s: MatchState, login: string, now: number): MatchState {
  const side = sideOf(s, login);
  if (!side) return tick(s, now);
  let r: MatchState = { ...s, [side]: { ...s[side]!, lastSeen: now } };
  if (r.status === "contagem" && r.startsAt === null && r.ready && !r.ready[side]) {
    const ready = { ...r.ready, [side]: true };
    r = { ...r, ready, startsAt: ready.a && ready.b ? now + COUNTDOWN_MS : null, version: r.version + 1 };
  }
  return tick(r, now);
}

function finish(s: MatchState, winner: Side | "empate", endedBy: NonNullable<MatchState["endedBy"]>): MatchState {
  return { ...s, status: "fim", winner, endedBy, roundEndsAt: null };
}

function resolve(s: MatchState, at: number): MatchState {
  const a = s.a.played!;
  const b = s.b!.played!;
  const winner = resolveRound(a, b);
  const next = (x: Seat, card: LiveCard, side: Side): Seat => {
    const hand = x.hand.filter((c) => c.id !== card.id);
    return {
      ...x,
      hand: [...hand, ...x.deck.slice(0, 1)],
      deck: x.deck.slice(1),
      kept: winner === side ? [...x.kept, card] : x.kept,
      played: null,
    };
  };
  let r: MatchState = {
    ...s,
    a: next(s.a, a, "a"),
    b: next(s.b!, b, "b"),
    rounds: [...s.rounds, { a, b, winner, auto: s.auto }],
    auto: { a: false, b: false },
    roundEndsAt: at + ROUND_MS,
    version: s.version + 1,
  };
  if (winner !== "empate" && hasWon(r[winner]!.kept)) r = finish(r, winner, "combo");
  else if (!r.a.hand.length && !r.b!.hand.length) r = finish(r, "empate", "baralho");
  return r;
}

function randomPick(x: Seat, seed: string): LiveCard {
  return shuffle(x.hand, seed)[0];
}

export function botPick(s: MatchState): string {
  const bot = s.b!;
  const have = new Set(bot.kept.map((c) => c.element));
  const missing = ELEMENTS.filter((e) => !have.has(e));
  const pool = bot.hand.filter((c) => missing.includes(c.element));
  const best = (cs: LiveCard[]) => [...cs].sort((x, y) => y.value - x.value || x.id.localeCompare(y.id))[0];
  return (best(pool) ?? best(bot.hand)).id;
}

const seen = (s: MatchState, x: Seat) => Math.max(x.lastSeen, s.startsAt ?? 0);

export function tick(s: MatchState, now: number): MatchState {
  let r = s;
  if (r.status === "aberta" && hostGone(r, now)) return { ...r, status: "expirada", version: r.version + 1 };
  if (r.status === "contagem" && r.startsAt === null) {
    return now - (r.joinedAt ?? r.createdAt) > READY_MS ? { ...r, status: "expirada", version: r.version + 1 } : r;
  }
  if (r.status === "contagem" && now >= r.startsAt!) {
    r = { ...r, status: "jogando", roundEndsAt: r.startsAt! + ROUND_MS, version: r.version + 1 };
  }
  if (r.status !== "jogando") return r;
  if (r.mode === "desafio") {
    const goneA = now - seen(r, r.a) > ABANDON_MS;
    const goneB = now - seen(r, r.b!) > ABANDON_MS;
    if (goneA && goneB) return { ...r, status: "expirada", roundEndsAt: null, version: r.version + 1 };
    if (goneA || goneB) return { ...finish(r, goneA ? "b" : "a", "wo"), version: r.version + 1 };
  }
  while (r.status === "jogando" && now >= r.roundEndsAt!) {
    const n = r.rounds.length;
    const fill = (side: Side): Seat => {
      const x = r[side]!;
      return x.played ? x : { ...x, played: randomPick(x, `${seedOf(r)}:${n}:${side}`) };
    };
    const auto = { a: !r.a.played, b: !r.b!.played };
    r = resolve({ ...r, a: fill("a"), b: fill("b"), auto }, r.roundEndsAt!);
  }
  return r;
}

// A mesa continua a mesma: quando os dois pedem, só as cartas, o placar e a contagem recomeçam.
export type Series = { a: number; b: number; e: number };

function seriesOf(s: MatchState): Series {
  const t = { a: 0, b: 0, e: 0, ...s.series };
  if (s.status !== "fim") return t;
  if (s.winner === "empate") t.e += 1;
  else if (s.winner) t[s.winner] += 1;
  return t;
}

export function rematch(s: MatchState, login: string, now: number): MatchState | "FORA" | "NAO_E_JOGADOR" {
  const side = sideOf(s, login);
  if (!side) return "NAO_E_JOGADOR";
  if (s.status !== "fim" || !s.b) return "FORA";
  if (s.mode === "treino") {
    const seed = newSeed();
    return {
      ...s, rematch: undefined, status: "contagem", seed, game: (s.game ?? 1) + 1, recorded: false, series: seriesOf(s),
      a: deal({ ...s.a, lastSeen: now }, seed), b: deal(s.b, seed),
      startsAt: now + COUNTDOWN_MS, roundEndsAt: null, rounds: [], auto: { a: false, b: false }, winner: null, endedBy: null, version: s.version + 1,
    };
  }
  const votes = { ...(s.rematch ?? { a: false, b: false }), [side]: true };
  if (!(votes.a && votes.b)) return s.rematch?.[side] ? s : { ...s, rematch: votes, version: s.version + 1 };
  const seed = newSeed();
  return {
    ...s, rematch: undefined,
    status: "contagem", seed, game: (s.game ?? 1) + 1, recorded: false, series: seriesOf(s),
    a: deal({ ...s.a, lastSeen: now }, seed), b: deal({ ...s.b, lastSeen: now }, seed),
    startsAt: null, roundEndsAt: null, rounds: [], auto: { a: false, b: false }, winner: null, endedBy: null,
    ready: { a: false, b: false }, joinedAt: now, version: s.version + 1,
  };
}

export function ping(s: MatchState, login: string, now: number): MatchState {
  const side = sideOf(s, login);
  if (!side) return tick(s, now);
  return tick({ ...s, [side]: { ...s[side]!, lastSeen: now } }, now);
}

export function play(
  s: MatchState, login: string, cardId: string, now: number, round?: number,
): MatchState | "FORA" | "NAO_E_JOGADOR" | "CARTA" | "JA_JOGOU" | "ATRASADA" {
  const side = sideOf(s, login);
  if (!side) return "NAO_E_JOGADOR";
  const t = tick(s, now);
  if (t.status !== "jogando") return "FORA";
  if (round !== undefined && round !== t.rounds.length) return "ATRASADA";
  const me = t[side]!;
  if (me.played) return "JA_JOGOU";
  const card = me.hand.find((c) => c.id === cardId);
  if (!card) return "CARTA";
  let r: MatchState = { ...t, [side]: { ...me, played: card, lastSeen: now }, version: t.version + 1 };
  if (r.mode === "treino") {
    const id = botPick(r);
    r = { ...r, b: { ...r.b!, played: r.b!.hand.find((c) => c.id === id)! } };
  }
  const opp = r[other(side)]!;
  return opp.played ? resolve(r, now) : r;
}

function playerView(x: Seat): PlayerView {
  return {
    login: x.login, name: x.card.name, avatarUrl: x.card.avatarUrl, type: x.card.type, tier: x.card.rarity.tier, ovr: x.card.ovr,
    kept: x.kept, handCount: x.hand.length, deckCount: x.deck.length, played: !!x.played,
  };
}

export function viewFor(s: MatchState, login: string | null): MatchView {
  const waiting = s.status === "contagem" && s.startsAt === null && !!s.ready;
  const you = sideOf(s, login);
  const me = you ? s[you] : null;
  const them = you && s[other(you)];
  return {
    id: s.id, mode: s.mode, status: s.status, you,
    players: { a: playerView(s.a), b: s.b ? playerView(s.b) : null },
    hand: me?.hand ?? [],
    youPlayed: me?.played ?? null,
    theyPlayed: !!them?.played,
    played: { a: !!s.a.played, b: !!s.b?.played },
    rounds: s.rounds,
    startsAt: s.startsAt, roundEndsAt: s.roundEndsAt, winner: s.winner, endedBy: s.endedBy, version: s.version,
    ready: waiting ? s.ready! : null,
    readyEndsAt: waiting ? (s.joinedAt ?? s.createdAt) + READY_MS : null,
    code: s.status === "aberta" ? (s.code ?? null) : null,
    game: s.game ?? 1,
    rematch: s.status === "fim" ? (s.rematch ?? null) : null,
    series: seriesOf(s),
  };
}
