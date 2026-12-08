import { describe, expect, test } from "vitest";
import { cardShare, matchShare } from "@/lib/og/text";
import { makeCard } from "../helpers/card";

const view = (over: Record<string, unknown>) =>
  ({ mode: "desafio", status: "aberta", players: { a: { login: "rauchg" }, b: null }, winner: null, ...over }) as never;

describe("textos de compartilhamento", () => {
  test("mesa aberta chama para a luta", () => {
    expect(matchShare(view({}))).toEqual({
      title: "@rauchg te chamou para uma luta",
      sub: "Luta de cartas ao vivo. Cinco cartas na mão, 15 segundos por rodada",
    });
  });

  test("luta em andamento, terminada, empatada, expirada e treino", () => {
    const b = { login: "yyx990803" };
    expect(matchShare(view({ status: "jogando", players: { a: { login: "rauchg" }, b } })).title).toBe("@rauchg contra @yyx990803");
    expect(matchShare(view({ status: "fim", winner: "b", players: { a: { login: "rauchg" }, b } })).title).toBe("@yyx990803 venceu @rauchg");
    expect(matchShare(view({ status: "fim", winner: "empate", players: { a: { login: "rauchg" }, b } })).title).toBe("@rauchg e @yyx990803 empataram");
    expect(matchShare(view({ status: "expirada" })).title).toBe("Mesa fechada");
    expect(matchShare(view({ mode: "treino", status: "jogando", players: { a: { login: "rauchg" }, b: { login: "torvalds" } } })).title).toBe("@rauchg treinando contra @torvalds");
  });

  test("carta mostra raridade, tipo e OVR", () => {
    const c = makeCard("torvalds", "metal", { poder: 99, constancia: 99, velocidade: 99, sinergia: 30, versatilidade: 25, carisma: 99 });
    const s = cardShare(c);
    expect(s.title).toBe("@torvalds no devdeck");
    expect(s.sub).toBe(`${{ comum: "Comum", rara: "Rara", lendaria: "Lendária" }[c.rarity.tier]}, tipo metal, OVR ${c.ovr}`);
  });
});
